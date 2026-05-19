import { google } from 'googleapis';

import { env } from '@/config/env';
import { generateTokenPair } from './token.service';
import { GoogleProfile } from '@/types/oauth.types';
import { logger } from '@/utils/logger';
import { prisma } from '@/config/db';
import { toSafeUser } from '@/types/user.types';

const oauth2Client = new google.auth.OAuth2(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET,
  env.GOOGLE_CALLBACK_URL,
);

/**
 * getGoogleAuthUrl — generates the URL to redirect users to Google's consent screen.
 *
 * access_type: 'offline' — get a refresh token from Google
 * prompt: 'consent' — always show consent screen (needed for refresh token on re-auth)
 */
export const getGoogleAuthUrl = (): string => {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
    ],
  });
};

/**
 * handleGoogleCallback — exchanges the authorization code for tokens and user info.
 *
 * Flow:
 * 1. Exchange the code for Google tokens
 * 2. Fetch the user's Google profile using the access token
 * 3. Find or create the user in our database
 * 4. Generate our JWT tokens
 *
 * Returns our JWT tokens and the safe user object.
 */
export const handleGoogleCallback = async (code: string) => {
  // Step 1: Exchange authorization code for tokens
  const { tokens: googleTokens } = await oauth2Client.getToken(code);

  if (!googleTokens.access_token) {
    throw new Error('Failed to get access token from Google');
  }

  // Step 2: Fetch user profile from Google
  oauth2Client.setCredentials({ access_token: googleTokens.access_token });

  // Use the oauth2 API to get user info
  const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
  const { data: profile } = await oauth2.userinfo.get();

  const googleProfile: GoogleProfile = {
    googleId: profile.id || '',
    email: profile.email || '',
    firstName: profile.given_name || '',
    lastName: profile.family_name || '',
  };

  // Step 3: Find or create user
  const user = await findOrCreateGoogleUser(googleProfile);

  // Step 4: Generate our JWT tokens
  const tokens = await generateTokenPair({
    userId: user.id,
    email: user.email,
    isVerified: true, // Google accounts are pre-verified
  });

  logger.info(`[OAuth] Google sign-in: ${user.email}`);

  return {
    user: toSafeUser(user),
    tokens,
  };
};

/**
 * findOrCreateGoogleUser — finds an existing user or creates a new one.
 *
 * Three scenarios:
 * 1. Existing OAuthAccount → returning Google user (update profile)
 * 2. Same email exists → link Google to existing password account
 * 3. New user → create both User and OAuthAccount
 */
const findOrCreateGoogleUser = async (profile: GoogleProfile) => {
  // Check if this Google account is already linked
  const existingOAuth = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerUserId: {
        provider: 'google',
        providerUserId: profile.googleId,
      },
    },
    include: { user: true },
  });

  if (existingOAuth) {
    return prisma.user.update({
      where: { id: existingOAuth.userId },
      data: {
        firstName: existingOAuth.user.firstName || profile.firstName,
        lastName: existingOAuth.user.lastName || profile.lastName,
      },
    });
  }

  // Check if a user with this email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: profile.email },
  });

  if (existingUser) {
    await prisma.oAuthAccount.create({
      data: {
        provider: 'google',
        providerUserId: profile.googleId,
        userId: existingUser.id,
      },
    });

    logger.info(`[OAuth] Linked Google to existing account: ${existingUser.email}`);
    return existingUser;
  }

  // Brand new user
  return prisma.user.create({
    data: {
      email: profile.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      isVerified: true,
      oauthAccounts: {
        create: {
          provider: 'google',
          providerUserId: profile.googleId,
        },
      },
    },
  });
};
