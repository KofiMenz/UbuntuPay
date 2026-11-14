import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { ApiError } from '../lib/errors';
import { verifyAccessToken } from '../lib/tokens';

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.header('authorization');
    if (!header?.toLowerCase().startsWith('bearer ')) {
      throw ApiError.unauthorized('Please sign in to continue.', 'AUTH_REQUIRED');
    }
    const token = header.slice(7).trim();
    if (!token) throw ApiError.unauthorized('Please sign in to continue.', 'AUTH_REQUIRED');
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw ApiError.unauthorized('This account no longer exists.', 'ACCOUNT_NOT_FOUND');
    if (user.status === 'SUSPENDED') throw ApiError.forbidden('This account is suspended. Contact support for help.', { code: 'ACCOUNT_SUSPENDED' });
    req.authUser = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: Array<'USER' | 'SUPPORT' | 'FINANCE' | 'ADMIN' | 'SUPER_ADMIN'>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      next(ApiError.unauthorized());
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      next(ApiError.forbidden());
      return;
    }
    next();
  };
}

export const ADMIN_ROLES = ['SUPPORT', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'] as const;
export const WRITE_ROLES = ['ADMIN', 'SUPER_ADMIN'] as const;
export const FINANCE_ROLES = ['FINANCE', 'ADMIN', 'SUPER_ADMIN'] as const;
export const SUPPORT_ROLES = ['SUPPORT', 'ADMIN', 'SUPER_ADMIN'] as const;

export const requireAdmin = requireRole(...ADMIN_ROLES);
export const requireAdminWrite = requireRole(...WRITE_ROLES);
export const requireFinance = requireRole(...FINANCE_ROLES);
export const requireSupport = requireRole(...SUPPORT_ROLES);
export const requireSuperAdmin = requireRole('SUPER_ADMIN');
