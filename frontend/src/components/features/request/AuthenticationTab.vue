<template>
  <div class="authentication-tab">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-medium">Authentication</h3>
      <div class="flex items-center gap-2">
        <Button
          v-if="authType !== 'none'"
          variant="outline"
          size="sm"
          @click="clearAuth"
        >
          Clear
        </Button>
        <Button
          v-if="authType !== 'none'"
          variant="outline"
          size="sm"
          @click="testAuth"
          :disabled="!canTestAuth"
        >
          Test Auth
        </Button>
      </div>
    </div>

    <!-- Authentication Type Selector -->
    <div class="mb-6">
      <label class="block text-sm font-medium mb-2">Authentication Type</label>
      <Select v-model="authType" @update:model-value="onAuthTypeChange">
        <option value="none">No Authentication</option>
        <option value="basic">Basic Authentication</option>
        <option value="bearer">Bearer Token</option>
        <option value="api-key">API Key</option>
      </Select>
    </div>

    <!-- No Authentication -->
    <div v-if="authType === 'none'" class="text-center py-8 text-muted-foreground">
      <div class="mb-4">
        <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.031 9-11.622 0-1.042-.133-2.052-.382-3.016zM12 9v2.25" />
        </svg>
      </div>
      <p>No authentication will be used for this request.</p>
    </div>

    <!-- Basic Authentication -->
    <div v-else-if="authType === 'basic'" class="basic-auth-form">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2">Username</label>
          <Input
            v-model="basicAuth.username"
            type="text"
            placeholder="Enter username or {{variable}}"
            @input="updateBasicAuth"
            autocomplete="username"
          />
          <div 
            v-if="basicAuth.username && hasVariables(basicAuth.username)"
            class="text-xs text-muted-foreground mt-1 font-mono"
          >
            Preview: {{ getProcessedValue(basicAuth.username) }}
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">Password</label>
          <div class="relative">
            <Input
              v-model="basicAuth.password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Enter password or {{variable}}"
              @input="updateBasicAuth"
              autocomplete="current-password"
            />
            <Button
              variant="ghost"
              size="sm"
              @click="showPassword = !showPassword"
              class="absolute right-2 top-1/2 transform -translate-y-1/2"
            >
              <svg v-if="showPassword" class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <svg v-else class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L8.464 8.464m1.414 1.414L8.464 8.464m1.414 1.414l4.242 4.242m0 0L12.707 12.707M14.121 14.121l4.242 4.242" />
              </svg>
            </Button>
          </div>
          <div 
            v-if="basicAuth.password && hasVariables(basicAuth.password)"
            class="text-xs text-muted-foreground mt-1 font-mono"
          >
            Preview: {{ maskPassword(getProcessedValue(basicAuth.password)) }}
          </div>
        </div>

        <div class="p-3 bg-muted rounded-md">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-sm font-medium">Generated Authorization Header:</span>
            <Button
              variant="ghost"
              size="sm"
              @click="copyAuthHeader"
              :disabled="!generatedBasicAuth"
            >
              Copy
            </Button>
          </div>
          <div class="font-mono text-xs text-muted-foreground break-all">
            {{ generatedBasicAuth || 'Enter username and password to generate header' }}
          </div>
        </div>
      </div>
    </div>

    <!-- Bearer Token -->
    <div v-else-if="authType === 'bearer'" class="bearer-auth-form">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2">Token</label>
          <Textarea
            v-model="bearerAuth.token"
            rows="3"
            placeholder="Enter bearer token or {{variable}}"
            @input="updateBearerAuth"
          />
          <div 
            v-if="bearerAuth.token && hasVariables(bearerAuth.token)"
            class="text-xs text-muted-foreground mt-1 font-mono"
          >
            Preview: {{ maskToken(getProcessedValue(bearerAuth.token)) }}
          </div>
        </div>

        <div class="p-3 bg-muted rounded-md">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-sm font-medium">Generated Authorization Header:</span>
            <Button
              variant="ghost"
              size="sm"
              @click="copyAuthHeader"
              :disabled="!generatedBearerAuth"
            >
              Copy
            </Button>
          </div>
          <div class="font-mono text-xs text-muted-foreground break-all">
            {{ generatedBearerAuth || 'Enter token to generate header' }}
          </div>
        </div>

        <!-- Token Info -->
        <div v-if="tokenInfo" class="p-3 bg-blue-50 border border-blue-200 rounded-md">
          <div class="flex items-center gap-2 mb-2">
            <svg class="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span class="text-blue-800 font-medium">Token Information</span>
          </div>
          <div class="text-blue-700 text-sm space-y-1">
            <div v-if="tokenInfo.type">Type: {{ tokenInfo.type }}</div>
            <div v-if="tokenInfo.expires">Expires: {{ formatDate(tokenInfo.expires) }}</div>
            <div v-if="tokenInfo.subject">Subject: {{ tokenInfo.subject }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- API Key -->
    <div v-else-if="authType === 'api-key'" class="api-key-auth-form">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2">Key</label>
          <Input
            v-model="apiKeyAuth.key"
            type="text"
            placeholder="Enter API key or {{variable}}"
            @input="updateApiKeyAuth"
          />
          <div 
            v-if="apiKeyAuth.key && hasVariables(apiKeyAuth.key)"
            class="text-xs text-muted-foreground mt-1 font-mono"
          >
            Preview: {{ maskToken(getProcessedValue(apiKeyAuth.key)) }}
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">Add To</label>
          <Select v-model="apiKeyAuth.location" @update:model-value="updateApiKeyAuth">
            <option value="header">Header</option>
            <option value="query">Query Parameter</option>
          </Select>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">
            {{ apiKeyAuth.location === 'header' ? 'Header Name' : 'Parameter Name' }}
          </label>
          <Input
            v-model="apiKeyAuth.name"
            type="text"
            :placeholder="apiKeyAuth.location === 'header' ? 'X-API-Key' : 'api_key'"
            @input="updateApiKeyAuth"
          />
        </div>

        <div class="p-3 bg-muted rounded-md">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-sm font-medium">
              Generated {{ apiKeyAuth.location === 'header' ? 'Header' : 'Query Parameter' }}:
            </span>
            <Button
              variant="ghost"
              size="sm"
              @click="copyAuthHeader"
              :disabled="!generatedApiKeyAuth"
            >
              Copy
            </Button>
          </div>
          <div class="font-mono text-xs text-muted-foreground break-all">
            {{ generatedApiKeyAuth || 'Enter API key details to generate' }}
          </div>
        </div>
      </div>
    </div>

    <!-- Environment Variables Helper -->
    <div v-if="authType !== 'none'" class="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
      <div class="flex items-center gap-2 mb-3">
        <svg class="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span class="text-blue-800 font-medium">Environment Variables</span>
      </div>
      <div class="text-blue-700 text-sm space-y-2">
        <p>Use <code class="bg-blue-100 px-1 rounded">"{{variableName}}"</code> syntax to reference environment variables.</p>
        <div v-if="availableVariables.length > 0">
          <p class="font-medium mb-1">Available variables:</p>
          <div class="flex flex-wrap gap-1">
            <Button
              v-for="variable in availableVariables"
              :key="variable"
              variant="ghost"
              size="sm"
              @click="insertVariable(variable)"
              class="text-xs h-auto py-1 px-2 bg-blue-100 hover:bg-blue-200 text-blue-800"
            >
              "{{ variable }}"
            </Button>
          </div>
        </div>
        <div v-else>
          <p class="text-muted-foreground">No environment variables available. Create an environment to add variables.</p>
        </div>
      </div>
    </div>

    <!-- Security Notice -->
    <div v-if="authType !== 'none'" class="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
      <div class="flex items-center gap-2 mb-2">
        <svg class="h-4 w-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.316 18.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        <span class="text-yellow-800 font-medium">Security Notice</span>
      </div>
      <p class="text-yellow-700 text-sm">
        Authentication credentials are stored locally in your browser. Use environment variables for better security and to avoid exposing sensitive data in your request collections.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRequestStore } from '@/stores/requestStore'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Textarea from '@/components/ui/Textarea.vue'

// Store instances
const requestStore = useRequestStore()
const dataStore = useDataStore()
const uiStore = useUIStore()

// Auth types
type AuthType = 'none' | 'basic' | 'bearer' | 'api-key'

// Component state
const authType = ref<AuthType>('none')
const showPassword = ref(false)
const activeField = ref<string>('')

// Authentication configurations
const basicAuth = ref({
  username: '',
  password: ''
})

const bearerAuth = ref({
  token: ''
})

const apiKeyAuth = ref({
  key: '',
  location: 'header' as 'header' | 'query',
  name: 'X-API-Key'
})

// Computed properties
const availableVariables = computed(() => {
  const activeEnv = dataStore.activeEnvironment
  return activeEnv ? Object.keys(activeEnv.variables) : []
})

const generatedBasicAuth = computed(() => {
  if (!basicAuth.value.username || !basicAuth.value.password) return ''
  
  const username = getProcessedValue(basicAuth.value.username)
  const password = getProcessedValue(basicAuth.value.password)
  const credentials = btoa(`${username}:${password}`)
  
  return `Authorization: Basic ${credentials}`
})

const generatedBearerAuth = computed(() => {
  if (!bearerAuth.value.token) return ''
  
  const token = getProcessedValue(bearerAuth.value.token)
  return `Authorization: Bearer ${token}`
})

const generatedApiKeyAuth = computed(() => {
  if (!apiKeyAuth.value.key || !apiKeyAuth.value.name) return ''
  
  const key = getProcessedValue(apiKeyAuth.value.key)
  const name = apiKeyAuth.value.name
  
  if (apiKeyAuth.value.location === 'header') {
    return `${name}: ${key}`
  } else {
    return `${name}=${key}`
  }
})

const canTestAuth = computed(() => {
  return authType.value !== 'none' && (
    (authType.value === 'basic' && basicAuth.value.username && basicAuth.value.password) ||
    (authType.value === 'bearer' && bearerAuth.value.token) ||
    (authType.value === 'api-key' && apiKeyAuth.value.key && apiKeyAuth.value.name)
  )
})

const tokenInfo = computed(() => {
  if (authType.value !== 'bearer' || !bearerAuth.value.token) return null
  
  try {
    const token = getProcessedValue(bearerAuth.value.token)
    
    // Try to decode JWT token
    if (token.includes('.')) {
      const [header, payload] = token.split('.')
      const decodedPayload = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
      
      return {
        type: 'JWT',
        expires: decodedPayload.exp ? decodedPayload.exp * 1000 : null,
        subject: decodedPayload.sub || null
      }
    }
  } catch (error) {
    // Not a valid JWT or decoding failed
  }
  
  return null
})

// Methods
const onAuthTypeChange = (newType: AuthType) => {
  authType.value = newType
  updateAuthHeaders()
}

const updateBasicAuth = () => {
  updateAuthHeaders()
}

const updateBearerAuth = () => {
  updateAuthHeaders()
}

const updateApiKeyAuth = () => {
  updateAuthHeaders()
}

const updateAuthHeaders = () => {
  // Clear existing auth headers
  requestStore.removeHeader('Authorization')
  requestStore.removeHeader('X-API-Key')
  
  if (authType.value === 'basic' && basicAuth.value.username && basicAuth.value.password) {
    const username = getProcessedValue(basicAuth.value.username)
    const password = getProcessedValue(basicAuth.value.password)
    const credentials = btoa(`${username}:${password}`)
    requestStore.setHeader('Authorization', `Basic ${credentials}`)
    
  } else if (authType.value === 'bearer' && bearerAuth.value.token) {
    const token = getProcessedValue(bearerAuth.value.token)
    requestStore.setHeader('Authorization', `Bearer ${token}`)
    
  } else if (authType.value === 'api-key' && apiKeyAuth.value.key && apiKeyAuth.value.name) {
    const key = getProcessedValue(apiKeyAuth.value.key)
    const name = apiKeyAuth.value.name
    
    if (apiKeyAuth.value.location === 'header') {
      requestStore.setHeader(name, key)
    } else {
      requestStore.setQueryParam(name, key)
    }
  }
}

const clearAuth = () => {
  authType.value = 'none'
  basicAuth.value = { username: '', password: '' }
  bearerAuth.value = { token: '' }
  apiKeyAuth.value = { key: '', location: 'header', name: 'X-API-Key' }
  
  // Clear auth headers
  requestStore.removeHeader('Authorization')
  requestStore.removeHeader('X-API-Key')
}

const testAuth = async () => {
  if (!canTestAuth.value) return
  
  try {
    // This would typically make a test request to validate auth
    // For now, just show a success message
    uiStore.showInfo('Auth Test', 'Authentication configuration looks valid. Send a request to test it.')
  } catch (error) {
    uiStore.showError('Auth Test Failed', 'Authentication test failed')
  }
}

const copyAuthHeader = async () => {
  let headerText = ''
  
  if (authType.value === 'basic') {
    headerText = generatedBasicAuth.value
  } else if (authType.value === 'bearer') {
    headerText = generatedBearerAuth.value
  } else if (authType.value === 'api-key') {
    headerText = generatedApiKeyAuth.value
  }
  
  if (headerText) {
    try {
      await navigator.clipboard.writeText(headerText)
      uiStore.showSuccess('Copied', 'Authentication header copied to clipboard')
    } catch (error) {
      uiStore.showError('Copy Failed', 'Failed to copy authentication header')
    }
  }
}

const insertVariable = (variableName: string) => {
  const variable = `{{${variableName}}}`
  
  // Insert into active field or first empty field
  if (authType.value === 'basic') {
    if (activeField.value === 'password' || (!basicAuth.value.username && basicAuth.value.password)) {
      basicAuth.value.password = variable
    } else {
      basicAuth.value.username = variable
    }
    updateBasicAuth()
  } else if (authType.value === 'bearer') {
    bearerAuth.value.token = variable
    updateBearerAuth()
  } else if (authType.value === 'api-key') {
    apiKeyAuth.value.key = variable
    updateApiKeyAuth()
  }
}

const hasVariables = (value: string) => {
  return /\{\{[^}]+\}\}/.test(value)
}

const getProcessedValue = (value: string) => {
  const activeEnv = dataStore.activeEnvironment
  if (!activeEnv) return value
  
  return value.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    return activeEnv.variables[trimmedKey] || match
  })
}

const maskPassword = (password: string) => {
  return password.length > 0 ? '•'.repeat(Math.min(password.length, 8)) : ''
}

const maskToken = (token: string) => {
  if (token.length <= 8) return '•'.repeat(token.length)
  return token.substring(0, 4) + '•'.repeat(Math.min(token.length - 8, 20)) + token.substring(token.length - 4)
}

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleString()
}

// Load auth from existing headers
const loadAuthFromHeaders = () => {
  const headers = requestStore.currentRequest.headers
  const authHeader = headers['Authorization'] || headers['authorization']
  
  if (authHeader) {
    if (authHeader.startsWith('Basic ')) {
      authType.value = 'basic'
      try {
        const credentials = atob(authHeader.substring(6))
        const [username, password] = credentials.split(':')
        basicAuth.value = { username, password }
      } catch (error) {
        // Invalid base64 or format
      }
    } else if (authHeader.startsWith('Bearer ')) {
      authType.value = 'bearer'
      bearerAuth.value.token = authHeader.substring(7)
    }
  } else {
    // Check for API key in headers
    const apiKeyHeaders = ['X-API-Key', 'X-Api-Key', 'API-Key']
    const apiKeyHeader = apiKeyHeaders.find(h => headers[h])
    
    if (apiKeyHeader) {
      authType.value = 'api-key'
      apiKeyAuth.value = {
        key: headers[apiKeyHeader],
        location: 'header',
        name: apiKeyHeader
      }
    }
  }
}

// Watch for header changes
watch(() => requestStore.currentRequest.headers, () => {
  loadAuthFromHeaders()
}, { deep: true })

// Initialize
onMounted(() => {
  loadAuthFromHeaders()
})
</script>

<style scoped>
.authentication-tab {
  @apply space-y-4;
}

code {
  @apply bg-gray-100 px-1 rounded text-sm;
}
</style>