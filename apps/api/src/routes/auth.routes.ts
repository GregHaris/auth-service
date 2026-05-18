import { Router } from 'express';

import { authLimiter } from '@/config/rateLimit';
import { authenticate } from '@/middleware/authenticate';
import {
  deleteAccount,
  forgotPasswordHandler,
  getMe,
  login,
  logout,
  logoutAll,
  refresh,
  register,
  resendOtpHandler,
  resetPasswordHandler,
  verifyEmailHandler,
} from '@/controllers/auth.controller';
import {
  deleteAccountSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@/utils/validator';
import { validate } from '@/middleware/validate';

const router = Router();

// ── Public routes (strict rate limiting) ────────────
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', authLimiter, refresh);
router.post('/resend-otp', authLimiter, validate(resendOtpSchema), resendOtpHandler);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPasswordHandler);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPasswordHandler);

// ── Protected routes ─────────────────────────────────
router.post('/logout', authenticate, logout);
router.post('/logout-all', authenticate, logoutAll);
router.post(
  '/verify-email',
  authenticate,
  authLimiter,
  validate(verifyEmailSchema),
  verifyEmailHandler,
);

// /me routes
router.get('/me', authenticate, getMe);
router.delete('/me', authenticate, validate(deleteAccountSchema), deleteAccount);

export default router;
