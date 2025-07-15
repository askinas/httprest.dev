<template>
  <div class="response-status flex items-center gap-4">
    <!-- Status Code -->
    <div class="flex items-center gap-2">
      <StatusBadge :status="status" />
      <span class="text-sm font-medium">{{ statusText }}</span>
    </div>

    <!-- Response Time -->
    <div class="flex items-center gap-2 text-sm text-muted-foreground">
      <div class="w-4 h-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12,6 12,12 16,14"/>
        </svg>
      </div>
      <span>{{ formattedTime }}</span>
    </div>

    <!-- Response Size -->
    <div class="flex items-center gap-2 text-sm text-muted-foreground">
      <div class="w-4 h-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <line x1="10" y1="9" x2="8" y2="9"/>
        </svg>
      </div>
      <span>{{ formattedSize }}</span>
    </div>

    <!-- Expandable Status Info -->
    <button 
      @click="showDetails = !showDetails"
      class="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      :class="{ 'text-foreground': showDetails }"
    >
      <span>Details</span>
      <div class="w-4 h-4 transition-transform" :class="{ 'rotate-180': showDetails }">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6,9 12,15 18,9"/>
        </svg>
      </div>
    </button>

    <!-- Status Details Modal/Popover -->
    <div 
      v-if="showDetails"
      class="absolute top-full left-0 mt-2 p-4 bg-popover border rounded-lg shadow-lg z-10 min-w-80"
      @click.stop
    >
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">Response Details</h3>
          <button 
            @click="showDetails = false"
            class="w-4 h-4 hover:text-foreground transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div class="font-medium text-muted-foreground">Status</div>
            <div class="flex items-center gap-2 mt-1">
              <div 
                class="w-2 h-2 rounded-full" 
                :class="statusColor"
              ></div>
              <span>{{ status }} {{ statusText }}</span>
            </div>
          </div>
          
          <div>
            <div class="font-medium text-muted-foreground">Response Time</div>
            <div class="mt-1">{{ formattedTime }}</div>
          </div>
          
          <div>
            <div class="font-medium text-muted-foreground">Size</div>
            <div class="mt-1">{{ formattedSize }} ({{ size }} bytes)</div>
          </div>
          
          <div>
            <div class="font-medium text-muted-foreground">Status Category</div>
            <div class="mt-1">{{ statusCategory }}</div>
          </div>
        </div>
        
        <div class="pt-2 border-t">
          <div class="font-medium text-muted-foreground mb-2">Status Description</div>
          <p class="text-sm text-muted-foreground">{{ statusDescription }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'

interface Props {
  status: number
  time: number
  size: number
}

const props = defineProps<Props>()
const showDetails = ref(false)

// Status text mapping
const statusText = computed(() => {
  const statusTexts: Record<number, string> = {
    // 1xx Informational
    100: 'Continue',
    101: 'Switching Protocols',
    102: 'Processing',
    103: 'Early Hints',
    
    // 2xx Success
    200: 'OK',
    201: 'Created',
    202: 'Accepted',
    203: 'Non-Authoritative Information',
    204: 'No Content',
    205: 'Reset Content',
    206: 'Partial Content',
    207: 'Multi-Status',
    208: 'Already Reported',
    226: 'IM Used',
    
    // 3xx Redirection
    300: 'Multiple Choices',
    301: 'Moved Permanently',
    302: 'Found',
    303: 'See Other',
    304: 'Not Modified',
    305: 'Use Proxy',
    307: 'Temporary Redirect',
    308: 'Permanent Redirect',
    
    // 4xx Client Error
    400: 'Bad Request',
    401: 'Unauthorized',
    402: 'Payment Required',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    406: 'Not Acceptable',
    407: 'Proxy Authentication Required',
    408: 'Request Timeout',
    409: 'Conflict',
    410: 'Gone',
    411: 'Length Required',
    412: 'Precondition Failed',
    413: 'Payload Too Large',
    414: 'URI Too Long',
    415: 'Unsupported Media Type',
    416: 'Range Not Satisfiable',
    417: 'Expectation Failed',
    418: "I'm a teapot",
    421: 'Misdirected Request',
    422: 'Unprocessable Entity',
    423: 'Locked',
    424: 'Failed Dependency',
    425: 'Too Early',
    426: 'Upgrade Required',
    428: 'Precondition Required',
    429: 'Too Many Requests',
    431: 'Request Header Fields Too Large',
    451: 'Unavailable For Legal Reasons',
    
    // 5xx Server Error
    500: 'Internal Server Error',
    501: 'Not Implemented',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
    505: 'HTTP Version Not Supported',
    506: 'Variant Also Negotiates',
    507: 'Insufficient Storage',
    508: 'Loop Detected',
    510: 'Not Extended',
    511: 'Network Authentication Required'
  }
  
  return statusTexts[props.status] || 'Unknown'
})

// Status category
const statusCategory = computed(() => {
  const status = props.status
  if (status >= 100 && status < 200) return 'Informational'
  if (status >= 200 && status < 300) return 'Success'
  if (status >= 300 && status < 400) return 'Redirection'
  if (status >= 400 && status < 500) return 'Client Error'
  if (status >= 500 && status < 600) return 'Server Error'
  return 'Unknown'
})

// Status color
const statusColor = computed(() => {
  const status = props.status
  if (status >= 200 && status < 300) return 'bg-green-500'
  if (status >= 300 && status < 400) return 'bg-blue-500'
  if (status >= 400 && status < 500) return 'bg-orange-500'
  if (status >= 500 && status < 600) return 'bg-red-500'
  return 'bg-gray-500'
})

// Status description
const statusDescription = computed(() => {
  const status = props.status
  
  if (status >= 100 && status < 200) {
    return 'Informational responses indicate that the request was received and understood, and that the client should continue with the request or ignore it if already finished.'
  }
  
  if (status >= 200 && status < 300) {
    return 'Success responses indicate that the request was successfully received, understood, and accepted by the server.'
  }
  
  if (status >= 300 && status < 400) {
    return 'Redirection responses indicate that further action needs to be taken by the client to complete the request.'
  }
  
  if (status >= 400 && status < 500) {
    return 'Client error responses indicate that the request contains bad syntax or cannot be fulfilled by the server.'
  }
  
  if (status >= 500 && status < 600) {
    return 'Server error responses indicate that the server failed to fulfill an apparently valid request.'
  }
  
  return 'Unknown status code category.'
})

// Formatted time
const formattedTime = computed(() => {
  const time = props.time
  if (time < 1000) return `${time}ms`
  if (time < 60000) return `${(time / 1000).toFixed(2)}s`
  return `${(time / 60000).toFixed(2)}m`
})

// Formatted size
const formattedSize = computed(() => {
  const size = props.size
  if (size < 1024) return `${size}B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)}KB`
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)}MB`
  return `${(size / 1024 / 1024 / 1024).toFixed(1)}GB`
})

// Close details when clicking outside
const handleClickOutside = (event: Event) => {
  if (showDetails.value) {
    showDetails.value = false
  }
}

// Add event listener for clicking outside
if (typeof window !== 'undefined') {
  document.addEventListener('click', handleClickOutside)
}

// Cleanup on unmount
import { onUnmounted } from 'vue'
onUnmounted(() => {
  if (typeof window !== 'undefined') {
    document.removeEventListener('click', handleClickOutside)
  }
})
</script>

<style scoped>
.response-status {
  position: relative;
}
</style>