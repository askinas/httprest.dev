-- Comprehensive Seed Data for Mock Server Platform
-- This file creates sample data for end-to-end testing of all platform features

BEGIN;

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Use deterministic UUIDs for consistency in testing
-- Note: In production, these would be generated dynamically

-- Clear existing data (in reverse dependency order)
DELETE FROM public.logs;
DELETE FROM public.examples;
DELETE FROM public.routes;
DELETE FROM public.api_keys;
DELETE FROM public.mocks;
DELETE FROM public.environment_variables;
DELETE FROM public.environments;
DELETE FROM public.requests;
DELETE FROM public.collections;
DELETE FROM public.workspace_memberships;
DELETE FROM public.workspaces;

-- ================================================
-- 1. WORKSPACES AND MEMBERSHIPS
-- ================================================

-- Create demo workspace
INSERT INTO public.workspaces (id, name, created_at) VALUES 
(
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'Demo Workspace',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Note: In real usage, user would be created via Supabase Auth
-- For testing, we'll assume a demo user exists with this UUID
-- Demo user UUID: demo-user-1234-5678-9012-345678901234
INSERT INTO public.workspace_memberships (workspace_id, user_id, role, created_at) VALUES 
(
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'demo-user-1234-5678-9012-345678901234'::uuid,
    'owner',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- ================================================
-- 2. ENVIRONMENT WITH VARIABLES
-- ================================================

-- Create Development environment
INSERT INTO public.environments (id, workspace_id, name, created_at) VALUES 
(
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'Development',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Add environment variables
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

-- ================================================
-- 3. COLLECTIONS
-- ================================================

-- E-commerce Collection
INSERT INTO public.collections (id, workspace_id, name, description, version, created_at) VALUES 
(
    'ecommerce-coll-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'E-commerce Collection',
    'Sample collection for e-commerce API testing',
    '1.0.0',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Internal APIs Collection
INSERT INTO public.collections (id, workspace_id, name, description, version, created_at) VALUES 
(
    'internal-coll-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'Internal APIs Collection',
    'Sample collection for internal API testing',
    '1.0.0',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- ================================================
-- 4. SAMPLE REQUESTS (for collections)
-- ================================================

-- E-commerce requests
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

-- ================================================
-- 5. MOCKS
-- ================================================

-- Public Mock: E-commerce API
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
);

-- Private Mock: Internal User Service
INSERT INTO public.mocks (
    id, workspace_id, collection_id, environment_id, name, base_url,
    visibility, runtime_latency_mode, min_ms, max_ms,
    default_example_strategy, status_preferred, created_at
) VALUES 
(
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'demo-workspace-1234-5678-9012-345678901234'::uuid,
    'internal-coll-1234-5678-9012-345678901234'::uuid,
    'demo-env-dev-1234-5678-9012-345678901234'::uuid,
    'Internal User Service',
    'internal-api.mock.httprest.dev',
    'private',
    'range',
    50,
    200,
    'statusPreferred',
    200,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- ================================================
-- 6. API KEYS FOR PRIVATE MOCK
-- ================================================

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

-- ================================================
-- 7. ROUTES FOR E-COMMERCE API (PUBLIC MOCK)
-- ================================================

-- GET /products - List all products
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-products-list-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/products',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- GET /products/:id - Get product by ID
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-product-by-id-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/products/:id',
    5,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- GET /cart - Get cart contents
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-cart-get-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/cart',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- POST /cart/items - Add item to cart
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-cart-add-item-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'POST',
    '/cart/items',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- GET /users/:id/profile - Get user profile
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-user-profile-1234-5678-9012-345678901234'::uuid,
    'mock-ecommerce-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/users/:id/profile',
    5,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- ================================================
-- 8. ROUTES FOR INTERNAL API (PRIVATE MOCK)
-- ================================================

-- GET /internal/users - List internal users
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-internal-users-1234-5678-9012-345678901234'::uuid,
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/internal/users',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- POST /internal/users - Create internal user
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-internal-user-create-1234-5678-9012-345678901234'::uuid,
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'POST',
    '/internal/users',
    10,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- GET /health - Health check
INSERT INTO public.routes (id, mock_id, method, path_pattern, priority, created_at) VALUES 
(
    'route-health-check-1234-5678-9012-345678901234'::uuid,
    'mock-internal-1234-5678-9012-345678901234'::uuid,
    'GET',
    '/health',
    20,
    '2024-01-01T00:00:00Z'::timestamptz
);

-- ================================================
-- 9. EXAMPLES FOR E-COMMERCE API ROUTES
-- ================================================

-- Examples for GET /products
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
      },
      {
        "id": "3",
        "name": "Organic Cotton T-Shirt",
        "description": "Comfortable organic cotton t-shirt in various colors",
        "price": 29.99,
        "currency": "USD", 
        "category": "Clothing",
        "inStock": false,
        "stockQuantity": 0,
        "images": ["{{ env.BASE_URL }}/images/tshirt-1.jpg"],
        "rating": 4.2,
        "reviews": 45
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 3,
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
    '{"Content-Type": "application/json", "Cache-Control": "max-age=300"}'::jsonb,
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

-- Examples for GET /products/:id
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
      "description": "Premium quality wireless headphones with advanced noise cancellation technology. Perfect for music lovers and professionals.",
      "price": 199.99,
      "currency": "USD",
      "category": "Electronics",
      "subcategory": "Audio",
      "brand": "AudioTech Pro",
      "model": "AT-WH-2024",
      "inStock": true,
      "stockQuantity": 25,
      "images": [
        "{{ env.BASE_URL }}/images/headphones-1.jpg",
        "{{ env.BASE_URL }}/images/headphones-2.jpg",
        "{{ env.BASE_URL }}/images/headphones-3.jpg"
      ],
      "specifications": {
        "batteryLife": "30 hours",
        "chargingTime": "2 hours",
        "bluetoothVersion": "5.2",
        "noiseCancellation": true,
        "weight": "250g"
      },
      "rating": 4.5,
      "reviews": 128,
      "tags": ["wireless", "bluetooth", "noise-cancelling", "premium"]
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
    "message": "Product with ID {{ request.path.id }} not found",
    "details": "The requested product does not exist or has been removed"
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Examples for GET /cart
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-cart-with-items-1234-5678-9012-345678901234'::uuid,
    'route-cart-get-1234-5678-9012-345678901234'::uuid,
    'Cart With Items',
    200,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "cart": {
      "id": "{{ uuid.v4 }}",
      "userId": "user-123",
      "items": [
        {
          "id": "item-1",
          "productId": "1",
          "productName": "Wireless Bluetooth Headphones",
          "quantity": 2,
          "unitPrice": 199.99,
          "totalPrice": 399.98,
          "addedAt": "{{ now.iso }}"
        },
        {
          "id": "item-2",
          "productId": "2", 
          "productName": "Gaming Mechanical Keyboard",
          "quantity": 1,
          "unitPrice": 149.99,
          "totalPrice": 149.99,
          "addedAt": "{{ now.iso }}"
        }
      ],
      "summary": {
        "itemCount": 3,
        "subtotal": 549.97,
        "tax": 54.99,
        "shipping": 9.99,
        "total": 614.95
      },
      "currency": "USD"
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-cart-empty-1234-5678-9012-345678901234'::uuid,
    'route-cart-get-1234-5678-9012-345678901234'::uuid,
    'Empty Cart',
    200,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "cart": {
      "id": "{{ uuid.v4 }}",
      "userId": "user-123",
      "items": [],
      "summary": {
        "itemCount": 0,
        "subtotal": 0,
        "tax": 0,
        "shipping": 0,
        "total": 0
      },
      "currency": "USD"
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Examples for POST /cart/items
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-cart-add-success-1234-5678-9012-345678901234'::uuid,
    'route-cart-add-item-1234-5678-9012-345678901234'::uuid,
    'Item Added Successfully',
    201,
    '{"Content-Type": "application/json", "Location": "{{ env.BASE_URL }}/cart/items/{{ uuid.v4 }}"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "message": "Item added to cart successfully",
  "data": {
    "cartItem": {
      "id": "{{ uuid.v4 }}",
      "productId": "{{ request.body.productId }}",
      "productName": "Wireless Bluetooth Headphones",
      "quantity": "{{ request.body.quantity }}",
      "unitPrice": 199.99,
      "totalPrice": 399.98,
      "addedAt": "{{ now.iso }}"
    },
    "cartSummary": {
      "itemCount": 3,
      "total": 614.95
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-cart-add-error-1234-5678-9012-345678901234'::uuid,
    'route-cart-add-item-1234-5678-9012-345678901234'::uuid,
    'Invalid Product Error',
    400,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "error",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "error": {
    "code": "INVALID_PRODUCT",
    "message": "The specified product is not available",
    "details": "Product {{ request.body.productId }} is out of stock or discontinued",
    "validationErrors": [
      {
        "field": "productId",
        "message": "Product not found or unavailable"
      }
    ]
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Examples for GET /users/:id/profile
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-user-profile-success-1234-5678-9012-345678901234'::uuid,
    'route-user-profile-1234-5678-9012-345678901234'::uuid,
    'User Profile Success',
    200,
    '{"Content-Type": "application/json", "Cache-Control": "max-age=180"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "user": {
      "id": "{{ request.path.id }}",
      "username": "demo_user",
      "email": "demo@example.com",
      "profile": {
        "firstName": "Demo",
        "lastName": "User",
        "displayName": "Demo User",
        "avatar": "{{ env.BASE_URL }}/avatars/demo-user.jpg",
        "bio": "Software developer and API testing enthusiast",
        "location": "San Francisco, CA",
        "website": "https://demo-user.dev"
      },
      "preferences": {
        "newsletter": true,
        "notifications": true,
        "publicProfile": false
      },
      "stats": {
        "totalOrders": 15,
        "totalSpent": 1249.85,
        "memberSince": "2023-01-15T00:00:00Z"
      }
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-user-not-found-1234-5678-9012-345678901234'::uuid,
    'route-user-profile-1234-5678-9012-345678901234'::uuid,
    'User Not Found',
    404,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "error",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User with ID {{ request.path.id }} not found",
    "details": "The requested user profile does not exist or has been deactivated"
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- ================================================
-- 10. EXAMPLES FOR INTERNAL API ROUTES (PRIVATE MOCK)
-- ================================================

-- Examples for GET /internal/users
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-internal-users-success-1234-5678-9012-345678901234'::uuid,
    'route-internal-users-1234-5678-9012-345678901234'::uuid,
    'Internal Users Success',
    200,
    '{"Content-Type": "application/json", "X-Internal-API": "true", "X-Rate-Limit": "100"}'::jsonb,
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
        "status": "active",
        "lastLogin": "{{ now.iso }}",
        "permissions": ["user:read", "user:write", "system:admin"]
      },
      {
        "id": "internal-002",
        "username": "jane.smith",
        "email": "jane.smith@company.internal",
        "role": "editor",
        "department": "Product",
        "status": "active",
        "lastLogin": "2024-01-12T10:30:00Z",
        "permissions": ["user:read", "content:write"]
      },
      {
        "id": "internal-003",
        "username": "bob.wilson",
        "email": "bob.wilson@company.internal",
        "role": "viewer",
        "department": "Sales",
        "status": "inactive",
        "lastLogin": "2024-01-10T15:45:00Z",
        "permissions": ["user:read"]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 3,
      "hasMore": false
    }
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
    '{
  "status": "error",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "error": {
    "code": "INSUFFICIENT_PERMISSIONS",
    "message": "Access denied: insufficient permissions for internal user data",
    "details": "This endpoint requires admin-level access"
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Examples for POST /internal/users
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
(
    'example-internal-user-created-1234-5678-9012-345678901234'::uuid,
    'route-internal-user-create-1234-5678-9012-345678901234'::uuid,
    'User Created Successfully',
    201,
    '{"Content-Type": "application/json", "Location": "{{ env.BASE_URL }}/internal/users/{{ uuid.v4 }}"}'::jsonb,
    '{
  "status": "success",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "message": "Internal user created successfully",
  "data": {
    "user": {
      "id": "{{ uuid.v4 }}",
      "username": "{{ request.body.username }}",
      "email": "{{ request.body.email }}",
      "role": "{{ request.body.role }}",
      "department": "{{ request.body.department }}",
      "status": "active",
      "createdAt": "{{ now.iso }}",
      "lastLogin": null,
      "permissions": ["user:read"]
    }
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
),
(
    'example-internal-user-validation-error-1234-5678-9012-345678901234'::uuid,
    'route-internal-user-create-1234-5678-9012-345678901234'::uuid,
    'Validation Error',
    400,
    '{"Content-Type": "application/json"}'::jsonb,
    '{
  "status": "error",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": "One or more required fields are missing or invalid",
    "validationErrors": [
      {
        "field": "email",
        "message": "Valid email address is required"
      },
      {
        "field": "username",
        "message": "Username must be 3-50 characters long"
      }
    ]
  }
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- Examples for GET /health
INSERT INTO public.examples (id, route_id, name, status, headers, body, created_at) VALUES 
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
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "service": "Internal User Service",
    "uptime": "72h 15m 33s",
    "version": "{{ env.API_VERSION }}",
    "environment": "development",
    "database": {
      "status": "connected",
      "responseTime": "12ms"
    },
    "cache": {
      "status": "connected", 
      "responseTime": "3ms"
    },
    "externalServices": {
      "authService": "healthy",
      "emailService": "healthy"
    }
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
    '{
  "status": "degraded",
  "timestamp": "{{ now.iso }}",
  "apiVersion": "{{ env.API_VERSION }}",
  "requestId": "{{ uuid.v4 }}",
  "data": {
    "service": "Internal User Service",
    "uptime": "72h 15m 33s",
    "version": "{{ env.API_VERSION }}",
    "environment": "development",
    "database": {
      "status": "slow",
      "responseTime": "1200ms"
    },
    "cache": {
      "status": "disconnected",
      "responseTime": "timeout"
    },
    "externalServices": {
      "authService": "healthy",
      "emailService": "unhealthy"
    }
  },
  "issues": [
    "Database response time above threshold",
    "Cache service unavailable",
    "Email service not responding"
  ]
}',
    '2024-01-01T00:00:00Z'::timestamptz
);

-- ================================================
-- 11. UPDATE ROUTES WITH DEFAULT EXAMPLES
-- ================================================

-- Set default examples for routes (first example by default)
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
-- TESTING NOTES
-- ================================================

/*
SEED DATA SUMMARY:
=================

1. WORKSPACE: Demo Workspace (demo-workspace-1234-5678-9012-345678901234)
   - Owner: demo-user-1234-5678-9012-345678901234

2. ENVIRONMENT: Development
   - API_VERSION=v1
   - BASE_URL=https://api.demo.com  
   - SECRET_API_KEY=demo_secret_123 (secret)

3. PUBLIC MOCK: E-commerce API (mock-ecommerce-1234-5678-9012-345678901234)
   - Base URL: ecommerce-api.mock.httprest.dev
   - No API key required
   - Routes:
     * GET /products - List products
     * GET /products/:id - Get product details
     * GET /cart - Get cart contents
     * POST /cart/items - Add items to cart
     * GET /users/:id/profile - User profile

4. PRIVATE MOCK: Internal User Service (mock-internal-1234-5678-9012-345678901234)
   - Base URL: internal-api.mock.httprest.dev
   - Requires API key: msk_demo_live_1234567890abcdef
   - Routes:
     * GET /internal/users - List internal users
     * POST /internal/users - Create internal user
     * GET /health - Health check

TESTING EXAMPLES:

# Test public mock (no auth required)
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products"

# Test public mock with specific example
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products" \
  -H "x-mock-example: Products List Empty"

# Test public mock with status preference
curl -X GET "http://localhost:3001/m/mock-ecommerce-1234-5678-9012-345678901234/products/999" \
  -H "x-mock-status: 404"

# Test private mock (requires API key)
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/internal/users" \
  -H "Authorization: Bearer msk_demo_live_1234567890abcdef"

# Test private mock without API key (should fail)
curl -X GET "http://localhost:3001/m/mock-internal-1234-5678-9012-345678901234/internal/users"

# Test host-based routing (if configured)
curl -X GET "http://ecommerce-api.mock.httprest.dev/products" \
  -H "Host: ecommerce-api.mock.httprest.dev"
*/