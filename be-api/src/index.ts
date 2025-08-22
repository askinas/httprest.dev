import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { authLimiter } from './middleware/rateLimiter.js';
import { authRouter } from './routes/auth.js';
import { mocksRouter } from './routes/mocks.js';
import { config } from './config.js';
import { supabasePublic } from './supabase.js';
import { getTokenFromRequest } from './middleware/auth.js';
import { requestLogger, sendJSON, sendError } from './utils/http.js';

const app = express();

app.set('trust proxy', true);

app.use(cookieParser());
app.use(
  cors({
    origin: config.FRONTEND_PUBLIC_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);
app.use(express.json());
app.use(requestLogger);

// health check
app.get('/health', (_req, res) => sendJSON(res, 200, { status: 'ok' }));

// root-level /me mirrors /auth/me
app.get('/me', async (req, res) => {
  const token = getTokenFromRequest(req);
  if (!token) {
    return sendError(res, 401, 'UNAUTHORIZED', 'Missing or invalid token');
  }
  const { data, error } = await supabasePublic.auth.getUser(token);
  if (error || !data.user) {
    return sendError(res, 401, 'UNAUTHORIZED', 'Invalid or expired token');
  }
  return sendJSON(res, 200, {
    user: {
      id: data.user.id,
      email: data.user.email,
      user_metadata: data.user.user_metadata || {}
    }
  });
});

// auth routes with rate limiting
app.use('/auth', authLimiter, authRouter);
app.use('/v1', mocksRouter);

// global error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  const status = typeof err?.status === 'number' ? err.status : 500;
  const message = typeof err?.message === 'string' ? err.message : 'Internal Server Error';
  res.status(status).json({ error: { code: 'INTERNAL_SERVER_ERROR', message } });
});

const port = config.API_PORT || 4000;
app.listen(port, () => {
  console.log(`be-api listening on http://localhost:${port}`);
});