import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { parse } from 'csv-parse/sync';
import { Customer } from '../models/Customer.ts';
import { authenticate, requireBusiness } from '../middleware/auth.ts';
import { validateBody } from '../middleware/validate.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { recomputeSegmentsForBusiness } from '../services/segmentationService.ts';
import { logActivity } from '../services/activityService.ts';

const router = Router();

const purchaseItemSchema = z.object({
  date: z.string().min(4),
  amount: z.coerce.number().min(0),
  item: z.string().trim().optional().default(''),
  discounted: z.boolean().optional().default(false),
});

const customerSchema = z.object({
  name: z.string().trim().min(2, 'Customer name is required').max(140),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')).default(''),
  phone: z.string().trim().max(40).optional().default(''),
  location: z.string().trim().max(160).optional().default(''),
  ageRange: z.string().trim().max(40).optional().default(''),
  purchaseHistory: z.array(purchaseItemSchema).optional().default([]),
  totalSpending: z.coerce.number().min(0).optional(),
  purchaseCount: z.coerce.number().int().min(0).optional(),
  lastPurchaseDate: z.string().optional().nullable(),
  source: z.string().trim().max(80).default('Walk-in'),
  interests: z.array(z.string().trim()).optional().default([]),
  consentMarketing: z.boolean().default(false),
  consentChannel: z
    .object({
      email: z.boolean().default(false),
      whatsapp: z.boolean().default(false),
      sms: z.boolean().default(false),
    })
    .optional()
    .default({ email: false, whatsapp: false, sms: false }),
});

const csvImportSchema = z.object({
  csvText: z.string().min(5, 'CSV content is required').max(500000),
});

router.use(authenticate, requireBusiness);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = String(req.query.search || '').trim();
    const segmentCode = String(req.query.segmentCode || '').trim();
    const consent = req.query.consent;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));

    const filter: Record<string, unknown> = { businessId: req.user!.businessId };
    if (segmentCode) filter.segmentCode = segmentCode;
    if (consent === 'true') filter.consentMarketing = true;
    if (consent === 'false') filter.consentMarketing = false;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
        { phone: { $regex: escaped, $options: 'i' } },
        { location: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Customer.find(filter)
        .sort({ totalSpending: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Customer.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const segmentCode = String(req.query.segmentCode || '').trim();
    const consentOnly = req.query.consentOnly === 'true';

    const filter: Record<string, unknown> = { businessId: req.user!.businessId };
    if (segmentCode) filter.segmentCode = segmentCode;
    if (consentOnly) filter.consentMarketing = true;

    const customers = await Customer.find(filter).sort({ createdAt: -1 }).lean();

    const escapeCsv = (val: unknown) => {
      let s = String(val ?? '');
      // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
      if (/^[=+\-@\t\r]/.test(s)) {
        s = `'${s}`;
      }
      if (/[",\n\r]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const headers = [
      'Name',
      'Email',
      'Phone',
      'Location',
      'Segment',
      'PurchaseCount',
      'TotalSpending',
      'LastPurchaseDate',
      'Source',
      'ConsentMarketing',
      'Interests',
    ];

    const rows = customers.map((c) =>
      [
        c.name,
        c.email,
        c.phone,
        c.location,
        c.segmentCode,
        c.purchaseCount,
        c.totalSpending,
        c.lastPurchaseDate ? new Date(c.lastPurchaseDate).toISOString().slice(0, 10) : '',
        c.source,
        c.consentMarketing ? 'Yes' : 'No',
        (c.interests || []).join('; '),
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="marketmate-customers.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  validateBody(customerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const history = (req.body.purchaseHistory || []).map(
        (h: { date: string; amount: number; item?: string; discounted?: boolean }) => ({
          date: new Date(h.date),
          amount: h.amount,
          item: h.item || '',
          discounted: Boolean(h.discounted),
        })
      );

      const computedTotal =
        history.length > 0
          ? history.reduce((sum: number, h: { amount: number }) => sum + h.amount, 0)
          : req.body.totalSpending ?? 0;
      const computedCount =
        history.length > 0 ? history.length : req.body.purchaseCount ?? 0;
      const computedLastDate =
        history.length > 0
          ? new Date(Math.max(...history.map((h: { date: Date }) => h.date.getTime())))
          : req.body.lastPurchaseDate
            ? new Date(req.body.lastPurchaseDate)
            : null;

      const customer = await Customer.create({
        businessId: req.user!.businessId,
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        location: req.body.location,
        ageRange: req.body.ageRange,
        purchaseHistory: history,
        totalSpending: Number(computedTotal.toFixed(2)),
        purchaseCount: computedCount,
        lastPurchaseDate: computedLastDate,
        source: req.body.source,
        interests: req.body.interests,
        consentMarketing: req.body.consentMarketing,
        consentChannel: req.body.consentChannel,
      });

      await recomputeSegmentsForBusiness(req.user!.businessId!);
      const refreshed = await Customer.findById(customer._id).lean();

      await logActivity({
        businessId: req.user!.businessId,
        userId: req.user!.id,
        action: 'customer_created',
        entityType: 'Customer',
        entityId: String(customer._id),
        details: `Added customer "${customer.name}"`,
      });

      res.status(201).json({ success: true, data: { customer: refreshed } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/import-csv',
  validateBody(csvImportSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const records = parse(req.body.csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }) as Array<Record<string, string>>;

      if (!records.length) {
        throw new AppError('CSV file contains no data rows.', 400, 'EMPTY_CSV');
      }
      if (records.length > 500) {
        throw new AppError('Maximum 500 customer rows per CSV import.', 400, 'CSV_TOO_LARGE');
      }

      const rowSchema = z.object({
        name: z.string().trim().min(2),
        email: z.string().trim().email().optional().or(z.literal('')).default(''),
        phone: z.string().trim().optional().default(''),
        location: z.string().trim().optional().default(''),
        ageRange: z.string().trim().optional().default(''),
        totalSpending: z.coerce.number().min(0).default(0),
        purchaseCount: z.coerce.number().int().min(0).default(0),
        lastPurchaseDate: z.string().optional().default(''),
        source: z.string().trim().optional().default('CSV Import'),
        interests: z.string().optional().default(''),
        consentMarketing: z.string().optional().default('false'),
      });

      const docsToInsert = [];
      const errors: Array<{ row: number; message: string }> = [];

      for (let i = 0; i < records.length; i++) {
        const raw = records[i];
        const normalized = {
          name: raw.name || raw.Name || '',
          email: raw.email || raw.Email || '',
          phone: raw.phone || raw.Phone || '',
          location: raw.location || raw.Location || '',
          ageRange: raw.ageRange || raw.age_range || raw.AgeRange || '',
          totalSpending: raw.totalSpending ?? raw.total_spending ?? raw.TotalSpending ?? 0,
          purchaseCount: raw.purchaseCount ?? raw.purchase_count ?? raw.PurchaseCount ?? 0,
          lastPurchaseDate:
            raw.lastPurchaseDate || raw.last_purchase_date || raw.LastPurchaseDate || '',
          source: raw.source || raw.Source || 'CSV Import',
          interests: raw.interests || raw.Interests || '',
          consentMarketing:
            raw.consentMarketing || raw.consent_marketing || raw.Consent || 'false',
        };

        const parsed = rowSchema.safeParse(normalized);
        if (!parsed.success) {
          errors.push({
            row: i + 2,
            message: parsed.error.issues.map((iss) => `${iss.path.join('.')}: ${iss.message}`).join('; '),
          });
          continue;
        }

        const d = parsed.data;
        const consent = ['true', 'yes', '1', 'y'].includes(d.consentMarketing.toLowerCase());
        const lastDate =
          d.lastPurchaseDate && !Number.isNaN(Date.parse(d.lastPurchaseDate))
            ? new Date(d.lastPurchaseDate)
            : null;

        docsToInsert.push({
          businessId: req.user!.businessId,
          name: d.name,
          email: d.email,
          phone: d.phone,
          location: d.location,
          ageRange: d.ageRange,
          totalSpending: d.totalSpending,
          purchaseCount: d.purchaseCount,
          lastPurchaseDate: lastDate,
          source: d.source,
          interests: d.interests
            ? d.interests.split(/[;|]/).map((s) => s.trim()).filter(Boolean)
            : [],
          consentMarketing: consent,
          consentChannel: {
            email: consent && Boolean(d.email),
            whatsapp: consent && Boolean(d.phone),
            sms: false,
          },
        });
      }

      const importedCount = docsToInsert.length;
      if (importedCount > 0) {
        await Customer.insertMany(docsToInsert, { ordered: false });
        await recomputeSegmentsForBusiness(req.user!.businessId!);
        await logActivity({
          businessId: req.user!.businessId,
          userId: req.user!.id,
          action: 'customers_imported',
          entityType: 'Customer',
          details: `Imported ${importedCount} customer(s) via CSV (${errors.length} skipped)`,
        });
      }

      res.status(201).json({
        success: true,
        data: {
          importedCount,
          skippedCount: errors.length,
          errors: errors.slice(0, 20),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  validateBody(customerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await Customer.findOne({
        _id: req.params.id,
        businessId: req.user!.businessId,
      });
      if (!existing) throw new AppError('Customer not found.', 404, 'NOT_FOUND');

      existing.name = req.body.name;
      existing.email = req.body.email;
      existing.phone = req.body.phone;
      existing.location = req.body.location;
      existing.ageRange = req.body.ageRange;
      existing.source = req.body.source;
      existing.interests = req.body.interests;
      existing.consentMarketing = req.body.consentMarketing;
      existing.consentChannel = req.body.consentChannel;

      if (req.body.purchaseHistory && req.body.purchaseHistory.length > 0) {
        existing.purchaseHistory = req.body.purchaseHistory.map(
          (h: { date: string; amount: number; item?: string; discounted?: boolean }) => ({
            date: new Date(h.date),
            amount: h.amount,
            item: h.item || '',
            discounted: Boolean(h.discounted),
          })
        );
        existing.totalSpending = existing.purchaseHistory.reduce(
          (s: number, h: { amount: number }) => s + h.amount,
          0
        );
        existing.purchaseCount = existing.purchaseHistory.length;
        existing.lastPurchaseDate = new Date(
          Math.max(
            ...existing.purchaseHistory.map((h: { date: Date }) => new Date(h.date).getTime())
          )
        );
      } else {
        if (req.body.totalSpending != null) existing.totalSpending = req.body.totalSpending;
        if (req.body.purchaseCount != null) existing.purchaseCount = req.body.purchaseCount;
        if (req.body.lastPurchaseDate !== undefined) {
          existing.lastPurchaseDate = req.body.lastPurchaseDate
            ? new Date(req.body.lastPurchaseDate)
            : null;
        }
      }

      await existing.save();
      await recomputeSegmentsForBusiness(req.user!.businessId!);
      const refreshed = await Customer.findById(existing._id).lean();

      res.json({ success: true, data: { customer: refreshed } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await Customer.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user!.businessId,
    }).lean();
    if (!deleted) throw new AppError('Customer not found.', 404, 'NOT_FOUND');

    await recomputeSegmentsForBusiness(req.user!.businessId!);
    await logActivity({
      businessId: req.user!.businessId,
      userId: req.user!.id,
      action: 'customer_deleted',
      entityType: 'Customer',
      entityId: String(deleted._id),
      details: `Permanently deleted customer record "${deleted.name}"`,
    });

    res.json({ success: true, data: { message: 'Customer record permanently deleted.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
