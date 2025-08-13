# be-api

Express + TypeScript backend exposing authentication endpoints backed by Supabase. Backend-agnostic: switch between Supabase Cloud and self-hosted by changing environment variables only.

## Setup

1. Copy .env.example to .env and fill in values:
   - SUPABASE_URL
   - SUPABASE_ANON_KEY
   - SUPABASE_SERVICE_ROLE_KEY
   - SUPABASE_JWT_SECRET
   - API_PUBLIC_URL (e.g., http://localhost:4000)
   - FRONTEND_PUBLIC_URL (e.g., http://localhost:5173)
   - COOKIE_DOMAIN (optional; leave blank for local)
   - NODE_ENV (development | production)

2. Install dependencies:
   ```
   cd be-api
   npm install
   ```

3. Run in development:
   ```
   npm run dev
   ```
   Server listens on API_PORT (default 4000).

4. Build and run in production:
   ```
   npm run build
   npm start
   ```

## Endpoints

- POST /auth/register
- POST /auth/login
- GET /auth/start?provider=google
- GET /auth/callback
- GET /me
- POST /auth/logout
- GET /health

## Cookies

- Access: `sb-access-token` and `access-token`
- Refresh: `sb-refresh-token` and `refresh-token`
- SameSite=Lax, httpOnly, Secure in production, optional COOKIE_DOMAIN.

## CORS

- Origin restricted to FRONTEND_PUBLIC_URL
- Credentials enabled
- Methods: GET, POST
- Allowed headers: Content-Type, Authorization

## OAuth

- /auth/start constructs Supabase OAuth URL with redirect back to `API_PUBLIC_URL/auth/callback` using PKCE.
- /auth/callback exchanges code via Supabase GoTrue token endpoint and sets cookies, then redirects to `FRONTEND_PUBLIC_URL`.
- Optional same-origin return path supported via `state`.

## Notes

- No environment-specific values are embedded in code. All values are read from environment variables enabling cloud vs self-hosted neutrality.