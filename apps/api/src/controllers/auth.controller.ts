import { Request, Response } from 'express';

import { ApiError } from '@/utils/ApiError';
import { asyncHandler } from '@/utils/asyncHandler';
import {
  cookieOptions,
  generateTokenPair,
  REFRESH_TOKEN_COOKIE,
  revokeRefreshToken,
  verifyRefreshToken,
} from '@/services/token.service';
import {
  changePassword,
  deleteUserAccount,
  forgotPassword,
  loginUser,
  logoutAllDevices,
  logoutUser,
  registerUser,
  resendVerificationOtp,
  resetPassword,
  updateProfile,
  verifyEmail,
} from '@/services/auth.service';
import { maskEmail } from '@/utils/maskEmail';
import { prisma } from '@/config/db';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, tokens } = await registerUser(req.body);

  res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, cookieOptions);

  res.status(201).json({
    status: 'success',
    message: 'Account created. Please verify your email.',
    data: {
      user,
      accessToken: tokens.accessToken,
    },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, tokens } = await loginUser(req.body);

  res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, cookieOptions);

  res.status(200).json({
    status: 'success',
    message: 'Login successful',
    data: {
      user,
      accessToken: tokens.accessToken,
    },
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const { userId, jti } = (req as any).user;

  await logoutUser(userId, jti);

  res.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });

  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully',
  });
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = (req as any).user;

  await logoutAllDevices(userId);

  res.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });

  res.status(200).json({
    status: 'success',
    message: 'Logged out from all devices',
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies[REFRESH_TOKEN_COOKIE];

  if (!token) {
    throw ApiError.unauthorized('No refresh token provided');
  }

  const payload = await verifyRefreshToken(token);

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  });

  if (!user) {
    throw ApiError.unauthorized('User not found');
  }

  await revokeRefreshToken(payload.userId, payload.jti);

  const tokens = await generateTokenPair({
    userId: user.id,
    email: user.email,
    isVerified: user.isVerified,
  });

  res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, cookieOptions);

  res.status(200).json({
    status: 'success',
    data: {
      accessToken: tokens.accessToken,
    },
  });
});

export const verifyEmailHandler = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = (req as any).user;
  const { otp } = req.body;

  await verifyEmail(userId, otp);

  res.status(200).json({
    status: 'success',
    message: 'Email verified successfully',
  });
});

export const resendOtpHandler = asyncHandler(async (req: Request, res: Response) => {
  const email = req.body.email || (req as any).user?.email;

  if (!email) {
    throw ApiError.badRequest('Email is required');
  }

  await resendVerificationOtp(email);

  res.status(200).json({
    status: 'success',
    message: `A verification code has been sent to ${maskEmail(email)}`,
  });
});

export const forgotPasswordHandler = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  await forgotPassword(email);

  res.status(200).json({
    status: 'success',
    message: `A reset link has been sent to ${maskEmail(email)}`,
  });
});

export const resetPasswordHandler = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body;

  await resetPassword(token, password);

  res.status(200).json({
    status: 'success',
    message: 'Password has been reset. Please log in with your new password.',
  });
});

export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = (req as any).user;
  const { password } = req.body;

  if (!password) {
    throw ApiError.badRequest('Password is required to delete your account');
  }

  await deleteUserAccount(userId, password);

  res.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });

  res.status(200).json({
    status: 'success',
    message: 'Your account has been permanently deleted',
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = (req as any).user;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      isVerified: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  res.status(200).json({
    status: 'success',
    data: { user },
  });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = (req as any).user;

  const user = await updateProfile(userId, req.body);

  res.status(200).json({
    status: 'success',
    message: 'Profile updated',
    data: { user },
  });
});

export const changePasswordHandler = asyncHandler(async (req: Request, res: Response) => {
  const { userId } = (req as any).user;
  const { currentPassword, newPassword } = req.body;

  await changePassword(userId, currentPassword, newPassword);

  res.clearCookie(REFRESH_TOKEN_COOKIE, { path: '/' });

  res.status(200).json({
    status: 'success',
    message: 'Password changed. Please log in with your new password.',
  });
});
