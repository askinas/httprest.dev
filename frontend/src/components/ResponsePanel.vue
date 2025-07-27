<template>
  <div class="flex-1 bg-white dark:bg-gray-800 flex flex-col min-h-0">
    <div v-if="isLoading" class="flex-1 bg-white dark:bg-gray-800 flex items-center justify-center">
      <div class="text-center">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p class="text-gray-500 dark:text-gray-400">Sending request...</p>
      </div>
    </div>

    <div v-else-if="!response" class="flex-1 bg-white dark:bg-gray-800 flex items-center justify-center">
      <div class="text-center">
        <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Code class="w-8 h-8 text-gray-400 dark:text-gray-500" />
        </div>
        <p class="text-gray-500 dark:text-gray-400">Send a request to see the response</p>
      </div>
    </div>

    <div v-else class="flex-1 bg-white dark:bg-gray-800 flex flex-col min-h-0">
      <!-- Status Bar -->
      <div class="px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <span :class="[`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium`, getStatusColor(response.status)]">
              {{ response.status }} {{ response.statusText }}
            </span>
            <span class="text-xs text-gray-500 dark:text-gray-400">
              Time: {{ response.time }}ms
            </span>
            <span class="text-xs text-gray-500 dark:text-gray-400">
              Size: {{ formatSize(response.size) }}
            </span>
          </div>
          
          <div class="flex items-center space-x-2">
            <button
              id="view-mode-toggle-btn"
              @click="toggleViewMode"
              :class="[`p-2 rounded-lg transition-colors`, {
                'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400': viewMode === 'pretty',
                'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200': viewMode !== 'pretty'
              }]"
            >
              <Eye class="w-4 h-4" />
            </button>
            <button
              id="copy-response-btn"
              @click="copyToClipboard(formatJson(response.data))"
              class="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            >
              <Copy class="w-4 h-4" />
            </button>
            <button id="download-response-btn" class="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors">
              <Download class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="border-b border-gray-200 dark:border-gray-700">
        <nav class="flex space-x-8 px-4">
          <button
            id="response-body-tab-btn"
            @click="activeTab = 'body'"
            :class="[`py-3 px-1 border-b-2 font-medium text-xs transition-colors`, {
              'border-blue-500 text-blue-600': activeTab === 'body',
              'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'body'
            }]"
          >
            Body
          </button>
          <button
            id="response-headers-tab-btn"
            @click="activeTab = 'headers'"
            :class="[`py-3 px-1 border-b-2 font-medium text-xs transition-colors`, {
              'border-blue-500 text-blue-600': activeTab === 'headers',
              'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'headers'
            }]"
          >
            Headers ({{ Object.keys(response.headers).length }})
          </button>
        </nav>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto">
        <div v-if="activeTab === 'body'" class="p-4">
          <pre class="bg-gray-50 dark:bg-gray-700 dark:text-gray-300 p-3 rounded-lg overflow-x-auto text-xs font-mono">
            {{ viewMode === 'pretty' ? formatJson(response.data) : JSON.stringify(response.data) }}
          </pre>
        </div>
        <div v-else class="p-4">
          <div class="space-y-2">
            <div v-for="([key, value]) in Object.entries(response.headers)" :key="key" class="flex items-start space-x-4 py-1.5 border-b border-gray-100 dark:border-gray-700">
              <span class="text-xs font-medium text-gray-700 dark:text-gray-300 min-w-0 flex-1">
                {{ key }}:
              </span>
              <span class="text-xs text-gray-600 dark:text-gray-400 break-all">
                {{ value }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Copy, Download, Eye, Code } from 'lucide-vue-next';

interface ResponsePanelProps {
  response: {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    data: any;
    time: number;
    size: number;
  } | null;
  isLoading: boolean;
}

const props = defineProps<ResponsePanelProps>();

const activeTab = ref<'body' | 'headers'>('body');
const viewMode = ref<'pretty' | 'raw'>('pretty');

const getStatusColor = (status: number) => {
  if (status >= 200 && status < 300) return 'text-green-600 bg-green-50';
  if (status >= 400 && status < 500) return 'text-yellow-600 bg-yellow-50';
  if (status >= 500) return 'text-red-600 bg-red-50';
  return 'text-gray-600 bg-gray-50';
};

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text);
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatJson = (obj: any) => {
  try {
    return JSON.stringify(obj, null, 2);
  } catch {
    return String(obj);
  }
};

const toggleViewMode = () => {
  viewMode.value = viewMode.value === 'pretty' ? 'raw' : 'pretty';
};
</script>
