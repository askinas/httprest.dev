import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

// Types for UI state
export interface TabState {
  activeTab: string
  tabs: string[]
}

export interface SidebarState {
  isVisible: boolean
  selectedSection: string
  width: number
  isCollapsed: boolean
}

export interface LoadingState {
  [key: string]: boolean
}

export interface NotificationState {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message: string
  duration?: number
  timestamp: number
}

export interface ThemeState {
  theme: 'light' | 'dark' | 'system'
  primaryColor: string
  accentColor: string
  fontSize: 'small' | 'medium' | 'large'
}

export interface LayoutState {
  responseViewMode: 'preview' | 'raw' | 'formatted'
  requestBodyFormat: 'json' | 'xml' | 'form' | 'raw'
  showLineNumbers: boolean
  wordWrap: boolean
  compactMode: boolean
}

export interface ViewState {
  showEnvironmentVariables: boolean
  showRequestHeaders: boolean
  showResponseHeaders: boolean
  showResponseCookies: boolean
  showRequestSize: boolean
  showResponseSize: boolean
  showResponseTime: boolean
}

export const useUIStore = defineStore('ui', () => {
  // =============================================================================
  // STATE
  // =============================================================================

  // Tab management
  const tabState = ref<TabState>({
    activeTab: 'body',
    tabs: ['params', 'headers', 'body', 'auth', 'settings']
  })

  // Response tab management
  const responseTabState = ref<TabState>({
    activeTab: 'body',
    tabs: ['body', 'headers', 'cookies', 'test-results']
  })

  // Sidebar state
  const sidebarState = ref<SidebarState>({
    isVisible: true,
    selectedSection: 'collections',
    width: 300,
    isCollapsed: false
  })

  // Loading states for different operations
  const loadingStates = ref<LoadingState>({
    sendingRequest: false,
    loadingHistory: false,
    savingRequest: false,
    loadingCollections: false,
    loadingEnvironments: false,
    importingData: false,
    exportingData: false
  })

  // Notifications
  const notifications = ref<NotificationState[]>([])

  // Theme preferences
  const themeState = ref<ThemeState>({
    theme: 'system',
    primaryColor: '#3b82f6',
    accentColor: '#10b981',
    fontSize: 'medium'
  })

  // Layout preferences
  const layoutState = ref<LayoutState>({
    responseViewMode: 'formatted',
    requestBodyFormat: 'json',
    showLineNumbers: true,
    wordWrap: true,
    compactMode: false
  })

  // View preferences
  const viewState = ref<ViewState>({
    showEnvironmentVariables: true,
    showRequestHeaders: true,
    showResponseHeaders: true,
    showResponseCookies: true,
    showRequestSize: true,
    showResponseSize: true,
    showResponseTime: true
  })

  // Modal states
  const modalStates = ref<Record<string, boolean>>({
    newCollection: false,
    newEnvironment: false,
    editCollection: false,
    editEnvironment: false,
    deleteConfirmation: false,
    importData: false,
    exportData: false,
    settings: false,
    shortcuts: false,
    about: false
  })

  // Search states
  const searchStates = ref({
    historySearch: '',
    collectionSearch: '',
    environmentSearch: '',
    globalSearch: ''
  })

  // Error states
  const errorStates = ref({
    global: null as string | null,
    request: null as string | null,
    database: null as string | null,
    network: null as string | null
  })

  // =============================================================================
  // GETTERS
  // =============================================================================

  // Current active tab
  const currentTab = computed(() => tabState.value.activeTab)

  // Current response tab
  const currentResponseTab = computed(() => responseTabState.value.activeTab)

  // Sidebar visibility
  const isSidebarVisible = computed(() => sidebarState.value.isVisible)

  // Sidebar collapse state
  const isSidebarCollapsed = computed(() => sidebarState.value.isCollapsed)

  // Any loading state active
  const isAnyLoading = computed(() => {
    return Object.values(loadingStates.value).some(loading => loading)
  })

  // Active notifications count
  const activeNotificationsCount = computed(() => notifications.value.length)

  // Current theme
  const currentTheme = computed(() => themeState.value.theme)

  // Is dark mode active
  const isDarkMode = computed(() => {
    if (themeState.value.theme === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return themeState.value.theme === 'dark'
  })

  // Response view mode
  const responseViewMode = computed(() => layoutState.value.responseViewMode)

  // Request body format
  const requestBodyFormat = computed(() => layoutState.value.requestBodyFormat)

  // =============================================================================
  // ACTIONS - TAB MANAGEMENT
  // =============================================================================

  /**
   * Set active tab
   */
  function setActiveTab(tab: string): void {
    if (tabState.value.tabs.includes(tab)) {
      tabState.value.activeTab = tab
    }
  }

  /**
   * Set active response tab
   */
  function setActiveResponseTab(tab: string): void {
    if (responseTabState.value.tabs.includes(tab)) {
      responseTabState.value.activeTab = tab
    }
  }

  /**
   * Add a new tab
   */
  function addTab(tab: string): void {
    if (!tabState.value.tabs.includes(tab)) {
      tabState.value.tabs.push(tab)
    }
  }

  /**
   * Remove a tab
   */
  function removeTab(tab: string): void {
    const index = tabState.value.tabs.indexOf(tab)
    if (index > -1) {
      tabState.value.tabs.splice(index, 1)
      // Switch to first tab if removed tab was active
      if (tabState.value.activeTab === tab && tabState.value.tabs.length > 0) {
        tabState.value.activeTab = tabState.value.tabs[0]
      }
    }
  }

  // =============================================================================
  // ACTIONS - SIDEBAR MANAGEMENT
  // =============================================================================

  /**
   * Toggle sidebar visibility
   */
  function toggleSidebar(): void {
    sidebarState.value.isVisible = !sidebarState.value.isVisible
  }

  /**
   * Set sidebar visibility
   */
  function setSidebarVisibility(visible: boolean): void {
    sidebarState.value.isVisible = visible
  }

  /**
   * Set sidebar selected section
   */
  function setSidebarSection(section: string): void {
    sidebarState.value.selectedSection = section
  }

  /**
   * Toggle sidebar collapse
   */
  function toggleSidebarCollapse(): void {
    sidebarState.value.isCollapsed = !sidebarState.value.isCollapsed
  }

  /**
   * Set sidebar width
   */
  function setSidebarWidth(width: number): void {
    sidebarState.value.width = Math.max(200, Math.min(600, width))
  }

  // =============================================================================
  // ACTIONS - LOADING STATES
  // =============================================================================

  /**
   * Set loading state for a specific operation
   */
  function setLoading(operation: string, loading: boolean): void {
    loadingStates.value[operation] = loading
  }

  /**
   * Get loading state for a specific operation
   */
  function getLoading(operation: string): boolean {
    return loadingStates.value[operation] || false
  }

  /**
   * Clear all loading states
   */
  function clearAllLoading(): void {
    Object.keys(loadingStates.value).forEach(key => {
      loadingStates.value[key] = false
    })
  }

  // =============================================================================
  // ACTIONS - NOTIFICATIONS
  // =============================================================================

  /**
   * Add a new notification
   */
  function addNotification(notification: Omit<NotificationState, 'id' | 'timestamp'>): string {
    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const newNotification: NotificationState = {
      ...notification,
      id,
      timestamp: Date.now()
    }
    
    notifications.value.push(newNotification)
    
    // Auto-remove notification after duration
    if (notification.duration !== 0) {
      const duration = notification.duration || 5000
      setTimeout(() => {
        removeNotification(id)
      }, duration)
    }
    
    return id
  }

  /**
   * Remove a notification
   */
  function removeNotification(id: string): void {
    const index = notifications.value.findIndex(n => n.id === id)
    if (index > -1) {
      notifications.value.splice(index, 1)
    }
  }

  /**
   * Clear all notifications
   */
  function clearAllNotifications(): void {
    notifications.value = []
  }

  /**
   * Show success notification
   */
  function showSuccess(title: string, message: string, duration?: number): string {
    return addNotification({ type: 'success', title, message, duration })
  }

  /**
   * Show error notification
   */
  function showError(title: string, message: string, duration?: number): string {
    return addNotification({ type: 'error', title, message, duration })
  }

  /**
   * Show warning notification
   */
  function showWarning(title: string, message: string, duration?: number): string {
    return addNotification({ type: 'warning', title, message, duration })
  }

  /**
   * Show info notification
   */
  function showInfo(title: string, message: string, duration?: number): string {
    return addNotification({ type: 'info', title, message, duration })
  }

  // =============================================================================
  // ACTIONS - THEME MANAGEMENT
  // =============================================================================

  /**
   * Set theme
   */
  function setTheme(theme: 'light' | 'dark' | 'system'): void {
    themeState.value.theme = theme
    savePreferencesToStorage()
  }

  /**
   * Set primary color
   */
  function setPrimaryColor(color: string): void {
    themeState.value.primaryColor = color
    savePreferencesToStorage()
  }

  /**
   * Set accent color
   */
  function setAccentColor(color: string): void {
    themeState.value.accentColor = color
    savePreferencesToStorage()
  }

  /**
   * Set font size
   */
  function setFontSize(size: 'small' | 'medium' | 'large'): void {
    themeState.value.fontSize = size
    savePreferencesToStorage()
  }

  // =============================================================================
  // ACTIONS - LAYOUT MANAGEMENT
  // =============================================================================

  /**
   * Set response view mode
   */
  function setResponseViewMode(mode: 'preview' | 'raw' | 'formatted'): void {
    layoutState.value.responseViewMode = mode
    savePreferencesToStorage()
  }

  /**
   * Set request body format
   */
  function setRequestBodyFormat(format: 'json' | 'xml' | 'form' | 'raw'): void {
    layoutState.value.requestBodyFormat = format
    savePreferencesToStorage()
  }

  /**
   * Toggle line numbers
   */
  function toggleLineNumbers(): void {
    layoutState.value.showLineNumbers = !layoutState.value.showLineNumbers
    savePreferencesToStorage()
  }

  /**
   * Toggle word wrap
   */
  function toggleWordWrap(): void {
    layoutState.value.wordWrap = !layoutState.value.wordWrap
    savePreferencesToStorage()
  }

  /**
   * Toggle compact mode
   */
  function toggleCompactMode(): void {
    layoutState.value.compactMode = !layoutState.value.compactMode
    savePreferencesToStorage()
  }

  // =============================================================================
  // ACTIONS - VIEW MANAGEMENT
  // =============================================================================

  /**
   * Toggle view option
   */
  function toggleViewOption(option: keyof ViewState): void {
    viewState.value[option] = !viewState.value[option]
    savePreferencesToStorage()
  }

  /**
   * Set view option
   */
  function setViewOption(option: keyof ViewState, value: boolean): void {
    viewState.value[option] = value
    savePreferencesToStorage()
  }

  // =============================================================================
  // ACTIONS - MODAL MANAGEMENT
  // =============================================================================

  /**
   * Open modal
   */
  function openModal(modalName: string): void {
    modalStates.value[modalName] = true
  }

  /**
   * Close modal
   */
  function closeModal(modalName: string): void {
    modalStates.value[modalName] = false
  }

  /**
   * Toggle modal
   */
  function toggleModal(modalName: string): void {
    modalStates.value[modalName] = !modalStates.value[modalName]
  }

  /**
   * Close all modals
   */
  function closeAllModals(): void {
    Object.keys(modalStates.value).forEach(key => {
      modalStates.value[key] = false
    })
  }

  // =============================================================================
  // ACTIONS - SEARCH MANAGEMENT
  // =============================================================================

  /**
   * Set search term
   */
  function setSearch(searchType: keyof typeof searchStates.value, term: string): void {
    searchStates.value[searchType] = term
  }

  /**
   * Clear search
   */
  function clearSearch(searchType: keyof typeof searchStates.value): void {
    searchStates.value[searchType] = ''
  }

  /**
   * Clear all searches
   */
  function clearAllSearches(): void {
    Object.keys(searchStates.value).forEach(key => {
      searchStates.value[key as keyof typeof searchStates.value] = ''
    })
  }

  // =============================================================================
  // ACTIONS - ERROR MANAGEMENT
  // =============================================================================

  /**
   * Set error state
   */
  function setError(errorType: keyof typeof errorStates.value, error: string | null): void {
    errorStates.value[errorType] = error
  }

  /**
   * Clear error state
   */
  function clearError(errorType: keyof typeof errorStates.value): void {
    errorStates.value[errorType] = null
  }

  /**
   * Clear all errors
   */
  function clearAllErrors(): void {
    Object.keys(errorStates.value).forEach(key => {
      errorStates.value[key as keyof typeof errorStates.value] = null
    })
  }

  // =============================================================================
  // ACTIONS - PERSISTENCE
  // =============================================================================

  /**
   * Save preferences to localStorage
   */
  function savePreferencesToStorage(): void {
    try {
      const preferences = {
        theme: themeState.value,
        layout: layoutState.value,
        view: viewState.value,
        sidebar: {
          width: sidebarState.value.width,
          isCollapsed: sidebarState.value.isCollapsed,
          selectedSection: sidebarState.value.selectedSection
        }
      }
      localStorage.setItem('httprest-preferences', JSON.stringify(preferences))
    } catch (error) {
      console.error('Failed to save preferences:', error)
    }
  }

  /**
   * Load preferences from localStorage
   */
  function loadPreferencesFromStorage(): void {
    try {
      const stored = localStorage.getItem('httprest-preferences')
      if (stored) {
        const preferences = JSON.parse(stored)
        
        if (preferences.theme) {
          themeState.value = { ...themeState.value, ...preferences.theme }
        }
        
        if (preferences.layout) {
          layoutState.value = { ...layoutState.value, ...preferences.layout }
        }
        
        if (preferences.view) {
          viewState.value = { ...viewState.value, ...preferences.view }
        }
        
        if (preferences.sidebar) {
          sidebarState.value = { ...sidebarState.value, ...preferences.sidebar }
        }
      }
    } catch (error) {
      console.error('Failed to load preferences:', error)
    }
  }

  /**
   * Reset all preferences to defaults
   */
  function resetPreferences(): void {
    themeState.value = {
      theme: 'system',
      primaryColor: '#3b82f6',
      accentColor: '#10b981',
      fontSize: 'medium'
    }
    
    layoutState.value = {
      responseViewMode: 'formatted',
      requestBodyFormat: 'json',
      showLineNumbers: true,
      wordWrap: true,
      compactMode: false
    }
    
    viewState.value = {
      showEnvironmentVariables: true,
      showRequestHeaders: true,
      showResponseHeaders: true,
      showResponseCookies: true,
      showRequestSize: true,
      showResponseSize: true,
      showResponseTime: true
    }
    
    sidebarState.value = {
      isVisible: true,
      selectedSection: 'collections',
      width: 300,
      isCollapsed: false
    }
    
    savePreferencesToStorage()
  }

  // =============================================================================
  // INITIALIZATION
  // =============================================================================

  /**
   * Initialize UI store
   */
  function initialize(): void {
    loadPreferencesFromStorage()
    
    // Listen for system theme changes
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        // Theme will be reactive due to the computed property
      })
    }
  }

  // =============================================================================
  // RETURN STORE
  // =============================================================================

  return {
    // State
    tabState,
    responseTabState,
    sidebarState,
    loadingStates,
    notifications,
    themeState,
    layoutState,
    viewState,
    modalStates,
    searchStates,
    errorStates,

    // Getters
    currentTab,
    currentResponseTab,
    isSidebarVisible,
    isSidebarCollapsed,
    isAnyLoading,
    activeNotificationsCount,
    currentTheme,
    isDarkMode,
    responseViewMode,
    requestBodyFormat,

    // Actions - Tab Management
    setActiveTab,
    setActiveResponseTab,
    addTab,
    removeTab,

    // Actions - Sidebar Management
    toggleSidebar,
    setSidebarVisibility,
    setSidebarSection,
    toggleSidebarCollapse,
    setSidebarWidth,

    // Actions - Loading States
    setLoading,
    getLoading,
    clearAllLoading,

    // Actions - Notifications
    addNotification,
    removeNotification,
    clearAllNotifications,
    showSuccess,
    showError,
    showWarning,
    showInfo,

    // Actions - Theme Management
    setTheme,
    setPrimaryColor,
    setAccentColor,
    setFontSize,

    // Actions - Layout Management
    setResponseViewMode,
    setRequestBodyFormat,
    toggleLineNumbers,
    toggleWordWrap,
    toggleCompactMode,

    // Actions - View Management
    toggleViewOption,
    setViewOption,

    // Actions - Modal Management
    openModal,
    closeModal,
    toggleModal,
    closeAllModals,

    // Actions - Search Management
    setSearch,
    clearSearch,
    clearAllSearches,

    // Actions - Error Management
    setError,
    clearError,
    clearAllErrors,

    // Actions - Persistence
    savePreferencesToStorage,
    loadPreferencesFromStorage,
    resetPreferences,
    initialize
  }
})