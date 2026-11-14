import rateLimit from 'express-rate-limit';
import { config } from '../config';

const skip = () => config.isTest;

function limiter(windowMs: number, limit: number, code: string) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code,
          message: 'Too many requests. Please slow down and try again shortly.',
        },
      });
    },
  });
}

export const generalLimiter = limiter(15 * 60 * 1000, 600, 'RATE_LIMITED');
export const authLimiter = limiter(15 * 60 * 1000, 25, 'AUTH_RATE_LIMITED');
export const registrationLimiter = limiter(60 * 60 * 1000, 10, 'REGISTRATION_RATE_LIMITED');
export const paymentLimiter = limiter(15 * 60 * 1000, 40, 'PAYMENT_RATE_LIMITED');
