# System Architecture

## Overall Architecture

HTTPRest.dev follows a multi-service architecture with clear separation of concerns:

```
Frontend (Vue 3)
    ├── UI Components (Request/Response panels, Collections, Mock UI)
    ├── State Management (Pinia stores)
    ├── Local Persistence (IndexedDB via Dexie)
    └── API Client
         ↓
Backend Services
    ├── Backend Proxy (Rust/Axum) - Port 8000
    │   └── CORS handling for external API requests
    ├── BE-API (Express/Node.js) - Port 4000
    │   ├── Authentication endpoints
    │   ├── Supabase integration
    │   └── Mock server management
    └── Mock Server (Express/Node.js) - Port 3001
        ├── Request matching engine
        ├── Template rendering
        └── Response generation
```

## Directory Structure

```
httprest.dev/
├── frontend/                # Vue 3 SPA
│   ├── src/
│   │   ├── components/     # Vue components
│   │   │   ├── modals/     # Modal dialogs
│   │   │   └── mock/       # Mock server UI
│   │   ├── stores/         # Pinia state stores
│   │   ├── services/       # API clients & utilities
│   │   └── types/          # TypeScript definitions
│   └── vite.config.ts      # Build configuration
│
├── backend/                # Rust CORS proxy
│   └── src/main.rs        # Axum server implementation
│
├── be-api/                 # Backend API server
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Auth, CORS, rate limiting
│   │   └── supabase.ts    # Supabase client
│   └── index.ts           # Server entry point
│
├── mock_server/            # Mock server runtime
│   ├── src/
│   │   ├── runtime.ts     # Mock execution engine
│   │   ├── matching.ts    # Request matching logic
│   │   └── templating.ts  # Response templating
│   └── index.ts           # Server entry point
│
└── supabase/              # Database configuration
    └── migrations/        # SQL migration files
```

## Key Components

### Frontend Architecture

**State Management (Pinia)**
- `authStore`: User authentication state
- `collectionStore`: API collections and requests
- `environmentStore`: Environment variables
- `historyStore`: Request history
- `mockStore`: Mock server configurations
- `tabsStore`: Tab management
- `uiStore`: UI state (modals, navigation)
- `workspaceStore`: Workspace management

**Data Persistence**
- IndexedDB for offline storage via Dexie
- LocalStorage for UI preferences and tab state
- Automatic sync when online

### Backend Services

**Backend Proxy (Rust)**
- Handles CORS issues for external API calls
- Forwards requests with proper headers
- Returns responses with timing and size metrics
- No authentication required (public service)

**BE-API (Express)**
- JWT-based authentication with Supabase
- RESTful endpoints for resource management
- Rate limiting and CORS configuration
- Environment-based configuration

**Mock Server**
- Deterministic request matching
- Path parameter extraction
- Environment variable substitution
- Template helpers (UUID, timestamps, random)
- Response caching via Redis

## Data Flow

### Request Execution Flow
1. User composes request in UI
2. Frontend sends to backend proxy
3. Proxy forwards to target API
4. Response returned with metrics
5. Saved to history in IndexedDB

### Mock Server Flow
1. Create mock from collection
2. Configure matching rules
3. Deploy to mock runtime
4. Incoming requests matched against routes
5. Template variables resolved
6. Response returned with configured latency

## Security Architecture

- **Authentication**: Supabase Auth with JWT tokens
- **API Keys**: Per-mock keys for private mocks
- **CORS**: Configured per service
- **Rate Limiting**: Token bucket algorithm
- **Data Isolation**: Workspace-based multi-tenancy
- **Secrets**: Environment variables marked as secret

## Deployment Architecture

### Local Development
- Docker Compose for all services
- Hot reload for frontend and backend
- Local Supabase instance

### Production
- Frontend: Static hosting (Vercel/Netlify)
- Backend Services: Containerized (Docker/K8s)
- Database: Supabase Cloud or self-hosted
- CDN for static assets
- Redis for caching and rate limiting

## Scalability Considerations

- Horizontal scaling for mock runtime pods
- Read replicas for analytics queries
- Redis cluster for high-throughput caching
- CDN for global distribution
- Event-driven architecture for async operations