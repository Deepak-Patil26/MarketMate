import { Router, Request, Response, NextFunction } from 'express';
import { CustomerSegment } from '../models/CustomerSegment.ts';
import { Customer } from '../models/Customer.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { recomputeSegmentsForBusiness } from '../services/segmentationService.ts';

const router = Router();

router.use(authenticate, requireBusiness);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    let segments = await CustomerSegment.find({ businessId: req.user!.businessId })
      .sort({ customerCount: -1, name: 1 })
      .lean();

    if (segments.length === 0) {
      segments = await recomputeSegmentsForBusiness(req.user!.businessId!);
    }

    const totalCustomers = await Customer.countDocuments({ businessId: req.user!.businessId });
    const consentedCount = await Customer.countDocuments({
      businessId: req.user!.businessId,
      consentMarketing: true,
    });

    res.json({
      success: true,
      data: {
        segments,
        totalCustomers,
        consentedCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/recompute', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const segments = await recomputeSegmentsForBusiness(req.user!.businessId!);
    res.json({ success: true, data: { segments } });
  } catch (err) {
    next(err);
  }
});

export default router;
