import { useRequestStore } from './requestStore'
import { useDataStore } from './dataStore'
import { useUIStore } from './uiStore'
import { useOfflineStore } from './offlineStore'

// Export all store composables
export { useRequestStore } from './requestStore'
export { useDataStore } from './dataStore'
export { useUIStore } from './uiStore'
export { useOfflineStore } from './offlineStore'

// Export all types from stores
export type {
  RequestState,
  ResponseState,
  RequestExecution
} from './requestStore'

export type {
  CollectionWithRequests,
  DataStoreState
} from './dataStore'

export type {
  TabState,
  SidebarState,
  LoadingState,
  NotificationState,
  ThemeState,
  LayoutState,
  ViewState
} from './uiStore'

export type {
  OfflineStore,
  OfflineRequest,
  BackgroundSyncStatus,
  OfflineCapabilities,
  NetworkStatus,
  CacheStats
} from '../types/offline'

// Store initialization function
export async function initializeStores() {
  try {
    // Get store instances
    const dataStore = useDataStore()
    const uiStore = useUIStore()
    const offlineStore = useOfflineStore()
    
    // Initialize UI store first (loads preferences)
    uiStore.initialize()
    
    // Initialize offline store (registers service worker)
    await offlineStore.initialize()
    
    // Initialize data store (loads data from IndexedDB)
    await dataStore.initialize()
    
    console.log('Stores initialized successfully')
    
    return {
      dataStore,
      uiStore,
      offlineStore,
      requestStore: useRequestStore()
    }
  } catch (error) {
    console.error('Failed to initialize stores:', error)
    throw error
  }
}

// Helper function to get all stores
export function useStores() {
  return {
    requestStore: useRequestStore(),
    dataStore: useDataStore(),
    uiStore: useUIStore(),
    offlineStore: useOfflineStore()
  }
}

// Store health check function
export async function checkStoreHealth() {
  try {
    const { dataStore, uiStore } = useStores()
    
    const checks = {
      dataStoreInitialized: dataStore.isDataLoaded,
      uiStoreInitialized: true, // UI store doesn't have async initialization
      dataStoreStats: await dataStore.getStats(),
      activeEnvironment: dataStore.activeEnvironment?.name || 'None',
      collectionsCount: dataStore.collectionsCount,
      historyCount: dataStore.historyCount,
      environmentsCount: dataStore.environmentsCount,
      currentTheme: uiStore.currentTheme,
      sidebarVisible: uiStore.isSidebarVisible
    }
    
    return checks
  } catch (error) {
    console.error('Store health check failed:', error)
    throw error
  }
}

// Default export with all utilities
export default {
  useRequestStore,
  useDataStore,
  useUIStore,
  useStores,
  initializeStores,
  checkStoreHealth
}