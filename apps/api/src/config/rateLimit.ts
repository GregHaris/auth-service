import rateLimit from 'express-rate-limit';
import { ApiError } from '@/utils/ApiError';

/**
 * General limiter — applies to ALL routes
 * 100 requests per 15 minutes per IP
 *
 * This is a generous limit. Normal users won't hit it.
 * It's here as a safety net against basic DoS attempts.
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100,
  standardHeaders: true, 
  legacyHeaders: false, // Disable X-RateLimit-* headers
  message: {
    status: 'error',
    message: 'Too many requests, please try again later',
  },
});

/**
 * Auth limiter — strict limits on authentication endpoints
 * 5 requests per 15 minutes per IP for sensitive operations
 *
 * Why so strict?
 * - Login: prevents brute force password guessing
 * - Register: prevents spam account creation
 * - Forgot password: prevents email bombing
 * - Verify OTP: prevents OTP brute forcing
 *
 * 5 attempts every 15 minutes = 20 attempts per hour
 * A 6-character OTP has 1,000,000 combinations
 * At 20 attempts/hour, brute force would take ~5.7 years
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res) => {
    throw ApiError.tooManyRequests('Too many attempts. Please try again in 15 minutes.');
  },
});
