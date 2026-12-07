import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Business } from '../models/Business.ts';
import { Product } from '../models/Product.ts';
import { Offer } from '../models/Offer.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { aiRateLimiter } from '../middleware/rateLimit.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { getAIProvider } from '../services/aiProvider.ts';
import { validateOfferCalculation } from '../services/offerService.ts';
import { logActivity } from '../services/activityService.ts';
import { assertWithinAiQuota, recordAiQuotaUsage } from '../services/quotaService.ts';

const router = Router();

const generateOffersSchema = z.object({
  productId: z.string().min(1, 'Select a product or service'),
  targetSegment: z.string().trim().min(2),
  objective: z.string().trim().min(2),
  budget: z.coerce.number().min(0).default(0),
});

const createManualOfferSchema = z.object({
  productId: z.string().min(1),
  title: z.string().trim().min(2).max(160),
  offerType: z.enum([
    'percentage_discount',
    'fixed_discount',
    'bogo',
    'bundle',
    'limited_time',
    'festival',
    'loyalty_reward',
    'first_purchase',
    'repeat_purchase',
  ]),
  description: z.string().trim().min(5).max(1000),
  targetSegment: z.string().trim().min(2),
  discountType: z.enum(['percentage', 'fixed', 'bundle_perk']),
  discountValue: z.coerce.number().min(0),
  objective: z.string().trim().min(2),
  reason: z.string().trim().min(3),
  estimatedImpact: z.string().trim().optional().default('Manual offer — impact not yet tracked.'),
});

router.use(authenticate, requireBusiness);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await Offer.find({ businessId: req.user!.businessId })
      .populate('productId', 'name price originalPrice profitMargin category')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/generate',
  aiRateLimiter,
  validateBody(generateOffersSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const [business, product] = await Promise.all([
        Business.findById(req.user!.businessId).lean(),
        Product.findOne({
          _id: req.body.productId,
          businessId: req.user!.businessId,
          isDeleted: false,
        }).lean(),
      ]);

      if (!business) throw new AppError('Business not found.', 404, 'NOT_FOUND');
      if (!product) throw new AppError('Selected product not found.', 404, 'PRODUCT_NOT_FOUND');

      await assertWithinAiQuota(req.user!.businessId!);

      const aiResult = await getAIProvider().generateOfferRecommendations({
        businessName: business.name,
        businessCategory: business.category,
        currency: business.currency,
        productName: product.name,
        productPrice: product.price,
        originalPrice: product.originalPrice,
        profitMarginPercent: product.profitMargin,
        maxDiscountPercent: business.maxDiscountPercent || 40,
        targetSegment: req.body.targetSegment,
        objective: req.body.objective,
        budget: req.body.budget,
      });

      const createdOffers = [];
      const rejectedReasons: string[] = [];

      for (const candidate of aiResult.offers) {
        try {
          const calc = validateOfferCalculation({
            basePrice: product.price,
            discountType: candidate.discountType,
            discountValue: candidate.discountValue,
            maxDiscountPercent: business.maxDiscountPercent || 40,
            profitMarginPercent: product.profitMargin,
          });

          const saved = await Offer.create({
            businessId: req.user!.businessId,
            productId: product._id,
            title: candidate.title,
            offerType: candidate.offerType,
            description: candidate.description,
            targetSegment: req.body.targetSegment,
            discountType: candidate.discountType,
            discountValue: candidate.discountValue,
            suggestedDiscountLabel: candidate.suggestedDiscountLabel,
            basePrice: product.price,
            discountedPrice: calc.discountedPrice,
            profitMarginPercent: product.profitMargin ?? null,
            remainingMarginPercent: calc.remainingMarginPercent,
            objective: req.body.objective,
            reason: candidate.reason,
            estimatedImpact: candidate.estimatedImpact,
            isEstimate: true,
            isFallback: false,
            status: 'draft',
          });
          createdOffers.push(saved);
        } catch (ruleErr) {
          rejectedReasons.push(`${candidate.title}: ${(ruleErr as Error).message}`);
        }
      }

      if (createdOffers.length === 0) {
        throw new AppError(
          `All AI offer suggestions exceeded your margin or discount guardrails (${rejectedReasons.join(' | ')}). Adjust max discount or profit margin and retry.`,
          422,
          'OFFER_GUARDRAIL_BLOCKED'
        );
      }

      await recordAiQuotaUsage(req.user!.businessId!);

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'ai_offers_generated',
        entityType: 'Offer',
        details: `Generated ${createdOffers.length} margin-validated offer(s) for "${product.name}"`,
      });

      res.status(201).json({
        success: true,
        data: {
          offers: createdOffers,
          filteredByGuardrails: rejectedReasons,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  validateBody(createManualOfferSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const [business, product] = await Promise.all([
        Business.findById(req.user!.businessId).lean(),
        Product.findOne({
          _id: req.body.productId,
          businessId: req.user!.businessId,
          isDeleted: false,
        }).lean(),
      ]);

      if (!business) throw new AppError('Business not found.', 404, 'NOT_FOUND');
      if (!product) throw new AppError('Selected product not found.', 404, 'PRODUCT_NOT_FOUND');

      const calc = validateOfferCalculation({
        basePrice: product.price,
        discountType: req.body.discountType,
        discountValue: req.body.discountValue,
        maxDiscountPercent: business.maxDiscountPercent || 40,
        profitMarginPercent: product.profitMargin,
      });

      const label =
        req.body.discountType === 'percentage'
          ? `${req.body.discountValue}% off`
          : req.body.discountType === 'fixed'
            ? `${business.currency} ${req.body.discountValue} off`
            : `${req.body.discountValue > 0 ? `${req.body.discountValue}% off ` : ''}Bundle perk`;

      const offer = await Offer.create({
        businessId: req.user!.businessId,
        productId: product._id,
        title: req.body.title,
        offerType: req.body.offerType,
        description: req.body.description,
        targetSegment: req.body.targetSegment,
        discountType: req.body.discountType,
        discountValue: req.body.discountValue,
        suggestedDiscountLabel: label,
        basePrice: product.price,
        discountedPrice: calc.discountedPrice,
        profitMarginPercent: product.profitMargin ?? null,
        remainingMarginPercent: calc.remainingMarginPercent,
        objective: req.body.objective,
        reason: req.body.reason,
        estimatedImpact: req.body.estimatedImpact,
        isEstimate: true,
        isFallback: false,
        status: 'draft',
      });

      res.status(201).json({ success: true, data: { offer } });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/status',
  validateBody(z.object({ status: z.enum(['draft', 'active', 'archived']) })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const offer = await Offer.findOneAndUpdate(
        { _id: req.params.id, businessId: req.user!.businessId },
        { $set: { status: req.body.status } },
        { returnDocument: 'after' }
      ).lean();
      if (!offer) throw new AppError('Offer not found.', 404, 'NOT_FOUND');
      res.json({ success: true, data: { offer } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Offer.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user!.businessId,
    }).lean();
    if (!deleted) throw new AppError('Offer not found.', 404, 'NOT_FOUND');
    res.json({ success: true, data: { message: 'Offer deleted.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
