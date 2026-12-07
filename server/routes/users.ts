import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.ts';
import { RefreshToken } from '../models/RefreshToken.ts';
import { authenticate } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';

const router = Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

router.use(authenticate);

router.get('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user!.id).lean();
    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');
    res.json({
      success: true,
      data: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        businessId: user.businessId ? String(user.businessId) : null,
        onboardingCompleted: user.onboardingCompleted,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/profile',
  validateBody(updateProfileSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await User.findByIdAndUpdate(
        req.user!.id,
        { $set: { name: req.body.name } },
        { returnDocument: 'after' }
      ).lean();
      if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');
      res.json({
        success: true,
        data: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          businessId: user.businessId ? String(user.businessId) : null,
          onboardingCompleted: user.onboardingCompleted,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/change-password',
  validateBody(changePasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.user!.id).select('+passwordHash');
      if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

      const valid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
      if (!valid) {
        throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
      }

      user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
      await user.save();

      await RefreshToken.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );

      res.json({
        success: true,
        data: { message: 'Password updated successfully.' },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
