import bcrypt from 'bcryptjs';
import type { User } from '@prisma/client';
import { config } from '../config';
import { ApiError } from '../lib/errors';
import { notifyUser } from '../lib/notify';
import { prisma } from '../lib/prisma';
import { issueRefreshToken, hashRefreshToken, signAccessToken } from '../lib/tokens';
import { serializeUser } from '../lib/serialize';

export type SessionResponse = {
  user: ReturnType<typeof serializeUser>;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
};

export async function createSession(user: User): Promise<SessionResponse> {
  const access = signAccessToken(user);
  const refresh = issueRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: refresh.tokenHash,
      expiresAt: refresh.expiresAt,
    },
  });
  return {
    user: serializeUser(user),
    accessToken: access.token,
    refreshToken: refresh.token,
    expiresIn: access.expiresIn,
    tokenType: 'Bearer',
  };
}

export async function registerUser(input: { fullName: string; email: string; phone: string; password: string }): Promise<SessionResponse> {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { phone: input.phone }] },
    select: { email: true, phone: true },
  });
  if (existing) {
    throw ApiError.conflict(
      existing.email === input.email ? 'An account with this email already exists.' : 'An account with this phone number already exists.',
      { field: existing.email === input.email ? 'email' : 'phone' },
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash,
      verified: false,
    },
  });

  await notifyUser({
    userId: user.id,
    type: 'system',
    title: 'Welcome to UbuntuPay',
    body: 'Send. Celebrate. Connect. Your account is ready — start with a message from the Gold collection.',
  });

  return createSession(user);
}

export async function loginUser(email: string, password: string): Promise<SessionResponse> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    await bcrypt.compare(password, '$2a$12$C6UzMDM.H6dfI/f/IKcEe.5M2s7Vb7QG7f8X6z8Z0h9J7n8h5H2eK');
    throw ApiError.unauthorized('The email or password is incorrect.', 'INVALID_CREDENTIALS');
  }
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw ApiError.unauthorized('The email or password is incorrect.', 'INVALID_CREDENTIALS');
  if (user.status === 'SUSPENDED') {
    throw ApiError.forbidden('This account is suspended. Contact support@ubuntupay.com for help.', { code: 'ACCOUNT_SUSPENDED' });
  }
  const refreshed = await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return createSession(refreshed);
}

export async function rotateRefreshToken(rawToken: string): Promise<SessionResponse> {
  const tokenHash = hashRefreshToken(rawToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash }, include: { user: true } });
  if (!stored) throw ApiError.unauthorized('This session is no longer valid. Please sign in again.', 'INVALID_REFRESH_TOKEN');

  if (stored.revokedAt) {
    // A rotated token being replayed is a strong signal of theft. Revoke the whole family.
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw ApiError.unauthorized('This session was already used. Please sign in again.', 'REFRESH_TOKEN_REUSED');
  }
  if (stored.expiresAt.getTime() <= Date.now()) {
    throw ApiError.unauthorized('This session has expired. Please sign in again.', 'REFRESH_TOKEN_EXPIRED');
  }
  if (stored.user.status === 'SUSPENDED') {
    throw ApiError.forbidden('This account is suspended.', { code: 'ACCOUNT_SUSPENDED' });
  }

  const next = issueRefreshToken();
  const access = signAccessToken(stored.user);
  const consumed = await prisma.$transaction(async (tx) => {
    const result = await tx.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count !== 1) return false;
    await tx.refreshToken.create({
      data: { userId: stored.userId, tokenHash: next.tokenHash, expiresAt: next.expiresAt },
    });
    return true;
  });
  if (!consumed) throw ApiError.unauthorized('This session was already used. Please sign in again.', 'REFRESH_TOKEN_REUSED');

  return {
    user: serializeUser(stored.user),
    accessToken: access.token,
    refreshToken: next.token,
    expiresIn: access.expiresIn,
    tokenType: 'Bearer',
  };
}

export async function revokeRefreshToken(rawToken: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashRefreshToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function changePassword(user: User, currentPassword: string, newPassword: string): Promise<void> {
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) throw ApiError.validation('Your current password is not correct.', { field: 'currentPassword' });
  if (currentPassword === newPassword) {
    throw ApiError.validation('Choose a password you have not used before.', { field: 'newPassword' });
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await notifyUser({
    userId: user.id,
    type: 'security',
    title: 'Password changed',
    body: 'Your UbuntuPay password was changed. If this was not you, contact support immediately.',
  });
}

export async function pruneExpiredRefreshTokens(): Promise<void> {
  await prisma.refreshToken.deleteMany({
    where: { OR: [{ expiresAt: { lt: new Date() } }, { revokedAt: { lt: new Date(Date.now() - config.refreshTokenDays * 86400000) } }] },
  });
}
