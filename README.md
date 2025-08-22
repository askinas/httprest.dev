# HTTPRest.dev

> A powerful offline-first HTTP REST API client for developers with advanced caching, request history, and environment management.

![HTTPRest.dev](https://img.shields.io/badge/HTTPRest.dev-API%20Client-blue)
![Vue 3](https://img.shields.io/badge/Vue-3-green)
![Rust](https://img.shields.io/badge/Rust-Backend-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-blue)
![PWA](https://img.shields.io/badge/PWA-Enabled-purple)
![Offline First](https://img.shields.io/badge/Offline-First-red)

## 🚀 Overview

HTTPRest.dev is a modern, full-stack HTTP REST API client and Mock Server designed for developers who need a reliable, feature-rich tool for testing and debugging APIs. Built with Vue 3 and Rust Lambda for BE Proxy, express for BE-API, and supabase BE DB, it offers a seamless offline-first experience with advanced features like request collections, environment management, Moc APi management and comprehensive history tracking.

### ✨ Key Features

- **🔄 Offline-First Architecture**: Works seamlessly without internet connection
- **📝 Request Composer**: Intuitive interface for building HTTP requests
- **📊 Response Viewer**: Advanced response visualization with syntax highlighting
- **📚 Collections Management**: Organize requests into logical collections
- **🕐 Request History**: Automatic history tracking with full request/response data
- **🌍 Environment Management**: Variable substitution and environment switching
- **⚡ Progressive Web App**: Install as native app on any platform
- **🎨 Modern UI**: Clean, responsive design with dark/light theme support
- **🔐 CORS Proxy**: Built-in Rust backend handles CORS restrictions
- **💾 Local Storage**: IndexedDB for robust offline data persistence

## 🛠 Technology Stack

### Frontend
- **Vue 3** - Progressive JavaScript framework
- **TypeScript** - Type-safe JavaScript
- **Vite** - Fast build tool and development server
- **Tailwind CSS** - Utility-first CSS framework
- **Pinia** - State management for Vue
- **Dexie** - IndexedDB wrapper for offline storage
- **Highlight.js** - Syntax highlighting for responses

### Backend
- **Rust** - Systems programming language
- **Axum** - Web framework for Rust
- **Reqwest** - HTTP client library
- **Tokio** - Asynchronous runtime
- **Serde** - Serialization framework

### Development Tools
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Playwright** - End-to-end testing
- **Vitest** - Unit testing framework

## 📋 Prerequisites

Before setting up HTTPRest.dev, ensure you have the following installed:

### System Requirements
- **Operating System**: Windows 10+, macOS 10.15+, or Linux
- **Memory**: 4GB RAM minimum, 8GB recommended
- **Storage**: 500MB free space

### Development Tools
- **Node.js**: Version 18.0 or higher
- **npm**: Version 8.0 or higher (comes with Node.js)
- **Rust**: Version 1.70 or higher
- **Cargo**: Rust package manager (comes with Rust)

### Browser Compatibility
- **Chrome/Edge**: Version 90+
- **Firefox**: Version 88+
- **Safari**: Version 14+

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/httprest.dev.git
cd httprest.dev
```

### 2. Backend Setup

Navigate to the backend directory and install dependencies:

```bash
cd backend
cargo build
```

Start the backend server:

```bash
cargo run
```

The backend will start on `http://localhost:8000` and provide a CORS proxy endpoint.

### 3. Frontend Setup

In a new terminal, navigate to the frontend directory:

```bash
cd frontend
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`.

## 📖 Detailed Setup Instructions

### Backend Configuration

The backend serves as a CORS proxy server that handles HTTP requests from the frontend. Here's how to configure it:

#### Environment Variables

The backend uses the following configuration:

- **Port**: `8000` (default)
- **Host**: `127.0.0.1` (localhost)
- **CORS**: Permissive (allows all origins in development)

#### Building for Production

```bash
cd backend
cargo build --release
```

The release binary will be available in `target/release/api-client-proxy`.

#### Running the Backend

**Development mode:**
```bash
cargo run
```

**Production mode:**
```bash
cargo run --release
```

### Frontend Configuration

The frontend is a Vue 3 application with TypeScript. Here's how to configure it:

#### Environment Variables

Create a `.env` file in the frontend directory:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_NAME=HTTPRest.dev
VITE_APP_VERSION=1.0.0
```

#### Development Server

```bash
npm run dev
```

#### Production Build

```bash
npm run build
```

Built files will be in the `dist` directory.

#### Preview Production Build

```bash
npm run preview
```

## 🎯 Usage Guide

### Making HTTP Requests

1. **Select HTTP Method**: Choose from GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD
2. **Enter URL**: Type the API endpoint URL
3. **Add Parameters**: Use the query parameters editor for URL parameters
4. **Set Headers**: Add custom headers as needed
5. **Configure Body**: For POST/PUT requests, set the request body
6. **Send Request**: Click the Send button to execute the request

### Working with Collections

1. **Create Collection**: Click "New Collection" in the sidebar
2. **Add Requests**: Save current requests to collections
3. **Organize**: Reorder requests within collections
4. **Export/Import**: Share collections with team members

### Environment Management

1. **Create Environment**: Define variables for different environments (dev, staging, prod)
2. **Set Variables**: Use `{{variableName}}` syntax in URLs, headers, and body
3. **Switch Environments**: Change active environment to use different variable values
4. **Variable Substitution**: Variables are automatically replaced when sending requests

### Request History

- **Automatic Tracking**: All requests are automatically saved to history
- **Success/Failure Tracking**: Visual indicators for request status
- **Replay Requests**: Click any history item to replay the request
- **Search History**: Find requests by URL, method, or content

### Offline Features

- **Data Persistence**: All data is stored locally using IndexedDB
- **Offline Usage**: Continue working without internet connection
- **Sync on Reconnect**: No manual sync required
- **Progressive Web App**: Install as native app for better offline experience

## 🔧 API Documentation

### Backend Endpoints

#### POST /proxy

Proxies HTTP requests to external APIs to handle CORS restrictions.

**Request Body:**
```json
{
  "method": "GET|POST|PUT|DELETE|PATCH|OPTIONS|HEAD",
  "url": "https://api.example.com/endpoint",
  "headers": {
    "Content-Type": "application/json",
    "Authorization": "Bearer token"
  },
  "body": "request body content (optional)"
}
```

**Response:**
```json
{
  "status": 200,
  "headers": {
    "content-type": "application/json",
    "content-length": "1234"
  },
  "body": "response body content",
  "size": 1234,
  "time": 150
}
```

**Error Response:**
```json
{
  "status": 502,
  "headers": {},
  "body": "Proxy request failed: connection refused",
  "size": 0,
  "time": 50
}
```

### Frontend API Layer

The frontend uses a type-safe API layer built with TypeScript:

```typescript
interface ProxyRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

interface ProxyResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
}
```

## 🏗 Architecture

### Project Structure

```
httprest.dev/
├── backend/                 # Rust backend (CORS proxy)
│   ├── src/
│   │   └── main.rs         # Main server implementation
│   ├── Cargo.toml          # Rust dependencies
│   └── target/             # Build artifacts
├── frontend/               # Vue 3 frontend
│   ├── src/
│   │   ├── components/     # Vue components
│   │   ├── stores/         # Pinia stores
│   │   ├── lib/           # Utilities and API client
│   │   ├── types/         # TypeScript definitions
│   │   └── assets/        # Static assets
│   ├── public/            # Public assets
│   ├── package.json       # Node.js dependencies
│   └── vite.config.ts     # Vite configuration
├── README.md              # This file
└── .gitignore            # Git ignore rules
```

### Component Architecture

```
App.vue
├── MainLayout.vue
│   ├── RequestPanel.vue
│   │   ├── URLBar.vue
│   │   ├── QueryParamsEditor.vue
│   │   ├── HeadersEditor.vue
│   │   └── RequestActions.vue
│   ├── ResponsePanel.vue
│   │   ├── ResponseViewer.vue
│   │   ├── ResponseHeaders.vue
│   │   └── ResponseMetrics.vue
│   └── Sidebar.vue
│       ├── CollectionsList.vue
│       ├── HistoryList.vue
│       └── EnvironmentsList.vue
```

### State Management

The application uses Pinia for state management with three main stores:

1. **RequestStore**: Manages current request state and execution
2. **DataStore**: Handles collections, history, and environments
3. **UIStore**: Controls UI state, themes, and user preferences

### Database Schema

The application uses IndexedDB with the following tables:

- **history**: Request history with responses
- **collections**: Request collections
- **requests**: Saved requests within collections
- **environments**: Environment variables

### Offline-First Architecture

1. **Local Storage**: All data stored in IndexedDB
2. **Service Worker**: Caches application resources
3. **Background Sync**: Syncs data when connection is restored
4. **Conflict Resolution**: Handles data conflicts during sync

## 🧪 Development

### Running Tests

**Frontend tests:**
```bash
cd frontend
npm run test:unit      # Unit tests
npm run test:e2e       # E2E tests
```

**Backend tests:**
```bash
cd backend
cargo test
```

### Code Quality

**Frontend linting:**
```bash
npm run lint           # ESLint
npm run format         # Prettier
```

**Rust formatting:**
```bash
cargo fmt
cargo clippy
```

### Building for Production

**Backend:**
```bash
cd backend
cargo build --release
```

**Frontend:**
```bash
cd frontend
npm run build
```

### Development Server with Hot Reload

The development setup includes:
- **Vite HMR**: Hot module replacement for Vue components
- **Cargo Watch**: Auto-restart backend on file changes
- **TypeScript**: Real-time type checking
- **ESLint**: Real-time linting

## 📱 Progressive Web App

HTTPRest.dev is built as a Progressive Web App (PWA) with the following features:

### Installation

1. **Desktop**: Click the install button in the browser address bar
2. **Mobile**: Use "Add to Home Screen" from the browser menu
3. **Offline**: Works fully offline after installation

### PWA Features

- **App Manifest**: Defined in `frontend/public/manifest.json`
- **Service Worker**: Caches resources for offline use
- **App Shortcuts**: Quick access to key features
- **File Handlers**: Associate with `.httprest` files
- **Protocol Handlers**: Handle `web+httprest://` URLs

### Offline Capabilities

- **Request Creation**: Create and edit requests offline
- **Data Persistence**: All data saved locally
- **History Access**: View complete request history
- **Collection Management**: Organize requests offline
- **Environment Variables**: Use variables offline

## 🔒 Security Considerations

### CORS Handling

The backend proxy server handles CORS restrictions by:
- Acting as an intermediary between frontend and external APIs
- Adding appropriate CORS headers
- Filtering sensitive headers
- Preventing header injection attacks

### Data Security

- **Local Storage**: All sensitive data stored locally
- **No Cloud Sync**: No data transmitted to external servers
- **Secure Headers**: Implements security headers
- **Input Validation**: Validates all user inputs

### Best Practices

1. **Use HTTPS**: Always use HTTPS in production
2. **Validate Inputs**: Sanitize all user inputs
3. **Secure Headers**: Implement proper security headers
4. **Regular Updates**: Keep dependencies up to date

## 🚀 Deployment

### Backend Deployment

**Using Docker:**
```dockerfile
FROM rust:1.70 as builder
WORKDIR /app
COPY backend/ .
RUN cargo build --release

FROM debian:bookworm-slim
COPY --from=builder /app/target/release/api-client-proxy /usr/local/bin/
EXPOSE 8000
CMD ["api-client-proxy"]
```

**Using systemd:**
```ini
[Unit]
Description=HTTPRest.dev Backend
After=network.target

[Service]
Type=simple
User=httprest
ExecStart=/usr/local/bin/api-client-proxy
Restart=always

[Install]
WantedBy=multi-user.target
```

### Frontend Deployment

**Static Hosting:**
```bash
npm run build
# Deploy dist/ folder to static hosting
```

**Docker:**
```dockerfile
FROM node:18-alpine as builder
WORKDIR /app
COPY frontend/ .
RUN npm ci && npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
```

## 🐛 Troubleshooting

### Common Issues

#### Backend Won't Start

**Problem**: `cargo run` fails with compilation errors

**Solution**:
1. Update Rust: `rustup update`
2. Clear cache: `cargo clean`
3. Check Rust version: `rustc --version` (should be 1.70+)

#### Frontend Build Fails

**Problem**: `npm run build` fails with dependency errors

**Solution**:
1. Delete `node_modules`: `rm -rf node_modules`
2. Clear npm cache: `npm cache clean --force`
3. Reinstall: `npm install`
4. Check Node.js version: `node --version` (should be 18+)

#### CORS Issues

**Problem**: Requests fail with CORS errors

**Solution**:
1. Ensure backend is running on port 8000
2. Check Vite proxy configuration in `vite.config.ts`
3. Verify backend CORS settings in `main.rs`

#### Database Issues

**Problem**: Data not persisting or loading

**Solution**:
1. Clear browser storage: DevTools → Application → Storage → Clear
2. Check IndexedDB permissions
3. Verify database schema in `src/lib/db.ts`

#### Performance Issues

**Problem**: App runs slowly or uses too much memory

**Solution**:
1. Clear request history: Settings → Clear History
2. Reduce history limit in settings
3. Close unused browser tabs
4. Update browser to latest version

### Port Conflicts

**Backend Port 8000 in use:**
```bash
# Find process using port 8000
lsof -i :8000
# Kill process
kill -9 <PID>
```

**Frontend Port 5173 in use:**
```bash
# Vite will automatically try next available port
npm run dev
```

### Build Errors

**Rust compilation errors:**
```bash
# Update Rust toolchain
rustup update
# Install additional components
rustup component add clippy rustfmt
```

**TypeScript errors:**
```bash
# Check TypeScript version
npx tsc --version
# Run type checking
npm run type-check
```

## 🤝 Contributing

We welcome contributions to HTTPRest.dev! Please see our [Contributing Guide](CONTRIBUTING.md) for details on:

- Code of conduct
- Development workflow
- Coding standards
- Testing requirements
- Pull request process

### Quick Contributing Steps

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Add tests for new functionality
5. Run tests: `npm test` and `cargo test`
6. Commit changes: `git commit -m 'Add amazing feature'`
7. Push to branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Vue.js](https://vuejs.org/) - Progressive JavaScript framework
- [Rust](https://rust-lang.org/) - Systems programming language
- [Axum](https://github.com/tokio-rs/axum) - Web framework for Rust
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [Dexie](https://dexie.org/) - IndexedDB wrapper library
- [Vite](https://vitejs.dev/) - Fast build tool

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Troubleshooting](#-troubleshooting) section
2. Search existing [Issues](https://github.com/yourusername/httprest.dev/issues)
3. Create a new [Issue](https://github.com/yourusername/httprest.dev/issues/new)
4. Join our [Discord](https://discord.gg/httprest) community

## 🗺 Roadmap

- [ ] GraphQL support
- [ ] WebSocket testing
- [ ] Team collaboration features
- [ ] Request automation and testing
- [ ] API documentation generation
- [ ] Performance monitoring
- [ ] Plugin system
- [ ] Cloud synchronization (optional)

---

**HTTPRest.dev** - Built with ❤️ for developers who love clean, efficient API testing tools.