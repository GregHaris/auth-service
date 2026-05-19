import { Request, Response } from 'express';

import { asyncHandler } from '@/utils/asyncHandler';
import { cookieOptions, REFRESH_TOKEN_COOKIE } from '@/services/token.service';
import { env } from '@/config/env';
import { getGoogleAuthUrl, handleGoogleCallback } from '@/services/oauth.service';
import { logger } from '@/utils/logger';

/**
 * GET /auth/google
 *
 * Initiates the Google OAuth flow.
 * Redirects the user to Google's consent screen.
 */
export const googleAuth = asyncHandler(async (_req: Request, res: Response) => {
  const url = getGoogleAuthUrl();
  res.redirect(url);
});

/**
 * GET /auth/google/callback
 *
 * Handles the callback from Google after the user grants consent.
 * Google sends an authorization code which we exchange for tokens.
 *
 * On success, redirects to the frontend with tokens in the URL hash.
 * The frontend extracts these tokens and stores them.
 */
export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
  const { code } = req.query;

  if (!code || typeof code !== 'string') {
    logger.error('[OAuth] No authorization code received from Google');
    return res.redirect(`${env.CLIENT_URL}/login?error=oauth_failed`);
  }

  try {
    const { user, tokens } = await handleGoogleCallback(code);

    // Set refresh token as httpOnly cookie
    res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, cookieOptions);

    // Redirect to frontend with access token and user info
    // We pass data via URL fragment so it's not sent to the server
    // The frontend reads window.location.hash
    const params = new URLSearchParams({
      accessToken: tokens.accessToken,
      userId: user.id,
      email: user.email,
      isVerified: String(user.isVerified),
    });

    res.redirect(`${env.CLIENT_URL}/oauth/callback?${params.toString()}`);
  } catch (error) {
    logger.error('[OAuth] Google callback failed', { error });
    res.redirect(`${env.CLIENT_URL}/login?error=oauth_failed`);
  }
});
