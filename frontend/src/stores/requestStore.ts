import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { apiClient, type ProxyRequest, type ProxyResponse } from '@/lib/api'
import { historyOperations, requestsOperations, type HistoryItem } from '@/lib/db'
import { useDataStore } from './dataStore'

// Types for request state
export interface RequestState {
  method: string
  url: string
  headers: Record<string, string>
  body?: string
  queryParams: Record<string, string>
}

export interface ResponseState {
  status: number
  headers: Record<string, string>
  body: string
  size: number
  time: number
}

export interface RequestExecution {
  isLoading: boolean
  error: string | null
  response: ResponseState | null
}

export const useRequestStore = defineStore('request', () => {
  // =============================================================================
  // STATE
  // =============================================================================
  
  // Current request configuration
  const currentRequest = ref<RequestState>({
    method: 'GET',
    url: '',
    headers: {},
    body: undefined,
    queryParams: {}
  })

  // Request execution state
  const execution = ref<RequestExecution>({
    isLoading: false,
    error: null,
    response: null
  })

  // Auto-save state
  const shouldAutoSave = ref(true)
  const lastSavedAt = ref<number | null>(null)

  // =============================================================================
  // GETTERS
  // =============================================================================

  // Computed property for full URL with query params
  const fullUrl = computed(() => {
    const url = currentRequest.value.url
    const params = currentRequest.value.queryParams
    
    if (!url) return ''
    
    const queryString = Object.entries(params)
      .filter(([_, value]) => value.trim() !== '')
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&')
    
    return queryString ? `${url}?${queryString}` : url
  })

  // Check if request is valid (has method and URL)
  const isValidRequest = computed(() => {
    return currentRequest.value.method && currentRequest.value.url.trim() !== ''
  })

  // Check if request has been modified since last save
  const isModified = computed(() => {
    return lastSavedAt.value === null || Date.now() - lastSavedAt.value > 1000
  })

  // =============================================================================
  // ACTIONS
  // =============================================================================

  /**
   * Update request method
   */
  function setMethod(method: string) {
    currentRequest.value.method = method
  }

  /**
   * Update request URL
   */
  function setUrl(url: string) {
    currentRequest.value.url = url
  }

  /**
   * Update request headers
   */
  function setHeaders(headers: Record<string, string>) {
    currentRequest.value.headers = { ...headers }
  }

  /**
   * Add or update a single header
   */
  function setHeader(key: string, value: string) {
    if (value.trim() === '') {
      delete currentRequest.value.headers[key]
    } else {
      currentRequest.value.headers[key] = value
    }
  }

  /**
   * Remove a header
   */
  function removeHeader(key: string) {
    delete currentRequest.value.headers[key]
  }

  /**
   * Update request body
   */
  function setBody(body: string | undefined) {
    currentRequest.value.body = body
  }

  /**
   * Update query parameters
   */
  function setQueryParams(params: Record<string, string>) {
    currentRequest.value.queryParams = { ...params }
  }

  /**
   * Add or update a single query parameter
   */
  function setQueryParam(key: string, value: string) {
    if (value.trim() === '') {
      delete currentRequest.value.queryParams[key]
    } else {
      currentRequest.value.queryParams[key] = value
    }
  }

  /**
   * Remove a query parameter
   */
  function removeQueryParam(key: string) {
    delete currentRequest.value.queryParams[key]
  }

  /**
   * Process variable substitution in request data
   */
  async function processVariables(): Promise<RequestState> {
    const dataStore = useDataStore()
    const activeEnv = dataStore.activeEnvironment
    
    if (!activeEnv) {
      return { ...currentRequest.value }
    }

    const processString = (str: string) => {
      return str.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
        const trimmedKey = key.trim()
        return activeEnv.variables[trimmedKey] || match
      })
    }

    const processedRequest: RequestState = {
      method: currentRequest.value.method,
      url: processString(currentRequest.value.url),
      headers: {},
      body: currentRequest.value.body ? processString(currentRequest.value.body) : undefined,
      queryParams: {}
    }

    // Process headers
    for (const [key, value] of Object.entries(currentRequest.value.headers)) {
      processedRequest.headers[processString(key)] = processString(value)
    }

    // Process query parameters
    for (const [key, value] of Object.entries(currentRequest.value.queryParams)) {
      processedRequest.queryParams[processString(key)] = processString(value)
    }

    return processedRequest
  }

  /**
   * Execute the current request
   */
  async function sendRequest(): Promise<void> {
    if (!isValidRequest.value) {
      execution.value.error = 'Invalid request: method and URL are required'
      return
    }

    execution.value.isLoading = true
    execution.value.error = null
    execution.value.response = null

    try {
      // Process variables in request
      const processedRequest = await processVariables()

      // Prepare request for API
      const proxyRequest: ProxyRequest = {
        method: processedRequest.method,
        url: processedRequest.url,
        headers: processedRequest.headers,
        body: processedRequest.body
      }

      // Add query parameters to URL
      if (Object.keys(processedRequest.queryParams).length > 0) {
        const url = new URL(processedRequest.url)
        Object.entries(processedRequest.queryParams).forEach(([key, value]) => {
          url.searchParams.set(key, value)
        })
        proxyRequest.url = url.toString()
      }

      const startTime = Date.now()
      const response: ProxyResponse = await apiClient.makeRequest(proxyRequest)
      const endTime = Date.now()

      // Update response state
      execution.value.response = {
        status: response.status,
        headers: response.headers,
        body: response.body,
        size: response.size,
        time: endTime - startTime
      }

      // Auto-save to history if enabled
      if (shouldAutoSave.value) {
        await saveToHistory(true)
      }

    } catch (error) {
      execution.value.error = error instanceof Error ? error.message : 'Unknown error occurred'
      
      // Auto-save to history even on error if enabled
      if (shouldAutoSave.value) {
        await saveToHistory(false)
      }
    } finally {
      execution.value.isLoading = false
    }
  }

  /**
   * Save current request to history
   */
  async function saveToHistory(success: boolean): Promise<void> {
    try {
      const processedRequest = await processVariables()
      
      const historyItem: Omit<HistoryItem, 'id'> = {
        method: processedRequest.method,
        url: processedRequest.url,
        headers: processedRequest.headers,
        body: processedRequest.body,
        timestamp: Date.now(),
        success,
        response: execution.value.response || undefined,
        error: execution.value.error || undefined
      }

      await historyOperations.add(historyItem)
      
      // Refresh data store to reflect changes
      const dataStore = useDataStore()
      await dataStore.refreshHistory()
      
    } catch (error) {
      console.error('Failed to save to history:', error)
    }
  }

  /**
   * Save current request to a collection
   */
  async function saveToCollection(collectionId: number, name: string, description?: string): Promise<void> {
    try {
      const processedRequest = await processVariables()
      
      // Get the next order index for the collection
      const dataStore = useDataStore()
      const existingRequests = await requestsOperations.getByCollection(collectionId)
      const maxOrder = Math.max(...existingRequests.map(r => r.order_index), -1)

      const savedRequest = {
        collection_id: collectionId,
        name,
        method: processedRequest.method,
        url: processedRequest.url,
        headers: processedRequest.headers,
        body: processedRequest.body,
        description,
        order_index: maxOrder + 1
      }

      await requestsOperations.create(savedRequest)
      
      // Refresh data store to reflect changes
      await dataStore.refreshCollections()
      
      lastSavedAt.value = Date.now()
      
    } catch (error) {
      console.error('Failed to save to collection:', error)
      throw error
    }
  }

  /**
   * Load a request from history
   */
  async function loadFromHistory(historyId: number): Promise<void> {
    try {
      const historyItem = await historyOperations.getById(historyId)
      if (!historyItem) {
        throw new Error('History item not found')
      }

      currentRequest.value = {
        method: historyItem.method,
        url: historyItem.url,
        headers: { ...historyItem.headers },
        body: historyItem.body,
        queryParams: {} // Query params are part of URL in history
      }

      // If there's a response, load it too
      if (historyItem.response) {
        execution.value.response = historyItem.response
      }

      // Clear any previous errors
      execution.value.error = null

    } catch (error) {
      console.error('Failed to load from history:', error)
      throw error
    }
  }

  /**
   * Load a saved request from a collection
   */
  async function loadFromCollection(requestId: number): Promise<void> {
    try {
      const savedRequest = await requestsOperations.getById(requestId)
      if (!savedRequest) {
        throw new Error('Saved request not found')
      }

      currentRequest.value = {
        method: savedRequest.method,
        url: savedRequest.url,
        headers: { ...savedRequest.headers },
        body: savedRequest.body,
        queryParams: {} // Query params are part of URL in saved requests
      }

      // Clear any previous response and errors
      execution.value.response = null
      execution.value.error = null

    } catch (error) {
      console.error('Failed to load from collection:', error)
      throw error
    }
  }

  /**
   * Clear the current request
   */
  function clearRequest(): void {
    currentRequest.value = {
      method: 'GET',
      url: '',
      headers: {},
      body: undefined,
      queryParams: {}
    }
    
    execution.value = {
      isLoading: false,
      error: null,
      response: null
    }

    lastSavedAt.value = null
  }

  /**
   * Duplicate the current request
   */
  function duplicateRequest(): void {
    // Create a deep copy of the current request
    const duplicate = {
      method: currentRequest.value.method,
      url: currentRequest.value.url,
      headers: { ...currentRequest.value.headers },
      body: currentRequest.value.body,
      queryParams: { ...currentRequest.value.queryParams }
    }

    currentRequest.value = duplicate
    
    // Clear execution state for the duplicate
    execution.value = {
      isLoading: false,
      error: null,
      response: null
    }

    lastSavedAt.value = null
  }

  /**
   * Toggle auto-save functionality
   */
  function toggleAutoSave(): void {
    shouldAutoSave.value = !shouldAutoSave.value
  }

  // =============================================================================
  // RETURN STORE
  // =============================================================================

  return {
    // State
    currentRequest,
    execution,
    shouldAutoSave,
    lastSavedAt,

    // Getters
    fullUrl,
    isValidRequest,
    isModified,

    // Actions
    setMethod,
    setUrl,
    setHeaders,
    setHeader,
    removeHeader,
    setBody,
    setQueryParams,
    setQueryParam,
    removeQueryParam,
    processVariables,
    sendRequest,
    saveToHistory,
    saveToCollection,
    loadFromHistory,
    loadFromCollection,
    clearRequest,
    duplicateRequest,
    toggleAutoSave
  }
})