import { Router } from 'express';
import { getDatabaseStatus, isExternalDatabaseConfigured } from '../config/db.ts';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      service: 'MarketMate AI API',
      database: getDatabaseStatus(),
      databaseMode: isExternalDatabaseConfigured()
        ? 'persistent_external_mongodb'
        : 'embedded_container_mongodb',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
