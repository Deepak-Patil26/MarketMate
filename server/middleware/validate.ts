import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { AppError } from './errorHandler.ts';

function containsUnsafeMongoKeys(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(containsUnsafeMongoKeys);
  }
  if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('\0')) {
        return true;
      }
      if (containsUnsafeMongoKeys(val)) {
        return true;
      }
    }
  }
  return false;
}

export function sanitizeNoSql(req: Request, _res: Response, next: NextFunction) {
  if (
    containsUnsafeMongoKeys(req.body) ||
    containsUnsafeMongoKeys(req.query) ||
    containsUnsafeMongoKeys(req.params)
  ) {
    return next(new AppError('Invalid request payload characters detected.', 400, 'UNSAFE_INPUT'));
  }
  return next();
}

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(parsed.error);
    }
    req.body = parsed.data;
    return next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(parsed.error);
    }
    (req as Request & { validatedQuery: T }).validatedQuery = parsed.data;
    return next();
  };
}
