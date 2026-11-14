import type { User } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      authUser?: User;
      rawBody?: Buffer;
    }
  }
}

export {};
