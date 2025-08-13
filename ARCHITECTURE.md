# System Architecture

## Overview
This document outlines the architecture for a backend-agnostic Supabase authentication system that can seamlessly switch between Supabase Cloud and self-hosted instances through configuration only.

## System Architecture

This system implements a backend-agnostic authentication architecture that cleanly decouples application logic from the Supabase deployment. All Supabase usage is isolated in a single adapter so the application can switch between Supabase Cloud and a self-hosted stack purely via environment configuration, with no code changes.

Key points:
- Adapter boundary: Supabase is accessed only through the adapter [be-api/src/supabase.ts](be-api/src/supabase.ts); route handlers never import the SDK directly. Errors and types are normalized at this boundary.
- Configuration-driven switching: [be-api/src/config.ts](be-api/src/config.ts) provides SUPABASE_URL and keys; changing env values flips cloud ⇄ self-host behavior.
- API composition: The Node/Express API [be-api/src/index.ts](be-api/src/index.ts) exposes authentication endpoints implemented in [be-api/src/routes/auth.ts](be-api/src/routes/auth.ts), with CORS and rate limiting middleware applied.
- Frontend integration: The Vue app calls the API via [frontend/src/services/auth.ts](frontend/src/services/auth.ts), reflecting auth state in [frontend/src/components/Navbar.vue](frontend/src/components/Navbar.vue) and [frontend/src/components/modals/LoginModal.vue](frontend/src/components/modals/LoginModal.vue).
- Security: httpOnly cookie-based sessions, RLS enforced by Supabase, and minimal privileged operations using the service-role key on the server only.
- Extensibility: For latency- or policy-sensitive paths, Supabase Edge Functions can be added without changing the adapter or client contracts; the Node API can proxy them if desired.

```mermaid
graph TB
    subgraph Frontend [Frontend - Vue.js]
        UI[Login/Register UI]
        NavBar[NavBar Component]
        AuthClient[Auth Client Service]
        ProfileIcon[Profile Icon]
    end
    
    subgraph Backend [be-api - Node.js/Express]
        Router[Express Router]
        AuthRoutes[Auth Routes]
        Middleware[Auth Middleware]
        RateLimit[Rate Limiter]
        CORS[CORS Handler]
        
        subgraph Supabase [Supabase Clients]
            PublicClient[Public Client]
            AdminClient[Admin Client]
        end
    end
    
    subgraph External [External Services]
        SupabaseCloud[Supabase Cloud/Self-Hosted]
        GoogleOAuth[Google OAuth Provider]
    end
    
    UI --> AuthClient
    AuthClient --> Router
    NavBar --> ProfileIcon
    ProfileIcon --> AuthClient
    
    Router --> CORS
    CORS --> RateLimit
    RateLimit --> AuthRoutes
    AuthRoutes --> Middleware
    
    AuthRoutes --> PublicClient
    Middleware --> AdminClient
    
    PublicClient --> SupabaseCloud
    AdminClient --> SupabaseCloud
    SupabaseCloud --> GoogleOAuth
```

## Directory Structure

```
httprest.dev/
├── be-api/                         # Backend API server
│   ├── src/
│   │   ├── index.ts               # Server bootstrap & initialization
│   │   ├── config.ts              # Environment configuration & validation
│   │   ├── supabase.ts            # Supabase client initialization
│   │   ├── routes/
│   │   │   └── auth.ts            # Authentication routes
│   │   ├── middleware/
│   │   │   ├── auth.ts            # Authentication middleware
│   │   │   ├── cors.ts            # CORS configuration
│   │   │   └── rateLimiter.ts    # Rate limiting middleware
│   │   └── utils/
│   │       ├── http.ts            # HTTP response utilities
│   │       └── cookies.ts         # Cookie management utilities
│   ├── .env.example               # Environment variables template
│   ├── package.json               # Dependencies & scripts
│   ├── tsconfig.json              # TypeScript configuration
│   └── README.md                  # Setup & deployment guide
│
└── frontend/                       # Existing Vue.js frontend
    └── src/
        ├── services/
        │   └── auth.ts            # Auth client service
        ├── components/
        │   ├── Navbar.vue         # Updated with auth state
        │   └── modals/
        │       └── LoginModal.vue # Login/Register UI
        └── stores/
            └── auth.ts            # Auth state management
```

## Backend Components

### 1. Environment Configuration (`config.ts`)
```typescript
interface Config {
  // Supabase Configuration
  SUPABASE_URL: string;              // Cloud or self-hosted URL
  SUPABASE_ANON_KEY: string;         // Public anonymous key
  SUPABASE_SERVICE_ROLE_KEY: string; // Admin service role key
  SUPABASE_JWT_SECRET: string;       // JWT verification secret
  
  // API Configuration
  API_PORT: number;                   // Default: 4000
  API_PUBLIC_URL: string;             // External URL for OAuth callbacks
  
  // Frontend Configuration
  FRONTEND_PUBLIC_URL: string;        // Frontend URL for CORS & redirects
  
  // Cookie Configuration
  COOKIE_DOMAIN?: string;             // Optional, for production
  NODE_ENV: 'development' | 'production';
}
```

### 2. Supabase Clients (`supabase.ts`)
```typescript
// Public client for auth flows
export const supabasePublic = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_ANON_KEY
);

// Admin client for server-side operations
export const supabaseAdmin = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);
```

### 3. Authentication Endpoints

#### POST /auth/register
- **Input**: `{ email: string, password: string, displayName?: string }`
- **Process**:
  1. Validate input with Zod
  2. Call `supabasePublic.auth.signUp()`
  3. Store displayName in user_metadata
- **Response**: `{ user: { id, email }, requiresEmailConfirmation: boolean }`

#### POST /auth/login
- **Input**: `{ email: string, password: string }`
- **Process**:
  1. Validate input with Zod
  2. Call `supabasePublic.auth.signInWithPassword()`
  3. Set httpOnly cookies (sb-access-token, sb-refresh-token)
- **Response**: `{ user: { id, email, user_metadata } }`

#### GET /auth/start?provider=google
- **Process**:
  1. Generate OAuth URL with `supabasePublic.auth.signInWithOAuth()`
  2. Set redirect URI to `API_PUBLIC_URL/auth/callback`
- **Response**: `{ url: string }`

#### GET /auth/callback
- **Process**:
  1. Extract authorization code from query params
  2. Exchange code for session via Supabase GoTrue endpoint
  3. Set httpOnly cookies
  4. Redirect to `FRONTEND_PUBLIC_URL`

#### GET /me
- **Process**:
  1. Extract token from cookie or Authorization header
  2. Verify token with `supabaseAdmin.auth.getUser()`
- **Response**: `{ user: { id, email, user_metadata } }` or 401

#### POST /auth/logout
- **Process**: Clear authentication cookies
- **Response**: 204 No Content

#### GET /health
- **Response**: `{ status: 'ok' }`

### 4. Cookie Configuration
```typescript
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: config.NODE_ENV === 'production',
  domain: config.COOKIE_DOMAIN,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};
```

### 5. Security Middleware

#### CORS Configuration
```typescript
cors({
  origin: config.FRONTEND_PUBLIC_URL,
  credentials: true,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
})
```

#### Rate Limiting
```typescript
rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window for auth endpoints
  message: 'Too many authentication attempts'
})
```

## Frontend Integration

### 1. Auth Service (`services/auth.ts`)
```typescript
class AuthService {
  private baseURL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
  
  async login(email: string, password: string) {
    return fetch(`${this.baseURL}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
  }
  
  async getGoogleAuthUrl() {
    const response = await fetch(`${this.baseURL}/auth/start?provider=google`, {
      credentials: 'include'
    });
    return response.json();
  }
  
  async getCurrentUser() {
    return fetch(`${this.baseURL}/me`, {
      credentials: 'include'
    });
  }
  
  async logout() {
    return fetch(`${this.baseURL}/auth/logout`, {
      method: 'POST',
      credentials: 'include'
    });
  }
}
```

### 2. Auth Store (`stores/auth.ts`)
```typescript
export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as AuthUser | null,
    isAuthenticated: false
  }),
  
  actions: {
    async checkAuth() {
      try {
        const user = await authService.getCurrentUser();
        this.user = user;
        this.isAuthenticated = true;
      } catch {
        this.user = null;
        this.isAuthenticated = false;
      }
    }
  }
});
```

### 3. Updated Navbar Component
- Display user avatar from `user_metadata.avatar_url` (Google OAuth)
- Show initials from `user_metadata.displayName` or email
- Add logout option in profile dropdown

## Environment Switching

### Supabase Cloud Configuration
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-cloud-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-cloud-service-key
SUPABASE_JWT_SECRET=your-cloud-jwt-secret
```

### Self-Hosted Configuration
```env
SUPABASE_URL=http://localhost:54321
SUPABASE_ANON_KEY=your-local-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-local-service-key
SUPABASE_JWT_SECRET=your-local-jwt-secret
```

## Google OAuth Setup

### 1. Google Cloud Console
1. Create OAuth 2.0 Client ID
2. Add authorized redirect URI: `{API_PUBLIC_URL}/auth/callback`
3. Copy Client ID and Client Secret

### 2. Supabase Configuration
1. Navigate to Authentication > Providers
2. Enable Google provider
3. Add Google Client ID and Secret
4. Set redirect URL to `{API_PUBLIC_URL}/auth/callback`

## Security Considerations

1. **JWT Verification**: Always verify tokens server-side using admin client
2. **Cookie Security**: Use httpOnly, Secure, and SameSite attributes
3. **Rate Limiting**: Protect auth endpoints from brute force attacks
4. **CORS**: Restrict to specific frontend origin only
5. **Environment Variables**: Never commit secrets to version control
6. **Token Rotation**: Implement refresh token rotation (handled by Supabase)

## Testing Strategy

### Unit Tests
- Environment configuration validation
- Cookie setting/parsing logic
- Error response formatting

### Integration Tests
- Registration flow with email confirmation
- Login with valid/invalid credentials
- OAuth flow simulation
- Token verification
- Cookie management

### E2E Tests
1. Register new user
2. Login with email/password
3. Start Google OAuth flow
4. Complete OAuth callback
5. Verify profile icon updates
6. Test logout functionality
7. Switch between cloud and self-hosted

## Deployment Considerations

### Development
```bash
# be-api
npm run dev  # Uses ts-node-dev for hot reload

# frontend
npm run dev  # Existing Vite dev server
```

### Production
```bash
# be-api
npm run build  # Compile TypeScript
npm start      # Run compiled JavaScript

# Use PM2 or systemd for process management
pm2 start dist/index.js --name be-api
```

### Docker Support
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 4000
CMD ["node", "dist/index.js"]
```

## Monitoring & Logging

### Recommended Logging
```typescript
logger.info({
  method: req.method,
  path: req.path,
  status: res.statusCode,
  duration: Date.now() - startTime
});
```

### Health Checks
- `/health` endpoint for readiness probes
- Monitor Supabase connection status
- Track authentication success/failure rates

## Migration Path

### Phase 1: Backend Setup
1. Create be-api server
2. Implement all auth endpoints
3. Test with Postman/curl

### Phase 2: Frontend Integration
1. Add auth service
2. Create login UI
3. Update navbar with auth state

### Phase 3: Testing & Validation
1. Test cloud configuration
2. Test self-hosted configuration
3. Verify seamless switching

### Phase 4: Production Deployment
1. Set production environment variables
2. Configure domain and SSL
3. Deploy backend and frontend
4. Monitor authentication metrics