import { Router } from 'express';

import { googleAuth, googleCallback } from '@/controllers/oauth.controller';

const router = Router();

// GET /auth/google — Redirect to Google consent screen
router.get('/google', googleAuth);

// GET /auth/google/callback — Handle callback from Google
router.get('/google/callback', googleCallback);

export default router;
