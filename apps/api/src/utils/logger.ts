import winston from 'winston';

import { developmentFormat, productionFormat } from './logger.config';

let currentLevel = 'debug';
let currentFormat = developmentFormat;
let currentTransports: winston.transport[] = [new winston.transports.Console()];

export const logger = winston.createLogger({
  level: currentLevel,
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
  },
  format: currentFormat,
  transports: currentTransports,
});

// Function to reconfigure logger after env is loaded
export function configureLogger(env: { NODE_ENV?: string }) {
  const isProduction = env.NODE_ENV === 'production';

  logger.level = isProduction ? 'warn' : 'debug';

  if (isProduction) {
    logger.configure({
      level: 'warn',
      levels: {
        error: 0,
        warn: 1,
        info: 2,
        http: 3,
        debug: 4,
      },
      format: productionFormat,
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
        }),
        new winston.transports.File({
          filename: 'logs/combined.log',
        }),
      ],
    });
  }
}
