import './assets/index.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { initializeStores } from './stores'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Initialize stores after mounting
async function startApp() {
  await initializeStores().catch(error => {
    console.error('Failed to initialize application stores:', error)
  })
  app.mount('#app')
}

startApp()

// =============================================================================
// SERVICE WORKER REGISTRATION
// =============================================================================

interface ServiceWorkerMessage {
  type: string
  data?: any
  [key: string]: any
}

interface ServiceWorkerUpdateEvent {
  type: 'SW_UPDATE_AVAILABLE' | 'SW_UPDATE_READY' | 'SW_CACHE_UPDATED'
  serviceWorker?: ServiceWorker
  timestamp: number
}

let serviceWorkerRegistration: ServiceWorkerRegistration | null = null

/**
 * Register service worker with proper lifecycle management
 */
async function registerServiceWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    console.log('Service Worker not supported')
    return
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none'
    })

    serviceWorkerRegistration = registration

    console.log('Service Worker registered successfully:', registration.scope)

    // Handle service worker updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing
      if (newWorker) {
        console.log('New service worker installing...')
        
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              // New service worker is available
              console.log('New service worker available')
              notifyServiceWorkerUpdate('SW_UPDATE_AVAILABLE', newWorker)
            } else {
              // First time install
              console.log('Service worker installed for the first time')
              notifyServiceWorkerUpdate('SW_UPDATE_READY', newWorker)
            }
          }
        })
      }
    })

    // Handle service worker controller change
    let refreshing = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true
        console.log('Service worker controller changed, reloading...')
        window.location.reload()
      }
    })

    // Listen for messages from service worker
    navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage)

    // Check for updates periodically
    setInterval(() => {
      registration.update()
    }, 60000) // Check every minute

  } catch (error) {
    console.error('Service Worker registration failed:', error)
  }
}

/**
 * Handle messages from service worker
 */
function handleServiceWorkerMessage(event: MessageEvent<ServiceWorkerMessage>): void {
  const { type, data } = event.data

  switch (type) {
    case 'SYNC_SUCCESS':
      console.log('Background sync successful:', data)
      // Show notification about successful sync
      showNotification('success', 'Request Synced', 'Failed request has been successfully synced')
      break

    case 'SYNC_COMPLETE':
      console.log('Background sync completed:', data)
      showNotification('success', 'Sync Complete', `${data.successCount} of ${data.totalCount} requests synced successfully`)
      break

    case 'CACHE_UPDATED':
      console.log('Cache updated:', data)
      notifyServiceWorkerUpdate('SW_CACHE_UPDATED')
      break

    case 'OFFLINE_FALLBACK':
      console.log('Offline fallback activated:', data)
      showNotification('warning', 'Offline Mode', 'You are currently offline. Some features may be limited.')
      break

    default:
      console.log('Unknown service worker message:', type, data)
  }
}

/**
 * Notify about service worker updates
 */
function notifyServiceWorkerUpdate(type: ServiceWorkerUpdateEvent['type'], serviceWorker?: ServiceWorker): void {
  const event: ServiceWorkerUpdateEvent = {
    type,
    serviceWorker,
    timestamp: Date.now()
  }

  // Dispatch custom event for UI components to listen
  window.dispatchEvent(new CustomEvent('sw-update', { detail: event }))

  // Show appropriate notification
  switch (type) {
    case 'SW_UPDATE_AVAILABLE':
      showNotification('info', 'Update Available', 'A new version is available. Click to refresh.', 0, () => {
        if (serviceWorker) {
          serviceWorker.postMessage({ type: 'SKIP_WAITING' })
        }
      })
      break

    case 'SW_UPDATE_READY':
      showNotification('success', 'App Updated', 'The app has been updated successfully')
      break

    case 'SW_CACHE_UPDATED':
      console.log('Cache has been updated with new content')
      break
  }
}

/**
 * Show notification using UI store
 */
function showNotification(
  type: 'success' | 'error' | 'warning' | 'info',
  title: string,
  message: string,
  duration?: number,
  action?: () => void
): void {
  // Import UI store dynamically to avoid circular dependencies
  import('./stores/uiStore').then(({ useUIStore }) => {
    const uiStore = useUIStore()
    
    const notificationId = uiStore.addNotification({
      type,
      title,
      message,
      duration
    })

    // If action is provided, add click handler
    if (action) {
      const handleClick = () => {
        action()
        uiStore.removeNotification(notificationId)
      }
      
      // Store action for notification component to use
      window.dispatchEvent(new CustomEvent('notification-action', {
        detail: { id: notificationId, action: handleClick }
      }))
    }
  })
}

/**
 * Send message to service worker
 */
export function sendMessageToServiceWorker(message: ServiceWorkerMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    if (!serviceWorkerRegistration || !serviceWorkerRegistration.active) {
      reject(new Error('Service worker not available'))
      return
    }

    const messageChannel = new MessageChannel()
    
    messageChannel.port1.onmessage = (event) => {
      resolve(event.data)
    }

    serviceWorkerRegistration.active.postMessage(message, [messageChannel.port2])
  })
}

/**
 * Force service worker to skip waiting
 */
export function skipWaiting(): void {
  if (serviceWorkerRegistration && serviceWorkerRegistration.waiting) {
    serviceWorkerRegistration.waiting.postMessage({ type: 'SKIP_WAITING' })
  }
}

/**
 * Get cache statistics from service worker
 */
export async function getCacheStats(): Promise<any> {
  try {
    return await sendMessageToServiceWorker({ type: 'GET_CACHE_STATS' })
  } catch (error) {
    console.error('Failed to get cache stats:', error)
    return null
  }
}

/**
 * Clear all caches
 */
export async function clearAllCaches(): Promise<void> {
  try {
    await sendMessageToServiceWorker({ type: 'CLEAR_CACHE' })
    console.log('All caches cleared')
  } catch (error) {
    console.error('Failed to clear caches:', error)
  }
}

/**
 * Force background sync
 */
export function forceSync(): void {
  if (serviceWorkerRegistration) {
    serviceWorkerRegistration.active?.postMessage({ type: 'FORCE_SYNC' })
  }
}

/**
 * Check if app is running in standalone mode (PWA)
 */
export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches ||
         (window.navigator as any).standalone === true
}

/**
 * Check if app can be installed (PWA)
 */
export function canInstallPWA(): boolean {
  return 'serviceWorker' in navigator &&
         'PushManager' in window &&
         'Notification' in window
}

// =============================================================================
// OFFLINE DETECTION
// =============================================================================

/**
 * Initialize offline detection
 */
function initializeOfflineDetection(): void {
  // Initial online status
  updateOnlineStatus()

  // Listen for online/offline events
  window.addEventListener('online', updateOnlineStatus)
  window.addEventListener('offline', updateOnlineStatus)

  // Periodic connectivity check
  setInterval(checkConnectivity, 30000) // Check every 30 seconds
}

/**
 * Update online status
 */
function updateOnlineStatus(): void {
  const isOnline = navigator.onLine

  // Dispatch custom event for UI components
  window.dispatchEvent(new CustomEvent('online-status', {
    detail: { isOnline, timestamp: Date.now() }
  }))

  // Update UI store
  import('./stores/uiStore').then(({ useUIStore }) => {
    const uiStore = useUIStore()
    
    if (isOnline) {
      uiStore.clearError('network')
      console.log('Connection restored')
      
      // Trigger sync when back online
      forceSync()
    } else {
      uiStore.setError('network', 'No internet connection')
      console.log('Connection lost')
    }
  })
}

/**
 * Check connectivity by attempting to fetch a small resource
 */
async function checkConnectivity(): Promise<boolean> {
  try {
    const response = await fetch('/logo-small.png', {
      method: 'HEAD',
      cache: 'no-cache'
    })
    
    const isOnline = response.ok
    
    // Update navigator.onLine if it's incorrect
    if (isOnline !== navigator.onLine) {
      updateOnlineStatus()
    }
    
    return isOnline
  } catch (error) {
    return false
  }
}

// =============================================================================
// INITIALIZATION
// =============================================================================

// Register service worker when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    registerServiceWorker()
    initializeOfflineDetection()
  })
} else {
  registerServiceWorker()
  initializeOfflineDetection()
}

// Export utilities for use in components
export {
  serviceWorkerRegistration,
  registerServiceWorker,
  initializeOfflineDetection,
  updateOnlineStatus,
  checkConnectivity
}
