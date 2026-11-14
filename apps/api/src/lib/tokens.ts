import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role, User } from '@prisma/client';
import { config } from '../config';
import { ApiError } from './errors';

export type AccessPayload = {
  sub: string;
  role: Role;
  type: 'access';
};

type TokenUser = Pick<User, 'id' | 'role'>;

export function signAccessToken(user: TokenUser): { token: string; expiresIn: number } {
  const options: SignOptions = {
    expiresIn: config.accessTokenTtl as SignOptions['expiresIn'],
    issuer: 'ubuntupay-api',
    audience: 'ubuntupay-clients',
  };
  const token = jwt.sign({ sub: user.id, role: user.role, type: 'access' }, config.jwtAccessSecret, options);
  return { token, expiresIn: durationSeconds(config.accessTokenTtl) };
}

export function verifyAccessToken(token: string): AccessPayload {
  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret, {
      issuer: 'ubuntupay-api',
      audience: 'ubuntupay-clients',
    }) as jwt.JwtPayload & Partial<AccessPayload>;
    if (decoded.type !== 'access' || !decoded.sub || !decoded.role) {
      throw new Error('Unexpected token payload.');
    }
    return { sub: decoded.sub, role: decoded.role, type: 'access' };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw ApiError.unauthorized('Your session has expired. Please sign in again.', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('We could not verify this session.', 'INVALID_TOKEN');
  }
}

export function issueRefreshToken(): { token: string; tokenHash: string; expiresAt: Date } {
  const token = crypto.randomBytes(48).toString('base64url');
  return {
    token,
    tokenHash: hashRefreshToken(token),
    expiresAt: new Date(Date.now() + config.refreshTokenDays * 24 * 60 * 60 * 1000),
  };
}

export function hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(`${token}${config.refreshTokenPepper}`).digest('hex');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function makeReference(prefix: string, length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(length);
  let value = '';
  for (let i = 0; i < length; i += 1) value += alphabet[bytes[i] % alphabet.length];
  return `${prefix}-${value}`;
}

export function makeSimulationToken(): string {
  return `sim_${crypto.randomBytes(24).toString('base64url')}`;
}

export function durationSeconds(value: string): number {
  const match = /^(\d+)\s*(s|m|h|d)$/i.exec(value.trim());
  if (!match) return 900;
  const amount = Number.parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * (multipliers[unit] ?? 1);
}

export function safeCompare(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
