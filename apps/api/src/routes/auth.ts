import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler, ok } from '../lib/http';
import { ApiError } from '../lib/errors';
import { serializeUser } from '../lib/serialize';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { authLimiter, registrationLimiter } from '../middleware/rateLimit';
import { changePasswordSchema, loginSchema, refreshSchema, registerSchema, updateMeSchema } from '../schemas/auth';
import {
  changePassword,
  createSession,
  loginUser,
  registerUser,
  revokeRefreshToken,
  rotateRefreshToken,
} from '../services/auth';

export const authRouter = Router();

authRouter.post(
  '/register',
  registrationLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const session = await registerUser(req.body);
    res.status(201).json({ data: session });
  }),
);

authRouter.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const session = await loginUser(req.body.email, req.body.password);
    ok(res, session);
  }),
);

authRouter.post(
  '/refresh',
  authLimiter,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    const session = await rotateRefreshToken(req.body.refreshToken);
    ok(res, session);
  }),
);

authRouter.post(
  '/logout',
  authLimiter,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    await revokeRefreshToken(req.body.refreshToken);
    ok(res, { success: true });
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    ok(res, serializeUser(req.authUser!));
  }),
);

authRouter.patch(
  '/me',
  requireAuth,
  validate(updateMeSchema),
  asyncHandler(async (req, res) => {
    const authUser = req.authUser!;
    if (req.body.email && req.body.email !== authUser.email) {
      const existing = await prisma.user.findUnique({ where: { email: req.body.email }, select: { id: true } });
      if (existing) throw ApiError.conflict('That email is already in use.', { field: 'email' });
    }
    if (req.body.phone && req.body.phone !== authUser.phone) {
      const existing = await prisma.user.findUnique({ where: { phone: req.body.phone }, select: { id: true } });
      if (existing) throw ApiError.conflict('That phone number is already in use.', { field: 'phone' });
    }
    const user = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        ...(req.body.fullName !== undefined ? { fullName: req.body.fullName } : {}),
        ...(req.body.email !== undefined ? { email: req.body.email } : {}),
        ...(req.body.phone !== undefined ? { phone: req.body.phone } : {}),
        ...(req.body.avatarUrl !== undefined ? { avatarUrl: req.body.avatarUrl } : {}),
      },
    });
    ok(res, serializeUser(user));
  }),
);

authRouter.post(
  '/change-password',
  requireAuth,
  authLimiter,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    await changePassword(req.authUser!, req.body.currentPassword, req.body.newPassword);
    ok(res, { success: true, message: 'Password changed. Please sign in again on other devices.' });
  }),
);

authRouter.post(
  '/session/refresh',
  authLimiter,
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    ok(res, await rotateRefreshToken(req.body.refreshToken));
  }),
);

authRouter.post(
  '/session',
  requireAuth,
  asyncHandler(async (req, res) => {
    ok(res, await createSession(req.authUser!));
  }),
);
