<template>
  <div class="response-headers h-full flex flex-col">
    <!-- Headers Controls -->
    <div class="flex items-center justify-between p-4 border-b bg-background">
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium">Response Headers</span>
          <span class="text-sm text-muted-foreground">({{ filteredHeaders.length }})</span>
        </div>
        
        <div class="flex items-center gap-2">
          <StatusBadge :status="status" />
          <span class="text-sm text-muted-foreground">{{ status }}</span>
        </div>
      </div>
      
      <div class="flex items-center gap-2">
        <!-- Search -->
        <div class="relative">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search headers..."
            class="w-64 px-3 py-1 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <div class="absolute right-2 top-1/2 transform -translate-y-1/2">
            <div class="w-4 h-4 text-muted-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="21 21l-4.35-4.35"/>
              </svg>
            </div>
          </div>
        </div>
        
        <!-- Copy All -->
        <button
          @click="copyAllHeaders"
          class="flex items-center gap-2 px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
        >
          <div class="w-4 h-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          </div>
          Copy All
        </button>
      </div>
    </div>

    <!-- Headers Content -->
    <div class="flex-1 overflow-hidden">
      <!-- Empty State -->
      <div v-if="filteredHeaders.length === 0 && !searchQuery" class="flex items-center justify-center h-full">
        <div class="text-center">
          <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
            <div class="w-8 h-8 text-muted-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
              </svg>
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">No Headers</h3>
          <p class="text-muted-foreground">
            The response doesn't contain any headers.
          </p>
        </div>
      </div>

      <!-- No Search Results -->
      <div v-else-if="filteredHeaders.length === 0 && searchQuery" class="flex items-center justify-center h-full">
        <div class="text-center">
          <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
            <div class="w-8 h-8 text-muted-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="21 21l-4.35-4.35"/>
              </svg>
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">No Results</h3>
          <p class="text-muted-foreground">
            No headers match your search query "{{ searchQuery }}".
          </p>
        </div>
      </div>

      <!-- Headers Table -->
      <div v-else class="h-full overflow-auto">
        <table class="w-full">
          <thead class="sticky top-0 bg-background border-b">
            <tr>
              <th 
                class="text-left p-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                @click="sortBy('name')"
              >
                <div class="flex items-center gap-2">
                  <span>Name</span>
                  <div class="w-4 h-4">
                    <svg 
                      viewBox="0 0 24 24" 
                      fill="none" 
                      stroke="currentColor" 
                      stroke-width="2"
                      :class="getSortIconClass('name')"
                    >
                      <path d="M3 6h18"/>
                      <path d="M7 12h10"/>
                      <path d="M10 18h4"/>
                    </svg>
                  </div>
                </div>
              </th>
              <th 
                class="text-left p-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                @click="sortBy('value')"
              >
                <div class="flex items-center gap-2">
                  <span>Value</span>
                  <div class="w-4 h-4">
                    <svg 
                      viewBox="0 0 24 24" 
                      fill="none" 
                      stroke="currentColor" 
                      stroke-width="2"
                      :class="getSortIconClass('value')"
                    >
                      <path d="M3 6h18"/>
                      <path d="M7 12h10"/>
                      <path d="M10 18h4"/>
                    </svg>
                  </div>
                </div>
              </th>
              <th class="text-right p-4 font-medium text-muted-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            <tr 
              v-for="header in sortedHeaders" 
              :key="header.name"
              class="border-b hover:bg-muted/50 transition-colors"
            >
              <td class="p-4 align-top">
                <div class="flex items-center gap-2">
                  <span class="font-mono text-sm font-medium">{{ header.name }}</span>
                  <button
                    v-if="getHeaderTooltip(header.name)"
                    @click="showTooltip(header.name)"
                    class="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                      <line x1="12" y1="17" x2="12.01" y2="17"/>
                    </svg>
                  </button>
                </div>
              </td>
              <td class="p-4 align-top">
                <div class="flex items-start gap-2">
                  <div class="flex-1 min-w-0">
                    <div
                      class="font-mono text-sm break-all"
                      :class="{ 'line-clamp-3': !header.expanded }"
                    >
                      {{ header.value }}
                    </div>
                    <button
                      v-if="header.value.length > 100"
                      @click="toggleHeaderExpansion(header.name)"
                      class="text-sm text-primary hover:text-primary/80 transition-colors mt-1"
                    >
                      {{ header.expanded ? 'Show less' : 'Show more' }}
                    </button>
                  </div>
                </div>
              </td>
              <td class="p-4 align-top">
                <div class="flex items-center gap-1">
                  <button
                    @click="copyHeader(header.name, header.value)"
                    class="p-1 rounded hover:bg-muted transition-colors"
                    title="Copy header"
                  >
                    <div class="w-4 h-4">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                      </svg>
                    </div>
                  </button>
                  <button
                    @click="copyHeaderValue(header.value)"
                    class="p-1 rounded hover:bg-muted transition-colors"
                    title="Copy value only"
                  >
                    <div class="w-4 h-4">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                        <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                      </svg>
                    </div>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Tooltip Modal -->
    <div
      v-if="tooltipHeader"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      @click="hideTooltip"
    >
      <div 
        class="max-w-md p-6 bg-popover border rounded-lg shadow-lg"
        @click.stop
      >
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold">{{ tooltipHeader }}</h3>
          <button @click="hideTooltip" class="w-6 h-6 hover:text-foreground transition-colors">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <p class="text-sm text-muted-foreground">
          {{ getHeaderTooltip(tooltipHeader) }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import StatusBadge from '@/components/ui/StatusBadge.vue'

interface Props {
  headers: Record<string, string>
  status: number
}

interface HeaderItem {
  name: string
  value: string
  expanded?: boolean
}

const props = defineProps<Props>()
const uiStore = useUIStore()

// Local state
const searchQuery = ref('')
const sortColumn = ref<'name' | 'value'>('name')
const sortDirection = ref<'asc' | 'desc'>('asc')
const expandedHeaders = ref<Set<string>>(new Set())
const tooltipHeader = ref<string | null>(null)

// Computed properties
const headerItems = computed((): HeaderItem[] => {
  return Object.entries(props.headers).map(([name, value]) => ({
    name,
    value,
    expanded: expandedHeaders.value.has(name)
  }))
})

const filteredHeaders = computed(() => {
  if (!searchQuery.value) return headerItems.value
  
  const query = searchQuery.value.toLowerCase()
  return headerItems.value.filter(header => 
    header.name.toLowerCase().includes(query) ||
    header.value.toLowerCase().includes(query)
  )
})

const sortedHeaders = computed(() => {
  const sorted = [...filteredHeaders.value].sort((a, b) => {
    const aValue = a[sortColumn.value]
    const bValue = b[sortColumn.value]
    
    const comparison = aValue.localeCompare(bValue)
    return sortDirection.value === 'asc' ? comparison : -comparison
  })
  
  return sorted
})

// Header tooltips
const headerTooltips: Record<string, string> = {
  'content-type': 'Indicates the media type of the response body.',
  'content-length': 'The size of the response body in bytes.',
  'content-encoding': 'The encoding used to compress the response body.',
  'cache-control': 'Directives for caching mechanisms in both requests and responses.',
  'expires': 'The date/time after which the response is considered stale.',
  'last-modified': 'The date and time at which the resource was last modified.',
  'etag': 'An identifier for a specific version of a resource.',
  'server': 'Information about the software used by the server.',
  'date': 'The date and time at which the message was sent.',
  'location': 'Used in redirection responses to indicate the URL to redirect to.',
  'set-cookie': 'Sends cookies from the server to the user agent.',
  'access-control-allow-origin': 'Specifies which origins can access the resource.',
  'access-control-allow-methods': 'Specifies the methods allowed when accessing the resource.',
  'access-control-allow-headers': 'Specifies the headers allowed in the actual request.',
  'x-frame-options': 'Controls whether the page can be displayed in a frame.',
  'x-content-type-options': 'Prevents MIME type sniffing.',
  'x-xss-protection': 'Enables cross-site scripting filtering.',
  'strict-transport-security': 'Enforces secure HTTPS connections.',
  'content-security-policy': 'Controls resources the user agent is allowed to load.',
  'vary': 'Indicates which request headers affect the response.',
  'connection': 'Controls whether the network connection stays open after the current transaction.',
  'transfer-encoding': 'Specifies the form of encoding used to safely transfer the payload body.',
  'x-powered-by': 'Specifies the technology supporting the web application.',
  'x-request-id': 'Unique identifier for the request.',
  'x-response-time': 'Time taken to process the request.'
}

// Actions
const sortBy = (column: 'name' | 'value') => {
  if (sortColumn.value === column) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortColumn.value = column
    sortDirection.value = 'asc'
  }
}

const getSortIconClass = (column: 'name' | 'value') => {
  if (sortColumn.value !== column) return 'opacity-0'
  return sortDirection.value === 'asc' ? 'rotate-0' : 'rotate-180'
}

const toggleHeaderExpansion = (headerName: string) => {
  if (expandedHeaders.value.has(headerName)) {
    expandedHeaders.value.delete(headerName)
  } else {
    expandedHeaders.value.add(headerName)
  }
}

const copyHeader = async (name: string, value: string) => {
  try {
    await navigator.clipboard.writeText(`${name}: ${value}`)
    uiStore.showSuccess('Copied', 'Header copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy header to clipboard')
  }
}

const copyHeaderValue = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value)
    uiStore.showSuccess('Copied', 'Header value copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy header value to clipboard')
  }
}

const copyAllHeaders = async () => {
  try {
    const headerText = Object.entries(props.headers)
      .map(([name, value]) => `${name}: ${value}`)
      .join('\n')
    
    await navigator.clipboard.writeText(headerText)
    uiStore.showSuccess('Copied', 'All headers copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy headers to clipboard')
  }
}

const getHeaderTooltip = (headerName: string): string | null => {
  return headerTooltips[headerName.toLowerCase()] || null
}

const showTooltip = (headerName: string) => {
  tooltipHeader.value = headerName
}

const hideTooltip = () => {
  tooltipHeader.value = null
}
</script>

<style scoped>
.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>