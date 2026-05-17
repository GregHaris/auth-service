import { Router } from 'express';
import { authenticate } from '@/middleware/authenticate';
import {
  deleteAccount,
  forgotPasswordHandler,
  login,
  logout,
  logoutAll,
  refresh,
  register,
  resendOtpHandler,
  resetPasswordHandler,
  verifyEmailHandler,
  getMe,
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

// ── Public routes ────────────────────────────────────
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/resend-otp', validate(resendOtpSchema), resendOtpHandler);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPasswordHandler);
router.post('/reset-password', validate(resetPasswordSchema), resetPasswordHandler);

// ── Protected routes ─────────────────────────────────
router.post('/logout', authenticate, logout);
router.post('/logout-all', authenticate, logoutAll);
router.post('/verify-email', authenticate, validate(verifyEmailSchema), verifyEmailHandler);

// /me routes — all require authentication
router.get('/me', authenticate, getMe);
router.delete('/me', authenticate, validate(deleteAccountSchema), deleteAccount);

export default router;
