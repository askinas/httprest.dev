// Service Worker for httprest.dev - Advanced Offline Capabilities
// Version: 2.0.0

const CACHE_VERSION = 'v2.0.0';
const CACHE_NAME = `httprest-dev-${CACHE_VERSION}`;
const RUNTIME_CACHE = `httprest-runtime-${CACHE_VERSION}`;
const API_CACHE = `httprest-api-${CACHE_VERSION}`;
const OFFLINE_CACHE = `httprest-offline-${CACHE_VERSION}`;

// Maximum cache size limits (in bytes)
const MAX_CACHE_SIZE = 50 * 1024 * 1024; // 50MB
const MAX_API_CACHE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_RUNTIME_CACHE_SIZE = 20 * 1024 * 1024; // 20MB

// Cache strategies configuration
const CACHE_STRATEGIES = {
  CACHE_FIRST: 'cache-first',
  NETWORK_FIRST: 'network-first',
  STALE_WHILE_REVALIDATE: 'stale-while-revalidate',
  CACHE_ONLY: 'cache-only',
  NETWORK_ONLY: 'network-only'
};

// Static assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  // Will be populated during build
];

// API endpoints configuration
const API_ENDPOINTS = {
  PROXY: '/proxy',
  HEALTH: '/health'
};

// Background sync tags
const SYNC_TAGS = {
  FAILED_REQUESTS: 'failed-requests',
  DATA_SYNC: 'data-sync',
  CACHE_CLEANUP: 'cache-cleanup'
};

// Offline queue for failed requests
let offlineQueue = [];

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Log messages with timestamp
 */
function log(message, ...args) {
  console.log(`[SW ${new Date().toISOString()}]`, message, ...args);
}

/**
 * Generate cache key for API requests
 */
function generateCacheKey(request) {
  const url = new URL(request.url);
  const key = `${request.method}:${url.pathname}${url.search}`;
  return key;
}

/**
 * Check if request is for API endpoint
 */
function isApiRequest(request) {
  return request.url.includes('/api/') || 
         request.url.includes(API_ENDPOINTS.PROXY) ||
         request.url.includes(API_ENDPOINTS.HEALTH);
}

/**
 * Check if request is for static assets
 */
function isStaticAsset(request) {
  const url = new URL(request.url);
  const extension = url.pathname.split('.').pop();
  return ['js', 'css', 'html', 'ico', 'png', 'jpg', 'jpeg', 'svg', 'woff', 'woff2'].includes(extension);
}

/**
 * Get cache size in bytes
 */
async function getCacheSize(cacheName) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  let totalSize = 0;
  
  for (const key of keys) {
    const response = await cache.match(key);
    if (response) {
      const blob = await response.blob();
      totalSize += blob.size;
    }
  }
  
  return totalSize;
}

/**
 * Clean up cache if it exceeds size limit
 */
async function cleanupCache(cacheName, maxSize) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  
  if (keys.length === 0) return;
  
  const currentSize = await getCacheSize(cacheName);
  
  if (currentSize > maxSize) {
    log(`Cache ${cacheName} size (${currentSize}) exceeds limit (${maxSize}), cleaning up...`);
    
    // Sort by last access time (if available) or remove oldest entries
    const entriesToRemove = Math.ceil(keys.length * 0.2); // Remove 20% of entries
    
    for (let i = 0; i < entriesToRemove; i++) {
      await cache.delete(keys[i]);
    }
    
    log(`Cleaned up ${entriesToRemove} entries from ${cacheName}`);
  }
}

/**
 * Create offline response
 */
function createOfflineResponse(request) {
  if (request.destination === 'document') {
    return new Response(
      `<!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>httprest.dev - Offline</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: #f5f5f5;
            color: #333;
          }
          .offline-container {
            text-align: center;
            max-width: 400px;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .offline-icon {
            font-size: 3rem;
            margin-bottom: 1rem;
          }
          .offline-title {
            font-size: 1.5rem;
            margin-bottom: 1rem;
            color: #e74c3c;
          }
          .offline-message {
            margin-bottom: 1.5rem;
            line-height: 1.6;
          }
          .retry-button {
            background: #3b82f6;
            color: white;
            border: none;
            padding: 0.75rem 1.5rem;
            border-radius: 4px;
            cursor: pointer;
            font-size: 1rem;
          }
          .retry-button:hover {
            background: #2563eb;
          }
        </style>
      </head>
      <body>
        <div class="offline-container">
          <div class="offline-icon">📡</div>
          <h1 class="offline-title">You're Offline</h1>
          <p class="offline-message">
            No internet connection detected. The app will work with cached data and sync when you're back online.
          </p>
          <button class="retry-button" onclick="location.reload()">
            Try Again
          </button>
        </div>
      </body>
      </html>`,
      {
        headers: {
          'Content-Type': 'text/html',
          'Cache-Control': 'no-cache'
        }
      }
    );
  }
  
  return new Response(
    JSON.stringify({
      error: 'Offline',
      message: 'This request failed because you are offline',
      offline: true,
      timestamp: new Date().toISOString()
    }),
    {
      status: 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache'
      }
    }
  );
}

/**
 * Queue failed request for retry
 */
function queueFailedRequest(request, timestamp = Date.now()) {
  const requestData = {
    url: request.url,
    method: request.method,
    headers: [...request.headers.entries()],
    timestamp,
    retryCount: 0
  };
  
  // Add body if present
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    request.clone().text().then(body => {
      requestData.body = body;
    });
  }
  
  offlineQueue.push(requestData);
  
  // Store in IndexedDB for persistence
  storeFailedRequest(requestData);
  
  // Schedule background sync
  if (self.registration.sync) {
    self.registration.sync.register(SYNC_TAGS.FAILED_REQUESTS);
  }
}

/**
 * Store failed request in IndexedDB
 */
function storeFailedRequest(requestData) {
  const request = indexedDB.open('httprest-offline-queue', 1);
  
  request.onupgradeneeded = function(event) {
    const db = event.target.result;
    if (!db.objectStoreNames.contains('failed-requests')) {
      db.createObjectStore('failed-requests', { keyPath: 'id', autoIncrement: true });
    }
  };
  
  request.onsuccess = function(event) {
    const db = event.target.result;
    const transaction = db.transaction(['failed-requests'], 'readwrite');
    const store = transaction.objectStore('failed-requests');
    store.add(requestData);
  };
}

/**
 * Retrieve failed requests from IndexedDB
 */
function getFailedRequests() {
  return new Promise((resolve) => {
    const request = indexedDB.open('httprest-offline-queue', 1);
    
    request.onsuccess = function(event) {
      const db = event.target.result;
      const transaction = db.transaction(['failed-requests'], 'readonly');
      const store = transaction.objectStore('failed-requests');
      const getAllRequest = store.getAll();
      
      getAllRequest.onsuccess = function() {
        resolve(getAllRequest.result);
      };
    };
    
    request.onerror = function() {
      resolve([]);
    };
  });
}

/**
 * Clear failed requests from IndexedDB
 */
function clearFailedRequests() {
  const request = indexedDB.open('httprest-offline-queue', 1);
  
  request.onsuccess = function(event) {
    const db = event.target.result;
    const transaction = db.transaction(['failed-requests'], 'readwrite');
    const store = transaction.objectStore('failed-requests');
    store.clear();
  };
}

// =============================================================================
// CACHING STRATEGIES
// =============================================================================

/**
 * Cache-first strategy: Check cache first, fallback to network
 */
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  
  if (cachedResponse) {
    log('Cache hit for:', request.url);
    return cachedResponse;
  }
  
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      await cleanupCache(cacheName, MAX_CACHE_SIZE);
    }
    return response;
  } catch (error) {
    log('Network error for:', request.url, error);
    return createOfflineResponse(request);
  }
}

/**
 * Network-first strategy: Try network first, fallback to cache
 */
async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      await cleanupCache(cacheName, MAX_API_CACHE_SIZE);
    }
    return response;
  } catch (error) {
    log('Network error, trying cache for:', request.url, error);
    
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Queue for retry if it's a POST/PUT/DELETE request
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
      queueFailedRequest(request);
    }
    
    return createOfflineResponse(request);
  }
}

/**
 * Stale-while-revalidate strategy: Return cached response, update cache in background
 */
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  
  // Start network request in background
  const networkPromise = fetch(request).then(response => {
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  }).catch(error => {
    log('Background update failed for:', request.url, error);
  });
  
  // Return cached response immediately if available
  if (cachedResponse) {
    log('Serving stale content for:', request.url);
    return cachedResponse;
  }
  
  // If no cached response, wait for network
  try {
    return await networkPromise;
  } catch (error) {
    return createOfflineResponse(request);
  }
}

// =============================================================================
// SERVICE WORKER EVENTS
// =============================================================================

/**
 * Install event: Cache static assets
 */
self.addEventListener('install', event => {
  log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        log('Caching static assets...');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        log('Static assets cached successfully');
        // Take control immediately
        return self.skipWaiting();
      })
      .catch(error => {
        log('Failed to cache static assets:', error);
      })
  );
});

/**
 * Activate event: Clean up old caches
 */
self.addEventListener('activate', event => {
  log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== CACHE_NAME && 
                cacheName !== RUNTIME_CACHE && 
                cacheName !== API_CACHE && 
                cacheName !== OFFLINE_CACHE) {
              log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        log('Old caches cleaned up');
        // Take control of all pages
        return self.clients.claim();
      })
      .catch(error => {
        log('Failed to clean up old caches:', error);
      })
  );
});

/**
 * Fetch event: Handle network requests with appropriate caching strategy
 */
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  
  // Skip non-GET requests for caching (except for API requests)
  if (request.method !== 'GET' && !isApiRequest(request)) {
    return;
  }
  
  // Skip chrome-extension requests
  if (url.protocol === 'chrome-extension:') {
    return;
  }
  
  // Skip non-HTTP requests
  if (!url.protocol.startsWith('http')) {
    return;
  }
  
  event.respondWith(
    (async () => {
      try {
        // API requests: Network-first strategy
        if (isApiRequest(request)) {
          return await networkFirst(request, API_CACHE);
        }
        
        // Static assets: Cache-first strategy
        if (isStaticAsset(request)) {
          return await cacheFirst(request, CACHE_NAME);
        }
        
        // Navigation requests: Cache-first with offline fallback
        if (request.mode === 'navigate') {
          return await cacheFirst(request, CACHE_NAME);
        }
        
        // Other requests: Stale-while-revalidate
        return await staleWhileRevalidate(request, RUNTIME_CACHE);
        
      } catch (error) {
        log('Fetch handler error:', error);
        return createOfflineResponse(request);
      }
    })()
  );
});

/**
 * Background sync event: Handle failed requests retry
 */
self.addEventListener('sync', event => {
  log('Background sync event:', event.tag);
  
  if (event.tag === SYNC_TAGS.FAILED_REQUESTS) {
    event.waitUntil(
      (async () => {
        const failedRequests = await getFailedRequests();
        log('Retrying', failedRequests.length, 'failed requests');
        
        const retryPromises = failedRequests.map(async (requestData) => {
          try {
            const request = new Request(requestData.url, {
              method: requestData.method,
              headers: requestData.headers,
              body: requestData.body
            });
            
            const response = await fetch(request);
            
            if (response.ok) {
              log('Successfully retried request:', requestData.url);
              
              // Notify clients about successful retry
              const clients = await self.clients.matchAll();
              clients.forEach(client => {
                client.postMessage({
                  type: 'SYNC_SUCCESS',
                  url: requestData.url,
                  timestamp: Date.now()
                });
              });
              
              return true;
            } else {
              log('Retry failed for request:', requestData.url, response.status);
              return false;
            }
          } catch (error) {
            log('Retry error for request:', requestData.url, error);
            return false;
          }
        });
        
        const results = await Promise.allSettled(retryPromises);
        const successCount = results.filter(r => r.status === 'fulfilled' && r.value).length;
        
        if (successCount > 0) {
          clearFailedRequests();
          
          // Notify clients about sync completion
          const clients = await self.clients.matchAll();
          clients.forEach(client => {
            client.postMessage({
              type: 'SYNC_COMPLETE',
              successCount,
              totalCount: failedRequests.length,
              timestamp: Date.now()
            });
          });
        }
      })()
    );
  }
  
  if (event.tag === SYNC_TAGS.CACHE_CLEANUP) {
    event.waitUntil(
      (async () => {
        log('Performing cache cleanup...');
        await cleanupCache(CACHE_NAME, MAX_CACHE_SIZE);
        await cleanupCache(RUNTIME_CACHE, MAX_RUNTIME_CACHE_SIZE);
        await cleanupCache(API_CACHE, MAX_API_CACHE_SIZE);
        log('Cache cleanup completed');
      })()
    );
  }
});

/**
 * Message event: Handle messages from clients
 */
self.addEventListener('message', event => {
  const { type, data } = event.data;
  
  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;
      
    case 'GET_CACHE_STATS':
      event.waitUntil(
        (async () => {
          const cacheStats = {
            [CACHE_NAME]: await getCacheSize(CACHE_NAME),
            [RUNTIME_CACHE]: await getCacheSize(RUNTIME_CACHE),
            [API_CACHE]: await getCacheSize(API_CACHE),
            [OFFLINE_CACHE]: await getCacheSize(OFFLINE_CACHE)
          };
          
          event.ports[0].postMessage({
            type: 'CACHE_STATS',
            stats: cacheStats
          });
        })()
      );
      break;
      
    case 'CLEAR_CACHE':
      event.waitUntil(
        (async () => {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
          
          event.ports[0].postMessage({
            type: 'CACHE_CLEARED'
          });
        })()
      );
      break;
      
    case 'FORCE_SYNC':
      if (self.registration.sync) {
        self.registration.sync.register(SYNC_TAGS.FAILED_REQUESTS);
      }
      break;
  }
});

/**
 * Push event: Handle push notifications
 */
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    
    event.waitUntil(
      self.registration.showNotification(data.title, {
        body: data.body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: data.tag || 'default',
        requireInteraction: data.requireInteraction || false,
        actions: data.actions || []
      })
    );
  }
});

/**
 * Notification click event: Handle notification clicks
 */
self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  event.waitUntil(
    clients.matchAll().then(clientList => {
      // Focus existing window or open new one
      if (clientList.length > 0) {
        return clientList[0].focus();
      }
      return clients.openWindow('/');
    })
  );
});

// =============================================================================
// INITIALIZATION
// =============================================================================

log('Service Worker script loaded');

// Schedule periodic cache cleanup
setInterval(() => {
  if (self.registration.sync) {
    self.registration.sync.register(SYNC_TAGS.CACHE_CLEANUP);
  }
}, 60 * 60 * 1000); // Every hour

// Initialize offline queue from IndexedDB
getFailedRequests().then(requests => {
  offlineQueue = requests;
  log('Loaded', offlineQueue.length, 'failed requests from storage');
});