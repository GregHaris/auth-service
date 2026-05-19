import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env';
import { logger } from './utils/logger';
import { generalLimiter } from './config/rateLimit'; 
import { prisma } from './config/db';
import { redis } from './config/redis';

import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import healthRoutes from './routes/health.routes';
import oauthRoutes from './routes/oauth.routes';

const app = express();

// ── Security & Parsing ──────────────────────────────
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));

// Rate limiting — apply BEFORE routes
// generalLimiter protects everything
app.use(generalLimiter);

app.use(
  morgan('dev', {
    stream: {
      write: (message: string) => logger.http(message.trim()),
    },
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Routes ───────────────────────────────────────────
app.use('/health', healthRoutes);
app.use('/auth', authRoutes);
app.use('/auth', oauthRoutes);

app.use((_req, res) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
});

app.use(errorHandler);

async function start() {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    await redis.connect();
    logger.info('Redis connected');

    app.listen(env.PORT, () => {
      logger.info(`Server running → http://localhost:${env.PORT}`);
      logger.info(`Health check  → http://localhost:${env.PORT}/health`);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err });
    process.exit(1);
  }
}

start();
