# Deployment Guide

This document provides comprehensive instructions for deploying HTTPRest.dev in various environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Local Development](#local-development)
- [Docker Deployment](#docker-deployment)
- [Production Deployment](#production-deployment)
- [Environment Configuration](#environment-configuration)
- [Security Considerations](#security-considerations)
- [Monitoring and Logging](#monitoring-and-logging)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### System Requirements

- **Operating System**: Linux, macOS, or Windows
- **Memory**: Minimum 2GB RAM (4GB recommended)
- **Storage**: Minimum 1GB free space
- **Network**: Internet connection for external API testing

### Software Requirements

- **Node.js**: v18.0.0 or higher
- **Rust**: v1.70.0 or higher
- **Docker**: v20.10.0 or higher (for containerized deployment)
- **Docker Compose**: v2.0.0 or higher

## Local Development

### Quick Start

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/httprest.dev.git
   cd httprest.dev
   ```

2. **Set up environment variables**:
   ```bash
   # Frontend
   cd frontend
   cp .env.example .env
   # Edit .env with your configuration
   
   # Backend
   cd ../backend
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Install dependencies and start services**:
   ```bash
   # Start backend
   cd backend
   cargo run
   
   # Start frontend (in new terminal)
   cd frontend
   npm install
   npm run dev
   ```

4. **Access the application**:
   - Frontend: http://localhost:5173
   - Backend: http://localhost:8000

## Docker Deployment

### Development Environment

1. **Build and start services**:
   ```bash
   docker-compose up -d
   ```

2. **Access the application**:
   - Frontend: http://localhost:5173
   - Backend: http://localhost:8000

### Production Environment

1. **Build production images**:
   ```bash
   docker-compose -f docker-compose.yml --profile production up -d
   ```

2. **Access the application**:
   - Frontend: http://localhost:80
   - Backend: http://localhost:8000

## Production Deployment

### Using Docker Compose

1. **Prepare environment**:
   ```bash
   # Create production environment files
   cp frontend/.env.example frontend/.env.production
   cp backend/.env.example backend/.env.production
   
   # Edit with production values
   ```

2. **Deploy with custom configuration**:
   ```bash
   # Create custom docker-compose.prod.yml
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ```

### Manual Deployment

#### Backend Deployment

1. **Build the backend**:
   ```bash
   cd backend
   cargo build --release
   ```

2. **Set up systemd service** (Linux):
   ```bash
   sudo cp scripts/httprest-backend.service /etc/systemd/system/
   sudo systemctl enable httprest-backend
   sudo systemctl start httprest-backend
   ```

#### Frontend Deployment

1. **Build the frontend**:
   ```bash
   cd frontend
   npm install
   npm run build
   ```

2. **Deploy to web server**:
   ```bash
   # Copy dist folder to web server
   sudo cp -r dist/* /var/www/html/
   ```

## Environment Configuration

### Frontend Environment Variables

```env
# Production settings
VITE_API_BASE_URL=https://api.yourdomain.com
VITE_APP_NAME=HTTPRest.dev
VITE_ENABLE_DEVTOOLS=false
VITE_ENABLE_ANALYTICS=true
VITE_LOG_LEVEL=warn
```

### Backend Environment Variables

```env
# Production settings
SERVER_HOST=0.0.0.0
SERVER_PORT=8000
RUST_LOG=warn
CORS_ALLOW_ORIGIN=https://yourdomain.com
TLS_ENABLED=true
TLS_CERT_PATH=/path/to/cert.pem
TLS_KEY_PATH=/path/to/key.pem
```

## Security Considerations

### HTTPS Configuration

1. **Obtain SSL certificates**:
   - Use Let's Encrypt for free certificates
   - Or purchase from a certificate authority

2. **Configure TLS in backend**:
   ```env
   TLS_ENABLED=true
   TLS_CERT_PATH=/path/to/fullchain.pem
   TLS_KEY_PATH=/path/to/privkey.pem
   ```

### CORS Configuration

Update CORS settings for production:

```env
CORS_ALLOW_ORIGIN=https://yourdomain.com
CORS_ALLOW_METHODS=GET,POST,PUT,DELETE,OPTIONS
CORS_ALLOW_HEADERS=content-type,authorization
```

### Content Security Policy

The nginx configuration includes CSP headers. Update them for your domain:

```nginx
add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://yourdomain.com;";
```

## Monitoring and Logging

### Health Checks

Both frontend and backend include health check endpoints:

- Frontend: `http://localhost:5173/health`
- Backend: `http://localhost:8000/health`

### Logging

Configure logging levels based on environment:

```env
# Development
RUST_LOG=debug

# Production
RUST_LOG=warn
```

### Monitoring

Set up monitoring for:
- Application health
- Response times
- Error rates
- Resource usage

## Troubleshooting

### Common Issues

1. **Port conflicts**:
   ```bash
   # Check if ports are in use
   lsof -i :8000
   lsof -i :5173
   ```

2. **CORS errors**:
   - Verify CORS_ALLOW_ORIGIN setting
   - Check that frontend and backend URLs match

3. **Build failures**:
   ```bash
   # Clear caches
   cargo clean
   npm cache clean --force
   ```

4. **Permission errors**:
   ```bash
   # Fix file permissions
   sudo chown -R $USER:$USER .
   ```

### Log Analysis

Check logs for issues:

```bash
# Backend logs
journalctl -u httprest-backend -f

# Docker logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Performance Issues

1. **Backend performance**:
   - Monitor CPU and memory usage
   - Check request/response times
   - Optimize CORS preflight caching

2. **Frontend performance**:
   - Enable gzip compression
   - Use CDN for static assets
   - Optimize bundle sizes

## Load Balancing

For high-traffic deployments, consider:

1. **Multiple backend instances**:
   ```yaml
   # docker-compose.yml
   backend:
     scale: 3
   ```

2. **Reverse proxy setup**:
   - Use nginx or Apache as reverse proxy
   - Configure load balancing

3. **Database considerations**:
   - HTTPRest.dev uses IndexedDB (client-side)
   - No server-side database required

## Backup and Recovery

### Frontend

- Static files can be rebuilt from source
- User data is stored in browser IndexedDB

### Backend

- Stateless application
- No persistent data to backup
- Configuration files should be version controlled

## Support

For deployment issues:

1. Check the [troubleshooting guide](../README.md#troubleshooting)
2. Review application logs
3. Open an issue on GitHub with:
   - Environment details
   - Error messages
   - Steps to reproduce