-- Migration: 0003_seed_data.sql
-- Description: Comprehensive seed data for mock server platform testing
-- This migration creates sample data for workspaces, collections, mocks, routes, examples, and API keys

BEGIN;

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ================================================
-- FORWARD MIGRATION: INSERT SEED DATA
-- ================================================

-- Use deterministic UUIDs for consistency in testing
-- Note: In production, these would be generated dynamically

-- Clear existing data (in reverse dependency order) to ensure clean state
DELETE FROM public.logs WHERE mock_id IN (
    SELECT id FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);
DELETE FROM public.examples WHERE route_id IN (
    SELECT r.id FROM public.routes r 
    JOIN public.mocks m ON r.mock_id = m.id 
    WHERE m.workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);
DELETE FROM public.routes WHERE mock_id IN (
    SELECT id FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);
DELETE FROM public.api_keys WHERE mock_id IN (
    SELECT id FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);
DELETE FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;
DELETE FROM public.environment_variables WHERE environment_id IN (
    SELECT id FROM public.environments WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);
DELETE FROM public.environments WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;
DELETE FROM public.requests WHERE collection_id IN (
    SELECT id FROM public.collections WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);
DELETE FROM public.collections WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;
DELETE FROM public.workspace_memberships WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;
DELETE FROM public.workspaces WHERE id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;

-- 1. WORKSPACES AND MEMBERSHIPS
INSERT INTO public.workspaces (id, name, created_at) VALUES 
(
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'Demo Workspace',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Note: In real usage, user would be created via Supabase Auth
-- For testing, we'll assume a demo user exists with this UUID
INSERT INTO public.workspace_memberships (workspace_id, user_id, role, created_at) VALUES 
(
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'demo-user-1234-5678-9012-345678901234'::uuid,
    'owner',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 2. ENVIRONMENT WITH VARIABLES
INSERT INTO public.environments (id, workspace_id, name, created_at) VALUES 
(
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'Development',
    '2024-01-01T00:00:00Z'::timestamptz
);

INSERT INTO public.environment_variables (environment_id, key, value, secret) VALUES 
(
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'API_VERSION',
    'v1',
    false
),
(
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'BASE_URL',
    'https://api.demo.com',
    false
),
(
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'SECRET_API_KEY',
    'demo_secret_123',
    true
);

-- 3. COLLECTIONS
INSERT INTO public.collections (id, workspace_id, name, description, version, created_at) VALUES 
(
    'ecommerce-coll-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'E-commerce Collection',
    'Sample collection for e-commerce API testing',
    '1.0.0',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'internal-coll-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'Internal APIs Collection',
    'Sample collection for internal API testing',
    '1.0.0',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 4. SAMPLE REQUESTS (for collections)
INSERT INTO public.requests (id, collection_id, method, path, headers, body, created_at) VALUES 
(
    'req-products-get-1234-5678-9012-345678901234'::uuid,
    'ecommerce-coll-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/products',
    '{"Content-Type": "application/json"}'::jsonb,
    NULL,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'req-product-by-id-1234-5678-9012-345678901234'::uuid,
    'ecommerce-coll-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/products/123',
    '{"Content-Type": "application/json"}'::jsonb,
    NULL,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'req-cart-add-item-1234-5678-9012-345678901234'::uuid,
    'ecommerce-coll-1234-5678-9012-345678901234'::uuid,
    'POST',
    '/cart/items',
    '{"Content-Type": "application/json"}'::jsonb,
    '{"productId": "123", "quantity": 2}'::jsonb,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 5. MOCKS
INSERT INTO public.mocks (
    id, workspace_id, collection_id, environment_id, name, base_url, 
    visibility, runtime_latency_mode, fixed_ms, 
    default_example_strategy, created_at
) VALUES 
(
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'ecommerce-coll-1234-5678-9012-345678901234'::uuid,
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'E-commerce API',
    'ecommerce-api.mock.httprest.dev',
    'public',
    'fixed',
    100,
    'first',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'internal-coll-1234-5678-9012-345678901234'::uuid,
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'Internal User Service',
    'internal-api.mock.httprest.dev',
    'private',
    'range',
    NULL,
    'statusPreferred',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Set range latency for internal mock
UPDATE public.mocks SET min_ms = 50, max_ms = 200, status_preferred = 200 
WHERE id = 'mock-internal-1234-5678-9012-345678901234'::uuid;

-- 6. API KEYS FOR PRIVATE MOCK
-- API Key for Internal User Service (private mock)
-- Plain key for testing: msk_demo_live_1234567890abcdef
-- This is hashed using SHA-256
INSERT INTO public.api_keys (id, mock_id, prefix, hashed_key, scopes, created_at) VALUES 
(
    'apikey-internal-1234-5678-9012-345678901234'::uuid,
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'msk_demo_',
    encode(digest('live_1234567890abcdef', 'sha256'), 'hex'),
    ARRAY['runtime:read', 'logs:read']::text[],
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 7. ROUTES FOR E-COMMERCE API (PUBLIC MOCK)
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-products-list-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/products',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'route-product-by-id-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/products/:id',
    5,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'route-cart-get-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/cart',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'route-cart-add-item-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'POST',
    '/cart/items',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'route-user-profile-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/users/:id/profile',
    5,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 8. ROUTES FOR INTERNAL API (PRIVATE MOCK)
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-internal-users-1234-5678-9012-345678901234'::uuid,
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/internal/users',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'route-internal-user-create-1234-5678-9012-345678901234'::uuid,
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'POST',
    '/internal/users',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'route-health-check-1234-5678-9012-345678901234'::uuid,
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/health',
    20,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 9. EXAMPLES FOR E-COMMERCE API ROUTES
-- GET /products examples
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-products-success-1234-5678-9012-345678901234'::uuid,
    'route-products-list-1234-5678-9012-345678901234'::uuid,
    'Products List Success',
    200,
    '{"Content-Type": "application/json", "Cache-Control": "max-age=300", "X-API-Version": "{{ env.API_VERSION }}"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "products": [
      {
        "id": "1",
        "name": "Wireless Bluetooth Headphones",
        "description": "Premium quality wireless headphones with noise cancellation",
        "price": 199.99,
        "currency": "USD",
        "category": "Electronics",
        "inStock": true,
        "stockQuantity": 25,
        "images": ["{{ env.BASE_URL }}/images/headphones-1.jpg"],
        "rating": 4.5,
        "reviews": 128
      },
      {
        "id": "2", 
        "name": "Gaming Mechanical Keyboard",
        "description": "RGB backlit mechanical keyboard for gaming",
        "price": 149.99,
        "currency": "USD",
        "category": "Electronics",
        "inStock": true,
        "stockQuantity": 15,
        "images": ["{{ env.BASE_URL }}/images/keyboard-1.jpg"],
        "rating": 4.8,
        "reviews": 89
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 2,
      "hasMore": false
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-products-empty-1234-5678-9012-345678901234'::uuid,
    'route-products-list-1234-5678-9012-345678901234'::uuid,
    'Products List Empty',
    200,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "products": [],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 0,
      "hasMore": false
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-products-error-1234-5678-9012-345678901234'::uuid,
    'route-products-list-1234-5678-9012-345678901234'::uuid,
    'Products List Server Error',
    500,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "error",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Unable to retrieve products at this time",
    "details": "Database connection timeout"
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- GET /products/:id examples  
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-product-by-id-success-1234-5678-9012-345678901234'::uuid,
    'route-product-by-id-1234-5678-9012-345678901234'::uuid,
    'Product Details Success',
    200,
    '{"Content-Type": "application/json", "Cache-Control": "max-age=600"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "product": {
      "id": "{{ request.path.id }}",
      "name": "Wireless Bluetooth Headphones",
      "description": "Premium quality wireless headphones with advanced noise cancellation",
      "price": 199.99,
      "currency": "USD",
      "category": "Electronics",
      "brand": "AudioTech Pro",
      "inStock": true,
      "stockQuantity": 25,
      "rating": 4.5,
      "reviews": 128
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-product-not-found-1234-5678-9012-345678901234'::uuid,
    'route-product-by-id-1234-5678-9012-345678901234'::uuid,
    'Product Not Found',
    404,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "error",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "error": {
    "code": "PRODUCT_NOT_FOUND",
    "message": "Product with ID {{ request.path.id }} not found"
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Additional examples for cart and user routes (condensed for migration)
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-cart-with-items-1234-5678-9012-345678901234'::uuid,
    'route-cart-get-1234-5678-9012-345678901234'::uuid,
    'Cart With Items',
    200,
    '{"Content-Type": "application/json"}'::jsonb,
    '{"status": "success", "timestamp": "{{ now.iso }}", "data": {"cart": {"items": [{"productId": "1", "quantity": 2, "price": 199.99}], "total": 399.98}}}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-cart-add-success-1234-5678-9012-345678901234'::uuid,
    'route-cart-add-item-1234-5678-9012-345678901234'::uuid,
    'Item Added Successfully',
    201,
    '{"Content-Type": "application/json"}'::jsonb,
    '{"status": "success", "timestamp": "{{ now.iso }}", "message": "Item added to cart", "data": {"cartItem": {"id": "{{ uuid.v4 }}", "productId": "{{ request.body.productId }}", "quantity": "{{ request.body.quantity }}"}}}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-user-profile-success-1234-5678-9012-345678901234'::uuid,
    'route-user-profile-1234-5678-9012-345678901234'::uuid,
    'User Profile Success',
    200,
    '{"Content-Type": "application/json"}'::jsonb,
    '{"status": "success", "timestamp": "{{ now.iso }}", "data": {"user": {"id": "{{ request.path.id }}", "username": "demo_user", "email": "demo@example.com", "profile": {"firstName": "Demo", "lastName": "User"}}}}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 10. EXAMPLES FOR INTERNAL API ROUTES
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-internal-users-success-1234-5678-9012-345678901234'::uuid,
    'route-internal-users-1234-5678-9012-345678901234'::uuid,
    'Internal Users Success',
    200,
    '{"Content-Type": "application/json", "X-Internal-API": "true"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "users": [
      {
        "id": "internal-001",
        "username": "john.doe",
        "email": "john.doe@company.internal",
        "role": "admin",
        "department": "Engineering",
        "status": "active"
      },
      {
        "id": "internal-002", 
        "username": "jane.smith",
        "email": "jane.smith@company.internal",
        "role": "editor",
        "department": "Product",
        "status": "active"
      }
    ]
  },
  "metadata": {
    "apiKey": "{{ env.SECRET_API_KEY }}",
    "environment": "development"
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-internal-users-forbidden-1234-5678-9012-345678901234'::uuid,
    'route-internal-users-1234-5678-9012-345678901234'::uuid,
    'Insufficient Permissions',
    403,
    '{"Content-Type": "application/json"}'::jsonb,
    '{"status": "error", "timestamp": "{{ now.iso }}", "error": {"code": "INSUFFICIENT_PERMISSIONS", "message": "Access denied: insufficient permissions for internal user data"}}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-internal-user-created-1234-5678-9012-345678901234'::uuid,
    'route-internal-user-create-1234-5678-9012-345678901234'::uuid,
    'User Created Successfully',
    201,
    '{"Content-Type": "application/json"}'::jsonb,
    '{"status": "success", "timestamp": "{{ now.iso }}", "message": "Internal user created successfully", "data": {"user": {"id": "{{ uuid.v4 }}", "username": "{{ request.body.username }}", "email": "{{ request.body.email }}"}}}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-health-ok-1234-5678-9012-345678901234'::uuid,
    'route-health-check-1234-5678-9012-345678901234'::uuid,
    'Health Check OK',
    200,
    '{"Content-Type": "application/json", "Cache-Control": "no-cache"}'::jsonb,
    '{
  "status": "healthy",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "data": {
    "service": "Internal User Service",
    "version": "{{ env.API_VERSION }}",
    "environment": "development",
    "database": {"status": "connected", "responseTime": "12ms"},
    "cache": {"status": "connected", "responseTime": "3ms"}
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-health-degraded-1234-5678-9012-345678901234'::uuid,
    'route-health-check-1234-5678-9012-345678901234'::uuid,
    'Health Check Degraded',
    503,
    '{"Content-Type": "application/json", "Retry-After": "30"}'::jsonb,
    '{"status": "degraded", "timestamp": "{{ now.iso }}", "data": {"service": "Internal User Service", "issues": ["Database response time above threshold", "Cache service unavailable"]}}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- 11. UPDATE ROUTES WITH DEFAULT EXAMPLES
UPDATE public.routes SET default_example_id = 'example-products-success-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-products-list-1234-5678-9012-345678901234'::uuid;

UPDATE public.routes SET default_example_id = 'example-product-by-id-success-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-product-by-id-1234-5678-9012-345678901234'::uuid;

UPDATE public.routes SET default_example_id = 'example-cart-with-items-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-cart-get-1234-5678-9012-345678901234'::uuid;

UPDATE public.routes SET default_example_id = 'example-cart-add-success-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-cart-add-item-1234-5678-9012-345678901234'::uuid;

UPDATE public.routes SET default_example_id = 'example-user-profile-success-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-user-profile-1234-5678-9012-345678901234'::uuid;

UPDATE public.routes SET default_example_id = 'example-internal-users-success-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-internal-users-1234-5678-9012-345678901234'::uuid;

UPDATE public.routes SET default_example_id = 'example-internal-user-created-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-internal-user-create-1234-5678-9012-345678901234'::uuid;

UPDATE public.routes SET default_example_id = 'example-health-ok-1234-5678-9012-345678901234'::uuid 
WHERE id = 'route-health-check-1234-5678-9012-345678901234'::uuid;

COMMIT;

-- ================================================
-- ROLLBACK MIGRATION: REMOVE SEED DATA  
-- ================================================
-- Uncomment and run this section to rollback the seed data

/*
BEGIN;

-- Remove seed data in reverse dependency order
DELETE FROM public.logs WHERE mock_id IN (
    SELECT id FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);

DELETE FROM public.examples WHERE route_id IN (
    SELECT r.id FROM public.routes r 
    JOIN public.mocks m ON r.mock_id = m.id 
    WHERE m.workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);

DELETE FROM public.routes WHERE mock_id IN (
    SELECT id FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);

DELETE FROM public.api_keys WHERE mock_id IN (
    SELECT id FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);

DELETE FROM public.mocks WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;

DELETE FROM public.environment_variables WHERE environment_id IN (
    SELECT id FROM public.environments WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);

DELETE FROM public.environments WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;

DELETE FROM public.requests WHERE collection_id IN (
    SELECT id FROM public.collections WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid
);

DELETE FROM public.collections WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;

DELETE FROM public.workspace_memberships WHERE workspace_id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;

DELETE FROM public.workspaces WHERE id = 'demo-workspace-1234-5678-9012-345678901234'::uuid;

COMMIT;
*/