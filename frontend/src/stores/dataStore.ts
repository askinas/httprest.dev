import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import {
  type Collection,
  type SavedRequest,
  type HistoryItem,
  type Environment,
  collectionsOperations,
  requestsOperations,
  historyOperations,
  environmentsOperations,
  databaseOperations,
  DbError
} from '@/lib/db'

// Enhanced types with additional computed properties
export interface CollectionWithRequests extends Collection {
  requests: SavedRequest[]
  requestsCount: number
  isExpanded: boolean
}

export interface DataStoreState {
  collections: CollectionWithRequests[]
  history: HistoryItem[]
  environments: Environment[]
  activeEnvironmentId: number | null
  isLoading: boolean
  error: string | null
  lastSyncTime: number | null
}

export const useDataStore = defineStore('data', () => {
  // =============================================================================
  // STATE
  // =============================================================================

  // Collections with their requests
  const collections = ref<CollectionWithRequests[]>([])
  
  // History items
  const history = ref<HistoryItem[]>([])
  
  // Environments
  const environments = ref<Environment[]>([])
  
  // Active environment ID
  const activeEnvironmentId = ref<number | null>(null)
  
  // Loading and error states
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  
  // Last sync timestamp
  const lastSyncTime = ref<number | null>(null)
  
  // Pagination state for history
  const historyPagination = ref({
    limit: 50,
    offset: 0,
    hasMore: true
  })

  // =============================================================================
  // GETTERS
  // =============================================================================

  // Get active environment
  const activeEnvironment = computed(() => {
    return environments.value.find(env => env.id === activeEnvironmentId.value) || null
  })

  // Get collections count
  const collectionsCount = computed(() => collections.value.length)

  // Get total requests count across all collections
  const totalRequestsCount = computed(() => {
    return collections.value.reduce((total, collection) => total + collection.requestsCount, 0)
  })

  // Get history count
  const historyCount = computed(() => history.value.length)

  // Get environments count
  const environmentsCount = computed(() => environments.value.length)

  // Check if data has been loaded
  const isDataLoaded = computed(() => {
    return lastSyncTime.value !== null
  })

  // Get recent history items (last 10)
  const recentHistory = computed(() => {
    return history.value.slice(0, 10)
  })

  // Get successful requests from history
  const successfulHistory = computed(() => {
    return history.value.filter(item => item.success)
  })

  // Get failed requests from history
  const failedHistory = computed(() => {
    return history.value.filter(item => !item.success)
  })

  // =============================================================================
  // ACTIONS - INITIALIZATION
  // =============================================================================

  /**
   * Initialize the data store - load all data from IndexedDB
   */
  async function initialize(): Promise<void> {
    isLoading.value = true
    error.value = null

    try {
      // Initialize database with defaults if needed
      await databaseOperations.initialize()
      
      // Load all data in parallel
      await Promise.all([
        refreshCollections(),
        refreshHistory(),
        refreshEnvironments()
      ])
      
      // Set active environment
      const activeEnv = environments.value.find(env => env.is_active)
      if (activeEnv) {
        activeEnvironmentId.value = activeEnv.id!
      }
      
      lastSyncTime.value = Date.now()
      
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to initialize data store'
      console.error('Data store initialization failed:', err)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Refresh all data from database
   */
  async function refreshAll(): Promise<void> {
    await Promise.all([
      refreshCollections(),
      refreshHistory(),
      refreshEnvironments()
    ])
    lastSyncTime.value = Date.now()
  }

  // =============================================================================
  // ACTIONS - COLLECTIONS
  // =============================================================================

  /**
   * Refresh collections from database
   */
  async function refreshCollections(): Promise<void> {
    try {
      const collectionsData = await collectionsOperations.getAll()
      
      // Load requests for each collection
      const collectionsWithRequests = await Promise.all(
        collectionsData.map(async (collection) => {
          const requests = await requestsOperations.getByCollection(collection.id!)
          return {
            ...collection,
            requests,
            requestsCount: requests.length,
            isExpanded: collection.is_expanded || false
          }
        })
      )
      
      collections.value = collectionsWithRequests
      
    } catch (err) {
      console.error('Failed to refresh collections:', err)
      throw err
    }
  }

  /**
   * Create a new collection
   */
  async function createCollection(data: Omit<Collection, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    try {
      const id = await collectionsOperations.create(data)
      await refreshCollections()
      return id
    } catch (err) {
      console.error('Failed to create collection:', err)
      throw err
    }
  }

  /**
   * Update a collection
   */
  async function updateCollection(id: number, updates: Partial<Omit<Collection, 'id' | 'created_at'>>): Promise<void> {
    try {
      await collectionsOperations.update(id, updates)
      await refreshCollections()
    } catch (err) {
      console.error('Failed to update collection:', err)
      throw err
    }
  }

  /**
   * Delete a collection
   */
  async function deleteCollection(id: number): Promise<void> {
    try {
      await collectionsOperations.delete(id)
      await refreshCollections()
    } catch (err) {
      console.error('Failed to delete collection:', err)
      throw err
    }
  }

  /**
   * Toggle collection expansion state
   */
  async function toggleCollectionExpansion(id: number): Promise<void> {
    const collection = collections.value.find(c => c.id === id)
    if (collection) {
      const newExpanded = !collection.isExpanded
      await updateCollection(id, { is_expanded: newExpanded })
    }
  }

  // =============================================================================
  // ACTIONS - REQUESTS
  // =============================================================================

  /**
   * Create a new saved request
   */
  async function createRequest(data: Omit<SavedRequest, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    try {
      const id = await requestsOperations.create(data)
      await refreshCollections()
      return id
    } catch (err) {
      console.error('Failed to create request:', err)
      throw err
    }
  }

  /**
   * Update a saved request
   */
  async function updateRequest(id: number, updates: Partial<Omit<SavedRequest, 'id' | 'created_at'>>): Promise<void> {
    try {
      await requestsOperations.update(id, updates)
      await refreshCollections()
    } catch (err) {
      console.error('Failed to update request:', err)
      throw err
    }
  }

  /**
   * Delete a saved request
   */
  async function deleteRequest(id: number): Promise<void> {
    try {
      await requestsOperations.delete(id)
      await refreshCollections()
    } catch (err) {
      console.error('Failed to delete request:', err)
      throw err
    }
  }

  /**
   * Duplicate a saved request
   */
  async function duplicateRequest(id: number): Promise<number> {
    try {
      const newId = await requestsOperations.duplicate(id)
      await refreshCollections()
      return newId
    } catch (err) {
      console.error('Failed to duplicate request:', err)
      throw err
    }
  }

  /**
   * Reorder requests within a collection
   */
  async function reorderRequests(collectionId: number, requestIds: number[]): Promise<void> {
    try {
      await requestsOperations.reorder(collectionId, requestIds)
      await refreshCollections()
    } catch (err) {
      console.error('Failed to reorder requests:', err)
      throw err
    }
  }

  /**
   * Search requests across all collections
   */
  async function searchRequests(query: string): Promise<SavedRequest[]> {
    try {
      return await requestsOperations.search(query)
    } catch (err) {
      console.error('Failed to search requests:', err)
      throw err
    }
  }

  // =============================================================================
  // ACTIONS - HISTORY
  // =============================================================================

  /**
   * Refresh history from database
   */
  async function refreshHistory(): Promise<void> {
    try {
      const historyData = await historyOperations.getAll({
        limit: historyPagination.value.limit,
        offset: historyPagination.value.offset
      })
      
      history.value = historyData
      historyPagination.value.hasMore = historyData.length === historyPagination.value.limit
      
    } catch (err) {
      console.error('Failed to refresh history:', err)
      throw err
    }
  }

  /**
   * Load more history items
   */
  async function loadMoreHistory(): Promise<void> {
    if (!historyPagination.value.hasMore) return

    try {
      const nextOffset = historyPagination.value.offset + historyPagination.value.limit
      const moreHistory = await historyOperations.getAll({
        limit: historyPagination.value.limit,
        offset: nextOffset
      })
      
      if (moreHistory.length > 0) {
        history.value.push(...moreHistory)
        historyPagination.value.offset = nextOffset
        historyPagination.value.hasMore = moreHistory.length === historyPagination.value.limit
      } else {
        historyPagination.value.hasMore = false
      }
      
    } catch (err) {
      console.error('Failed to load more history:', err)
      throw err
    }
  }

  /**
   * Delete a history item
   */
  async function deleteHistoryItem(id: number): Promise<void> {
    try {
      await historyOperations.delete(id)
      await refreshHistory()
    } catch (err) {
      console.error('Failed to delete history item:', err)
      throw err
    }
  }

  /**
   * Clear all history
   */
  async function clearHistory(): Promise<void> {
    try {
      await historyOperations.clear()
      history.value = []
      historyPagination.value = { limit: 50, offset: 0, hasMore: true }
    } catch (err) {
      console.error('Failed to clear history:', err)
      throw err
    }
  }

  /**
   * Get history statistics
   */
  async function getHistoryStats() {
    try {
      return await historyOperations.getStats()
    } catch (err) {
      console.error('Failed to get history stats:', err)
      throw err
    }
  }

  // =============================================================================
  // ACTIONS - ENVIRONMENTS
  // =============================================================================

  /**
   * Refresh environments from database
   */
  async function refreshEnvironments(): Promise<void> {
    try {
      const environmentsData = await environmentsOperations.getAll()
      environments.value = environmentsData
    } catch (err) {
      console.error('Failed to refresh environments:', err)
      throw err
    }
  }

  /**
   * Create a new environment
   */
  async function createEnvironment(data: Omit<Environment, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    try {
      const id = await environmentsOperations.create(data)
      await refreshEnvironments()
      
      // Update active environment if this was set as active
      if (data.is_active) {
        activeEnvironmentId.value = id
      }
      
      return id
    } catch (err) {
      console.error('Failed to create environment:', err)
      throw err
    }
  }

  /**
   * Update an environment
   */
  async function updateEnvironment(id: number, updates: Partial<Omit<Environment, 'id' | 'created_at'>>): Promise<void> {
    try {
      await environmentsOperations.update(id, updates)
      await refreshEnvironments()
      
      // Update active environment if this was set as active
      if (updates.is_active) {
        activeEnvironmentId.value = id
      }
    } catch (err) {
      console.error('Failed to update environment:', err)
      throw err
    }
  }

  /**
   * Delete an environment
   */
  async function deleteEnvironment(id: number): Promise<void> {
    try {
      await environmentsOperations.delete(id)
      await refreshEnvironments()
      
      // Clear active environment if it was deleted
      if (activeEnvironmentId.value === id) {
        activeEnvironmentId.value = null
      }
    } catch (err) {
      console.error('Failed to delete environment:', err)
      throw err
    }
  }

  /**
   * Set an environment as active
   */
  async function setActiveEnvironment(id: number): Promise<void> {
    try {
      await environmentsOperations.setActive(id)
      activeEnvironmentId.value = id
      await refreshEnvironments()
    } catch (err) {
      console.error('Failed to set active environment:', err)
      throw err
    }
  }

  /**
   * Clear active environment
   */
  async function clearActiveEnvironment(): Promise<void> {
    if (activeEnvironmentId.value) {
      try {
        await environmentsOperations.update(activeEnvironmentId.value, { is_active: false })
        activeEnvironmentId.value = null
        await refreshEnvironments()
      } catch (err) {
        console.error('Failed to clear active environment:', err)
        throw err
      }
    }
  }

  // =============================================================================
  // ACTIONS - DATA MANAGEMENT
  // =============================================================================

  /**
   * Export all data to JSON
   */
  async function exportData(): Promise<string> {
    try {
      return await databaseOperations.exportData()
    } catch (err) {
      console.error('Failed to export data:', err)
      throw err
    }
  }

  /**
   * Import data from JSON
   */
  async function importData(jsonData: string, clearExisting: boolean = false): Promise<void> {
    try {
      await databaseOperations.importData(jsonData, { clearExisting })
      await refreshAll()
    } catch (err) {
      console.error('Failed to import data:', err)
      throw err
    }
  }

  /**
   * Reset all data
   */
  async function resetData(): Promise<void> {
    try {
      await databaseOperations.reset()
      await refreshAll()
    } catch (err) {
      console.error('Failed to reset data:', err)
      throw err
    }
  }

  /**
   * Get database statistics
   */
  async function getStats() {
    try {
      return await databaseOperations.getStats()
    } catch (err) {
      console.error('Failed to get database stats:', err)
      throw err
    }
  }

  // =============================================================================
  // RETURN STORE
  // =============================================================================

  return {
    // State
    collections,
    history,
    environments,
    activeEnvironmentId,
    isLoading,
    error,
    lastSyncTime,
    historyPagination,

    // Getters
    activeEnvironment,
    collectionsCount,
    totalRequestsCount,
    historyCount,
    environmentsCount,
    isDataLoaded,
    recentHistory,
    successfulHistory,
    failedHistory,

    // Actions - Initialization
    initialize,
    refreshAll,

    // Actions - Collections
    refreshCollections,
    createCollection,
    updateCollection,
    deleteCollection,
    toggleCollectionExpansion,

    // Actions - Requests
    createRequest,
    updateRequest,
    deleteRequest,
    duplicateRequest,
    reorderRequests,
    searchRequests,

    // Actions - History
    refreshHistory,
    loadMoreHistory,
    deleteHistoryItem,
    clearHistory,
    getHistoryStats,

    // Actions - Environments
    refreshEnvironments,
    createEnvironment,
    updateEnvironment,
    deleteEnvironment,
    setActiveEnvironment,
    clearActiveEnvironment,

    // Actions - Data Management
    exportData,
    importData,
    resetData,
    getStats
  }
})