import { ApiError } from '@/utils/ApiError';
import { EmailTokenType } from '@/generated/prisma/enums';
import { env } from '@/config/env';
import { generateExpiryDate, generateResetToken, generateOTP, hashToken } from '@/utils/token';
import { generateTokenPair, revokeRefreshToken, revokeAllUserTokens } from './token.service';
import { hashPassword, comparePassword } from '@/utils/hash';
import { logger } from '@/utils/logger';
import type { LoginInput, RegisterInput, UpdateProfileInput } from '@/utils/validator';
import { prisma } from '@/config/db';
import { sendPasswordResetLink, sendVerificationOtp } from './email.service';
import { toSafeUser } from '@/types/user.types';

export const registerUser = async (input: RegisterInput) => {
  const { email, password, firstName, lastName } = input;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: { email, firstName, lastName, passwordHash },
  });

  const otp = generateOTP();

  await prisma.emailToken.create({
    data: {
      token: otp,
      userId: user.id,
      type: EmailTokenType.EMAIL_VERIFICATION,
      expiresAt: generateExpiryDate(15),
    },
  });

  const tokens = await generateTokenPair({
    userId: user.id,
    email: user.email,
    isVerified: false,
  });

  // Send OTP via email
  await sendVerificationOtp(user.email, otp);

  return {
    user: toSafeUser(user),
    tokens,
    otp,
  };
};

export const loginUser = async (input: LoginInput) => {
  const { email, password } = input;

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (!user.passwordHash) {
    throw ApiError.unauthorized('This account uses Google sign-in. Please continue with Google.');
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const tokens = await generateTokenPair({
    userId: user.id,
    email: user.email,
    isVerified: user.isVerified,
  });

  return { user: toSafeUser(user), tokens };
};

export const logoutUser = async (userId: string, jti: string) => {
  await revokeRefreshToken(userId, jti);
};

export const logoutAllDevices = async (userId: string) => {
  await revokeAllUserTokens(userId);
};

export const verifyEmail = async (userId: string, otp: string) => {
  const emailToken = await prisma.emailToken.findFirst({
    where: {
      userId,
      token: otp,
      type: EmailTokenType.EMAIL_VERIFICATION,
      expiresAt: { gt: new Date() },
    },
  });

  if (!emailToken) {
    throw ApiError.badRequest('Invalid or expired verification code');
  }

  await prisma.user.update({
    where: { id: userId },
    data: { isVerified: true },
  });

  await prisma.emailToken.delete({
    where: { id: emailToken.id },
  });
};

export const resendVerificationOtp = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return;
  }

  if (user.isVerified) {
    return;
  }

  await prisma.emailToken.deleteMany({
    where: {
      userId: user.id,
      type: EmailTokenType.EMAIL_VERIFICATION,
    },
  });

  const otp = generateOTP();

  await prisma.emailToken.create({
    data: {
      token: otp,
      userId: user.id,
      type: EmailTokenType.EMAIL_VERIFICATION,
      expiresAt: generateExpiryDate(15),
    },
  });

  // Send new OTP via email
  await sendVerificationOtp(user.email, otp);
};

export const forgotPassword = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return;
  }

  if (!user.passwordHash) {
    return;
  }

  const resetToken = generateResetToken();
  const tokenHash = hashToken(resetToken);

  await prisma.emailToken.deleteMany({
    where: {
      userId: user.id,
      type: EmailTokenType.PASSWORD_RESET,
    },
  });

  await prisma.emailToken.create({
    data: {
      token: tokenHash,
      userId: user.id,
      type: EmailTokenType.PASSWORD_RESET,
      expiresAt: generateExpiryDate(60),
    },
  });

  const resetLink = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;

  // Send reset link via email
  await sendPasswordResetLink(user.email, resetLink);
};

export const resetPassword = async (token: string, newPassword: string) => {
  const tokenHash = hashToken(token);

  const emailToken = await prisma.emailToken.findFirst({
    where: {
      token: tokenHash,
      type: EmailTokenType.PASSWORD_RESET,
      expiresAt: { gt: new Date() },
    },
  });

  if (!emailToken) {
    throw ApiError.badRequest('Invalid or expired reset token');
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: emailToken.userId },
    data: { passwordHash },
  });

  await prisma.emailToken.delete({
    where: { id: emailToken.id },
  });

  await revokeAllUserTokens(emailToken.userId);
};

export const deleteUserAccount = async (userId: string, password: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      passwordHash: true,
      email: true,
    },
  });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (!user.passwordHash) {
    throw ApiError.badRequest(
      'This account uses social sign-in. Manage your account through your social provider.',
    );
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Password is incorrect');
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  logger.info(`[Auth] Account deleted: ${user.email} (${userId})`);
};

export const updateProfile = async (userId: string, input: UpdateProfileInput) => {
  if (!input.firstName && !input.lastName && !input.email) {
    throw ApiError.badRequest('At least one field is required to update');
  }

  if (input.email) {
    const existing = await prisma.user.findFirst({
      where: {
        email: input.email,
        id: { not: userId },
      },
    });

    if (existing) {
      throw ApiError.conflict('An account with this email already exists');
    }
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.firstName !== undefined && { firstName: input.firstName }),
      ...(input.lastName !== undefined && { lastName: input.lastName }),
      ...(input.email !== undefined && { email: input.email }),
    },
  });

  return toSafeUser(user);
};

export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string,
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (!user.passwordHash) {
    throw ApiError.badRequest(
      'This account uses social sign-in. Manage your password through your social provider.',
    );
  }

  const isMatch = await comparePassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Current password is incorrect');
  }

  const newHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });

  await revokeAllUserTokens(userId);
};
