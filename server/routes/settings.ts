import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Business } from '../models/Business.ts';
import { User } from '../models/User.ts';
import { Subscription } from '../models/Subscription.ts';
import { authenticate } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user!.id).lean();
    const business = req.user!.businessId
      ? await Business.findOne({ _id: req.user!.businessId, ownerId: req.user!.id }).lean()
      : null;
    const subscription = req.user!.businessId
      ? await Subscription.findOne({ businessId: req.user!.businessId }).lean()
      : null;

    res.json({
      success: true,
      data: {
        user: user
          ? {
              id: String(user._id),
              name: user.name,
              email: user.email,
              role: user.role,
              onboardingCompleted: user.onboardingCompleted,
            }
          : null,
        business,
        subscription,
        integrations: {
          geminiApiConfigured: Boolean(process.env.GEMINI_API_KEY),
          persistentDatabaseConfigured: Boolean(process.env.MONGODB_URI),
          smtpConfigured: Boolean(process.env.SMTP_HOST),
          socialPublishingConnected: false,
          paymentGatewayConnected: false,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/preferences',
  validateBody(
    z.object({
      preferredLanguage: z.string().trim().min(2).max(60),
      currency: z.string().trim().min(3).max(5).toUpperCase(),
      monthlyBudget: z.coerce.number().min(0),
      maxDiscountPercent: z.coerce.number().min(1).max(90),
    })
  ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user!.businessId) {
        return res.json({ success: true, data: { business: null } });
      }
      const business = await Business.findOneAndUpdate(
        { _id: req.user!.businessId, ownerId: req.user!.id },
        { $set: req.body },
        { returnDocument: 'after' }
      ).lean();

      res.json({ success: true, data: { business } });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
