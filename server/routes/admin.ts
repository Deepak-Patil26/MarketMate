import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { User } from '../models/User.ts';
import { Business } from '../models/Business.ts';
import { Campaign } from '../models/Campaign.ts';
import { GeneratedContent } from '../models/GeneratedContent.ts';
import { Customer } from '../models/Customer.ts';
import { Offer } from '../models/Offer.ts';
import { AIRecommendation } from '../models/AIRecommendation.ts';
import { ActivityLog } from '../models/ActivityLog.ts';
import { Subscription } from '../models/Subscription.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalBusinesses,
      totalCampaigns,
      activeCampaigns,
      totalCustomers,
      totalContentGenerations,
      totalOffers,
      totalInsights,
      aiUsageAgg,
      recentLogs,
    ] = await Promise.all([
      User.countDocuments({ role: 'owner' }),
      User.countDocuments({ role: 'owner', isActive: true }),
      Business.countDocuments(),
      Campaign.countDocuments(),
      Campaign.countDocuments({ status: 'active' }),
      Customer.countDocuments(),
      GeneratedContent.countDocuments(),
      Offer.countDocuments(),
      AIRecommendation.countDocuments(),
      Subscription.aggregate([
        {
          $group: {
            _id: null,
            totalAiCalls: { $sum: '$aiGenerationsUsed' },
          },
        },
      ]),
      ActivityLog.find().sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          activeUsers,
          totalBusinesses,
          totalCampaigns,
          activeCampaigns,
          totalCustomers,
          totalContentGenerations,
          totalOffers,
          totalInsights,
          totalAiCalls: aiUsageAgg[0]?.totalAiCalls || 0,
        },
        recentLogs,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/businesses', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const businesses = await Business.find()
      .populate('ownerId', 'name email isActive lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const businessIds = businesses.map((b) => b._id);
    const subs =
      businessIds.length > 0
        ? await Subscription.find({ businessId: { $in: businessIds } }).lean()
        : [];
    const subMap = new Map(subs.map((s) => [String(s.businessId), s]));

    const items = businesses.map((b) => ({
      ...b,
      subscription: subMap.get(String(b._id)) || null,
    }));

    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await User.find()
      .select('name email role isActive onboardingCompleted businessId lastLoginAt createdAt')
      .populate('businessId', 'name category')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      data: {
        items: users.map((u) => ({
          id: String(u._id),
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          onboardingCompleted: u.onboardingCompleted,
          business: u.businessId || null,
          lastLoginAt: u.lastLoginAt,
          createdAt: u.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/users/:id/status',
  validateBody(z.object({ isActive: z.boolean() })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.params.id === req.user!.id) {
        throw new AppError('You cannot deactivate your own admin account.', 400, 'SELF_ACTION');
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { $set: { isActive: req.body.isActive } },
        { returnDocument: 'after' }
      ).lean();

      if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

      await ActivityLog.create({
        userId: req.user!.id,
        action: req.body.isActive ? 'admin_activated_user' : 'admin_suspended_user',
        entityType: 'User',
        entityId: String(user._id),
        details: `Admin ${req.body.isActive ? 'activated' : 'suspended'} user ${user.email}`,
      });

      res.json({
        success: true,
        data: {
          user: {
            id: String(user._id),
            email: user.email,
            isActive: user.isActive,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
