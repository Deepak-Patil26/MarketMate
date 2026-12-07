import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { User, UserRole } from '../models/User.ts';
import { AppError } from './errorHandler.ts';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  businessId: string | null;
  onboardingCompleted: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface AccessJwtPayload {
  sub: string;
  role: UserRole;
  type: 'access';
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token missing.', 401, 'UNAUTHORIZED');
    }

    const decoded = jwt.verify(token, env.jwtAccessSecret) as AccessJwtPayload;
    if (decoded.type !== 'access' || !decoded.sub) {
      throw new AppError('Invalid access token.', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(decoded.sub).lean();
    if (!user || !user.isActive) {
      throw new AppError('Account is disabled or no longer exists.', 401, 'ACCOUNT_INACTIVE');
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      businessId: user.businessId ? String(user.businessId) : null,
      onboardingCompleted: Boolean(user.onboardingCompleted),
    };

    return next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    return next(new AppError('Session expired or invalid token.', 401, 'TOKEN_EXPIRED'));
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN')
      );
    }
    return next();
  };
}

export function requireBusiness(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }
  if (!req.user.businessId) {
    return next(
      new AppError(
        'Please complete your business profile first to access this feature.',
        403,
        'BUSINESS_REQUIRED'
      )
    );
  }
  return next();
}
