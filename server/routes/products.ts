import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Product } from '../models/Product.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { imageUpload } from '../middleware/upload.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { logActivity } from '../services/activityService.ts';

const router = Router();

const productSchema = z
  .object({
    name: z.string().trim().min(2, 'Product name is required').max(140),
    description: z.string().trim().min(5, 'Description is required').max(2000),
    category: z.string().trim().min(2, 'Category is required').max(80),
    price: z.coerce.number().positive('Price must be greater than 0'),
    originalPrice: z.coerce
      .number()
      .positive('Original price must be greater than 0')
      .nullable()
      .optional(),
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .optional()
      .default('')
      .refine(
        (val) => !val || val.startsWith('/uploads/') || /^https?:\/\//i.test(val),
        'Image URL must be an uploaded path or start with http:// or https://'
      ),
    targetCustomer: z.string().trim().max(300).optional().default(''),
    features: z.array(z.string().trim()).optional().default([]),
    availability: z
      .enum(['in_stock', 'limited', 'out_of_stock', 'service_available'])
      .default('in_stock'),
    profitMargin: z.coerce
      .number()
      .min(0, 'Profit margin cannot be negative')
      .max(100, 'Profit margin cannot exceed 100%')
      .nullable()
      .optional(),
  })
  .refine(
    (data) => data.originalPrice == null || data.originalPrice >= data.price,
    {
      message: 'Original price must be greater than or equal to the current selling price.',
      path: ['originalPrice'],
    }
  );

router.use(authenticate, requireBusiness);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const availability = String(req.query.availability || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const filter: Record<string, unknown> = {
      businessId: req.user!.businessId,
      isDeleted: false,
    };

    if (category) filter.category = category;
    if (availability) filter.availability = availability;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { category: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [items, total, categories] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
      Product.distinct('category', { businessId: req.user!.businessId, isDeleted: false }),
    ]);

    res.json({
      success: true,
      data: {
        items,
        categories,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  validateBody(productSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await Product.create({
        ...req.body,
        businessId: req.user!.businessId,
      });

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'product_created',
        entityType: 'Product',
        entityId: String(product._id),
        details: `Added product/service "${product.name}"`,
      });

      res.status(201).json({ success: true, data: { product } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/upload-image',
  imageUpload.single('image'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new AppError('Image file is required.', 400, 'FILE_REQUIRED');
      }
      res.status(201).json({
        success: true,
        data: { imageUrl: `/uploads/${req.file.filename}` },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  validateBody(productSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await Product.findOneAndUpdate(
        { _id: req.params.id, businessId: req.user!.businessId, isDeleted: false },
        { $set: req.body },
        { returnDocument: 'after' }
      ).lean();

      if (!product) {
        throw new AppError('Product not found.', 404, 'NOT_FOUND');
      }

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'product_updated',
        entityType: 'Product',
        entityId: String(product._id),
        details: `Updated product/service "${product.name}"`,
      });

      res.json({ success: true, data: { product } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, businessId: req.user!.businessId, isDeleted: false },
      { $set: { isDeleted: true } },
      { returnDocument: 'after' }
    ).lean();

    if (!product) {
      throw new AppError('Product not found.', 404, 'NOT_FOUND');
    }

    await logActivity({
      businessId: req.user!.businessId,
      userId: req.user!.id,
      action: 'product_deleted',
      entityType: 'Product',
      entityId: String(product._id),
      details: `Removed product/service "${product.name}"`,
    });

    res.json({ success: true, data: { message: 'Product deleted successfully.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
