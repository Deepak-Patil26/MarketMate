import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Business, BUSINESS_CATEGORIES, BUSINESS_SIZES } from '../models/Business.ts';
import { User } from '../models/User.ts';
import { Subscription } from '../models/Subscription.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { imageUpload } from '../middleware/upload.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { logActivity } from '../services/activityService.ts';

const router = Router();

const businessSchema = z.object({
  name: z.string().trim().min(2, 'Business name is required').max(140),
  category: z.enum(BUSINESS_CATEGORIES),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  location: z.string().trim().min(2, 'Location is required').max(200),
  contactNumber: z.string().trim().min(5, 'Contact number is required').max(40),
  email: z.string().trim().email('Valid business email is required'),
  website: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => !val || /^https?:\/\//i.test(val),
      'Website URL must start with http:// or https://'
    ),
  socialLinks: z
    .object({
      instagram: z.string().trim().max(300).optional().default(''),
      facebook: z.string().trim().max(300).optional().default(''),
      whatsapp: z.string().trim().max(300).optional().default(''),
      linkedin: z.string().trim().max(300).optional().default(''),
      x: z.string().trim().max(300).optional().default(''),
      googleBusiness: z.string().trim().max(300).optional().default(''),
    })
    .refine(
      (links) =>
        Object.values(links).every(
          (val) => !val || !/^(javascript|data|vbscript):/i.test(val.trim())
        ),
      'Social links cannot use unsafe URL schemes'
    )
    .optional()
    .default({
      instagram: '',
      facebook: '',
      whatsapp: '',
      linkedin: '',
      x: '',
      googleBusiness: '',
    }),
  targetAudience: z.string().trim().min(3, 'Target audience is required').max(500),
  businessSize: z.enum(BUSINESS_SIZES).default('Solo'),
  monthlyBudget: z.coerce.number().min(0, 'Budget cannot be negative').default(0),
  preferredLanguage: z.string().trim().min(2).max(60).default('English'),
  currency: z.string().trim().min(3).max(5).toUpperCase().default('USD'),
  operatingHours: z.string().trim().max(160).default('Mon-Sat 9:00 AM - 6:00 PM'),
  maxDiscountPercent: z.coerce.number().min(1).max(90).default(40),
});

router.use(authenticate);

// Get current user's business profile
router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user!.businessId) {
      return res.json({ success: true, data: { business: null, subscription: null } });
    }
    const [business, subscription] = await Promise.all([
      Business.findOne({ _id: req.user!.businessId, ownerId: req.user!.id }).lean(),
      Subscription.findOne({ businessId: req.user!.businessId }).lean(),
    ]);
    res.json({ success: true, data: { business, subscription } });
  } catch (err) {
    next(err);
  }
});

// Create business profile (and complete onboarding)
router.post(
  '/',
  validateBody(businessSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.user!.businessId) {
        throw new AppError(
          'A business profile already exists for this account. Use update instead.',
          409,
          'BUSINESS_EXISTS'
        );
      }

      const business = await Business.create({
        ...req.body,
        ownerId: req.user!.id,
      });

      await User.updateOne(
        { _id: req.user!.id },
        { $set: { businessId: business._id, onboardingCompleted: true } }
      );

      const subscription = await Subscription.create({
        businessId: business._id,
        planTier: 'free',
        monthlyAiLimit: 25,
        aiGenerationsUsed: 0,
        status: 'demo_active',
        billingMode: 'demo_no_payment_gateway',
      });

      await logActivity({
        businessId: String(business._id),
        userId: req.user!.id,
        action: 'business_created',
        entityType: 'Business',
        entityId: String(business._id),
        details: `Created business profile "${business.name}"`,
      });

      res.status(201).json({
        success: true,
        data: { business, subscription },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Update business profile
router.put(
  '/me',
  requireBusiness,
  validateBody(businessSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const business = await Business.findOneAndUpdate(
        { _id: req.user!.businessId, ownerId: req.user!.id },
        { $set: req.body },
        { returnDocument: 'after' }
      ).lean();

      if (!business) {
        throw new AppError('Business profile not found.', 404, 'NOT_FOUND');
      }

      await logActivity({
        businessId: String(business._id),
        userId: req.user!.id,
        action: 'business_updated',
        entityType: 'Business',
        entityId: String(business._id),
        details: `Updated business profile "${business.name}"`,
      });

      res.json({ success: true, data: { business } });
    } catch (err) {
      next(err);
    }
  }
);

// Upload business logo
router.post(
  '/me/logo',
  requireBusiness,
  imageUpload.single('logo'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new AppError('Please select a logo image file to upload.', 400, 'FILE_REQUIRED');
      }
      const logoUrl = `/uploads/${req.file.filename}`;
      const business = await Business.findOneAndUpdate(
        { _id: req.user!.businessId, ownerId: req.user!.id },
        { $set: { logoUrl } },
        { returnDocument: 'after' }
      ).lean();

      res.json({ success: true, data: { logoUrl, business } });
    } catch (err) {
      next(err);
    }
  }
);

// Demo subscription plan preview toggle (explicitly marked demo / no payment gateway)
router.patch(
  '/me/subscription-demo',
  requireBusiness,
  validateBody(
    z.object({
      planTier: z.enum(['free', 'starter', 'professional']),
    })
  ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const limits: Record<string, number> = {
        free: 25,
        starter: 150,
        professional: 600,
      };
      const subscription = await Subscription.findOneAndUpdate(
        { businessId: req.user!.businessId },
        {
          $set: {
            planTier: req.body.planTier,
            monthlyAiLimit: limits[req.body.planTier],
            status: 'demo_active',
            billingMode: 'demo_no_payment_gateway',
          },
        },
        { returnDocument: 'after', upsert: true }
      ).lean();

      res.json({
        success: true,
        data: {
          subscription,
          notice:
            'Subscription management is operating in demo mode (no payment gateway configured).',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
