<template>
  <div class="offline-status">
    <!-- Connection Status Indicator -->
    <div 
      class="connection-indicator"
      :class="connectionStatusClass"
      @click="toggleDetails"
    >
      <div class="status-dot" :class="statusDotClass"></div>
      <span class="status-text">{{ connectionStatusText }}</span>
      <ChevronIcon 
        :class="{ 'rotate-180': showDetails }" 
        class="chevron-icon"
      />
    </div>

    <!-- Detailed Status Panel -->
    <Transition name="slide-down">
      <div v-if="showDetails" class="status-details">
        <!-- Connection Info -->
        <div class="status-section">
          <h4 class="section-title">Connection</h4>
          <div class="status-item">
            <span class="status-label">Status:</span>
            <StatusBadge :status="isOnline ? 'online' : 'offline'" />
          </div>
          <div v-if="networkInfo" class="status-item">
            <span class="status-label">Type:</span>
            <span class="status-value">{{ networkInfo.effectiveType }}</span>
          </div>
          <div v-if="networkInfo" class="status-item">
            <span class="status-label">Speed:</span>
            <span class="status-value">{{ networkInfo.downlink }} Mbps</span>
          </div>
        </div>

        <!-- Service Worker Status -->
        <div class="status-section">
          <h4 class="section-title">Service Worker</h4>
          <div class="status-item">
            <span class="status-label">Status:</span>
            <StatusBadge :status="serviceWorkerStatus" />
          </div>
          <div class="status-item">
            <span class="status-label">Version:</span>
            <span class="status-value">{{ serviceWorkerVersion }}</span>
          </div>
          <div v-if="updateAvailable" class="status-item">
            <Button 
              size="sm" 
              @click="updateServiceWorker"
              class="update-button"
            >
              Update Available - Click to Refresh
            </Button>
          </div>
        </div>

        <!-- Cache Status -->
        <div class="status-section">
          <h4 class="section-title">Cache</h4>
          <div class="status-item">
            <span class="status-label">Size:</span>
            <span class="status-value">{{ formatCacheSize(totalCacheSize) }}</span>
          </div>
          <div class="status-item">
            <span class="status-label">Entries:</span>
            <span class="status-value">{{ cacheEntries }}</span>
          </div>
          <div class="status-item">
            <Button 
              size="sm" 
              variant="outline" 
              @click="clearCache"
              class="clear-button"
            >
              Clear Cache
            </Button>
          </div>
        </div>

        <!-- Background Sync Status -->
        <div class="status-section">
          <h4 class="section-title">Background Sync</h4>
          <div class="status-item">
            <span class="status-label">Status:</span>
            <StatusBadge :status="backgroundSyncSupported ? 'supported' : 'unsupported'" />
          </div>
          <div v-if="pendingRequests > 0" class="status-item">
            <span class="status-label">Pending:</span>
            <span class="status-value">{{ pendingRequests }} requests</span>
          </div>
          <div v-if="lastSyncTime" class="status-item">
            <span class="status-label">Last Sync:</span>
            <span class="status-value">{{ formatLastSync(lastSyncTime) }}</span>
          </div>
          <div v-if="pendingRequests > 0" class="status-item">
            <Button 
              size="sm" 
              @click="forceSync"
              class="sync-button"
            >
              Force Sync
            </Button>
          </div>
        </div>

        <!-- Offline Capabilities -->
        <div class="status-section">
          <h4 class="section-title">Offline Features</h4>
          <div class="capabilities-grid">
            <div class="capability-item">
              <StatusBadge :status="capabilities.serviceWorker ? 'enabled' : 'disabled'" />
              <span>Service Worker</span>
            </div>
            <div class="capability-item">
              <StatusBadge :status="capabilities.backgroundSync ? 'enabled' : 'disabled'" />
              <span>Background Sync</span>
            </div>
            <div class="capability-item">
              <StatusBadge :status="capabilities.pushNotifications ? 'enabled' : 'disabled'" />
              <span>Push Notifications</span>
            </div>
            <div class="capability-item">
              <StatusBadge :status="capabilities.indexedDB ? 'enabled' : 'disabled'" />
              <span>IndexedDB</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import Button from './Button.vue'
import StatusBadge from './StatusBadge.vue'
import ChevronIcon from '@/components/icons/ChevronIcon.vue'
import type { 
  OnlineStatusEvent, 
  ServiceWorkerUpdateEvent, 
  CacheStats,
  OfflineCapabilities,
  NetworkStatus
} from '@/types/offline'

// Store
const uiStore = useUIStore()

// State
const showDetails = ref(false)
const isOnline = ref(navigator.onLine)
const updateAvailable = ref(false)
const serviceWorkerStatus = ref<string>('unknown')
const serviceWorkerVersion = ref('v2.0.0')
const cacheStats = ref<CacheStats>({})
const pendingRequests = ref(0)
const lastSyncTime = ref<number | null>(null)
const networkInfo = ref<NetworkStatus | null>(null)
const backgroundSyncSupported = ref(false)

// Capabilities detection
const capabilities = ref<OfflineCapabilities>({
  serviceWorker: 'serviceWorker' in navigator,
  backgroundSync: 'serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype,
  pushNotifications: 'serviceWorker' in navigator && 'PushManager' in window,
  indexedDB: 'indexedDB' in window,
  webLocks: 'locks' in navigator
})

// Computed properties
const connectionStatusClass = computed(() => ({
  'online': isOnline.value,
  'offline': !isOnline.value
}))

const statusDotClass = computed(() => ({
  'online': isOnline.value,
  'offline': !isOnline.value
}))

const connectionStatusText = computed(() => {
  if (isOnline.value) {
    return pendingRequests.value > 0 ? 'Online (Syncing)' : 'Online'
  }
  return 'Offline'
})

const totalCacheSize = computed(() => {
  return Object.values(cacheStats.value).reduce((total, size) => total + size, 0)
})

const cacheEntries = computed(() => {
  return Object.keys(cacheStats.value).length
})

// Methods
function toggleDetails() {
  showDetails.value = !showDetails.value
  if (showDetails.value) {
    updateCacheStats()
  }
}

function updateServiceWorker() {
  // Send message to service worker to skip waiting
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' })
  }
}

function clearCache() {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHE' })
    uiStore.showSuccess('Cache Cleared', 'All cached data has been removed')
    updateCacheStats()
  }
}

function forceSync() {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'FORCE_SYNC' })
    uiStore.showInfo('Sync Started', 'Attempting to sync pending requests')
  }
}

async function updateCacheStats() {
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      const messageChannel = new MessageChannel()
      
      messageChannel.port1.onmessage = (event) => {
        if (event.data.type === 'CACHE_STATS') {
          cacheStats.value = event.data.stats
        }
      }
      
      navigator.serviceWorker.controller.postMessage(
        { type: 'GET_CACHE_STATS' },
        [messageChannel.port2]
      )
    }
  } catch (error) {
    console.error('Failed to get cache stats:', error)
  }
}

function formatCacheSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function formatLastSync(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return 'Just now'
}

// Event handlers
function handleOnlineStatus(event: CustomEvent<OnlineStatusEvent>) {
  isOnline.value = event.detail.isOnline
  
  if (isOnline.value) {
    uiStore.showSuccess('Back Online', 'Connection restored')
  } else {
    uiStore.showWarning('Gone Offline', 'Working in offline mode')
  }
}

function handleServiceWorkerUpdate(event: CustomEvent<ServiceWorkerUpdateEvent>) {
  switch (event.detail.type) {
    case 'SW_UPDATE_AVAILABLE':
      updateAvailable.value = true
      serviceWorkerStatus.value = 'update-available'
      break
    case 'SW_UPDATE_READY':
      serviceWorkerStatus.value = 'active'
      break
    case 'SW_CACHE_UPDATED':
      updateCacheStats()
      break
  }
}

function handleSyncEvent(event: MessageEvent) {
  if (event.data.type === 'SYNC_SUCCESS') {
    pendingRequests.value = Math.max(0, pendingRequests.value - 1)
    lastSyncTime.value = Date.now()
  } else if (event.data.type === 'SYNC_COMPLETE') {
    pendingRequests.value = 0
    lastSyncTime.value = Date.now()
  }
}

function detectNetworkInfo() {
  if ('connection' in navigator) {
    const connection = (navigator as any).connection
    networkInfo.value = {
      isOnline: navigator.onLine,
      connectionType: connection.type || 'unknown',
      effectiveType: connection.effectiveType || 'unknown',
      downlink: connection.downlink || 0,
      rtt: connection.rtt || 0,
      saveData: connection.saveData || false
    }
  }
}

// Lifecycle
onMounted(() => {
  // Initial setup
  detectNetworkInfo()
  updateCacheStats()
  
  // Check service worker status
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then(registration => {
      serviceWorkerStatus.value = registration.active ? 'active' : 'installing'
      backgroundSyncSupported.value = 'sync' in registration
    })
  }

  // Event listeners
  window.addEventListener('online-status', handleOnlineStatus as EventListener)
  window.addEventListener('sw-update', handleServiceWorkerUpdate as EventListener)
  
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', handleSyncEvent)
  }
})

onUnmounted(() => {
  // Cleanup event listeners
  window.removeEventListener('online-status', handleOnlineStatus as EventListener)
  window.removeEventListener('sw-update', handleServiceWorkerUpdate as EventListener)
  
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.removeEventListener('message', handleSyncEvent)
  }
})
</script>

<style scoped>
.offline-status {
  position: relative;
}

.connection-indicator {
  display: flex;
  align-items: center;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.connection-indicator:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.connection-indicator > * + * {
  margin-left: 0.5rem;
}

.connection-indicator.online {
  color: #15803d;
}

.connection-indicator.offline {
  color: #dc2626;
}

.status-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
}

.status-dot.online {
  background-color: #22c55e;
  animation: pulse 2s infinite;
}

.status-dot.offline {
  background-color: #ef4444;
}

.status-text {
  font-size: 0.875rem;
  font-weight: 500;
}

.chevron-icon {
  width: 1rem;
  height: 1rem;
  transition: transform 0.2s ease;
}

.status-details {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 0.5rem;
  width: 20rem;
  background-color: white;
  border-radius: 0.5rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
  padding: 1rem;
  z-index: 50;
}

.status-section {
  margin-bottom: 1rem;
}

.status-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: #111827;
  margin-bottom: 0.5rem;
}

.status-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.25rem 0;
}

.status-label {
  font-size: 0.875rem;
  color: #6b7280;
}

.status-value {
  font-size: 0.875rem;
  font-weight: 500;
  color: #111827;
}

.capabilities-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
}

.capability-item {
  display: flex;
  align-items: center;
  font-size: 0.875rem;
}

.capability-item > * + * {
  margin-left: 0.5rem;
}

.update-button {
  background-color: #3b82f6;
  color: white;
}

.update-button:hover {
  background-color: #2563eb;
}

.clear-button {
  border: 1px solid #fca5a5;
  color: #dc2626;
}

.clear-button:hover {
  background-color: #fef2f2;
}

.sync-button {
  background-color: #22c55e;
  color: white;
}

.sync-button:hover {
  background-color: #16a34a;
}

/* Dark mode */
@media (prefers-color-scheme: dark) {
  .connection-indicator:hover {
    background-color: rgba(255, 255, 255, 0.05);
  }
  
  .connection-indicator.online {
    color: #4ade80;
  }
  
  .connection-indicator.offline {
    color: #f87171;
  }
  
  .status-details {
    background-color: #1f2937;
    border-color: #374151;
  }
  
  .section-title {
    color: #f9fafb;
  }
  
  .status-label {
    color: #9ca3af;
  }
  
  .status-value {
    color: #f9fafb;
  }
  
  .clear-button {
    border-color: #b91c1c;
    color: #f87171;
  }
  
  .clear-button:hover {
    background-color: #7f1d1d;
  }
}

/* Animations */
@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>