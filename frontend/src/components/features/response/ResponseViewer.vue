<template>
  <div class="response-viewer h-full flex flex-col">
    <!-- Status Bar -->
    <div class="flex items-center justify-between p-4 border-b bg-background">
      <div class="flex items-center gap-4">
        <ResponseStatus 
          v-if="response"
          :status="response.status"
          :time="response.time"
          :size="response.size"
        />
        <div v-else-if="isLoading" class="flex items-center gap-2">
          <LoadingSpinner class="w-4 h-4" />
          <span class="text-sm text-muted-foreground">Sending request...</span>
        </div>
        <div v-else-if="error" class="flex items-center gap-2">
          <div class="w-2 h-2 bg-destructive rounded-full"></div>
          <span class="text-sm text-destructive">{{ error }}</span>
        </div>
        <div v-else class="text-sm text-muted-foreground">
          Ready to send request
        </div>
      </div>
      
      <ResponseActions v-if="response" :response="response" />
    </div>

    <!-- Content -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <!-- Empty State -->
      <div 
        v-if="!response && !isLoading && !error"
        class="flex-1 flex items-center justify-center text-center"
      >
        <div class="max-w-md">
          <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
            <div class="w-8 h-8 text-muted-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7v10c0 5.55 3.84 10 9 10s9-4.45 9-10V7l-10-5z"/>
                <path d="M12 22s8-4 8-10V7l-8-5-8 5v5c0 6 8 10 8 10z"/>
              </svg>
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">No Response</h3>
          <p class="text-muted-foreground">
            Send a request to see the response here. The response will include the body, headers, cookies, and other metadata.
          </p>
        </div>
      </div>

      <!-- Error State -->
      <div 
        v-else-if="error && !isLoading"
        class="flex-1 flex items-center justify-center text-center"
      >
        <div class="max-w-md">
          <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
            <div class="w-8 h-8 text-destructive">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">Request Failed</h3>
          <p class="text-muted-foreground mb-4">{{ error }}</p>
          <button 
            @click="retryRequest"
            class="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            Retry Request
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div 
        v-else-if="isLoading"
        class="flex-1 flex items-center justify-center"
      >
        <div class="text-center">
          <LoadingSpinner class="w-8 h-8 mx-auto mb-4" />
          <h3 class="text-lg font-semibold mb-2">Sending Request</h3>
          <p class="text-muted-foreground">Please wait while we process your request...</p>
        </div>
      </div>

      <!-- Response Content -->
      <div v-else-if="response" class="flex-1 flex flex-col overflow-hidden">
        <!-- Response Tabs -->
        <div class="border-b">
          <Tabs 
            v-model="activeTab" 
            :tabs="responseTabs"
            class="px-4"
          >
            <template #body>
              <ResponseBody 
                :body="response.body"
                :headers="response.headers"
                :content-type="contentType"
                :size="response.size"
              />
            </template>
            
            <template #headers>
              <ResponseHeaders 
                :headers="response.headers"
                :status="response.status"
              />
            </template>
            
            <template #cookies>
              <ResponseCookies 
                :headers="response.headers"
                :cookies="parsedCookies"
              />
            </template>
            
            <template #test-results>
              <div class="p-4 text-center text-muted-foreground">
                Test results functionality coming soon
              </div>
            </template>
          </Tabs>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRequestStore } from '@/stores/requestStore'
import { useUIStore } from '@/stores/uiStore'
import Tabs from '@/components/ui/Tabs.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ResponseStatus from './ResponseStatus.vue'
import ResponseBody from './ResponseBody.vue'
import ResponseHeaders from './ResponseHeaders.vue'
import ResponseCookies from './ResponseCookies.vue'
import ResponseActions from './ResponseActions.vue'

const requestStore = useRequestStore()
const uiStore = useUIStore()

// Reactive references to store data
const response = computed(() => requestStore.execution.response)
const isLoading = computed(() => requestStore.execution.isLoading)
const error = computed(() => requestStore.execution.error)

// Active tab management
const activeTab = computed({
  get: () => uiStore.currentResponseTab,
  set: (value: string) => uiStore.setActiveResponseTab(value)
})

// Response tabs configuration
const responseTabs = computed(() => [
  { value: 'body', label: 'Body', disabled: false },
  { value: 'headers', label: 'Headers', disabled: false },
  { value: 'cookies', label: 'Cookies', disabled: false },
  { value: 'test-results', label: 'Test Results', disabled: true }
])

// Computed properties for response data
const contentType = computed(() => {
  if (!response.value) return 'text/plain'
  
  const headers = response.value.headers
  const contentTypeHeader = Object.keys(headers).find(
    key => key.toLowerCase() === 'content-type'
  )
  
  return contentTypeHeader ? headers[contentTypeHeader] : 'text/plain'
})

// Parse cookies from Set-Cookie headers
const parsedCookies = computed(() => {
  if (!response.value) return []
  
  const cookies: Array<{
    name: string
    value: string
    domain?: string
    path?: string
    expires?: string
    httpOnly?: boolean
    secure?: boolean
    sameSite?: string
  }> = []
  
  const headers = response.value.headers
  const setCookieHeaders = Object.keys(headers)
    .filter(key => key.toLowerCase() === 'set-cookie')
    .map(key => headers[key])
  
  setCookieHeaders.forEach(cookieHeader => {
    const cookieStrings = Array.isArray(cookieHeader) ? cookieHeader : [cookieHeader]
    
    cookieStrings.forEach(cookieString => {
      const parts = cookieString.split(';').map(part => part.trim())
      const [nameValue, ...attributes] = parts
      
      if (nameValue) {
        const [name, value] = nameValue.split('=', 2)
        const cookie: any = {
          name: name?.trim() || '',
          value: value?.trim() || ''
        }
        
        attributes.forEach(attr => {
          const [key, val] = attr.split('=', 2)
          const lowerKey = key.toLowerCase()
          
          switch (lowerKey) {
            case 'domain':
              cookie.domain = val
              break
            case 'path':
              cookie.path = val
              break
            case 'expires':
              cookie.expires = val
              break
            case 'httponly':
              cookie.httpOnly = true
              break
            case 'secure':
              cookie.secure = true
              break
            case 'samesite':
              cookie.sameSite = val
              break
          }
        })
        
        cookies.push(cookie)
      }
    })
  })
  
  return cookies
})

// Actions
const retryRequest = async () => {
  await requestStore.sendRequest()
}

// Keyboard shortcuts
const handleKeydown = (event: KeyboardEvent) => {
  if (event.ctrlKey || event.metaKey) {
    switch (event.key) {
      case '1':
        event.preventDefault()
        uiStore.setActiveResponseTab('body')
        break
      case '2':
        event.preventDefault()
        uiStore.setActiveResponseTab('headers')
        break
      case '3':
        event.preventDefault()
        uiStore.setActiveResponseTab('cookies')
        break
      case 'r':
        event.preventDefault()
        if (response.value) {
          retryRequest()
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

<style scoped>
.response-viewer {
  min-height: 0;
}
</style>