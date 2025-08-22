# Product Overview

## What is HTTPRest.dev

HTTPRest.dev is a modern, full-stack HTTP REST API client and Mock Server platform designed for developers who need a reliable, feature-rich tool for testing and debugging APIs. It combines the functionality of tools like Postman with advanced mock server capabilities, all while maintaining an offline-first architecture.

## Problems It Solves

1. **API Development & Testing**: Provides a comprehensive environment for developing, testing, and debugging REST APIs without switching between multiple tools
2. **CORS Restrictions**: Built-in proxy server handles CORS issues that plague browser-based API testing
3. **Offline Development**: Works seamlessly without internet connection, storing all data locally
4. **Mock Server Needs**: Allows teams to create HTTP mock servers from existing API collections or from scratch, unblocking frontend development
5. **Environment Management**: Simplifies switching between development, staging, and production environments
6. **Team Collaboration**: Enables sharing of API collections and mock configurations across teams

## How It Should Work

### Core User Flow
1. User creates or imports API collections (supports Postman collections)
2. Builds and sends HTTP requests through the intuitive request composer
3. Views responses with syntax highlighting and performance metrics
4. Saves requests to collections for reuse and organization
5. Creates mock servers from collections to simulate API behavior
6. Shares collections and mocks with team members

### Key Interactions
- **Request Building**: Method selection, URL input, headers/params/body configuration
- **Response Viewing**: Status codes, headers, formatted body, timing information
- **Collection Management**: Create, organize, rename, delete collections and folders
- **Mock Server Creation**: Configure matching rules, set response examples, manage visibility
- **Environment Switching**: Quick switch between different variable sets

## User Experience Goals

1. **Intuitive Interface**: Clean, modern UI that doesn't overwhelm new users but provides power features for advanced users
2. **Fast Performance**: Instant response times for local operations, optimized network requests
3. **Reliability**: Offline-first means the tool always works, regardless of network conditions
4. **Flexibility**: Support for various authentication methods, request formats, and response types
5. **Discoverability**: Features should be easy to find and understand without extensive documentation
6. **Consistency**: Similar patterns across all features (collections, mocks, environments)

## Target Users

- **Backend Engineers**: Primary users for API development and testing
- **Frontend Engineers**: Use mock servers to develop against APIs that don't exist yet
- **QA Engineers**: Test API endpoints, validate responses, configure edge cases
- **DevOps/SRE**: Monitor API health, test deployments, validate configurations
- **Technical Product Managers**: Review API contracts, understand system capabilities

## Success Metrics

- Time to create first request: < 30 seconds
- Time to create mock from collection: < 2 minutes
- Success rate for Postman import: > 95%
- User can find and use core features without documentation: > 80%
- Application loads and is interactive within 2 seconds