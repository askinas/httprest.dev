<template>
  <div class="relative">
    <!-- Search Input -->
    <div class="relative">
      <SearchIcon class="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
      <input
        ref="searchInput"
        v-model="inputValue"
        type="text"
        :placeholder="placeholder"
        :aria-label="placeholder"
        class="w-full pl-8 pr-8 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
        @input="handleInput"
        @keydown="handleKeydown"
        @focus="handleFocus"
        @blur="handleBlur"
        autocomplete="off"
      />
      
      <!-- Clear Button -->
      <Button
        v-if="inputValue"
        variant="ghost"
        size="icon"
        class="absolute right-1 top-1 h-6 w-6"
        @click="clearSearch"
        :aria-label="'Clear search'"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </Button>
    </div>

    <!-- Search Suggestions -->
    <div 
      v-if="showSuggestions && suggestions.length > 0"
      class="absolute top-full left-0 right-0 mt-1 bg-background border rounded-md shadow-lg z-50 max-h-48 overflow-y-auto"
    >
      <div class="p-2 text-xs text-muted-foreground border-b">
        Suggestions
      </div>
      <div
        v-for="(suggestion, index) in suggestions"
        :key="index"
        class="px-3 py-2 text-sm hover:bg-accent cursor-pointer flex items-center gap-2"
        :class="{ 'bg-accent': highlightedIndex === index }"
        @click="selectSuggestion(suggestion)"
        @mouseenter="highlightedIndex = index"
      >
        <component :is="suggestion.icon" class="h-4 w-4 text-muted-foreground" />
        <span class="flex-1 truncate">{{ suggestion.text }}</span>
        <Badge v-if="suggestion.badge" variant="secondary" size="sm">
          {{ suggestion.badge }}
        </Badge>
      </div>
    </div>

    <!-- Advanced Search -->
    <div v-if="showAdvanced" class="mt-2 p-3 border rounded-md bg-muted/20">
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm font-medium">Advanced Search</span>
        <Button
          variant="ghost"
          size="sm"
          @click="showAdvanced = false"
          class="h-6 w-6 p-0"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </Button>
      </div>
      
      <div class="space-y-2">
        <!-- Search Filters -->
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-xs font-medium mb-1">Type</label>
            <select 
              v-model="advancedFilters.type"
              class="w-full p-1 text-xs border rounded"
            >
              <option value="">All</option>
              <option value="collection">Collections</option>
              <option value="request">Requests</option>
              <option value="history">History</option>
            </select>
          </div>
          
          <div>
            <label class="block text-xs font-medium mb-1">Method</label>
            <select 
              v-model="advancedFilters.method"
              class="w-full p-1 text-xs border rounded"
            >
              <option value="">All</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
              <option value="PATCH">PATCH</option>
            </select>
          </div>
        </div>
        
        <!-- Search in specific fields -->
        <div>
          <label class="block text-xs font-medium mb-1">Search in</label>
          <div class="flex flex-wrap gap-1">
            <label class="flex items-center gap-1 text-xs">
              <input 
                type="checkbox" 
                v-model="advancedFilters.searchInName"
                class="w-3 h-3"
              />
              Name
            </label>
            <label class="flex items-center gap-1 text-xs">
              <input 
                type="checkbox" 
                v-model="advancedFilters.searchInUrl"
                class="w-3 h-3"
              />
              URL
            </label>
            <label class="flex items-center gap-1 text-xs">
              <input 
                type="checkbox" 
                v-model="advancedFilters.searchInHeaders"
                class="w-3 h-3"
              />
              Headers
            </label>
            <label class="flex items-center gap-1 text-xs">
              <input 
                type="checkbox" 
                v-model="advancedFilters.searchInBody"
                class="w-3 h-3"
              />
              Body
            </label>
          </div>
        </div>
        
        <!-- Search operators -->
        <div class="flex items-center gap-2 text-xs">
          <label class="flex items-center gap-1">
            <input 
              type="checkbox" 
              v-model="advancedFilters.caseSensitive"
              class="w-3 h-3"
            />
            Case sensitive
          </label>
          <label class="flex items-center gap-1">
            <input 
              type="checkbox" 
              v-model="advancedFilters.wholeWord"
              class="w-3 h-3"
            />
            Whole word
          </label>
          <label class="flex items-center gap-1">
            <input 
              type="checkbox" 
              v-model="advancedFilters.regex"
              class="w-3 h-3"
            />
            Regex
          </label>
        </div>
      </div>
    </div>

    <!-- Search History -->
    <div v-if="showHistory && searchHistory.length > 0" class="mt-2">
      <div class="text-xs text-muted-foreground mb-1">Recent searches</div>
      <div class="flex flex-wrap gap-1">
        <Button
          v-for="(search, index) in searchHistory.slice(0, 5)"
          :key="index"
          variant="ghost"
          size="sm"
          class="h-6 px-2 text-xs"
          @click="selectHistoryItem(search)"
        >
          {{ search }}
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import SearchIcon from '@/components/icons/SearchIcon.vue'

interface Props {
  modelValue: string
  placeholder?: string
  enableSuggestions?: boolean
  enableAdvanced?: boolean
  enableHistory?: boolean
  debounceMs?: number
}

interface Emits {
  (e: 'update:modelValue', value: string): void
  (e: 'search', query: string, filters?: AdvancedFilters): void
  (e: 'clear'): void
}

interface SearchSuggestion {
  text: string
  type: 'collection' | 'request' | 'history' | 'method' | 'url'
  icon: string
  badge?: string
  data?: any
}

interface AdvancedFilters {
  type: string
  method: string
  searchInName: boolean
  searchInUrl: boolean
  searchInHeaders: boolean
  searchInBody: boolean
  caseSensitive: boolean
  wholeWord: boolean
  regex: boolean
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: 'Search...',
  enableSuggestions: true,
  enableAdvanced: true,
  enableHistory: true,
  debounceMs: 300
})

const emit = defineEmits<Emits>()

const dataStore = useDataStore()
const uiStore = useUIStore()

// Local state
const searchInput = ref<HTMLInputElement>()
const inputValue = ref(props.modelValue)
const showSuggestions = ref(false)
const showAdvanced = ref(false)
const showHistory = ref(false)
const highlightedIndex = ref(-1)
const searchHistory = ref<string[]>([])

// Advanced filters
const advancedFilters = ref<AdvancedFilters>({
  type: '',
  method: '',
  searchInName: true,
  searchInUrl: true,
  searchInHeaders: false,
  searchInBody: false,
  caseSensitive: false,
  wholeWord: false,
  regex: false
})

// Debounce timer
let debounceTimer: number | null = null

// Watch for external changes
watch(() => props.modelValue, (newValue) => {
  inputValue.value = newValue
})

// Watch for input changes
watch(inputValue, (newValue) => {
  emit('update:modelValue', newValue)
  
  // Clear debounce timer
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
  
  // Set new debounce timer
  debounceTimer = setTimeout(() => {
    handleSearch()
  }, props.debounceMs)
})

// Computed properties
const suggestions = computed(() => {
  if (!inputValue.value || inputValue.value.length < 2) return []
  
  const suggestions: SearchSuggestion[] = []
  const query = inputValue.value.toLowerCase()
  
  // Collection suggestions
  if (props.enableSuggestions) {
    dataStore.collections.forEach(collection => {
      if (collection.name.toLowerCase().includes(query)) {
        suggestions.push({
          text: collection.name,
          type: 'collection',
          icon: 'FolderIcon',
          badge: `${collection.requestsCount} requests`,
          data: collection
        })
      }
      
      // Request suggestions from collections
      collection.requests.forEach(request => {
        if (request.name.toLowerCase().includes(query) || 
            request.url.toLowerCase().includes(query)) {
          suggestions.push({
            text: request.name,
            type: 'request',
            icon: 'DocumentIcon',
            badge: request.method,
            data: request
          })
        }
      })
    })
    
    // History suggestions
    dataStore.history.slice(0, 20).forEach(item => {
      const url = new URL(item.url)
      const path = url.pathname
      if (path.toLowerCase().includes(query) || 
          item.method.toLowerCase().includes(query)) {
        suggestions.push({
          text: path || url.hostname,
          type: 'history',
          icon: 'ClockIcon',
          badge: item.method,
          data: item
        })
      }
    })
    
    // Method suggestions
    const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']
    methods.forEach(method => {
      if (method.toLowerCase().includes(query)) {
        suggestions.push({
          text: method,
          type: 'method',
          icon: 'CodeIcon',
          badge: 'Method'
        })
      }
    })
  }
  
  // Remove duplicates and limit results
  const uniqueSuggestions = suggestions.filter((suggestion, index, self) =>
    index === self.findIndex(s => s.text === suggestion.text && s.type === suggestion.type)
  )
  
  return uniqueSuggestions.slice(0, 8)
})

// Methods
const handleInput = () => {
  showSuggestions.value = props.enableSuggestions && inputValue.value.length > 0
  highlightedIndex.value = -1
}

const handleKeydown = (event: KeyboardEvent) => {
  if (showSuggestions.value && suggestions.value.length > 0) {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        highlightedIndex.value = Math.min(highlightedIndex.value + 1, suggestions.value.length - 1)
        break
      case 'ArrowUp':
        event.preventDefault()
        highlightedIndex.value = Math.max(highlightedIndex.value - 1, -1)
        break
      case 'Enter':
        event.preventDefault()
        if (highlightedIndex.value >= 0) {
          selectSuggestion(suggestions.value[highlightedIndex.value])
        } else {
          handleSearch()
        }
        break
      case 'Escape':
        showSuggestions.value = false
        highlightedIndex.value = -1
        break
    }
  } else if (event.key === 'Enter') {
    handleSearch()
  }
  
  // Advanced search shortcut
  if (event.ctrlKey && event.key === 'k' && props.enableAdvanced) {
    event.preventDefault()
    showAdvanced.value = !showAdvanced.value
  }
}

const handleFocus = () => {
  if (inputValue.value.length > 0) {
    showSuggestions.value = props.enableSuggestions
  }
  showHistory.value = props.enableHistory && inputValue.value.length === 0
}

const handleBlur = () => {
  // Delay hiding suggestions to allow for clicks
  setTimeout(() => {
    showSuggestions.value = false
    showHistory.value = false
  }, 200)
}

const handleSearch = () => {
  if (inputValue.value.trim()) {
    // Add to search history
    if (props.enableHistory) {
      addToSearchHistory(inputValue.value.trim())
    }
    
    // Emit search event
    emit('search', inputValue.value.trim(), showAdvanced.value ? advancedFilters.value : undefined)
  }
  
  showSuggestions.value = false
  highlightedIndex.value = -1
}

const clearSearch = () => {
  inputValue.value = ''
  emit('clear')
  showSuggestions.value = false
  showAdvanced.value = false
  searchInput.value?.focus()
}

const selectSuggestion = (suggestion: SearchSuggestion) => {
  inputValue.value = suggestion.text
  showSuggestions.value = false
  handleSearch()
}

const selectHistoryItem = (search: string) => {
  inputValue.value = search
  showHistory.value = false
  handleSearch()
}

const addToSearchHistory = (query: string) => {
  // Remove if already exists
  const index = searchHistory.value.indexOf(query)
  if (index > -1) {
    searchHistory.value.splice(index, 1)
  }
  
  // Add to beginning
  searchHistory.value.unshift(query)
  
  // Limit to 10 items
  if (searchHistory.value.length > 10) {
    searchHistory.value = searchHistory.value.slice(0, 10)
  }
  
  // Save to localStorage
  localStorage.setItem('httprest-search-history', JSON.stringify(searchHistory.value))
}

// Focus method for external use
const focus = () => {
  searchInput.value?.focus()
}

// Expose focus method
defineExpose({ focus })

// Load search history on mount
onMounted(() => {
  try {
    const stored = localStorage.getItem('httprest-search-history')
    if (stored) {
      searchHistory.value = JSON.parse(stored)
    }
  } catch (error) {
    console.error('Failed to load search history:', error)
  }
})

// Cleanup on unmount
onUnmounted(() => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
})

// Click outside handler
const handleClickOutside = (event: Event) => {
  const target = event.target as Element
  if (!target.closest('.search-container')) {
    showSuggestions.value = false
    showHistory.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.search-container {
  position: relative;
}

/* Custom scrollbar for suggestions */
.suggestions-container::-webkit-scrollbar {
  width: 4px;
}

.suggestions-container::-webkit-scrollbar-track {
  background: transparent;
}

.suggestions-container::-webkit-scrollbar-thumb {
  background: rgb(203 213 225);
  border-radius: 4px;
}

.suggestions-container::-webkit-scrollbar-thumb:hover {
  background: rgb(148 163 184);
}

.dark .suggestions-container::-webkit-scrollbar-thumb {
  background: rgb(71 85 105);
}

.dark .suggestions-container::-webkit-scrollbar-thumb:hover {
  background: rgb(100 116 139);
}
</style>