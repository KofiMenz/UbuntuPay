import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodType } from 'zod';
import { ApiError } from '../lib/errors';

export function validate<T>(schema: ZodType<T>, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(ApiError.validation('Some fields need your attention.', formatZodError(result.error)));
      return;
    }
    (req as unknown as Record<string, unknown>)[source] = result.data;
    next();
  };
}

export function formatZodError(error: ZodError): Record<string, unknown> {
  return {
    formErrors: error.flatten().formErrors,
    fieldErrors: error.flatten().fieldErrors,
    issues: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  };
}
