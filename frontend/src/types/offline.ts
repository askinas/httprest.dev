// Types for offline functionality and service worker integration

export interface ServiceWorkerMessage {
  type: string
  data?: any
  [key: string]: any
}

export interface ServiceWorkerUpdateEvent {
  type: 'SW_UPDATE_AVAILABLE' | 'SW_UPDATE_READY' | 'SW_CACHE_UPDATED'
  serviceWorker?: ServiceWorker
  timestamp: number
}

export interface OnlineStatusEvent {
  isOnline: boolean
  timestamp: number
}

export interface CacheStats {
  [cacheName: string]: number
}

export interface SyncEvent {
  type: 'SYNC_SUCCESS' | 'SYNC_COMPLETE' | 'SYNC_FAILED'
  url?: string
  successCount?: number
  totalCount?: number
  timestamp: number
}

export interface OfflineRequest {
  id?: number
  url: string
  method: string
  headers: [string, string][]
  body?: string
  timestamp: number
  retryCount: number
}

export interface BackgroundSyncStatus {
  isSupported: boolean
  isRegistered: boolean
  pendingRequests: number
  lastSyncTime: number | null
}

export interface OfflineCapabilities {
  serviceWorker: boolean
  backgroundSync: boolean
  pushNotifications: boolean
  indexedDB: boolean
  webLocks: boolean
}

export interface NetworkStatus {
  isOnline: boolean
  connectionType: string
  effectiveType: string
  downlink: number
  rtt: number
  saveData: boolean
}

export interface OfflineStore {
  isOnline: boolean
  isServiceWorkerSupported: boolean
  isServiceWorkerRegistered: boolean
  serviceWorkerStatus: 'installing' | 'waiting' | 'active' | 'redundant' | null
  backgroundSyncStatus: BackgroundSyncStatus
  cacheStats: CacheStats
  networkStatus: NetworkStatus
  offlineCapabilities: OfflineCapabilities
  failedRequests: OfflineRequest[]
  lastSyncTime: number | null
}