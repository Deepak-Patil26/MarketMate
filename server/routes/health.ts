import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.ts';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      service: 'MarketMate AI API',
      database: getDatabaseStatus(),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
