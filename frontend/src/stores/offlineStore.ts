import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useUIStore } from './uiStore'
import { useRequestStore } from './requestStore'
import type { 
  OfflineStore, 
  OfflineRequest, 
  BackgroundSyncStatus,
  OfflineCapabilities,
  NetworkStatus,
  CacheStats
} from '@/types/offline'

export const useOfflineStore = defineStore('offline', () => {
  // =============================================================================
  // STATE
  // =============================================================================

  // Connection state
  const isOnline = ref(navigator.onLine)
  const lastOnlineTime = ref<number | null>(null)
  const lastOfflineTime = ref<number | null>(null)

  // Service Worker state
  const isServiceWorkerSupported = ref('serviceWorker' in navigator)
  const isServiceWorkerRegistered = ref(false)
  const serviceWorkerStatus = ref<'installing' | 'waiting' | 'active' | 'redundant' | null>(null)
  const serviceWorkerRegistration = ref<ServiceWorkerRegistration | null>(null)
  const isServiceWorkerUpdateAvailable = ref(false)

  // Background sync state
  const backgroundSyncStatus = ref<BackgroundSyncStatus>({
    isSupported: false,
    isRegistered: false,
    pendingRequests: 0,
    lastSyncTime: null
  })

  // Cache state
  const cacheStats = ref<CacheStats>({})
  const cacheVersion = ref('v2.0.0')
  const isCacheClearing = ref(false)

  // Network information
  const networkStatus = ref<NetworkStatus>({
    isOnline: navigator.onLine,
    connectionType: 'unknown',
    effectiveType: 'unknown',
    downlink: 0,
    rtt: 0,
    saveData: false
  })

  // Offline capabilities
  const offlineCapabilities = ref<OfflineCapabilities>({
    serviceWorker: 'serviceWorker' in navigator,
    backgroundSync: 'serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype,
    pushNotifications: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    indexedDB: 'indexedDB' in window,
    webLocks: 'locks' in navigator
  })

  // Failed requests queue
  const failedRequests = ref<OfflineRequest[]>([])
  const isRetryingRequests = ref(false)

  // Sync state
  const lastSyncTime = ref<number | null>(null)
  const syncInProgress = ref(false)
  const syncHistory = ref<Array<{ timestamp: number; success: boolean; requestCount: number }>>([])

  // =============================================================================
  // GETTERS
  // =============================================================================

  const connectionDuration = computed(() => {
    if (isOnline.value && lastOnlineTime.value) {
      return Date.now() - lastOnlineTime.value
    }
    if (!isOnline.value && lastOfflineTime.value) {
      return Date.now() - lastOfflineTime.value
    }
    return 0
  })

  const totalCacheSize = computed(() => {
    return Object.values(cacheStats.value).reduce((total, size) => total + size, 0)
  })

  const cacheEntryCount = computed(() => {
    return Object.keys(cacheStats.value).length
  })

  const isFullyOfflineCapable = computed(() => {
    return offlineCapabilities.value.serviceWorker && 
           offlineCapabilities.value.indexedDB && 
           isServiceWorkerRegistered.value
  })

  const offlineFeatureStatus = computed(() => {
    const features = []
    
    if (offlineCapabilities.value.serviceWorker) {
      features.push('Service Worker')
    }
    if (backgroundSyncStatus.value.isSupported) {
      features.push('Background Sync')
    }
    if (offlineCapabilities.value.pushNotifications) {
      features.push('Push Notifications')
    }
    if (offlineCapabilities.value.indexedDB) {
      features.push('IndexedDB')
    }
    
    return features
  })

  // =============================================================================
  // ACTIONS - CONNECTION MANAGEMENT
  // =============================================================================

  /**
   * Update online status
   */
  function updateOnlineStatus(online: boolean): void {
    const wasOnline = isOnline.value
    isOnline.value = online
    
    if (online && !wasOnline) {
      lastOnlineTime.value = Date.now()
      lastOfflineTime.value = null
      
      // Trigger background sync when coming back online
      if (failedRequests.value.length > 0) {
        triggerBackgroundSync()
      }
    } else if (!online && wasOnline) {
      lastOfflineTime.value = Date.now()
      lastOnlineTime.value = null
    }
    
    updateNetworkStatus()
  }

  /**
   * Update network status with connection information
   */
  function updateNetworkStatus(): void {
    networkStatus.value.isOnline = isOnline.value
    
    if ('connection' in navigator) {
      const connection = (navigator as any).connection
      networkStatus.value = {
        ...networkStatus.value,
        connectionType: connection.type || 'unknown',
        effectiveType: connection.effectiveType || 'unknown',
        downlink: connection.downlink || 0,
        rtt: connection.rtt || 0,
        saveData: connection.saveData || false
      }
    }
  }

  // =============================================================================
  // ACTIONS - SERVICE WORKER MANAGEMENT
  // =============================================================================

  /**
   * Register service worker
   */
  async function registerServiceWorker(): Promise<void> {
    if (!isServiceWorkerSupported.value) {
      console.warn('Service Worker not supported')
      return
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none'
      })

      serviceWorkerRegistration.value = registration
      isServiceWorkerRegistered.value = true
      
      // Update service worker status
      updateServiceWorkerStatus(registration)
      
      // Check for background sync support
      if ('sync' in registration) {
        backgroundSyncStatus.value.isSupported = true
      }

      // Listen for updates
      registration.addEventListener('updatefound', handleServiceWorkerUpdate)
      
      // Handle controller changes
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)
      
      console.log('Service Worker registered successfully')
      
    } catch (error) {
      console.error('Service Worker registration failed:', error)
      throw error
    }
  }

  /**
   * Update service worker status
   */
  function updateServiceWorkerStatus(registration: ServiceWorkerRegistration): void {
    if (registration.installing) {
      serviceWorkerStatus.value = 'installing'
    } else if (registration.waiting) {
      serviceWorkerStatus.value = 'waiting'
      isServiceWorkerUpdateAvailable.value = true
    } else if (registration.active) {
      serviceWorkerStatus.value = 'active'
    }
  }

  /**
   * Handle service worker updates
   */
  function handleServiceWorkerUpdate(): void {
    const registration = serviceWorkerRegistration.value
    if (!registration || !registration.installing) return

    const newWorker = registration.installing
    
    newWorker.addEventListener('statechange', () => {
      if (newWorker.state === 'installed') {
        if (navigator.serviceWorker.controller) {
          // New version available
          isServiceWorkerUpdateAvailable.value = true
          serviceWorkerStatus.value = 'waiting'
          
          const uiStore = useUIStore()
          uiStore.showInfo(
            'Update Available',
            'A new version of the app is available. Refresh to update.',
            0
          )
        } else {
          // First install
          serviceWorkerStatus.value = 'active'
        }
      }
    })
  }

  /**
   * Handle controller changes
   */
  function handleControllerChange(): void {
    console.log('Service Worker controller changed')
    // Reload the page to ensure all tabs are using the new service worker
    window.location.reload()
  }

  /**
   * Skip waiting and activate new service worker
   */
  function skipWaiting(): void {
    if (serviceWorkerRegistration.value?.waiting) {
      serviceWorkerRegistration.value.waiting.postMessage({ type: 'SKIP_WAITING' })
    }
  }

  // =============================================================================
  // ACTIONS - CACHE MANAGEMENT
  // =============================================================================

  /**
   * Update cache statistics
   */
  async function updateCacheStats(): Promise<void> {
    if (!serviceWorkerRegistration.value?.active) return

    try {
      const stats = await sendMessageToServiceWorker({ type: 'GET_CACHE_STATS' })
      if (stats && stats.stats) {
        cacheStats.value = stats.stats
      }
    } catch (error) {
      console.error('Failed to get cache stats:', error)
    }
  }

  /**
   * Clear all caches
   */
  async function clearAllCaches(): Promise<void> {
    if (!serviceWorkerRegistration.value?.active) return

    isCacheClearing.value = true
    
    try {
      await sendMessageToServiceWorker({ type: 'CLEAR_CACHE' })
      cacheStats.value = {}
      
      const uiStore = useUIStore()
      uiStore.showSuccess('Cache Cleared', 'All cached data has been removed')
      
    } catch (error) {
      console.error('Failed to clear cache:', error)
      
      const uiStore = useUIStore()
      uiStore.showError('Cache Clear Failed', 'Failed to clear cached data')
    } finally {
      isCacheClearing.value = false
    }
  }

  // =============================================================================
  // ACTIONS - BACKGROUND SYNC
  // =============================================================================

  /**
   * Queue failed request for background sync
   */
  function queueFailedRequest(request: OfflineRequest): void {
    failedRequests.value.push(request)
    backgroundSyncStatus.value.pendingRequests = failedRequests.value.length
    
    // Store in localStorage as backup
    try {
      localStorage.setItem('httprest-failed-requests', JSON.stringify(failedRequests.value))
    } catch (error) {
      console.error('Failed to store failed requests:', error)
    }
    
    // Trigger background sync
    triggerBackgroundSync()
  }

  /**
   * Trigger background sync
   */
  function triggerBackgroundSync(): void {
    if (!backgroundSyncStatus.value.isSupported || !serviceWorkerRegistration.value) {
      return
    }

    // Type assertion for sync property
    const registration = serviceWorkerRegistration.value as ServiceWorkerRegistration & {
      sync: { register: (tag: string) => Promise<void> }
    }

    registration.sync.register('failed-requests')
      .then(() => {
        backgroundSyncStatus.value.isRegistered = true
        console.log('Background sync registered')
      })
      .catch((error: Error) => {
        console.error('Failed to register background sync:', error)
      })
  }

  /**
   * Handle sync completion
   */
  function handleSyncComplete(successCount: number, totalCount: number): void {
    const successRate = totalCount > 0 ? successCount / totalCount : 0
    
    syncHistory.value.push({
      timestamp: Date.now(),
      success: successRate > 0.5,
      requestCount: successCount
    })
    
    // Keep only last 10 sync records
    if (syncHistory.value.length > 10) {
      syncHistory.value = syncHistory.value.slice(-10)
    }
    
    // Update pending requests count
    backgroundSyncStatus.value.pendingRequests = Math.max(0, totalCount - successCount)
    lastSyncTime.value = Date.now()
    syncInProgress.value = false
    
    // Remove synced requests from failed requests queue
    if (successCount > 0) {
      failedRequests.value = failedRequests.value.slice(successCount)
      
      // Update localStorage
      try {
        localStorage.setItem('httprest-failed-requests', JSON.stringify(failedRequests.value))
      } catch (error) {
        console.error('Failed to update failed requests storage:', error)
      }
    }
    
    const uiStore = useUIStore()
    if (successCount > 0) {
      uiStore.showSuccess(
        'Sync Complete',
        `${successCount} of ${totalCount} requests synced successfully`
      )
    }
  }

  /**
   * Force background sync
   */
  function forceSync(): void {
    if (!isOnline.value) {
      const uiStore = useUIStore()
      uiStore.showWarning('Offline', 'Cannot sync while offline')
      return
    }
    
    syncInProgress.value = true
    triggerBackgroundSync()
    
    const uiStore = useUIStore()
    uiStore.showInfo('Sync Started', 'Attempting to sync pending requests')
  }

  // =============================================================================
  // ACTIONS - UTILITIES
  // =============================================================================

  /**
   * Send message to service worker
   */
  function sendMessageToServiceWorker(message: any): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!serviceWorkerRegistration.value?.active) {
        reject(new Error('Service worker not available'))
        return
      }

      const messageChannel = new MessageChannel()
      
      messageChannel.port1.onmessage = (event) => {
        resolve(event.data)
      }

      serviceWorkerRegistration.value.active.postMessage(message, [messageChannel.port2])
    })
  }

  /**
   * Load failed requests from localStorage
   */
  function loadFailedRequests(): void {
    try {
      const stored = localStorage.getItem('httprest-failed-requests')
      if (stored) {
        failedRequests.value = JSON.parse(stored)
        backgroundSyncStatus.value.pendingRequests = failedRequests.value.length
      }
    } catch (error) {
      console.error('Failed to load failed requests:', error)
    }
  }

  /**
   * Initialize offline store
   */
  async function initialize(): Promise<void> {
    // Load failed requests from storage
    loadFailedRequests()
    
    // Update network status
    updateNetworkStatus()
    
    // Register service worker
    if (isServiceWorkerSupported.value) {
      await registerServiceWorker()
    }
    
    // Set up periodic cache stats update
    setInterval(updateCacheStats, 30000) // Every 30 seconds
    
    console.log('Offline store initialized')
  }

  // =============================================================================
  // RETURN STORE
  // =============================================================================

  return {
    // State
    isOnline,
    lastOnlineTime,
    lastOfflineTime,
    isServiceWorkerSupported,
    isServiceWorkerRegistered,
    serviceWorkerStatus,
    serviceWorkerRegistration,
    isServiceWorkerUpdateAvailable,
    backgroundSyncStatus,
    cacheStats,
    cacheVersion,
    isCacheClearing,
    networkStatus,
    offlineCapabilities,
    failedRequests,
    isRetryingRequests,
    lastSyncTime,
    syncInProgress,
    syncHistory,

    // Getters
    connectionDuration,
    totalCacheSize,
    cacheEntryCount,
    isFullyOfflineCapable,
    offlineFeatureStatus,

    // Actions
    updateOnlineStatus,
    updateNetworkStatus,
    registerServiceWorker,
    updateServiceWorkerStatus,
    skipWaiting,
    updateCacheStats,
    clearAllCaches,
    queueFailedRequest,
    triggerBackgroundSync,
    handleSyncComplete,
    forceSync,
    sendMessageToServiceWorker,
    loadFailedRequests,
    initialize
  }
})