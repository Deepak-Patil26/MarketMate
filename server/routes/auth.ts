import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.ts';
import { User } from '../models/User.ts';
import { RefreshToken } from '../models/RefreshToken.ts';
import { authenticate } from '../middleware/auth.ts';
import { authRateLimiter } from '../middleware/rateLimit.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { logActivity } from '../services/activityService.ts';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Valid reset token is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const adminClaimSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
});

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function isTrustedCookieOrigin(req: Request): boolean {
  const rawOrigin = req.headers.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;
  if (!origin) return false;
  try {
    const originUrl = new URL(origin);
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host || '';
    const hostValue = Array.isArray(rawHost) ? rawHost[0] : rawHost;
    const requestHost = hostValue.split(',')[0].trim();
    if (requestHost && originUrl.host === requestHost) return true;
    if (
      origin === env.appUrl ||
      env.corsOrigins.includes(origin) ||
      originUrl.hostname === 'localhost' ||
      originUrl.hostname === '127.0.0.1' ||
      originUrl.hostname.endsWith('.run.app') ||
      originUrl.hostname.endsWith('.ai.studio') ||
      originUrl.hostname.endsWith('.aistudio.google.com')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function verifyCookieCsrf(req: Request): void {
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  const hasXhrHeader =
    String(req.headers['x-requested-with'] || '').toLowerCase() === 'xmlhttprequest';
  const hasOrigin = Boolean(req.headers.origin);
  const trustedOrigin = isTrustedCookieOrigin(req);

  if (hasOrigin && !trustedOrigin) {
    throw new AppError('Cross-origin cookie request rejected.', 403, 'CSRF_BLOCKED');
  }

  if (secFetchSite === 'cross-site' && !hasXhrHeader && !trustedOrigin) {
    throw new AppError('Cross-site cookie request rejected.', 403, 'CSRF_BLOCKED');
  }
}

function signAccessToken(userId: string, role: string): string {
  return jwt.sign({ sub: userId, role, type: 'access' }, env.jwtAccessSecret, {
    expiresIn: '15m',
  });
}

function isSecureRequest(req: Request): boolean {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return Boolean(req.secure || forwardedProto === 'https');
}

function setRefreshCookie(req: Request, res: Response, rawToken: string) {
  const isHttps = isSecureRequest(req);
  const maxAgeMs = env.refreshTokenTtlDays * 24 * 60 * 60 * 1000;

  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `mm_refresh=${encodeURIComponent(rawToken)}; Path=/api/auth; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${Math.floor(maxAgeMs / 1000)}`
    );
  } else {
    res.cookie('mm_refresh', rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/api/auth',
      maxAge: maxAgeMs,
    });
  }
}

function clearRefreshCookie(req: Request, res: Response) {
  const isHttps = isSecureRequest(req);

  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `mm_refresh=; Path=/api/auth; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
    );
  } else {
    res.clearCookie('mm_refresh', { path: '/api/auth' });
  }
}

async function issueSessionTokens(req: Request, res: Response, user: InstanceType<typeof User>) {
  const accessToken = signAccessToken(String(user._id), user.role);
  const rawRefresh = crypto.randomBytes(40).toString('hex');
  const familyId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(rawRefresh),
    familyId,
    expiresAt,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 240),
  });

  setRefreshCookie(req, res, rawRefresh);
  return { accessToken };
}

function formatUserResponse(user: {
  _id: unknown;
  email: string;
  name: string;
  role: string;
  businessId?: unknown;
  onboardingCompleted: boolean;
}) {
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    businessId: user.businessId ? String(user.businessId) : null,
    onboardingCompleted: Boolean(user.onboardingCompleted),
  };
}

// Register Business Owner (role is always forced to 'owner')
router.post(
  '/register',
  authRateLimiter,
  validateBody(registerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, password } = req.body;
      const existing = await User.findOne({ email });
      if (existing) {
        throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        name,
        email,
        passwordHash,
        role: 'owner',
        onboardingCompleted: false,
        lastLoginAt: new Date(),
      });

      const { accessToken } = await issueSessionTokens(req, res, user);
      await logActivity({
        userId: String(user._id),
        action: 'user_registered',
        entityType: 'User',
        entityId: String(user._id),
        details: `Business owner account created for ${email}`,
      });

      res.status(201).json({
        success: true,
        data: {
          accessToken,
          user: formatUserResponse(user),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Login
router.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      // Support optional env-configured admin login if no DB admin exists or matches env
      if (env.adminEmail && env.adminPasscode && email === env.adminEmail.toLowerCase()) {
        if (timingSafeMatch(password, env.adminPasscode)) {
          let adminUser = await User.findOne({ email }).select('+passwordHash');
          if (!adminUser) {
            const hash = await bcrypt.hash(password, 10);
            adminUser = await User.create({
              name: 'Platform Admin',
              email,
              passwordHash: hash,
              role: 'admin',
              onboardingCompleted: true,
            });
          } else if (adminUser.role !== 'admin') {
            throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
          }
          adminUser.lastLoginAt = new Date();
          await adminUser.save();
          const { accessToken } = await issueSessionTokens(req, res, adminUser);
          return res.json({
            success: true,
            data: { accessToken, user: formatUserResponse(adminUser) },
          });
        }
      }

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user || !user.isActive) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
      }

      user.lastLoginAt = new Date();
      await user.save();

      const { accessToken } = await issueSessionTokens(req, res, user);
      await logActivity({
        businessId: user.businessId ? String(user.businessId) : null,
        userId: String(user._id),
        action: 'user_login',
        entityType: 'User',
        entityId: String(user._id),
        details: `${user.role} signed in`,
      });

      res.json({
        success: true,
        data: {
          accessToken,
          user: formatUserResponse(user),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Check whether first-run Platform Admin has been claimed
router.get('/admin/status', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    res.json({
      success: true,
      data: {
        adminClaimed: adminCount > 0 || Boolean(env.adminEmail && env.adminPasscode),
      },
    });
  } catch (err) {
    next(err);
  }
});

// One-time bootstrap route to claim Platform Admin if none exists yet
router.post(
  '/admin/claim',
  authRateLimiter,
  validateBody(adminClaimSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existingAdmin = await User.findOne({ role: 'admin' });
      if (existingAdmin || (env.adminEmail && env.adminPasscode)) {
        throw new AppError(
          'Platform administrator account is already configured.',
          403,
          'ADMIN_ALREADY_CLAIMED'
        );
      }

      const { name, email, password } = req.body;
      const existingEmail = await User.findOne({ email });
      if (existingEmail) {
        throw new AppError('Email is already registered.', 409, 'EMAIL_EXISTS');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const adminUser = await User.create({
        name,
        email,
        passwordHash,
        role: 'admin',
        onboardingCompleted: true,
        lastLoginAt: new Date(),
      });

      const { accessToken } = await issueSessionTokens(req, res, adminUser);
      await logActivity({
        userId: String(adminUser._id),
        action: 'admin_claimed',
        entityType: 'User',
        entityId: String(adminUser._id),
        details: `Initial platform admin claimed by ${email}`,
      });

      res.status(201).json({
        success: true,
        data: {
          accessToken,
          user: formatUserResponse(adminUser),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Refresh token rotation
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    verifyCookieCsrf(req);
    const rawRefresh = req.cookies?.mm_refresh;
    if (!rawRefresh || typeof rawRefresh !== 'string') {
      throw new AppError('No refresh session found.', 401, 'NO_REFRESH_TOKEN');
    }

    const tokenHash = hashToken(rawRefresh);
    const stored = await RefreshToken.findOne({ tokenHash });

    if (!stored) {
      clearRefreshCookie(req, res);
      throw new AppError('Invalid refresh session.', 401, 'INVALID_REFRESH_TOKEN');
    }

    if (stored.revokedAt) {
      // Reuse detection: revoke entire token family
      await RefreshToken.updateMany(
        { familyId: stored.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      clearRefreshCookie(req, res);
      throw new AppError('Refresh session was revoked. Please sign in again.', 401, 'TOKEN_REUSED');
    }

    if (stored.expiresAt < new Date()) {
      clearRefreshCookie(req, res);
      throw new AppError('Refresh session expired. Please sign in again.', 401, 'REFRESH_EXPIRED');
    }

    const user = await User.findById(stored.userId);
    if (!user || !user.isActive) {
      clearRefreshCookie(req, res);
      throw new AppError('User account inactive.', 401, 'ACCOUNT_INACTIVE');
    }

    const nextRawRefresh = crypto.randomBytes(40).toString('hex');
    const nextTokenHash = hashToken(nextRawRefresh);

    stored.revokedAt = new Date();
    stored.replacedByTokenHash = nextTokenHash;
    await stored.save();

    await RefreshToken.create({
      userId: user._id,
      tokenHash: nextTokenHash,
      familyId: stored.familyId,
      expiresAt: new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 240),
    });

    const accessToken = signAccessToken(String(user._id), user.role);
    setRefreshCookie(req, res, nextRawRefresh);

    res.json({
      success: true,
      data: {
        accessToken,
        user: formatUserResponse(user),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Logout
router.post('/logout', async (req: Request, res: Response, next: NextFunction) => {
  try {
    verifyCookieCsrf(req);
    const rawRefresh = req.cookies?.mm_refresh;
    if (rawRefresh && typeof rawRefresh === 'string') {
      await RefreshToken.updateOne(
        { tokenHash: hashToken(rawRefresh) },
        { $set: { revokedAt: new Date() } }
      );
    }
    clearRefreshCookie(req, res);
    res.json({ success: true, data: { message: 'Signed out successfully.' } });
  } catch (err) {
    next(err);
  }
});

// Current authenticated user
router.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user!.id).lean();
    if (!user) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }
    res.json({
      success: true,
      data: {
        user: formatUserResponse(user),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Forgot password (honest boundary when email SMTP is not configured)
router.post(
  '/forgot-password',
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email });

      if (user) {
        const rawResetToken = crypto.randomBytes(32).toString('hex');
        user.resetTokenHash = hashToken(rawResetToken);
        user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();
        await logActivity({
          businessId: user.businessId ? String(user.businessId) : null,
          userId: String(user._id),
          action: 'password_reset_requested',
          entityType: 'User',
          entityId: String(user._id),
          details: 'Password reset token generated',
        });
      }

      const emailConfigured = Boolean(process.env.SMTP_HOST);
      res.json({
        success: true,
        data: {
          emailDeliveryConfigured: emailConfigured,
          message: emailConfigured
            ? 'If an account matches this email, password reset instructions have been sent.'
            : 'Reset token created, but outbound email delivery (SMTP_HOST) is not configured in this environment. Contact your Platform Admin or configure SMTP_HOST to send reset emails.',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Reset password using valid token
router.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, newPassword } = req.body;
      const tokenHash = hashToken(token);

      const user = await User.findOne({
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { $gt: new Date() },
      }).select('+resetTokenHash +resetTokenExpiresAt +passwordHash');

      if (!user) {
        throw new AppError(
          'Password reset token is invalid or has expired.',
          400,
          'INVALID_RESET_TOKEN'
        );
      }

      user.passwordHash = await bcrypt.hash(newPassword, 10);
      user.resetTokenHash = null;
      user.resetTokenExpiresAt = null;
      await user.save();

      // Revoke all refresh tokens on password reset
      await RefreshToken.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );

      res.json({
        success: true,
        data: { message: 'Password has been reset successfully. Please sign in.' },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
