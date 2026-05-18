import { Router } from 'express';

import { authenticate } from '@/middleware/authenticate';
import { authLimiter } from '@/config/rateLimit';
import {
  changePasswordHandler,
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
  updateMe,
  verifyEmailHandler,
} from '@/controllers/auth.controller';
import {
  changePasswordSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from '@/utils/validator';
import { validate } from '@/middleware/validate';

const router = Router();

// ── Public routes ────────────────────────────────────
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
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  changePasswordHandler,
);

// /me routes
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, validate(updateProfileSchema), updateMe);
router.delete('/me', authenticate, validate(deleteAccountSchema), deleteAccount);

export default router;
