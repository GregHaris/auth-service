import { ApiError } from '@/utils/ApiError';
import { EmailTokenType } from '@/generated/prisma/enums';
import { env } from '@/config/env';
import { generateExpiryDate, generateResetToken, generateOTP, hashToken } from '@/utils/token';
import { generateTokenPair, revokeRefreshToken, revokeAllUserTokens } from './token.service';
import { hashPassword, comparePassword } from '@/utils/hash';
import { logger } from '@/utils/logger';
import { prisma } from '@/config/db';
import { toSafeUser } from '@/types/user.type';
import type { RegisterInput, LoginInput, UpdateProfileInput } from '@/utils/validator';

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

  return {
    user: toSafeUser(user),
    tokens,
    otp,
  };
};

export const loginUser = async (input: LoginInput) => {
  const { email, password } = input;

  const user = await prisma.user.findUnique({ where: { email } });

  // Use generic error to prevent user enumeration
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // OAuth-only accounts have no password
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

  // Delete the used token so it can't be reused
  await prisma.emailToken.delete({
    where: { id: emailToken.id },
  });
};

export const resendVerificationOtp = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } });

  // Don't reveal if email exists (user enumeration protection)
  if (!user) {
    return;
  }

  if (user.isVerified) {
    return;
  }

  // Delete any existing verification tokens for this user
  await prisma.emailToken.deleteMany({
    where: {
      userId: user.id,
      type: EmailTokenType.EMAIL_VERIFICATION,
    },
  });

  // Generate new OTP
  const otp = generateOTP();

  await prisma.emailToken.create({
    data: {
      token: otp,
      userId: user.id,
      type: EmailTokenType.EMAIL_VERIFICATION,
      expiresAt: generateExpiryDate(15),
    },
  });

  // TODO: Send email with Resend or similar service
  logger.debug(`[Auth] Verification OTP for ${user.email}: ${otp}`);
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

  // Delete any existing reset tokens
  await prisma.emailToken.deleteMany({
    where: {
      userId: user.id,
      type: EmailTokenType.PASSWORD_RESET,
    },
  });

  // Store the hashed token
  await prisma.emailToken.create({
    data: {
      token: tokenHash,
      userId: user.id,
      type: EmailTokenType.PASSWORD_RESET,
      expiresAt: generateExpiryDate(60),
    },
  });

  const resetLink = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;

  // TODO: Send email with Resend
  logger.debug(`[Auth] Password reset link for ${user.email}: ${resetLink}`);
};

export const resetPassword = async (token: string, newPassword: string) => {
  const tokenHash = hashToken(token);

  // Find a valid reset token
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

  // Delete the used token
  await prisma.emailToken.delete({
    where: { id: emailToken.id },
  });

  // Revoke all existing sessions - security measure
  // If someone else had access to the account, they're now locked out
  await revokeAllUserTokens(emailToken.userId);
};

/**
 * deleteUserAccount — permanently deletes a user and all related data
 *
 * Requires password confirmation to prevent accidental deletion
 * from an unattended session.
 *
 * Cascading deletes (defined in Prisma schema):
 * - RefreshToken records (sessions on all devices)
 * - EmailToken records (verification & reset tokens)
 * - OAuthAccount records (linked social logins)
 *
 * What this does NOT do:
 * - Revoke the current access token (it's stateless, will expire naturally)
 * - Delete data in external services (Resend contacts, etc.)
 */
export const deleteUserAccount = async (userId: string, password: string) => {
  // Fetch the user with their password hash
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

  // OAuth-only accounts have no password
  if (!user.passwordHash) {
    throw ApiError.badRequest(
      'This account uses social sign-in. Manage your account through your social provider.',
    );
  }

  // Verify password before deletion
  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Password is incorrect');
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  logger.info(`[Auth] Account deleted: ${user.email} (${userId})`);
};

/**
 * updateProfile — updates the authenticated user's profile
 *
 * Only updates fields that are provided. If firstName is passed,
 * it updates firstName. If email is passed, it updates email.
 * Fields not included in the request body stay unchanged.
 *
 * What this does NOT do:
 * - If email changes, we should send a verification email
 *   to the new address. For now, we just update it.
 *   Add email re-verification later.
 */
export const updateProfile = async (userId: string, input: UpdateProfileInput) => {
  // If nothing to update, return early
  if (!input.firstName && !input.lastName && !input.email) {
    throw ApiError.badRequest('At least one field is required to update');
  }

  // If email is being changed, check it's not already taken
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

/**
 * changePassword — changes the authenticated user's password
 *
 * Requires the current password for verification.
 * After changing, all existing sessions are revoked.
 * This is a security best practice — if someone else gained
 * access to your account, changing the password kicks them out.
 */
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

  // OAuth-only accounts don't have passwords
  if (!user.passwordHash) {
    throw ApiError.badRequest(
      'This account uses social sign-in. Manage your password through your social provider.',
    );
  }

  // Verify current password
  const isMatch = await comparePassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Current password is incorrect');
  }

  // Hash and update the new password
  const newHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });

  // Revoke all sessions — force re-login on all devices
  await revokeAllUserTokens(userId);
};