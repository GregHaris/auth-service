import { configureLogger, logger } from '@/utils/logger';
import { z } from 'zod';

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),

  // Database
  DATABASE_URL: z.url(),

  // Redis
  REDIS_URL: z.url(),

  // JWT
  ACCESS_TOKEN_SECRET: z.string().min(32),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),

  // // Google OAuth
  // GOOGLE_CLIENT_ID: z.string(),
  // GOOGLE_CLIENT_SECRET: z.string(),
  // GOOGLE_CALLBACK_URL: z.url(),

  // // Resend
  // RESEND_API_KEY: z.string(),
  // EMAIL_FROM: z.email(),

  // Frontend
  CLIENT_URL: z.url(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  logger.error('❌ Invalid environment variables:');
  logger.error(
    parsed.error.issues.map((err) => `${err.path.join('.')}: ${err.message}`).join('\n'),
  );
  process.exit(1);
}

export const env = parsed.data;

configureLogger(env);
