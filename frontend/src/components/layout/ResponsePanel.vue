<template>
  <div class="flex flex-col h-full bg-background">
    <!-- Response Header -->
    <div class="p-4 border-b">
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-lg font-semibold">Response</h2>
        <div class="flex items-center gap-2">
          <LoadingSpinner v-if="isLoading" :size="16" />
          <StatusBadge v-if="response?.status" :status-code="response.status" />
          <span v-if="response?.time" class="text-sm text-muted-foreground">
            {{ response.time }}ms
          </span>
        </div>
      </div>
      
      <!-- Response Info -->
      <div v-if="response" class="flex items-center gap-4 text-sm text-muted-foreground">
        <div class="flex items-center gap-1">
          <span class="font-medium">Status:</span>
          <StatusBadge :status-code="response.status" size="sm" />
          <span>{{ getStatusText(response.status) }}</span>
        </div>
        <div class="flex items-center gap-1">
          <span class="font-medium">Size:</span>
          <span>{{ formatSize(response.size) }}</span>
        </div>
        <div class="flex items-center gap-1">
          <span class="font-medium">Time:</span>
          <span>{{ response.time }}ms</span>
        </div>
      </div>
    </div>

    <!-- Response Content -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <!-- Empty State -->
      <div v-if="!response && !isLoading" class="flex-1 flex items-center justify-center">
        <div class="text-center text-muted-foreground">
          <div class="mb-4">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mx-auto opacity-50">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7,10 12,15 17,10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </div>
          <h3 class="text-lg font-medium mb-2">No Response Yet</h3>
          <p class="text-sm">Send a request to see the response here</p>
        </div>
      </div>

      <!-- Loading State -->
      <div v-else-if="isLoading" class="flex-1 flex items-center justify-center">
        <div class="text-center">
          <LoadingSpinner :size="32" class="mb-4" />
          <p class="text-muted-foreground">Sending request...</p>
        </div>
      </div>

      <!-- Response Tabs -->
      <div v-else class="flex-1 flex flex-col">
        <Tabs v-model="activeTab" :tabs="responseTabs" class="flex-1 flex flex-col">
          <!-- Response Body Tab -->
          <template #body>
            <div class="flex-1 flex flex-col">
              <!-- Body Controls -->
              <div class="p-3 border-b bg-muted/30">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-medium">Response Body</span>
                    <Badge variant="outline" size="sm">
                      {{ response?.contentType || 'unknown' }}
                    </Badge>
                  </div>
                  <div class="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      @click="copyResponse"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mr-1">
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                      </svg>
                      Copy
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      @click="downloadResponse"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mr-1">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7,10 12,15 17,10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                      Download
                    </Button>
                    <Select v-model="responseViewMode" class="w-32">
                      <option value="formatted">Formatted</option>
                      <option value="raw">Raw</option>
                      <option value="preview">Preview</option>
                    </Select>
                  </div>
                </div>
              </div>

              <!-- Response Content -->
              <div class="flex-1 overflow-hidden">
                <!-- JSON Response -->
                <div v-if="isJsonResponse" class="h-full">
                  <div v-if="responseViewMode === 'formatted'" class="h-full">
                    <pre class="h-full overflow-auto p-4 text-sm font-mono bg-background"><code>{{ formattedResponse }}</code></pre>
                  </div>
                  <div v-else-if="responseViewMode === 'raw'" class="h-full">
                    <pre class="h-full overflow-auto p-4 text-sm font-mono bg-background"><code>{{ response?.body }}</code></pre>
                  </div>
                  <div v-else class="h-full">
                    <div class="h-full overflow-auto p-4">
                      <div v-if="parsedResponse" class="space-y-2">
                        <JsonViewer :data="parsedResponse" />
                      </div>
                    </div>
                  </div>
                </div>

                <!-- HTML Response -->
                <div v-else-if="isHtmlResponse" class="h-full">
                  <div v-if="responseViewMode === 'preview'" class="h-full">
                    <iframe
                      :srcdoc="response?.body"
                      class="w-full h-full border-0"
                      sandbox="allow-same-origin"
                    />
                  </div>
                  <div v-else class="h-full">
                    <pre class="h-full overflow-auto p-4 text-sm font-mono bg-background"><code>{{ response?.body }}</code></pre>
                  </div>
                </div>

                <!-- Other Response Types -->
                <div v-else class="h-full">
                  <pre class="h-full overflow-auto p-4 text-sm font-mono bg-background"><code>{{ response?.body }}</code></pre>
                </div>
              </div>
            </div>
          </template>

          <!-- Headers Tab -->
          <template #headers>
            <div class="flex-1 flex flex-col">
              <div class="p-3 border-b bg-muted/30">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-medium">Response Headers</span>
                  <Badge variant="outline" size="sm">
                    {{ response?.headers ? Object.keys(response.headers).length : 0 }} headers
                  </Badge>
                </div>
              </div>
              
              <div class="flex-1 overflow-auto">
                <div v-if="response?.headers && Object.keys(response.headers).length > 0" class="p-4">
                  <div class="space-y-3">
                    <div 
                      v-for="(value, key) in response.headers" 
                      :key="key"
                      class="flex items-start gap-3 p-3 rounded-lg border"
                    >
                      <div class="flex-1 min-w-0">
                        <div class="font-medium text-sm">{{ key }}</div>
                        <div class="text-sm text-muted-foreground break-all">{{ value }}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        @click="copyHeaderValue(key, value)"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                        </svg>
                      </Button>
                    </div>
                  </div>
                </div>
                <div v-else class="flex items-center justify-center h-full text-muted-foreground">
                  <p>No headers available</p>
                </div>
              </div>
            </div>
          </template>

          <!-- Cookies Tab -->
          <template #cookies>
            <div class="flex-1 flex flex-col">
              <div class="p-3 border-b bg-muted/30">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-medium">Cookies</span>
                  <Badge variant="outline" size="sm">
                    {{ response?.cookies ? response.cookies.length : 0 }} cookies
                  </Badge>
                </div>
              </div>
              
              <div class="flex-1 overflow-auto">
                <div v-if="response?.cookies && response.cookies.length > 0" class="p-4">
                  <div class="space-y-3">
                    <div 
                      v-for="(cookie, index) in response.cookies" 
                      :key="index"
                      class="p-3 rounded-lg border"
                    >
                      <div class="flex items-center justify-between mb-2">
                        <span class="font-medium text-sm">{{ cookie.name }}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          @click="copyCookie(cookie)"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                          </svg>
                        </Button>
                      </div>
                      <div class="text-sm text-muted-foreground">
                        <div class="mb-1">Value: {{ cookie.value }}</div>
                        <div v-if="cookie.domain" class="mb-1">Domain: {{ cookie.domain }}</div>
                        <div v-if="cookie.path" class="mb-1">Path: {{ cookie.path }}</div>
                        <div v-if="cookie.expires" class="mb-1">Expires: {{ new Date(cookie.expires).toLocaleString() }}</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else class="flex items-center justify-center h-full text-muted-foreground">
                  <p>No cookies available</p>
                </div>
              </div>
            </div>
          </template>

          <!-- Test Results Tab -->
          <template #test-results>
            <div class="flex-1 flex flex-col">
              <div class="p-3 border-b bg-muted/30">
                <span class="text-sm font-medium">Test Results</span>
              </div>
              
              <div class="flex-1 overflow-auto">
                <div class="flex items-center justify-center h-full text-muted-foreground">
                  <div class="text-center">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mx-auto opacity-50 mb-4">
                      <path d="M9 11l3 3l8-8"/>
                      <path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9s4.03-9 9-9c1.51 0 2.93.37 4.18 1.03"/>
                    </svg>
                    <p>Test results will appear here</p>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </Tabs>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import Select from '@/components/ui/Select.vue'
import Tabs from '@/components/ui/Tabs.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'

const uiStore = useUIStore()

// Response state
const response = ref<any>(null) // TODO: Type this properly
const activeTab = ref('body')
const responseViewMode = ref('formatted')

// Response tabs
const responseTabs = [
  { value: 'body', label: 'Body' },
  { value: 'headers', label: 'Headers' },
  { value: 'cookies', label: 'Cookies' },
  { value: 'test-results', label: 'Test Results' }
]

// Loading state
const isLoading = computed(() => uiStore.getLoading('sendingRequest'))

// Response analysis
const isJsonResponse = computed(() => {
  return response.value?.contentType?.includes('application/json') || 
         response.value?.contentType?.includes('text/json')
})

const isHtmlResponse = computed(() => {
  return response.value?.contentType?.includes('text/html')
})

const formattedResponse = computed(() => {
  if (!response.value?.body) return ''
  
  try {
    if (isJsonResponse.value) {
      return JSON.stringify(JSON.parse(response.value.body), null, 2)
    }
    return response.value.body
  } catch (error) {
    return response.value.body
  }
})

const parsedResponse = computed(() => {
  if (!response.value?.body) return null
  
  try {
    if (isJsonResponse.value) {
      return JSON.parse(response.value.body)
    }
  } catch (error) {
    // Invalid JSON
  }
  
  return null
})

// Actions
const copyResponse = async () => {
  if (!response.value?.body) return
  
  try {
    await navigator.clipboard.writeText(response.value.body)
    uiStore.showSuccess('Copied', 'Response copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy failed', 'Failed to copy response')
  }
}

const downloadResponse = () => {
  if (!response.value?.body) return
  
  const blob = new Blob([response.value.body], { 
    type: response.value.contentType || 'text/plain' 
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `response.${getFileExtension(response.value.contentType)}`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

const copyHeaderValue = async (key: string, value: string) => {
  try {
    await navigator.clipboard.writeText(value)
    uiStore.showSuccess('Copied', `Header "${key}" copied to clipboard`)
  } catch (error) {
    uiStore.showError('Copy failed', 'Failed to copy header')
  }
}

const copyCookie = async (cookie: any) => {
  try {
    await navigator.clipboard.writeText(`${cookie.name}=${cookie.value}`)
    uiStore.showSuccess('Copied', `Cookie "${cookie.name}" copied to clipboard`)
  } catch (error) {
    uiStore.showError('Copy failed', 'Failed to copy cookie')
  }
}

// Helper functions
const getStatusText = (status: number): string => {
  const statusTexts: Record<number, string> = {
    200: 'OK',
    201: 'Created',
    204: 'No Content',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    500: 'Internal Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable'
  }
  return statusTexts[status] || 'Unknown'
}

const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const getFileExtension = (contentType: string): string => {
  const extensions: Record<string, string> = {
    'application/json': 'json',
    'text/html': 'html',
    'text/xml': 'xml',
    'text/plain': 'txt'
  }
  return extensions[contentType] || 'txt'
}

// Simple JSON viewer component (inline)
const JsonViewer = ({ data }: { data: any }) => {
  // This would be a proper JSON viewer component in a real app
  return JSON.stringify(data, null, 2)
}
</script>