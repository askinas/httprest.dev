<template>
  <div class="response-actions flex items-center gap-2">
    <!-- Download Button -->
    <div class="relative">
      <button
        @click="toggleDownloadMenu"
        class="flex items-center gap-2 px-3 py-1 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
      >
        <div class="w-4 h-4">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7,10 12,15 17,10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
        </div>
        Download
        <div class="w-3 h-3">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6,9 12,15 18,9"/>
          </svg>
        </div>
      </button>
      
      <!-- Download Menu -->
      <div
        v-if="showDownloadMenu"
        class="absolute top-full right-0 mt-2 w-48 bg-popover border rounded-lg shadow-lg z-10"
        @click.stop
      >
        <div class="p-1">
          <button
            @click="downloadAsFile"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
          >
            <div class="w-4 h-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
              </svg>
            </div>
            Download as File
          </button>
          <button
            @click="downloadAsJSON"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
          >
            <div class="w-4 h-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
              </svg>
            </div>
            Download as JSON
          </button>
          <button
            @click="downloadAsCSV"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
          >
            <div class="w-4 h-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
              </svg>
            </div>
            Download as CSV
          </button>
        </div>
      </div>
    </div>

    <!-- Copy Button -->
    <div class="relative">
      <button
        @click="toggleCopyMenu"
        class="flex items-center gap-2 px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
      >
        <div class="w-4 h-4">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </div>
        Copy
        <div class="w-3 h-3">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6,9 12,15 18,9"/>
          </svg>
        </div>
      </button>
      
      <!-- Copy Menu -->
      <div
        v-if="showCopyMenu"
        class="absolute top-full right-0 mt-2 w-48 bg-popover border rounded-lg shadow-lg z-10"
        @click.stop
      >
        <div class="p-1">
          <button
            @click="copyResponseBody"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
          >
            <div class="w-4 h-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
              </svg>
            </div>
            Copy Response Body
          </button>
          <button
            @click="copyResponseHeaders"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
          >
            <div class="w-4 h-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
              </svg>
            </div>
            Copy Headers
          </button>
          <button
            @click="copyCurlCommand"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
          >
            <div class="w-4 h-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <path d="M9 9h6v6H9z"/>
              </svg>
            </div>
            Copy as cURL
          </button>
          <button
            @click="copyAsMarkdown"
            class="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
          >
            <div class="w-4 h-4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <line x1="10" y1="9" x2="8" y2="9"/>
              </svg>
            </div>
            Copy as Markdown
          </button>
        </div>
      </div>
    </div>

    <!-- Share Button -->
    <button
      @click="shareResponse"
      class="flex items-center gap-2 px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
    >
      <div class="w-4 h-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="18" cy="5" r="3"/>
          <circle cx="6" cy="12" r="3"/>
          <circle cx="18" cy="19" r="3"/>
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
        </svg>
      </div>
      Share
    </button>

    <!-- Print Button -->
    <button
      @click="printResponse"
      class="flex items-center gap-2 px-3 py-1 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
    >
      <div class="w-4 h-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6,9 6,2 18,2 18,9"/>
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
          <rect x="6" y="14" width="12" height="8"/>
        </svg>
      </div>
      Print
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import { useRequestStore } from '@/stores/requestStore'
import type { ResponseState } from '@/stores/requestStore'

interface Props {
  response: ResponseState
}

const props = defineProps<Props>()
const uiStore = useUIStore()
const requestStore = useRequestStore()

// Local state
const showDownloadMenu = ref(false)
const showCopyMenu = ref(false)

// Computed properties
const contentType = computed(() => {
  const headers = props.response.headers
  const contentTypeHeader = Object.keys(headers).find(
    key => key.toLowerCase() === 'content-type'
  )
  return contentTypeHeader ? headers[contentTypeHeader] : 'text/plain'
})

const fileExtension = computed(() => {
  const ct = contentType.value.toLowerCase()
  if (ct.includes('json')) return 'json'
  if (ct.includes('xml')) return 'xml'
  if (ct.includes('html')) return 'html'
  if (ct.includes('css')) return 'css'
  if (ct.includes('javascript')) return 'js'
  if (ct.includes('csv')) return 'csv'
  if (ct.includes('text')) return 'txt'
  return 'txt'
})

// Actions
const toggleDownloadMenu = () => {
  showDownloadMenu.value = !showDownloadMenu.value
  if (showDownloadMenu.value) {
    showCopyMenu.value = false
  }
}

const toggleCopyMenu = () => {
  showCopyMenu.value = !showCopyMenu.value
  if (showCopyMenu.value) {
    showDownloadMenu.value = false
  }
}

const downloadAsFile = () => {
  try {
    const blob = new Blob([props.response.body], { type: contentType.value })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `response-${Date.now()}.${fileExtension.value}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    showDownloadMenu.value = false
    uiStore.showSuccess('Downloaded', 'Response downloaded successfully')
  } catch (error) {
    uiStore.showError('Download Failed', 'Failed to download response')
  }
}

const downloadAsJSON = () => {
  try {
    const jsonData = {
      status: props.response.status,
      headers: props.response.headers,
      body: props.response.body,
      size: props.response.size,
      time: props.response.time,
      timestamp: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `response-${Date.now()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    showDownloadMenu.value = false
    uiStore.showSuccess('Downloaded', 'Response downloaded as JSON')
  } catch (error) {
    uiStore.showError('Download Failed', 'Failed to download response as JSON')
  }
}

const downloadAsCSV = () => {
  try {
    // Convert headers to CSV format
    const csvData = [
      ['Property', 'Value'],
      ['Status', props.response.status.toString()],
      ['Size', props.response.size.toString()],
      ['Time', props.response.time.toString()],
      ...Object.entries(props.response.headers)
    ]
    
    const csvContent = csvData.map(row => 
      row.map(field => `"${field.toString().replace(/"/g, '""')}"`).join(',')
    ).join('\n')
    
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `response-${Date.now()}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    showDownloadMenu.value = false
    uiStore.showSuccess('Downloaded', 'Response downloaded as CSV')
  } catch (error) {
    uiStore.showError('Download Failed', 'Failed to download response as CSV')
  }
}

const copyResponseBody = async () => {
  try {
    await navigator.clipboard.writeText(props.response.body)
    showCopyMenu.value = false
    uiStore.showSuccess('Copied', 'Response body copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy response body')
  }
}

const copyResponseHeaders = async () => {
  try {
    const headersText = Object.entries(props.response.headers)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n')
    
    await navigator.clipboard.writeText(headersText)
    showCopyMenu.value = false
    uiStore.showSuccess('Copied', 'Response headers copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy response headers')
  }
}

const copyCurlCommand = async () => {
  try {
    const currentRequest = requestStore.currentRequest
    let curlCommand = `curl -X ${currentRequest.method} "${currentRequest.url}"`
    
    // Add headers
    Object.entries(currentRequest.headers).forEach(([key, value]) => {
      curlCommand += ` -H "${key}: ${value}"`
    })
    
    // Add body if present
    if (currentRequest.body) {
      curlCommand += ` -d '${currentRequest.body}'`
    }
    
    await navigator.clipboard.writeText(curlCommand)
    showCopyMenu.value = false
    uiStore.showSuccess('Copied', 'cURL command copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy cURL command')
  }
}

const copyAsMarkdown = async () => {
  try {
    const markdown = `# API Response

## Request
- **Method**: ${requestStore.currentRequest.method}
- **URL**: ${requestStore.currentRequest.url}
- **Status**: ${props.response.status}
- **Response Time**: ${props.response.time}ms
- **Size**: ${props.response.size} bytes

## Headers
${Object.entries(props.response.headers).map(([key, value]) => `- **${key}**: ${value}`).join('\n')}

## Response Body
\`\`\`
${props.response.body}
\`\`\`
`
    
    await navigator.clipboard.writeText(markdown)
    showCopyMenu.value = false
    uiStore.showSuccess('Copied', 'Response copied as Markdown')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy response as Markdown')
  }
}

const shareResponse = async () => {
  try {
    const shareData = {
      title: 'API Response',
      text: `API Response - Status: ${props.response.status}`,
      url: window.location.href
    }
    
    if (navigator.share) {
      await navigator.share(shareData)
      uiStore.showSuccess('Shared', 'Response shared successfully')
    } else {
      // Fallback to copying URL
      await navigator.clipboard.writeText(window.location.href)
      uiStore.showSuccess('Copied', 'Response URL copied to clipboard')
    }
  } catch (error) {
    uiStore.showError('Share Failed', 'Failed to share response')
  }
}

const printResponse = () => {
  try {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      throw new Error('Could not open print window')
    }
    
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>API Response</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { border-bottom: 2px solid #ccc; padding-bottom: 10px; margin-bottom: 20px; }
          .section { margin-bottom: 20px; }
          .section h2 { color: #333; border-bottom: 1px solid #eee; padding-bottom: 5px; }
          .response-body { background: #f5f5f5; padding: 15px; border-radius: 5px; white-space: pre-wrap; font-family: monospace; }
          .headers { background: #f9f9f9; padding: 10px; border-radius: 5px; }
          .header-item { margin: 5px 0; }
          .key { font-weight: bold; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>API Response</h1>
          <p><strong>Method:</strong> ${requestStore.currentRequest.method}</p>
          <p><strong>URL:</strong> ${requestStore.currentRequest.url}</p>
          <p><strong>Status:</strong> ${props.response.status}</p>
          <p><strong>Response Time:</strong> ${props.response.time}ms</p>
          <p><strong>Size:</strong> ${props.response.size} bytes</p>
          <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
        </div>
        
        <div class="section">
          <h2>Response Headers</h2>
          <div class="headers">
            ${Object.entries(props.response.headers).map(([key, value]) => 
              `<div class="header-item"><span class="key">${key}:</span> ${value}</div>`
            ).join('')}
          </div>
        </div>
        
        <div class="section">
          <h2>Response Body</h2>
          <div class="response-body">${props.response.body}</div>
        </div>
      </body>
      </html>
    `
    
    printWindow.document.write(printContent)
    printWindow.document.close()
    printWindow.print()
    
    uiStore.showSuccess('Printing', 'Response sent to printer')
  } catch (error) {
    uiStore.showError('Print Failed', 'Failed to print response')
  }
}

// Close menus when clicking outside
const handleClickOutside = (event: Event) => {
  if (!event.target) return
  
  const target = event.target as HTMLElement
  if (!target.closest('.response-actions')) {
    showDownloadMenu.value = false
    showCopyMenu.value = false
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