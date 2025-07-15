# Contributing to HTTPRest.dev

We're excited that you're interested in contributing to HTTPRest.dev! This document outlines the process for contributing to the project and provides guidelines to help ensure a smooth collaboration.

## 📋 Table of Contents

- [Code of Conduct](#-code-of-conduct)
- [Getting Started](#-getting-started)
- [Development Setup](#-development-setup)
- [Development Workflow](#-development-workflow)
- [Coding Standards](#-coding-standards)
- [Testing Guidelines](#-testing-guidelines)
- [Pull Request Process](#-pull-request-process)
- [Issue Reporting](#-issue-reporting)
- [Architecture Guidelines](#-architecture-guidelines)
- [Performance Considerations](#-performance-considerations)
- [Security Guidelines](#-security-guidelines)
- [Documentation](#-documentation)
- [Community](#-community)

## 🤝 Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct:

### Our Pledge

We pledge to make participation in our project a harassment-free experience for everyone, regardless of age, body size, disability, ethnicity, gender identity and expression, level of experience, nationality, personal appearance, race, religion, or sexual identity and orientation.

### Our Standards

**Positive behavior includes:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints and experiences
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Unacceptable behavior includes:**
- Trolling, insulting/derogatory comments, and personal or political attacks
- Public or private harassment
- Publishing others' private information without explicit permission
- Other conduct which could reasonably be considered inappropriate in a professional setting

### Enforcement

Instances of abusive, harassing, or otherwise unacceptable behavior may be reported by contacting the project team. All complaints will be reviewed and investigated promptly and fairly.

## 🚀 Getting Started

### Prerequisites

Before contributing, ensure you have:

- **Node.js** 18.0 or higher
- **Rust** 1.70 or higher
- **Git** for version control
- A GitHub account
- A code editor (VS Code recommended)

### First-Time Setup

1. **Fork the repository**
   ```bash
   # Fork the repo on GitHub, then clone your fork
   git clone https://github.com/yourusername/httprest.dev.git
   cd httprest.dev
   ```

2. **Add upstream remote**
   ```bash
   git remote add upstream https://github.com/originalusername/httprest.dev.git
   ```

3. **Set up development environment**
   ```bash
   # Backend setup
   cd backend
   cargo build
   
   # Frontend setup
   cd ../frontend
   npm install
   ```

4. **Verify setup**
   ```bash
   # Start backend
   cd backend
   cargo run
   
   # In another terminal, start frontend
   cd frontend
   npm run dev
   ```

## 🛠 Development Setup

### Recommended VS Code Extensions

- **Rust-analyzer** - Rust language support
- **Vue Language Features (Volar)** - Vue 3 support
- **TypeScript Vue Plugin (Volar)** - TypeScript support for Vue
- **Tailwind CSS IntelliSense** - CSS utility suggestions
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Thunder Client** - API testing (optional)

### Environment Configuration

Create environment files:

**Backend (.env in backend directory):**
```env
RUST_LOG=debug
SERVER_PORT=8000
SERVER_HOST=127.0.0.1
```

**Frontend (.env in frontend directory):**
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_APP_NAME=HTTPRest.dev
VITE_APP_VERSION=1.0.0
VITE_ENABLE_DEVTOOLS=true
```

### Development Scripts

**Backend:**
```bash
cargo run              # Start development server
cargo test             # Run tests
cargo clippy           # Lint code
cargo fmt              # Format code
cargo build --release  # Build for production
```

**Frontend:**
```bash
npm run dev           # Start development server
npm run build         # Build for production
npm run preview       # Preview production build
npm run test:unit     # Run unit tests
npm run test:e2e      # Run e2e tests
npm run lint          # Lint code
npm run format        # Format code
npm run type-check    # Type checking
```

## 🔄 Development Workflow

### Branch Naming Convention

Use descriptive branch names with prefixes:

- **feature/**: New features (`feature/add-graphql-support`)
- **fix/**: Bug fixes (`fix/cors-header-issue`)
- **docs/**: Documentation updates (`docs/update-api-guide`)
- **refactor/**: Code refactoring (`refactor/request-store-cleanup`)
- **test/**: Test-related changes (`test/add-integration-tests`)
- **chore/**: Maintenance tasks (`chore/update-dependencies`)

### Commit Message Format

Follow the Conventional Commits specification:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Examples:**
```
feat(api): add GraphQL support
fix(ui): resolve sidebar collapse issue
docs(readme): update installation instructions
refactor(store): simplify request state management
test(unit): add tests for environment variables
chore(deps): update Vue to 3.4.0
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

### Development Process

1. **Create feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make changes**
   - Write code following coding standards
   - Add tests for new functionality
   - Update documentation as needed

3. **Test your changes**
   ```bash
   # Frontend tests
   npm run test:unit
   npm run test:e2e
   npm run lint
   
   # Backend tests
   cargo test
   cargo clippy
   ```

4. **Commit changes**
   ```bash
   git add .
   git commit -m "feat(scope): add new feature"
   ```

5. **Push and create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

## 📝 Coding Standards

### TypeScript/Vue Standards

**File Structure:**
```vue
<script setup lang="ts">
// Imports (external first, then internal)
import { ref, computed } from 'vue'
import { useStore } from '@/stores/store'

// Types
interface ComponentProps {
  title: string
  isVisible?: boolean
}

// Props and emits
const props = withDefaults(defineProps<ComponentProps>(), {
  isVisible: true
})

// Reactive data
const isLoading = ref(false)

// Computed properties
const displayTitle = computed(() => props.title.toUpperCase())

// Methods
function handleClick() {
  // Implementation
}
</script>

<template>
  <div class="component-container">
    <h1 class="text-xl font-bold">{{ displayTitle }}</h1>
  </div>
</template>

<style scoped>
/* Component-specific styles */
</style>
```

**Naming Conventions:**
- **Components**: PascalCase (`RequestPanel.vue`)
- **Props**: camelCase (`isVisible`)
- **Events**: kebab-case (`@item-selected`)
- **CSS Classes**: kebab-case (`request-panel`)
- **Files**: kebab-case (`request-panel.vue`)

**TypeScript Guidelines:**
- Use explicit types for function parameters and return values
- Prefer interfaces over types for object shapes
- Use generics for reusable components
- Avoid `any` type - use `unknown` or specific types

### Rust Standards

**Code Style:**
```rust
// Use descriptive names
fn handle_proxy_request(payload: ProxyRequest) -> Result<ProxyResponse, Error> {
    // Implementation
}

// Prefer early returns
fn validate_request(request: &ProxyRequest) -> Result<(), ValidationError> {
    if request.url.is_empty() {
        return Err(ValidationError::EmptyUrl);
    }
    
    if !request.method.is_valid() {
        return Err(ValidationError::InvalidMethod);
    }
    
    Ok(())
}

// Use meaningful error types
#[derive(Debug, thiserror::Error)]
enum ValidationError {
    #[error("URL cannot be empty")]
    EmptyUrl,
    #[error("Invalid HTTP method")]
    InvalidMethod,
}
```

**Rust Guidelines:**
- Use `cargo fmt` for consistent formatting
- Run `cargo clippy` and fix all warnings
- Use descriptive error types instead of generic errors
- Prefer `Result<T, E>` over panicking
- Use `#[derive(Debug)]` for all structs and enums

### CSS/Tailwind Standards

**Class Organization:**
```vue
<template>
  <!-- Layout classes first, then styling -->
  <div class="flex flex-col gap-4 p-4 bg-white rounded-lg shadow-md">
    <!-- Use semantic class names -->
    <button class="btn btn-primary">
      Click me
    </button>
  </div>
</template>

<style scoped>
/* Custom components with @apply */
.btn {
  @apply px-4 py-2 rounded font-medium transition-colors;
}

.btn-primary {
  @apply bg-blue-500 text-white hover:bg-blue-600;
}
</style>
```

## 🧪 Testing Guidelines

### Frontend Testing

**Unit Tests (Vitest):**
```typescript
// RequestStore.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { useRequestStore } from '@/stores/requestStore'

describe('RequestStore', () => {
  let store: ReturnType<typeof useRequestStore>

  beforeEach(() => {
    store = useRequestStore()
  })

  it('should initialize with default values', () => {
    expect(store.currentRequest.method).toBe('GET')
    expect(store.currentRequest.url).toBe('')
  })

  it('should update request method', () => {
    store.setMethod('POST')
    expect(store.currentRequest.method).toBe('POST')
  })
})
```

**Component Tests:**
```typescript
// RequestPanel.test.ts
import { mount } from '@vue/test-utils'
import RequestPanel from '@/components/RequestPanel.vue'

describe('RequestPanel', () => {
  it('renders correctly', () => {
    const wrapper = mount(RequestPanel, {
      props: {
        title: 'Test Panel'
      }
    })
    
    expect(wrapper.find('h1').text()).toBe('Test Panel')
  })
})
```

**E2E Tests (Playwright):**
```typescript
// e2e/request-flow.spec.ts
import { test, expect } from '@playwright/test'

test('should create and send request', async ({ page }) => {
  await page.goto('/')
  
  // Fill request form
  await page.fill('[data-testid="url-input"]', 'https://api.example.com/users')
  await page.selectOption('[data-testid="method-select"]', 'GET')
  
  // Send request
  await page.click('[data-testid="send-button"]')
  
  // Verify response
  await expect(page.locator('[data-testid="response-body"]')).toBeVisible()
})
```

### Backend Testing

**Unit Tests:**
```rust
#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;
    use axum::http::{Request, StatusCode};
    use tower::ServiceExt;

    #[tokio::test]
    async fn test_proxy_endpoint() {
        let app = create_app();
        
        let request = Request::builder()
            .method("POST")
            .uri("/proxy")
            .header("content-type", "application/json")
            .body(Body::from(r#"{"method":"GET","url":"https://httpbin.org/get","headers":{}}"#))
            .unwrap();

        let response = app.oneshot(request).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK);
    }
}
```

**Integration Tests:**
```rust
// tests/integration_test.rs
use std::collections::HashMap;
use serde_json::json;

#[tokio::test]
async fn test_full_proxy_flow() {
    let client = reqwest::Client::new();
    
    let payload = json!({
        "method": "GET",
        "url": "https://httpbin.org/get",
        "headers": {}
    });
    
    let response = client
        .post("http://localhost:8000/proxy")
        .json(&payload)
        .send()
        .await
        .unwrap();
    
    assert_eq!(response.status(), 200);
}
```

### Test Coverage

- **Minimum coverage**: 80% for new code
- **Critical paths**: 90% coverage required
- **UI components**: Test user interactions
- **API endpoints**: Test all success and error scenarios
- **Store logic**: Test all state mutations

## 📋 Pull Request Process

### PR Preparation

1. **Update from main**
   ```bash
   git checkout main
   git pull upstream main
   git checkout feature/your-feature
   git rebase main
   ```

2. **Run full test suite**
   ```bash
   # Frontend
   npm run test:unit
   npm run test:e2e
   npm run lint
   npm run type-check
   
   # Backend
   cargo test
   cargo clippy
   cargo fmt --check
   ```

3. **Update documentation**
   - Update README.md if needed
   - Add JSDoc comments for new functions
   - Update API documentation

### PR Guidelines

**PR Title:**
Use descriptive titles that explain the change:
- ✅ "Add GraphQL endpoint support"
- ✅ "Fix CORS header issue in proxy"
- ❌ "Update code"
- ❌ "Fix bug"

**PR Description Template:**
```markdown
## Description
Brief description of the changes made.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update
- [ ] Performance improvement
- [ ] Code refactoring

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed
- [ ] E2E tests added/updated

## Screenshots (if applicable)
Add screenshots for UI changes.

## Checklist
- [ ] Code follows project coding standards
- [ ] Tests pass locally
- [ ] Documentation updated
- [ ] No breaking changes (or breaking changes documented)
- [ ] Performance impact considered
```

### Review Process

1. **Automated checks** must pass
2. **Code review** by at least one maintainer
3. **Testing** on different environments
4. **Documentation** review if applicable
5. **Approval** from project maintainers

### Merge Requirements

- All CI checks pass
- At least one approved review
- No merge conflicts
- All requested changes addressed
- Documentation updated

## 🐛 Issue Reporting

### Bug Reports

Use the bug report template:

```markdown
**Bug Description**
A clear description of what the bug is.

**Steps to Reproduce**
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected Behavior**
A clear description of what you expected to happen.

**Actual Behavior**
What actually happened.

**Screenshots**
If applicable, add screenshots to help explain your problem.

**Environment**
- OS: [e.g. iOS]
- Browser: [e.g. chrome, safari]
- Version: [e.g. 22]

**Additional Context**
Add any other context about the problem here.
```

### Feature Requests

Use the feature request template:

```markdown
**Feature Description**
A clear description of what you want to happen.

**Problem Statement**
What problem does this feature solve?

**Proposed Solution**
Describe the solution you'd like.

**Alternatives Considered**
A clear description of any alternative solutions or features you've considered.

**Additional Context**
Add any other context or screenshots about the feature request here.
```

## 🏗 Architecture Guidelines

### Frontend Architecture

**Component Structure:**
```
src/
├── components/
│   ├── ui/              # Reusable UI components
│   ├── features/        # Feature-specific components
│   └── layout/          # Layout components
├── stores/              # Pinia stores
├── lib/                 # Utility functions
├── types/               # TypeScript definitions
└── assets/              # Static assets
```

**State Management:**
- Use Pinia for global state
- Keep component-specific state local
- Use composables for shared logic
- Implement proper error handling

**Component Guidelines:**
- Single responsibility principle
- Props down, events up
- Use TypeScript for type safety
- Implement proper accessibility

### Backend Architecture

**Code Organization:**
```
src/
├── main.rs              # Application entry point
├── handlers/            # Request handlers
├── models/              # Data structures
├── services/            # Business logic
└── utils/               # Helper functions
```

**Design Principles:**
- Separation of concerns
- Error handling with Result types
- Async/await for I/O operations
- Proper logging and monitoring

## ⚡ Performance Considerations

### Frontend Performance

- **Bundle size**: Keep bundle size under 500KB
- **Lazy loading**: Implement route-based code splitting
- **Caching**: Use appropriate caching strategies
- **Optimization**: Minimize re-renders and computations

### Backend Performance

- **Response times**: Keep response times under 100ms
- **Memory usage**: Monitor memory consumption
- **Connection pooling**: Reuse HTTP connections
- **Error handling**: Fail fast and gracefully

## 🔒 Security Guidelines

### Frontend Security

- **Input validation**: Validate all user inputs
- **XSS prevention**: Sanitize user-generated content
- **CSRF protection**: Implement CSRF tokens
- **Data exposure**: Don't expose sensitive data in client

### Backend Security

- **Input validation**: Validate all request data
- **CORS**: Implement proper CORS policies
- **Headers**: Set appropriate security headers
- **Rate limiting**: Implement rate limiting

## 📚 Documentation

### Code Documentation

**TypeScript:**
```typescript
/**
 * Sends an HTTP request through the proxy
 * @param request - The request configuration
 * @returns Promise resolving to the response
 * @throws {Error} When the request fails
 */
async function sendRequest(request: ProxyRequest): Promise<ProxyResponse> {
  // Implementation
}
```

**Rust:**
```rust
/// Handles proxy requests from the frontend
/// 
/// # Arguments
/// * `payload` - The request payload containing method, URL, headers, and body
/// 
/// # Returns
/// * `Result<Json<ProxyResponse>, StatusCode>` - The proxied response or error
/// 
/// # Errors
/// * Returns `StatusCode::BAD_REQUEST` for invalid methods
/// * Returns `StatusCode::INTERNAL_SERVER_ERROR` for proxy failures
async fn proxy_handler(Json(payload): Json<ProxyRequest>) -> Result<Json<ProxyResponse>, StatusCode> {
    // Implementation
}
```

### API Documentation

Keep API documentation up to date:
- Document all endpoints
- Include request/response examples
- Document error responses
- Provide usage examples

## 🌟 Community

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General discussions and questions
- **Discord**: Real-time chat (link in README)
- **Twitter**: Updates and announcements

### Getting Help

1. Check existing documentation
2. Search GitHub issues
3. Ask in GitHub Discussions
4. Join Discord for real-time help

### Recognition

Contributors will be:
- Listed in the README
- Mentioned in release notes
- Invited to join the core team (active contributors)

## 📄 License

By contributing to HTTPRest.dev, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to HTTPRest.dev! Your help makes this project better for everyone. 🚀