# Technology Stack & Setup

## Core Technologies

### Frontend
- **Vue 3**: Progressive JavaScript framework (composition API)
- **TypeScript**: Type-safe JavaScript
- **Vite**: Fast build tool and development server
- **Tailwind CSS**: Utility-first CSS framework
- **Pinia**: State management library
- **Dexie**: IndexedDB wrapper for offline storage
- **Lucide Vue**: Icon library
- **UUID**: Unique identifier generation

### Backend Services

**Backend Proxy (Rust)**
- **Rust**: Systems programming language
- **Axum**: Web framework
- **Reqwest**: HTTP client library
- **Tokio**: Asynchronous runtime
- **Serde**: Serialization framework

**BE-API (Node.js)**
- **Express**: Web framework
- **TypeScript**: Type safety
- **Supabase**: Authentication and database client
- **CORS**: Cross-origin resource sharing
- **Rate Limiter**: Token bucket algorithm

**Mock Server**
- **Express**: Web framework
- **TypeScript**: Type safety
- **Redis**: Caching and rate limiting
- **Mustache**: Template engine

## Development Setup

### Prerequisites
- **Node.js**: Version 18.0 or higher
- **npm**: Version 8.0 or higher
- **Rust**: Version 1.70 or higher
- **Docker**: For containerized services
- **Git**: Version control

### Environment Variables

**Frontend (.env)**
```
VITE_API_URL=http://localhost:8000
VITE_BE_API_URL=http://localhost:4000
VITE_MOCK_SERVER_URL=http://localhost:3001
```

**Backend Proxy**
- Port: 8000 (default)
- No environment variables required

**BE-API (.env)**
```
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key
JWT_SECRET=your_jwt_secret
PORT=4000
```

**Mock Server (.env)**
```
PORT=3001
REDIS_URL=redis://localhost:6379
```

## Package Management

### Frontend Dependencies
```json
{
  "dependencies": {
    "@vitejs/plugin-vue": "^6.0.0",
    "dexie": "^4.0.11",
    "lucide-vue-next": "^0.525.0",
    "pinia": "^3.0.3",
    "uuid": "^11.1.0",
    "vue": "^3.5.17"
  },
  "devDependencies": {
    "@eslint/js": "^9.9.1",
    "autoprefixer": "^10.4.18",
    "eslint": "^9.9.1",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.5.3",
    "vite": "^7.0.5"
  }
}
```

## Build & Development Commands

### Frontend
```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

### Backend Proxy (Rust)
```bash
cargo build         # Build debug version
cargo run           # Run development server
cargo build --release  # Build optimized version
cargo test          # Run tests
```

### BE-API
```bash
npm run dev      # Start with nodemon
npm run build    # Compile TypeScript
npm start        # Run production server
npm test         # Run tests
```

### Mock Server
```bash
npm run dev      # Start with nodemon
npm run build    # Compile TypeScript
npm start        # Run production server
```

## Technical Constraints

### Performance
- Frontend bundle size: < 500KB gzipped
- First contentful paint: < 1.5s
- Time to interactive: < 3s
- API response time: < 200ms (p95)

### Browser Support
- Chrome/Edge: Version 90+
- Firefox: Version 88+
- Safari: Version 14+
- Mobile browsers: Latest versions

### Data Limits
- Max request body size: 10MB
- Max collection size: 1000 requests
- Max environment variables: 100
- IndexedDB storage: 50MB default

### Security
- All external requests through proxy
- JWT token expiry: 7 days
- Rate limiting: 100 requests/minute
- API key length: 32 characters

## Development Patterns

### Frontend Patterns
- **Component composition**: Small, reusable components
- **Store pattern**: Centralized state management with Pinia
- **Type safety**: TypeScript interfaces for all data structures
- **Offline-first**: IndexedDB as primary storage

### Backend Patterns
- **Middleware architecture**: Auth, CORS, rate limiting
- **Error handling**: Consistent error response format
- **Async/await**: Modern asynchronous patterns
- **Environment-based config**: Separate dev/prod configurations

### Testing Strategy
- **Unit tests**: Component and store testing
- **Integration tests**: API endpoint testing
- **E2E tests**: Critical user flows
- **Performance tests**: Load and stress testing

## Docker Configuration

### Docker Compose Services
```yaml
services:
  frontend:
    build: ./frontend
    ports: ["5173:5173"]
  
  backend-proxy:
    build: ./backend
    ports: ["8000:8000"]
  
  be-api:
    build: ./be-api
    ports: ["4000:4000"]
  
  mock-server:
    build: ./mock_server
    ports: ["3001:3001"]
  
  redis:
    image: redis:alpine
    ports: ["6379:6379"]
  
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: httprest
```

## CI/CD Pipeline

### GitHub Actions
- **Frontend**: Build, test, deploy to Vercel
- **Backend**: Build, test, containerize
- **Database**: Run migrations on deploy
- **Monitoring**: Health checks post-deploy

## Monitoring & Logging

### Application Monitoring
- **Frontend**: Sentry for error tracking
- **Backend**: Structured JSON logging
- **Metrics**: Prometheus + Grafana
- **Uptime**: StatusPage integration

### Development Tools
- **VS Code**: Primary IDE with extensions
- **Thunder Client**: API testing
- **Docker Desktop**: Container management
- **TablePlus**: Database management