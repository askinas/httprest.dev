HTTPRest.dev is a modern, full-stack HTTP REST API client designed for developers who need a reliable, feature-rich tool for testing and debugging APIs. Built with Vue 3 and Rust, it offers a seamless offline-first experience with advanced features like request collections, environment management, and comprehensive history tracking.

### ✨ Key Features

- **🔄 Offline-First Architecture**: Works seamlessly without internet connection
- **📝 Request Composer**: Intuitive interface for building HTTP requests
- **📊 Response Viewer**: Advanced response visualization with syntax highlighting
- **📚 Collections Management**: Organize requests into logical collections
- **🕐 Request History**: Automatic history tracking with full request/response data
- **🌍 Environment Management**: Variable substitution and environment switching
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

# Architectural Plan: Integrating UI

## Analysis

### `./frontend` (Current Frontend)

*   **Framework:** Vue.js 3 with Vite.
*   **State Management:** Local component state (`ref`, `computed`). No global state management library like Pinia or Vuex is used.
*   **Styling:** Tailwind CSS.
*   **Data Persistence:** No data persistence. It uses mock data directly in the `App.vue` component.
*   **Core Logic:** All the logic is contained within the `App.vue` component. It manages tabs, environments, collections, and history in local `ref`s. It sends requests using the browser's `fetch` API directly.
*   **Components:** The UI is broken down into smaller, well-defined components: `Sidebar`, `Navbar`, `TabBar`, `RequestPanel`, and `ResponsePanel`. These components communicate with the parent `App.vue` through props and events.
*   **Dependencies:** It has a much smaller set of dependencies, mainly focused on Vue and Tailwind CSS.


## Architectural Plan Options
**Create New Logic for the UI**

This approach involves building a new state management and data persistence layer based on the UI's structure.

**Plan:**

1.  **Implement State Management:** Introduce Pinia to the new project and create new stores (`dataStore`, `requestStore`, `uiStore`) that match the data structures and logic of the UI.
2.  **Implement Data Persistence:** Add `dexie.js` to the new project and implement the data persistence layer. This will involve creating new database schemas and operations to store collections, requests, history, and environments.
3.  **Implement API Client:** Create a new `apiClient` to handle sending requests through the backend proxy.
4.  **Connect Components to Stores:** Connect the UI components to the new Pinia stores.

### ✨ Key Features Implemented

- **🔄 Offline-First Architecture**: Works seamlessly without internet connection
- **📝 Request Composer**: Intuitive interface for building HTTP requests
- **📊 Response Viewer**: Advanced response visualization with syntax highlighting
- **📚 Collections Management**: Organize requests into logical collections
- **🕐 Request History**: Automatic history tracking with full request/response data
- **🌍 Environment Management**: Variable substitution and environment switching
- **🎨 Modern UI**: Clean, responsive design with dark/light theme support
- **🔐 CORS Proxy**: Built-in Rust backend handles CORS restrictions

Build functionality around the current UI, Do not change the UI, never replace or remove exixting UI components. If you need to add new modal, form, etc., propose to the user and wait for confirmation.