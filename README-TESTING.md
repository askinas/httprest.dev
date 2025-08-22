# Mock Server Testing Guide

This guide provides comprehensive instructions for testing the mock server platform using the seed data. The seed data creates realistic e-commerce and internal API scenarios to demonstrate all platform capabilities.

## Quick Start

### 1. Apply Seed Data

```bash
# Navigate to your Supabase project directory
cd supabase

# Apply the seed data migration
supabase db reset  # This applies all migrations including seed data
# OR apply specific migration
supabase db push --include-seed  # If seed flag is supported
# OR manually apply via SQL
psql -h localhost -p 54322 -U postgres -d postgres < migrations/0003_seed_data.sql
```

### 2. Start Mock Server

```bash
# Navigate to mock server directory
cd mock_server

# Start the development server
npm run dev
```

The mock server will be available at `http://localhost:3001`

## Seed Data Overview

The seed data creates:

### Demo Workspace
- **ID**: `demo-workspace-1234-5678-9012-345678901234`
- **Name**: "Demo Workspace"
- **Owner**: `demo-user-1234-5678-9012-345678901234` (assumed user)

### Environment: Development
- **API_VERSION**: `v1` (public)
- **BASE_URL**: `https://api.demo.com` (public)  
- **SECRET_API_KEY**: `demo_secret_123` (secret)

### Two Mock APIs

#### 1. E-commerce API (Public)
- **Mock ID**: `mock-ecommerce-1234-5678-9012-345678901234`
- **Base URL**: `ecommerce-api.mock.httprest.dev`
- **Visibility**: Public (no authentication required)
- **Latency**: Fixed 100ms

#### 2. Internal User Service (Private)
- **Mock ID**: `mock-internal-1234-5678-9012-345678901234`
- **Base URL**: `internal-api.mock.httprest.dev`
- **Visibility**: Private (requires API key)
- **API Key**: `msk_demo_live_1234567890abcdef`
- **Latency**: Random 50-200ms

## Testing Scenarios

### A. Public Mock Testing (E-commerce API)

#### 1. List Products

```bash
# Basic request - returns first/default example
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products" \
  -H "Accept: application/json"

# Expected: 200 OK with product list
```

#### 2. Get Product by ID

```bash
# Get specific product
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products/123" \
  -H "Accept: application/json"

# Expected: 200 OK with product details (ID will be templated as "123")
```

#### 3. Test Template Variables

```bash
# Request with path parameter
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products/456" \
  -H "Accept: application/json"

# Expected: Product details with ID "456" (from {{ request.path.id }})
```

#### 4. Request Specific Example by Name

```bash
# Request empty products list
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products" \
  -H "x-mock-example: Products List Empty"

# Expected: 200 OK with empty product array
```

#### 5. Request Specific Status Code

```bash
# Force 404 response
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products/999" \
  -H "x-mock-status: 404"

# Expected: 404 with product not found error
```

#### 6. Force Server Error

```bash
# Force 500 error response
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products" \
  -H "x-mock-example: Products List Server Error"

# Expected: 500 Internal Server Error
```

#### 7. Cart Operations

```bash
# Get cart contents
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/cart"

# Add item to cart with request body templating
curl -X POST "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/cart/items" \
  -H "Content-Type: application/json" \
  -d '{"productId": "123", "quantity": 2}'

# Expected: 201 Created with cart item (productId and quantity templated in response)
```

#### 8. User Profile

```bash
# Get user profile
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/users/user-456/profile"

# Expected: 200 OK with user profile (ID templated as "user-456")
```

### B. Private Mock Testing (Internal User Service)

#### 1. Access Without API Key (Should Fail)

```bash
# Try to access private endpoint without authentication
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/internal/users" \
  -v

# Expected: 401 Unauthorized or 403 Forbidden
```

#### 2. Access With Valid API Key

```bash
# List internal users with valid API key
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/internal/users" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef"

# Expected: 200 OK with internal users list
```

#### 3. Create Internal User

```bash
# Create new internal user
curl -X POST "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/internal/users" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "new.user",
    "email": "new.user@company.internal",
    "role": "editor",
    "department": "Marketing"
  }'

# Expected: 201 Created with user details templated from request body
```

#### 4. Health Check

```bash
# Check service health
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/health" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef"

# Expected: 200 OK with health status
```

#### 5. Request Different Examples

```bash
# Request degraded health status
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/health" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef" \
  -H "x-mock-example: Health Check Degraded"

# Expected: 503 Service Unavailable with degraded status
```

#### 6. Test Permissions Error

```bash
# Request forbidden response
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/internal/users" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef" \
  -H "x-mock-example: Insufficient Permissions"

# Expected: 403 Forbidden with permissions error
```

### C. Host-Based Routing (If Configured)

```bash
# Access via host-based routing (requires DNS setup or host file modification)
curl -X GET "http://ecommerce-api.mock.httprest.dev/products" \
  -H "Host: ecommerce-api.mock.httprest.dev"

curl -X GET "http://internal-api.mock.httprest.dev/health" \
  -H "Host: internal-api.mock.httprest.dev" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef"
```

### D. Debug Headers Testing

```bash
# Request with debug information
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products" \
  -H "x-mock-debug: true" \
  -v

# Expected: Additional debug headers in response:
# x-mock-route-id, x-mock-example-id, x-mock-latency, etc.
```

### E. Template Variables Testing

The mock server supports these template variables:

#### Environment Variables
```bash
# Test environment variable substitution
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products"
# Response should contain:
# - "apiVersion": "v1" (from {{ env.API_VERSION }})
# - Images URLs with "https://api.demo.com" (from {{ env.BASE_URL }})
```

#### Request Variables
```bash
# Test path parameter templating
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products/test-product-123"
# Response should contain product.id = "test-product-123"

# Test request body templating
curl -X POST "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/cart/items" \
  -H "Content-Type: application/json" \
  -d '{"productId": "unique-product-456", "quantity": 5}'
# Response should contain the exact productId and quantity from request
```

#### Dynamic Variables
```bash
# Test UUID and timestamp generation
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products"
# Response should contain:
# - "requestId": "<valid-uuid-v4>" (from {{ uuid.v4 }})
# - "timestamp": "<iso-date>" (from {{ now.iso }})
```

## Advanced Testing Scenarios

### 1. Route Priority Testing

```bash
# Test route matching priority (more specific routes should match first)
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products"      # Priority 10
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products/123"  # Priority 5 (more specific, should match first)
```

### 2. Latency Testing

```bash
# Test fixed latency (E-commerce API: 100ms)
time curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products"

# Test variable latency (Internal API: 50-200ms)
time curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/health" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef"
```

### 3. Example Selection Strategy Testing

```bash
# E-commerce API uses 'first' strategy (returns first example by default)
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products"

# Internal API uses 'statusPreferred' strategy with preferred status 200
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/internal/users" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef"
```

### 4. Content-Type Testing

```bash
# Test JSON responses
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products" \
  -H "Accept: application/json"

# Verify Content-Type headers in responses
curl -I "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products"
```

## Expected Behavior

### Response Headers
All responses should include:
- `Content-Type: application/json`
- `X-API-Version: v1` (from environment variable)
- Custom headers defined in examples (e.g., `Cache-Control`, `X-Internal-API`)

### Template Rendering
- `{{ env.* }}` variables should be replaced with environment values
- `{{ request.path.* }}` should contain path parameters
- `{{ request.body.* }}` should contain request body fields
- `{{ uuid.v4 }}` should generate valid UUID v4
- `{{ now.iso }}` should generate ISO timestamp

### Authentication
- Public mocks should work without authentication
- Private mocks should require valid API key in `Authorization: Bearer <key>` header
- Invalid API keys should return 401/403 errors

### Error Scenarios
- Non-existent routes should return 404
- Invalid API keys should return 401/403
- Server errors can be triggered with specific examples

## Troubleshooting

### Common Issues

1. **404 Not Found for valid routes**
   - Check mock server is running on correct port
   - Verify mock ID in URL path
   - Ensure migration was applied correctly

2. **401/403 for private mocks**
   - Verify API key: `msk_demo_live_1234567890abcdef`
   - Check `Authorization: Bearer` header format
   - Ensure mock visibility is set to 'private'

3. **Template variables not rendering**
   - Check environment variables are properly set
   - Verify request contains expected path parameters or body
   - Check template syntax in example bodies

4. **Unexpected latency**
   - E-commerce API: Fixed 100ms
   - Internal API: Random 50-200ms
   - Check `runtime_latency_mode` in mocks table

### Database Verification

```sql
-- Verify seed data was applied
SELECT w.name as workspace, m.name as mock_name, m.visibility, m.base_url 
FROM workspaces w 
JOIN mocks m ON w.id = m.workspace_id 
WHERE w.id = 'demo-workspace-1234-5678-9012-345678901234';

-- Check routes and examples
SELECT r.method, r.path_pattern, COUNT(e.id) as example_count
FROM routes r
LEFT JOIN examples e ON r.id = e.route_id
WHERE r.mock_id IN ('mock-ecommerce-1234-5678-9012-345678901234', 'mock-internal-1234-5678-9012-345678901234')
GROUP BY r.id, r.method, r.path_pattern
ORDER BY r.method, r.path_pattern;

-- Verify API keys
SELECT prefix, scopes, created_at 
FROM api_keys 
WHERE mock_id = 'mock-internal-1234-5678-9012-345678901234';
```

## Cleanup

To remove seed data:

```bash
# Uncomment and run the rollback section in 0003_seed_data.sql
# OR manually clean up
psql -h localhost -p 54322 -U postgres -d postgres -c "
DELETE FROM workspace_memberships WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234';
DELETE FROM workspaces WHERE id = 'demo-workspace-1234-5678-9012-345678901234';
"
```

This comprehensive testing guide covers all major features of the mock server platform using the provided seed data. Each test case demonstrates different aspects like authentication, templating, route matching, example selection, and error handling.