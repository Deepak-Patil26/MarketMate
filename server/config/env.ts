import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeAccessSecret = crypto.randomBytes(32).toString('hex');
const runtimeRefreshSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  mongodbUri: process.env.MONGODB_URI || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || runtimeAccessSecret,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || runtimeRefreshSecret,
  accessTokenTtl: '15m',
  refreshTokenTtlDays: 7,
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPasscode: process.env.ADMIN_PASSCODE || '',
};
