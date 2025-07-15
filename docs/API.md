# API Documentation

This document describes the HTTPRest.dev backend API endpoints and their usage.

## Base URL

- **Development**: `http://localhost:8000`
- **Production**: `https://api.httprest.dev`

## Authentication

The proxy server does not require authentication. It acts as a CORS proxy for the frontend application.

## Endpoints

### Health Check

Check the health status of the backend service.

**Endpoint**: `GET /health`

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00Z",
  "version": "1.0.0"
}
```

**Status Codes**:
- `200 OK`: Service is healthy
- `503 Service Unavailable`: Service is unhealthy

### Proxy Request

Forward HTTP requests to external APIs with CORS headers.

**Endpoint**: `POST /proxy`

**Request Headers**:
- `Content-Type`: `application/json`
- `Target-URL`: The URL to proxy the request to

**Request Body**:
```json
{
  "method": "GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS",
  "url": "https://api.example.com/endpoint",
  "headers": {
    "Authorization": "Bearer token",
    "Content-Type": "application/json"
  },
  "body": "request body (optional)",
  "timeout": 30000
}
```

**Response**:
```json
{
  "status": 200,
  "headers": {
    "content-type": "application/json",
    "cache-control": "no-cache"
  },
  "body": "response body",
  "responseTime": 1234
}
```

**Status Codes**:
- `200 OK`: Request successful
- `400 Bad Request`: Invalid request format
- `404 Not Found`: Target URL not found
- `408 Request Timeout`: Request timeout
- `500 Internal Server Error`: Server error
- `502 Bad Gateway`: Target server error

### CORS Preflight

Handle CORS preflight requests for all endpoints.

**Endpoint**: `OPTIONS /*`

**Response Headers**:
- `Access-Control-Allow-Origin`: `*` or configured origin
- `Access-Control-Allow-Methods`: `GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS`
- `Access-Control-Allow-Headers`: `Content-Type, Authorization, X-Requested-With`
- `Access-Control-Max-Age`: `3600`

**Status Codes**:
- `200 OK`: CORS preflight successful

## Error Handling

### Error Response Format

All error responses follow this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": "Additional error details (optional)"
  },
  "timestamp": "2024-01-01T00:00:00Z",
  "requestId": "unique-request-id"
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INVALID_REQUEST` | 400 | Request format is invalid |
| `INVALID_URL` | 400 | Target URL is invalid |
| `TIMEOUT` | 408 | Request timeout |
| `RATE_LIMITED` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Internal server error |
| `BAD_GATEWAY` | 502 | Target server error |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable |

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Limit**: 100 requests per minute per IP
- **Window**: 60 seconds
- **Response Headers**:
  - `X-RateLimit-Limit`: Maximum requests allowed
  - `X-RateLimit-Remaining`: Requests remaining in current window
  - `X-RateLimit-Reset`: Time when limit resets

When rate limit is exceeded:
```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Rate limit exceeded. Please try again later."
  }
}
```

## Request/Response Examples

### Basic GET Request

**Request**:
```bash
curl -X POST http://localhost:8000/proxy \
  -H "Content-Type: application/json" \
  -d '{
    "method": "GET",
    "url": "https://jsonplaceholder.typicode.com/posts/1"
  }'
```

**Response**:
```json
{
  "status": 200,
  "headers": {
    "content-type": "application/json; charset=utf-8"
  },
  "body": "{\"userId\": 1, \"id\": 1, \"title\": \"sunt aut facere...\"}",
  "responseTime": 245
}
```

### POST Request with Body

**Request**:
```bash
curl -X POST http://localhost:8000/proxy \
  -H "Content-Type: application/json" \
  -d '{
    "method": "POST",
    "url": "https://jsonplaceholder.typicode.com/posts",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": "{\"title\": \"New Post\", \"body\": \"Post content\", \"userId\": 1}"
  }'
```

**Response**:
```json
{
  "status": 201,
  "headers": {
    "content-type": "application/json; charset=utf-8"
  },
  "body": "{\"id\": 101, \"title\": \"New Post\", \"body\": \"Post content\", \"userId\": 1}",
  "responseTime": 567
}
```

### Request with Authentication

**Request**:
```bash
curl -X POST http://localhost:8000/proxy \
  -H "Content-Type: application/json" \
  -d '{
    "method": "GET",
    "url": "https://api.github.com/user",
    "headers": {
      "Authorization": "Bearer your-token-here",
      "User-Agent": "HTTPRest.dev"
    }
  }'
```

## Security

### CORS Configuration

The server is configured with CORS to allow requests from the frontend:

```rust
// Allowed origins
allowed_origins: ["http://localhost:5173", "https://httprest.dev"]

// Allowed methods
allowed_methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"]

// Allowed headers
allowed_headers: ["Content-Type", "Authorization", "X-Requested-With"]
```

### Request Validation

All requests are validated:
- URL format validation
- Maximum request size: 10MB
- Timeout limits: 30 seconds
- Header validation

### Privacy

The proxy server:
- Does not log request bodies
- Does not store request data
- Does not cache responses
- Forwards requests without modification

## Performance

### Response Times

Typical response times:
- Health check: < 5ms
- Proxy request: Depends on target API + ~10ms overhead

### Concurrent Requests

The server supports:
- Maximum connections: 1000
- Worker threads: 4 (configurable)
- Request timeout: 30 seconds

### Caching

The proxy server does not implement caching:
- All requests are forwarded to target APIs
- Responses are returned directly
- No server-side caching

## Monitoring

### Health Monitoring

Monitor the `/health` endpoint:
- Should return 200 OK
- Response time should be < 100ms
- Available 24/7

### Metrics

Available metrics (if enabled):
- Request count
- Response times
- Error rates
- Active connections

### Logging

Log levels:
- `ERROR`: Critical errors
- `WARN`: Warning messages
- `INFO`: General information
- `DEBUG`: Debug information

## Development

### Local Testing

Start the backend server:
```bash
cd backend
cargo run
```

Test the health endpoint:
```bash
curl http://localhost:8000/health
```

### Environment Variables

Configure the server with environment variables:
```env
SERVER_HOST=127.0.0.1
SERVER_PORT=8000
RUST_LOG=info
CORS_ALLOW_ORIGIN=http://localhost:5173
```

### Building

Build for production:
```bash
cargo build --release
```

### Testing

Run tests:
```bash
cargo test
```

## Support

For API support:
1. Check server logs
2. Verify CORS configuration
3. Test with curl or similar tool
4. Open an issue on GitHub

## Changelog

### v1.0.0
- Initial release
- Basic proxy functionality
- CORS support
- Health check endpoint
- Error handling
- Rate limiting