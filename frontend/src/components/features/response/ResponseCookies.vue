<template>
  <div class="response-cookies h-full flex flex-col">
    <!-- Cookies Header -->
    <div class="flex items-center justify-between p-4 border-b bg-background">
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium">Response Cookies</span>
          <span class="text-sm text-muted-foreground">({{ filteredCookies.length }})</span>
        </div>
        
        <div v-if="securityIssues.length > 0" class="flex items-center gap-2">
          <div class="w-4 h-4 text-orange-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <span class="text-sm text-orange-500">{{ securityIssues.length }} security issue(s)</span>
        </div>
      </div>
      
      <div class="flex items-center gap-2">
        <!-- Search -->
        <div class="relative">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search cookies..."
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
        
        <!-- Export -->
        <button
          @click="exportCookies"
          class="flex items-center gap-2 px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
          :disabled="cookies.length === 0"
        >
          <div class="w-4 h-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7,10 12,15 17,10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </div>
          Export
        </button>
      </div>
    </div>

    <!-- Cookies Content -->
    <div class="flex-1 overflow-hidden">
      <!-- Empty State -->
      <div v-if="cookies.length === 0" class="flex items-center justify-center h-full">
        <div class="text-center">
          <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
            <div class="w-8 h-8 text-muted-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v6m0 6v6"/>
                <path d="M21 12h-6m-6 0H3"/>
              </svg>
            </div>
          </div>
          <h3 class="text-lg font-semibold mb-2">No Cookies</h3>
          <p class="text-muted-foreground">
            The response doesn't contain any Set-Cookie headers.
          </p>
        </div>
      </div>

      <!-- No Search Results -->
      <div v-else-if="filteredCookies.length === 0" class="flex items-center justify-center h-full">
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
            No cookies match your search query "{{ searchQuery }}".
          </p>
        </div>
      </div>

      <!-- Cookies Grid -->
      <div v-else class="h-full overflow-auto p-4">
        <div class="grid gap-4">
          <div
            v-for="cookie in filteredCookies"
            :key="cookie.name"
            class="bg-card border rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <!-- Cookie Header -->
            <div class="flex items-start justify-between mb-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <h3 class="font-mono text-sm font-semibold truncate">{{ cookie.name }}</h3>
                  <div class="flex items-center gap-1">
                    <div
                      v-if="cookie.secure"
                      class="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full"
                      title="Secure"
                    >
                      🔒
                    </div>
                    <div
                      v-if="cookie.httpOnly"
                      class="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full"
                      title="HttpOnly"
                    >
                      🛡️
                    </div>
                    <div
                      v-if="cookie.sameSite"
                      class="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded-full"
                      :title="`SameSite: ${cookie.sameSite}`"
                    >
                      {{ cookie.sameSite }}
                    </div>
                  </div>
                </div>
                <div class="text-sm text-muted-foreground font-mono break-all">
                  {{ cookie.value }}
                </div>
              </div>
              
              <div class="flex items-center gap-1 ml-4">
                <button
                  @click="toggleCookieDetails(cookie.name)"
                  class="p-1 rounded hover:bg-muted transition-colors"
                  :title="expandedCookies.has(cookie.name) ? 'Collapse' : 'Expand'"
                >
                  <div class="w-4 h-4 transition-transform" :class="{ 'rotate-180': expandedCookies.has(cookie.name) }">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="6,9 12,15 18,9"/>
                    </svg>
                  </div>
                </button>
                <button
                  @click="copyCookie(cookie)"
                  class="p-1 rounded hover:bg-muted transition-colors"
                  title="Copy cookie"
                >
                  <div class="w-4 h-4">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                  </div>
                </button>
              </div>
            </div>

            <!-- Cookie Details -->
            <div v-if="expandedCookies.has(cookie.name)" class="mt-4 pt-4 border-t">
              <div class="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div class="font-medium text-muted-foreground mb-1">Domain</div>
                  <div class="font-mono">{{ cookie.domain || 'Not specified' }}</div>
                </div>
                
                <div>
                  <div class="font-medium text-muted-foreground mb-1">Path</div>
                  <div class="font-mono">{{ cookie.path || 'Not specified' }}</div>
                </div>
                
                <div>
                  <div class="font-medium text-muted-foreground mb-1">Expires</div>
                  <div class="font-mono">{{ formatExpires(cookie.expires) }}</div>
                </div>
                
                <div>
                  <div class="font-medium text-muted-foreground mb-1">Max-Age</div>
                  <div class="font-mono">{{ cookie.maxAge || 'Not specified' }}</div>
                </div>
              </div>
              
              <!-- Security Information -->
              <div class="mt-4 pt-4 border-t">
                <div class="font-medium text-muted-foreground mb-2">Security</div>
                <div class="grid grid-cols-2 gap-4 text-sm">
                  <div class="flex items-center gap-2">
                    <div class="w-2 h-2 rounded-full" :class="cookie.secure ? 'bg-green-500' : 'bg-red-500'"></div>
                    <span>Secure: {{ cookie.secure ? 'Yes' : 'No' }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <div class="w-2 h-2 rounded-full" :class="cookie.httpOnly ? 'bg-green-500' : 'bg-red-500'"></div>
                    <span>HttpOnly: {{ cookie.httpOnly ? 'Yes' : 'No' }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <div class="w-2 h-2 rounded-full" :class="cookie.sameSite ? 'bg-green-500' : 'bg-orange-500'"></div>
                    <span>SameSite: {{ cookie.sameSite || 'Not set' }}</span>
                  </div>
                </div>
              </div>
              
              <!-- Security Issues -->
              <div v-if="getCookieSecurityIssues(cookie).length > 0" class="mt-4 pt-4 border-t">
                <div class="font-medium text-muted-foreground mb-2">Security Issues</div>
                <div class="space-y-2">
                  <div
                    v-for="issue in getCookieSecurityIssues(cookie)"
                    :key="issue"
                    class="flex items-start gap-2 p-2 bg-orange-50 border border-orange-200 rounded text-sm"
                  >
                    <div class="w-4 h-4 text-orange-500 mt-0.5">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                        <line x1="12" y1="9" x2="12" y2="13"/>
                        <line x1="12" y1="17" x2="12.01" y2="17"/>
                      </svg>
                    </div>
                    <span>{{ issue }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUIStore } from '@/stores/uiStore'

interface Cookie {
  name: string
  value: string
  domain?: string
  path?: string
  expires?: string
  maxAge?: string
  httpOnly?: boolean
  secure?: boolean
  sameSite?: string
}

interface Props {
  headers: Record<string, string>
  cookies: Cookie[]
}

const props = defineProps<Props>()
const uiStore = useUIStore()

// Local state
const searchQuery = ref('')
const expandedCookies = ref<Set<string>>(new Set())

// Computed properties
const filteredCookies = computed(() => {
  if (!searchQuery.value) return props.cookies
  
  const query = searchQuery.value.toLowerCase()
  return props.cookies.filter(cookie => 
    cookie.name.toLowerCase().includes(query) ||
    cookie.value.toLowerCase().includes(query) ||
    cookie.domain?.toLowerCase().includes(query) ||
    cookie.path?.toLowerCase().includes(query)
  )
})

const securityIssues = computed(() => {
  const issues: string[] = []
  
  props.cookies.forEach(cookie => {
    if (!cookie.secure) {
      issues.push(`Cookie "${cookie.name}" is not secure`)
    }
    if (!cookie.httpOnly) {
      issues.push(`Cookie "${cookie.name}" is not HttpOnly`)
    }
    if (!cookie.sameSite) {
      issues.push(`Cookie "${cookie.name}" has no SameSite attribute`)
    }
  })
  
  return issues
})

// Actions
const toggleCookieDetails = (cookieName: string) => {
  if (expandedCookies.value.has(cookieName)) {
    expandedCookies.value.delete(cookieName)
  } else {
    expandedCookies.value.add(cookieName)
  }
}

const copyCookie = async (cookie: Cookie) => {
  try {
    const cookieString = `${cookie.name}=${cookie.value}`
    await navigator.clipboard.writeText(cookieString)
    uiStore.showSuccess('Copied', 'Cookie copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy cookie to clipboard')
  }
}

const exportCookies = async () => {
  try {
    const cookieData = {
      cookies: props.cookies,
      exported: new Date().toISOString(),
      count: props.cookies.length
    }
    
    const jsonString = JSON.stringify(cookieData, null, 2)
    const blob = new Blob([jsonString], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    
    const a = document.createElement('a')
    a.href = url
    a.download = `cookies-${Date.now()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    uiStore.showSuccess('Exported', 'Cookies exported successfully')
  } catch (error) {
    uiStore.showError('Export Failed', 'Failed to export cookies')
  }
}

const formatExpires = (expires?: string): string => {
  if (!expires) return 'Session'
  
  try {
    const date = new Date(expires)
    return date.toLocaleString()
  } catch (error) {
    return expires
  }
}

const getCookieSecurityIssues = (cookie: Cookie): string[] => {
  const issues: string[] = []
  
  if (!cookie.secure) {
    issues.push('Cookie is not marked as Secure. It can be transmitted over non-HTTPS connections.')
  }
  
  if (!cookie.httpOnly) {
    issues.push('Cookie is not marked as HttpOnly. It can be accessed by JavaScript.')
  }
  
  if (!cookie.sameSite) {
    issues.push('Cookie has no SameSite attribute. It may be vulnerable to CSRF attacks.')
  }
  
  return issues
}
</script>