import express from 'express';
import { z } from 'zod';
import crypto from 'node:crypto';
import { supabasePublic, supabaseAdmin, getOAuthUrl, exchangeAuthCodeForSession } from '../supabase.js';
import { config, isProd } from '../config.js';
import { getTokenFromRequest } from '../middleware/auth.js';
import { sendError, sendJSON, asyncHandler } from '../utils/http.js';

export const authRouter = express.Router();

const jsonBodyLimit = '20kb';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1).max(100).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

function cookieOptionsBase() {
  return {
    httpOnly: true as const,
    sameSite: 'lax' as const,
    secure: isProd,
    domain: config.COOKIE_DOMAIN,
    path: '/'
  };
}

function setAuthCookies(res: express.Response, accessToken: string, refreshToken: string) {
  const base = cookieOptionsBase();

  // Access token cookies
  res.cookie('sb-access-token', accessToken, base);
  res.cookie('access-token', accessToken, base);

  // Refresh token cookies
  res.cookie('sb-refresh-token', refreshToken, base);
  res.cookie('refresh-token', refreshToken, base);
}

function clearAuthCookies(res: express.Response) {
  const base = { ...cookieOptionsBase(), maxAge: 0 };
  res.clearCookie('sb-access-token', base);
  res.clearCookie('access-token', base);
  res.clearCookie('sb-refresh-token', base);
  res.clearCookie('refresh-token', base);
}

function b64url(input: Buffer | string) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function generateCodeVerifier() {
  return b64url(crypto.randomBytes(32));
}

function generateCodeChallenge(verifier: string) {
  const hash = crypto.createHash('sha256').update(verifier).digest();
  return b64url(hash);
}

function buildState(returnTo?: string) {
  const payload = {
    t: Date.now(),
    n: b64url(crypto.randomBytes(8)),
    ...(returnTo ? { r: returnTo } : {})
  };
  return b64url(JSON.stringify(payload));
}

function parseState(state?: string): { r?: string } | null {
  if (!state) return null;
  try {
    const json = Buffer.from(state.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isSafeReturnPath(p?: string): p is string {
  if (!p) return false;
  if (!p.startsWith('/')) return false;
  if (p.startsWith('//')) return false;
  return true;
}

// POST /auth/register
authRouter.post(
  '/register',
  express.json({ limit: jsonBodyLimit }),
  asyncHandler(async (req, res) => {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) {
      return sendError(res, 400, 'INVALID_INPUT', 'Invalid registration data');
    }
    const { email, password, displayName } = body.data;

    const { data, error } = await supabasePublic.auth.signUp({
      email,
      password,
      options: {
        data: displayName ? { displayName } : undefined
      }
    });

    if (error) {
      return sendError(res, 400, 'SUPABASE_SIGNUP_ERROR', error.message);
    }

    const requiresEmailConfirmation = !data.session?.access_token;

    return sendJSON(res, 200, {
      user: { id: data.user?.id, email: data.user?.email },
      requiresEmailConfirmation
    });
  })
);

// POST /auth/login
authRouter.post(
  '/login',
  express.json({ limit: jsonBodyLimit }),
  asyncHandler(async (req, res) => {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) {
      return sendError(res, 400, 'INVALID_INPUT', 'Invalid login data');
    }
    const { email, password } = body.data;

    const { data, error } = await supabasePublic.auth.signInWithPassword({ email, password });

    if (error || !data.session) {
      return sendError(res, 401, 'AUTH_FAILED', error?.message || 'Invalid email or password');
    }

    const { access_token, refresh_token, user } = data.session;
    setAuthCookies(res, access_token, refresh_token);

    return sendJSON(res, 200, {
      user: {
        id: user.id,
        email: user.email,
        user_metadata: user.user_metadata || {}
      }
    });
  })
);

// GET /auth/start?provider=google[&returnTo=/relative/path]
authRouter.get(
  '/start',
  asyncHandler(async (req, res) => {
    const provider = String(req.query.provider || '');
    if (provider !== 'google') {
      return sendError(res, 400, 'UNSUPPORTED_PROVIDER', 'Only Google OAuth is supported');
    }

    const returnTo = typeof req.query.returnTo === 'string' ? req.query.returnTo : undefined;
    const state = buildState(returnTo);

    const verifier = generateCodeVerifier();
    const challenge = generateCodeChallenge(verifier);

    // Store PKCE verifier in httpOnly cookie with short lifetime
    res.cookie('sb-pkce-verifier', verifier, {
      ...cookieOptionsBase(),
      maxAge: 5 * 60 * 1000 // 5 minutes
    });

    const redirectTo = `${config.API_PUBLIC_URL}/auth/callback`;
    const url = await getOAuthUrl({
      provider: 'google',
      redirectTo,
      state,
      codeChallenge: challenge
    });

    return sendJSON(res, 200, { url });
  })
);

// GET /auth/callback
authRouter.get(
  '/callback',
  asyncHandler(async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : undefined;

    if (!code) {
      return sendError(res, 400, 'MISSING_CODE', 'Missing authorization code');
    }

    const verifier = (req as any).cookies?.['sb-pkce-verifier'];
    if (!verifier) {
      return sendError(res, 400, 'MISSING_VERIFIER', 'PKCE code verifier not found or expired');
    }

    const redirectUri = `${config.API_PUBLIC_URL}/auth/callback`;

    const token = await exchangeAuthCodeForSession({
      code,
      redirectUri,
      codeVerifier: verifier
    });

    // Clear the PKCE verifier cookie
    res.clearCookie('sb-pkce-verifier', { ...cookieOptionsBase(), maxAge: 0 });

    // Set auth cookies
    setAuthCookies(res, token.access_token, token.refresh_token);

    // Determine redirect target
    let redirectTarget = config.FRONTEND_PUBLIC_URL;
    const st = parseState(state);
    if (st && isSafeReturnPath(st.r)) {
      // Ensure we append the path to the configured frontend origin
      const base = new URL(config.FRONTEND_PUBLIC_URL);
      redirectTarget = `${base.origin}${st.r}`;
    }

    res.redirect(302, redirectTarget);
  })
);

// GET /me
authRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    const cookies = (req as any).cookies || {};
    const hasAuthHeader = typeof req.headers['authorization'] === 'string';
    console.log('[be-api] [auth.me] cookies keys:', Object.keys(cookies), 'authHeader:', hasAuthHeader);

    const token = getTokenFromRequest(req);
    if (!token) {
      console.warn('[be-api] [auth.me] no token extracted');
      return sendError(res, 401, 'UNAUTHORIZED', 'Missing or invalid token');
    }
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) {
      console.warn('[be-api] [auth.me] supabase getUser failed or no user', { hasError: !!error });
      return sendError(res, 401, 'UNAUTHORIZED', 'Invalid or expired token');
    }
    console.log('[be-api] [auth.me] user ok:', data.user.id);
    return sendJSON(res, 200, {
      user: {
        id: data.user.id,
        email: data.user.email,
        user_metadata: data.user.user_metadata || {}
      }
    });
  })
);

// POST /auth/logout
authRouter.post(
  '/logout',
  asyncHandler(async (_req, res) => {
    clearAuthCookies(res);
    res.status(204).end();
  })
);