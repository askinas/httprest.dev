<template>
  <div class="response-body h-full flex flex-col">
    <!-- Body Header with Controls -->
    <div class="flex items-center justify-between p-4 border-b bg-background">
      <div class="flex items-center gap-4">
        <!-- View Mode Toggle -->
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium">View:</span>
          <div class="flex bg-muted rounded-md p-1">
            <button
              v-for="mode in viewModes"
              :key="mode.value"
              @click="currentViewMode = mode.value"
              :class="[
                'px-3 py-1 text-sm rounded-sm transition-colors',
                currentViewMode === mode.value
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              ]"
              :disabled="mode.disabled"
            >
              {{ mode.label }}
            </button>
          </div>
        </div>

        <!-- Content Type Info -->
        <div class="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{{ displayContentType }}</span>
          <span>•</span>
          <span>{{ formattedSize }}</span>
        </div>
      </div>

      <!-- Controls -->
      <div class="flex items-center gap-2">
        <!-- Search -->
        <div v-if="isSearchable" class="relative">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search in response..."
            class="w-64 px-3 py-1 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
            @keydown.enter="searchNext"
            @keydown.escape="clearSearch"
          />
          <div class="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
            <span v-if="searchResults.length > 0" class="text-xs text-muted-foreground">
              {{ currentSearchIndex + 1 }}/{{ searchResults.length }}
            </span>
            <button
              v-if="searchQuery"
              @click="clearSearch"
              class="w-4 h-4 text-muted-foreground hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Copy Button -->
        <button
          @click="copyToClipboard"
          class="flex items-center gap-2 px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
          :disabled="!body || body.length === 0"
        >
          <div class="w-4 h-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          </div>
          Copy
        </button>

        <!-- Word Wrap Toggle -->
        <button
          @click="toggleWordWrap"
          class="flex items-center gap-2 px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
          :class="{ 'bg-primary text-primary-foreground': wordWrap }"
        >
          <div class="w-4 h-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18"/>
              <path d="M3 12h15a3 3 0 1 1 0 6h-4"/>
              <polyline points="16,16 19,19 16,22"/>
              <path d="M3 18h7"/>
            </svg>
          </div>
          Wrap
        </button>
      </div>
    </div>

    <!-- Body Content -->
    <div class="flex-1 overflow-hidden">
      <!-- Empty State -->
      <div v-if="!body || body.length === 0" class="flex items-center justify-center h-full">
        <div class="text-center">
          <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
            <div class="w-8 h-8 text-muted-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
              </svg>
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">No Response Body</h3>
          <p class="text-muted-foreground">
            The response doesn't contain any body content.
          </p>
        </div>
      </div>

      <!-- Pretty View (JSON/XML/HTML with syntax highlighting) -->
      <div
        v-else-if="currentViewMode === 'pretty'"
        class="h-full overflow-auto"
      >
        <!-- JSON Tree View -->
        <div v-if="isJsonContent && jsonData" class="p-4">
          <JsonTreeView 
            :data="jsonData"
            :search-query="searchQuery"
            @search-results="handleSearchResults"
          />
        </div>

        <!-- Syntax Highlighted Code -->
        <div v-else class="h-full">
          <pre
            class="hljs h-full overflow-auto p-4 text-sm font-mono"
            :class="{ 'whitespace-pre-wrap': wordWrap }"
            v-html="highlightedCode"
          />
        </div>
      </div>

      <!-- Raw View (Plain text) -->
      <div
        v-else-if="currentViewMode === 'raw'"
        class="h-full overflow-auto p-4"
      >
        <pre
          class="text-sm font-mono whitespace-pre-wrap break-all"
          :class="{ 'whitespace-pre-wrap': wordWrap, 'whitespace-pre': !wordWrap }"
        >{{ body }}</pre>
      </div>

      <!-- Preview View (HTML/Images) -->
      <div
        v-else-if="currentViewMode === 'preview'"
        class="h-full overflow-auto"
      >
        <!-- HTML Preview -->
        <div v-if="isHtmlContent" class="h-full">
          <iframe
            :srcdoc="body"
            class="w-full h-full border-0"
            sandbox="allow-same-origin"
          />
        </div>

        <!-- Image Preview -->
        <div v-else-if="isImageContent" class="flex items-center justify-center h-full p-4">
          <img
            :src="imageDataUrl"
            :alt="'Response image'"
            class="max-w-full max-h-full object-contain"
          />
        </div>

        <!-- Other Preview -->
        <div v-else class="flex items-center justify-center h-full">
          <div class="text-center">
            <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <div class="w-8 h-8 text-muted-foreground">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </div>
            </div>
            <h3 class="text-lg font-semibold mb-2">Preview Not Available</h3>
            <p class="text-muted-foreground">
              This content type doesn't support preview mode.
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Search Navigation -->
    <div
      v-if="searchQuery && searchResults.length > 0"
      class="flex items-center justify-between p-2 border-t bg-background"
    >
      <span class="text-sm text-muted-foreground">
        {{ searchResults.length }} results found
      </span>
      <div class="flex items-center gap-2">
        <button
          @click="searchPrevious"
          class="p-1 rounded hover:bg-muted"
          :disabled="searchResults.length === 0"
        >
          <div class="w-4 h-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15,18 9,12 15,6"/>
            </svg>
          </div>
        </button>
        <button
          @click="searchNext"
          class="p-1 rounded hover:bg-muted"
          :disabled="searchResults.length === 0"
        >
          <div class="w-4 h-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9,18 15,12 9,6"/>
            </svg>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import JsonTreeView from './JsonTreeView.vue'
import hljs from 'highlight.js/lib/core'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import 'highlight.js/styles/github.css'

// Register languages
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('css', css)

interface Props {
  body: string
  headers: Record<string, string>
  contentType: string
  size: number
}

const props = defineProps<Props>()
const uiStore = useUIStore()

// Local state
const searchQuery = ref('')
const searchResults = ref<any[]>([])
const currentSearchIndex = ref(0)
const currentViewMode = ref<'pretty' | 'raw' | 'preview'>('pretty')
const wordWrap = ref(uiStore.layoutState.wordWrap)

// View modes based on content type
const viewModes = computed(() => {
  const modes = [
    { value: 'pretty', label: 'Pretty', disabled: false },
    { value: 'raw', label: 'Raw', disabled: false }
  ]
  
  if (isHtmlContent.value || isImageContent.value) {
    modes.push({ value: 'preview', label: 'Preview', disabled: false })
  }
  
  return modes
})

// Content type detection
const displayContentType = computed(() => {
  const contentType = props.contentType.toLowerCase()
  if (contentType.includes('json')) return 'JSON'
  if (contentType.includes('xml')) return 'XML'
  if (contentType.includes('html')) return 'HTML'
  if (contentType.includes('css')) return 'CSS'
  if (contentType.includes('javascript')) return 'JavaScript'
  if (contentType.includes('text')) return 'Text'
  if (contentType.includes('image')) return 'Image'
  return 'Unknown'
})

// Content type checks
const isJsonContent = computed(() => {
  return props.contentType.toLowerCase().includes('json')
})

const isXmlContent = computed(() => {
  return props.contentType.toLowerCase().includes('xml')
})

const isHtmlContent = computed(() => {
  return props.contentType.toLowerCase().includes('html')
})

const isImageContent = computed(() => {
  return props.contentType.toLowerCase().includes('image')
})

const isTextContent = computed(() => {
  return props.contentType.toLowerCase().includes('text') || isJsonContent.value || isXmlContent.value
})

// Language detection for syntax highlighting
const detectedLanguage = computed(() => {
  const contentType = props.contentType.toLowerCase()
  if (contentType.includes('json')) return 'json'
  if (contentType.includes('xml')) return 'xml'
  if (contentType.includes('html')) return 'html'
  if (contentType.includes('css')) return 'css'
  if (contentType.includes('javascript')) return 'javascript'
  return 'plaintext'
})

// JSON data parsing
const jsonData = computed(() => {
  if (!isJsonContent.value || !props.body) return null
  
  try {
    return JSON.parse(props.body)
  } catch (error) {
    console.warn('Failed to parse JSON:', error)
    return null
  }
})

// Formatted body for pretty view
const formattedBody = computed(() => {
  if (!props.body) return ''
  
  if (isJsonContent.value) {
    try {
      const parsed = JSON.parse(props.body)
      return JSON.stringify(parsed, null, 2)
    } catch (error) {
      return props.body
    }
  }
  
  if (isXmlContent.value) {
    // Basic XML formatting
    return props.body.replace(/></g, '>\n<')
  }
  
  return props.body
})

const highlightedCode = computed(() => {
  if (!props.body) return ''
  
  try {
    const language = detectedLanguage.value
    const code = formattedBody.value
    
    if (hljs.getLanguage(language)) {
      return hljs.highlight(code, { language }).value
    } else {
      return hljs.highlightAuto(code).value
    }
  } catch (error) {
    return formattedBody.value
  }
})

// Size formatting
const formattedSize = computed(() => {
  const size = props.size
  if (size < 1024) return `${size}B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)}KB`
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)}MB`
  return `${(size / 1024 / 1024 / 1024).toFixed(1)}GB`
})

// Image data URL for preview
const imageDataUrl = computed(() => {
  if (!isImageContent.value) return ''
  
  // Convert body to base64 if needed
  const base64 = btoa(props.body)
  return `data:${props.contentType};base64,${base64}`
})

// Search functionality
const isSearchable = computed(() => {
  return isTextContent.value && currentViewMode.value !== 'preview'
})

const handleSearchResults = (results: any[]) => {
  searchResults.value = results
  currentSearchIndex.value = 0
}

const searchNext = () => {
  if (searchResults.value.length > 0) {
    currentSearchIndex.value = (currentSearchIndex.value + 1) % searchResults.value.length
  }
}

const searchPrevious = () => {
  if (searchResults.value.length > 0) {
    currentSearchIndex.value = currentSearchIndex.value === 0 
      ? searchResults.value.length - 1 
      : currentSearchIndex.value - 1
  }
}

const clearSearch = () => {
  searchQuery.value = ''
  searchResults.value = []
  currentSearchIndex.value = 0
}

// Actions
const copyToClipboard = async () => {
  if (!props.body) return
  
  try {
    await navigator.clipboard.writeText(props.body)
    uiStore.showSuccess('Copied', 'Response body copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy response body to clipboard')
  }
}

const toggleWordWrap = () => {
  wordWrap.value = !wordWrap.value
  uiStore.toggleWordWrap()
}

// Watch for search query changes
watch(searchQuery, (newQuery) => {
  if (!newQuery) {
    clearSearch()
    return
  }
  
  // Perform search in current view mode
  if (currentViewMode.value === 'raw' || currentViewMode.value === 'pretty') {
    const text = currentViewMode.value === 'pretty' ? formattedBody.value : props.body
    const results = []
    let match
    const regex = new RegExp(newQuery, 'gi')
    
    while ((match = regex.exec(text)) !== null) {
      results.push({
        index: match.index,
        text: match[0],
        context: text.substring(Math.max(0, match.index - 20), match.index + match[0].length + 20)
      })
    }
    
    searchResults.value = results
    currentSearchIndex.value = 0
  }
})

// Keyboard shortcuts
const handleKeydown = (event: KeyboardEvent) => {
  if (event.ctrlKey || event.metaKey) {
    switch (event.key) {
      case 'f':
        event.preventDefault()
        // Focus search input
        const searchInput = document.querySelector('input[placeholder="Search in response..."]') as HTMLInputElement
        if (searchInput) {
          searchInput.focus()
        }
        break
      case 'c':
        if (event.shiftKey) {
          event.preventDefault()
          copyToClipboard()
        }
        break
    }
  }
}

// Add keyboard event listener
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', handleKeydown)
}

// Cleanup on unmount
import { onUnmounted } from 'vue'
onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>