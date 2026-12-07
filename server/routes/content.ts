import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Business } from '../models/Business.ts';
import { Product } from '../models/Product.ts';
import { GeneratedContent } from '../models/GeneratedContent.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { aiRateLimiter } from '../middleware/rateLimit.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { getAIProvider } from '../services/aiProvider.ts';
import { logActivity } from '../services/activityService.ts';
import { assertWithinAiQuota, recordAiQuotaUsage } from '../services/quotaService.ts';

const router = Router();

const generateContentSchema = z.object({
  productId: z.string().optional().nullable(),
  targetAudience: z.string().trim().min(2).max(500).optional(),
  objective: z.string().trim().min(2).max(200),
  platform: z.enum([
    'Instagram',
    'Facebook',
    'WhatsApp',
    'LinkedIn',
    'X',
    'Google Business Profile',
  ]),
  contentType: z.enum([
    'Social media captions',
    'Promotional advertisements',
    'Product descriptions',
    'Festival promotions',
    'WhatsApp promotional messages',
    'Hashtag suggestions',
    'Call-to-action messages',
    'Short marketing slogans',
    'Content calendar ideas',
  ]),
  tone: z.enum(['Professional', 'Friendly', 'Creative', 'Funny', 'Premium', 'Persuasive']),
  language: z.string().trim().min(2).max(60).default('English'),
  promotionalOffer: z.string().trim().max(300).optional().default(''),
  additionalInstructions: z.string().trim().max(600).optional().default(''),
});

const updateContentSchema = z.object({
  editedText: z.string().trim().max(5000).optional(),
  isSaved: z.boolean().optional(),
  variations: z
    .array(
      z.object({
        title: z.string().min(1),
        body: z.string().min(1),
        hashtags: z.array(z.string()),
        cta: z.string(),
      })
    )
    .optional(),
});

router.use(authenticate, requireBusiness);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const savedOnly = req.query.saved === 'true';
    const platform = String(req.query.platform || '').trim();
    const contentType = String(req.query.contentType || '').trim();
    const search = String(req.query.search || '').trim();

    const filter: Record<string, unknown> = { businessId: req.user!.businessId };
    if (savedOnly) filter.isSaved = true;
    if (platform) filter.platform = platform;
    if (contentType) filter.contentType = contentType;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { objective: { $regex: escaped, $options: 'i' } },
        { 'variations.body': { $regex: escaped, $options: 'i' } },
        { editedText: { $regex: escaped, $options: 'i' } },
      ];
    }

    const items = await GeneratedContent.find(filter)
      .populate('productId', 'name price category')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/generate',
  aiRateLimiter,
  validateBody(generateContentSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const business = await Business.findById(req.user!.businessId).lean();
      if (!business) throw new AppError('Business profile not found.', 404, 'NOT_FOUND');

      let product = null;
      if (req.body.productId) {
        product = await Product.findOne({
          _id: req.body.productId,
          businessId: req.user!.businessId,
          isDeleted: false,
        }).lean();
        if (!product) throw new AppError('Selected product was not found.', 404, 'PRODUCT_NOT_FOUND');
      }

      await assertWithinAiQuota(req.user!.businessId!);

      const aiResult = await getAIProvider().generateMarketingContent({
        businessName: business.name,
        businessCategory: business.category,
        businessDescription: business.description,
        productName: product?.name,
        productDescription: product?.description,
        targetAudience: req.body.targetAudience || product?.targetCustomer || business.targetAudience,
        objective: req.body.objective,
        platform: req.body.platform,
        contentType: req.body.contentType,
        tone: req.body.tone,
        language: req.body.language || business.preferredLanguage || 'English',
        promotionalOffer: req.body.promotionalOffer,
        additionalInstructions: req.body.additionalInstructions,
      });

      const content = await GeneratedContent.create({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        productId: product?._id || null,
        platform: req.body.platform,
        contentType: req.body.contentType,
        tone: req.body.tone,
        language: req.body.language,
        objective: req.body.objective,
        promotionalOffer: req.body.promotionalOffer,
        additionalInstructions: req.body.additionalInstructions,
        variations: aiResult.variations,
        isSaved: false,
        isFallback: false,
        modelUsed: aiResult.modelUsed,
      });

      await recordAiQuotaUsage(req.user!.businessId!);

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'ai_content_generated',
        entityType: 'GeneratedContent',
        entityId: String(content._id),
        details: `Generated ${req.body.contentType} for ${req.body.platform} (${req.body.language})`,
      });

      res.status(201).json({ success: true, data: { content } });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  validateBody(updateContentSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const content = await GeneratedContent.findOneAndUpdate(
        { _id: req.params.id, businessId: req.user!.businessId },
        { $set: req.body },
        { returnDocument: 'after' }
      ).lean();

      if (!content) throw new AppError('Content item not found.', 404, 'NOT_FOUND');

      if (req.body.isSaved === true) {
        await logActivity({
          businessId: req.user!.businessId,
          userId: req.user!.id,
          action: 'content_saved',
          entityType: 'GeneratedContent',
          entityId: String(content._id),
          details: `Saved ${content.contentType} (${content.platform}) to library`,
        });
      }

      res.json({ success: true, data: { content } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await GeneratedContent.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user!.businessId,
    }).lean();
    if (!deleted) throw new AppError('Content item not found.', 404, 'NOT_FOUND');

    res.json({ success: true, data: { message: 'Content removed.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
