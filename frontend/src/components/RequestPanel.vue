<template>
  <div class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex flex-col">
    <!-- Request URL -->
    <div class="p-4 border-b border-gray-200 dark:border-gray-700">
      <div class="flex space-x-2">
        <div class="relative">
          <select
            id="request-method-select"
            :value="method"
            @change="(e) => emit('method-change', (e.target as HTMLSelectElement).value)"
            :class="[`appearance-none bg-white dark:bg-gray-700 dark:text-white border-2 rounded-lg px-3 py-1.5 pr-6 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent`, getMethodColor(method)]"
          >
            <option v-for="m in methods" :key="m" :value="m">{{ m }}</option>
          </select>
          <div class="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
            <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        
        <input
          id="request-url-input"
          type="text"
          :value="url"
          @input="(e) => emit('url-change', (e.target as HTMLInputElement).value)"
          placeholder="Enter request URL"
          class="flex-1 px-3 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
        />
        
        <div class="flex">
          <button
            id="save-request-btn"
            @click="handleSave"
            class="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded-l-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors flex items-center space-x-1 text-xs"
          >
            <Save class="w-4 h-4" />
            <span>Save</span>
          </button>
          
          <div class="relative">
            <button
              id="save-dropdown-btn"
              @click="showSaveDropdown = !showSaveDropdown"
              class="h-full px-2 py-1 bg-green-600 hover:bg-green-700 text-white border-l border-green-500 rounded-r-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
            >
              <ChevronDown class="w-4 h-4" />
            </button>
            
            <div v-if="showSaveDropdown" class="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10">
              <div class="py-1">
                <button
                  id="save-as-btn"
                  @click="handleSaveAs"
                  class="w-full flex items-center space-x-2 px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <FileText class="w-4 h-4" />
                  <span>Save As...</span>
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <button
          id="send-request-btn"
          @click="emit('send-request')"
          :disabled="isLoading || !url.trim()"
          class="ml-2 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-1 text-xs"
        >
          <Send class="w-4 h-4" />
          <span>{{ isLoading ? 'Sending...' : 'Send' }}</span>
        </button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="border-b border-gray-200 dark:border-gray-700">
      <nav class="flex space-x-6 px-3">
        <button
          id="params-tab-btn"
          @click="activeTab = 'params'"
          :class="[`py-2 px-1 border-b-2 font-medium text-xs transition-colors`, {
            'border-blue-500 text-blue-600': activeTab === 'params',
            'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'params'
          }]"
        >
          Params ({{ params.filter(p => p.enabled).length }})
        </button>
        <button
          id="headers-tab-btn"
          @click="activeTab = 'headers'"
          :class="[`py-2 px-1 border-b-2 font-medium text-xs transition-colors`, {
            'border-blue-500 text-blue-600': activeTab === 'headers',
            'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'headers'
          }]"
        >
          Headers ({{ headers.filter(h => h.enabled).length }})
        </button>
        <button
          id="authorization-tab-btn"
          @click="activeTab = 'authorization'"
          :class="[`py-2 px-1 border-b-2 font-medium text-xs transition-colors`, {
            'border-blue-500 text-blue-600': activeTab === 'authorization',
            'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'authorization'
          }]"
        >
          Authorization
        </button>
        <button
          id="body-tab-btn"
          @click="activeTab = 'body'"
          :class="[`py-2 px-1 border-b-2 font-medium text-xs transition-colors`, {
            'border-blue-500 text-blue-600': activeTab === 'body',
            'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'body'
          }]"
        >
          Body
        </button>
        <button
          id="pre-script-tab-btn"
          @click="activeTab = 'pre-script'"
          :class="[`py-2 px-1 border-b-2 font-medium text-xs transition-colors`, {
            'border-blue-500 text-blue-600': activeTab === 'pre-script',
            'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'pre-script'
          }]"
        >
          Pre-script
        </button>
        <button
          id="post-script-tab-btn"
          @click="activeTab = 'post-script'"
          :class="[`py-2 px-1 border-b-2 font-medium text-xs transition-colors`, {
            'border-blue-500 text-blue-600': activeTab === 'post-script',
            'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300': activeTab !== 'post-script'
          }]"
        >
          Post-script
        </button>
      </nav>
    </div>

    <!-- Tab Content -->
    <div class="overflow-y-auto" style="max-height: 280px;">
      <div v-if="activeTab === 'params'" class="p-3">
        <div class="space-y-2">
          <div v-for="(param, index) in params" :key="index" class="flex items-center space-x-2">
            <input
              :id="`param-enabled-${index}`"
              type="checkbox"
              :checked="param.enabled"
              @change="(e) => updateParam(index, 'enabled', (e.target as HTMLInputElement).checked)"
              class="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 dark:bg-gray-700"
            />
            <input
              :id="`param-key-${index}`"
              type="text"
              :value="param.key"
              @input="(e) => updateParam(index, 'key', (e.target as HTMLInputElement).value)"
              placeholder="Parameter key"
              class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
            <input
              :id="`param-value-${index}`"
              type="text"
              :value="param.value"
              @input="(e) => updateParam(index, 'value', (e.target as HTMLInputElement).value)"
              placeholder="Parameter value"
              class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
            <button
              :id="`remove-param-${index}`"
              @click="removeParam(index)"
              class="p-1 text-gray-400 dark:text-gray-500 hover:text-red-500 transition-colors"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
          <button
            id="add-param-btn"
            @click="addParam"
            class="flex items-center space-x-1 px-2 py-1.5 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Plus class="w-4 h-4" />
            <span>Add Parameter</span>
          </button>
        </div>
      </div>
      <div v-else-if="activeTab === 'headers'" class="p-3">
        <div class="space-y-2">
          <div v-for="(header, index) in headers" :key="index" class="flex items-center space-x-2">
            <input
              :id="`header-enabled-${index}`"
              type="checkbox"
              :checked="header.enabled"
              @change="(e) => updateHeader(index, 'enabled', (e.target as HTMLInputElement).checked)"
              class="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 dark:bg-gray-700"
            />
            <input
              :id="`header-key-${index}`"
              type="text"
              :value="header.key"
              @input="(e) => updateHeader(index, 'key', (e.target as HTMLInputElement).value)"
              placeholder="Header key"
              class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
            <input
              :id="`header-value-${index}`"
              type="text"
              :value="header.value"
              @input="(e) => updateHeader(index, 'value', (e.target as HTMLInputElement).value)"
              placeholder="Header value"
              class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
            <button
              :id="`remove-header-${index}`"
              @click="removeHeader(index)"
              class="p-1 text-gray-400 dark:text-gray-500 hover:text-red-500 transition-colors"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
          <button
            id="add-header-btn"
            @click="addHeader"
            class="flex items-center space-x-1 px-2 py-1.5 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Plus class="w-4 h-4" />
            <span>Add Header</span>
          </button>
        </div>
      </div>
      <div v-else-if="activeTab === 'authorization'" class="p-3">
        <div class="mb-3">
          <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Authorization Type
          </label>
          <select
            id="auth-type-select"
            :value="authType"
            @change="(e) => emit('auth-change', (e.target as HTMLSelectElement).value, {})">
            <option v-for="type in authTypes" :key="type" :value="type">{{ type }}</option>
          </select>
        </div>
        
        <div v-if="authType === 'Bearer Token'" class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Token
            </label>
            <input
              id="bearer-token-input"
              type="text"
              :value="authConfig.token || ''"
              @input="(e) => updateAuthConfig('token', (e.target as HTMLInputElement).value)"
              placeholder="Enter bearer token"
              class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
          </div>
        </div>
        
        <div v-else-if="authType === 'Basic Auth'" class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Username
            </label>
            <input
              id="basic-auth-username-input"
              type="text"
              :value="authConfig.username || ''"
              @input="(e) => updateAuthConfig('username', (e.target as HTMLInputElement).value)"
              placeholder="Enter username"
              class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Password
            </label>
            <input
              id="basic-auth-password-input"
              type="password"
              :value="authConfig.password || ''"
              @input="(e) => updateAuthConfig('password', (e.target as HTMLInputElement).value)"
              placeholder="Enter password"
              class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
          </div>
        </div>
        
        <div v-else-if="authType === 'API Key'" class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Key
            </label>
            <input
              id="api-key-key-input"
              type="text"
              :value="authConfig.key || ''"
              @input="(e) => updateAuthConfig('key', (e.target as HTMLInputElement).value)"
              placeholder="Enter API key name"
              class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Value
            </label>
            <input
              id="api-key-value-input"
              type="text"
              :value="authConfig.value || ''"
              @input="(e) => updateAuthConfig('value', (e.target as HTMLInputElement).value)"
              placeholder="Enter API key value"
              class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Add to
            </label>
            <select
              id="api-key-add-to-select"
              :value="authConfig.addTo || 'header'"
              @change="(e) => updateAuthConfig('addTo', (e.target as HTMLSelectElement).value)"
              class="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            >
              <option value="header">Header</option>
              <option value="query">Query Params</option>
            </select>
          </div>
        </div>
      </div>
      <div v-else-if="activeTab === 'body'" class="p-3">
        <div class="flex items-center space-x-4 mb-3">
          <label class="flex items-center space-x-2 text-xs text-gray-700 dark:text-gray-300">
            <input id="body-type-raw-radio" type="radio" value="raw" :checked="bodyType === 'raw'" @change="updateBodyType('raw')" class="form-radio" />
            <span>Raw</span>
          </label>
          <label class="flex items-center space-x-2 text-xs text-gray-700 dark:text-gray-300">
            <input id="body-type-form-data-radio" type="radio" value="form-data" :checked="bodyType === 'form-data'" @change="updateBodyType('form-data')" class="form-radio" />
            <span>Form Data</span>
          </label>
          <label class="flex items-center space-x-2 text-xs text-gray-700 dark:text-gray-300">
            <input id="body-type-urlencoded-radio" type="radio" value="x-www-form-urlencoded" :checked="bodyType === 'x-www-form-urlencoded'" @change="updateBodyType('x-www-form-urlencoded')" class="form-radio" />
            <span>x-www-form-urlencoded</span>
          </label>
          <label class="flex items-center space-x-2 text-xs text-gray-700 dark:text-gray-300">
            <input id="body-type-binary-radio" type="radio" value="binary" :checked="bodyType === 'binary'" @change="updateBodyType('binary')" class="form-radio" />
            <span>Binary</span>
          </label>
        </div>
        <EditEntries
          v-if="bodyType === 'x-www-form-urlencoded'"
          :entries="body"
          @entries-change="(e) => emit('body-change', { type: 'x-www-form-urlencoded', data: e })"
        />
        <FormData
          v-if="bodyType === 'form-data'"
          :entries="body"
          @entries-change="(e) => emit('body-change', { type: 'form-data', data: e })"
        />
        <div v-if="bodyType === 'binary'" class="p-3">
          <input
            id="binary-file-input"
            type="file"
            @change="(e) => emit('body-change', { type: 'binary', data: (e.target as HTMLInputElement).files?.[0] })"
            class="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
          />
        </div>
        <div v-if="bodyType === 'raw'" class="mb-3">
          <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Request Body (JSON)
          </label>
          <textarea
            id="raw-body-textarea"
            :value="body"
            @input="(e) => emit('body-change', { type: 'raw', data: (e.target as HTMLTextAreaElement).value })"
            placeholder='{
  "key": "value"
}'
            rows="8"
            class="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs"
          />
        </div>
      </div>
      <div v-else-if="activeTab === 'pre-script'" class="p-3">
        <div class="mb-3">
          <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Pre-request Script (JavaScript)
          </label>
          <textarea
            id="pre-script-textarea"
            :value="preScript"
            @input="(e) => emit('pre-script-change', (e.target as HTMLTextAreaElement).value)"
            placeholder="// This script will be executed before the request is sent
// You can set variables, modify headers, etc.
            
pm.globals.set('timestamp'), Date.now());
pm.request.headers.add({
  key: 'X-Timestamp',
  value: pm.globals.get('timestamp')
  });"
            rows="10"
            class="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs"
          />
        </div>
      </div>
      <div v-else-if="activeTab === 'post-script'" class="p-3">
        <div class="mb-3">
          <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Post-response Script (JavaScript)
          </label>
          <textarea
            id="post-script-textarea"
            :value="postScript"
            @input="(e) => emit('post-script-change', (e.target as HTMLTextAreaElement).value)"
            placeholder="// This script will be executed after the response is received
// You can run tests, set variables, etc.

pm.test('Status code is 200', function () {
  pm.response.to.have.status(200);
});
  
pm.test('Response time is less than 200ms', function () {
  pm.expect(pm.response.responseTime).to.be.below(200);
});"
            rows="10"
            class="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-xs"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Send, Plus, X, ChevronDown, Save, FileText } from 'lucide-vue-next';
import EditEntries from './EditEntries.vue';
import FormData from './FormData.vue';

interface Header {
  key: string;
  value: string;
  enabled: boolean;
}

interface Param {
  key: string;
  value: string;
  enabled: boolean;
}

interface RequestPanelProps {
  method: string;
  url: string;
  headers: Header[];
  params: Param[];
  body:
      | string
      | FormDataEntry[]
      | UrlEncodedFormEntry[]
      | null;
    authType: string;
    bodyType: 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary';
  authConfig: Record<string, string>;
  preScript: string;
  postScript: string;
  isLoading: boolean;
}

const props = defineProps<RequestPanelProps>();

const emit = defineEmits([
  'method-change',
  'url-change',
  'headers-change',
  'params-change',
  'body-change',
  'auth-change',
  'pre-script-change',
  'post-script-change',
  'send-request',
  'save',
  'save-as',
]);

const activeTab = ref<'params' | 'headers' | 'authorization' | 'body' | 'pre-script' | 'post-script'>('params');
const showSaveDropdown = ref(false);

const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];
const authTypes = ['No Auth', 'Bearer Token', 'Basic Auth', 'API Key'];

const getMethodColor = (method: string) => {
  switch (method.toUpperCase()) {
    case 'GET': return 'border-green-500 text-green-600';
    case 'POST': return 'border-blue-500 text-blue-600';
    case 'PUT': return 'border-yellow-500 text-yellow-600';
    case 'DELETE': return 'border-red-500 text-red-600';
    case 'PATCH': return 'border-purple-500 text-purple-600';
    default: return 'border-gray-500 text-gray-600';
  }
};

const addHeader = () => {
  emit('headers-change', [...props.headers, { key: '', value: '', enabled: true }]);
};

const updateHeader = (index: number, field: 'key' | 'value' | 'enabled', value: string | boolean) => {
  const newHeaders = [...props.headers];
  newHeaders[index] = { ...newHeaders[index], [field]: value };
  emit('headers-change', newHeaders);
};

const removeHeader = (index: number) => {
  const newHeaders = props.headers.filter((_, i) => i !== index);
  emit('headers-change', newHeaders);
};

const addParam = () => {
  emit('params-change', [...props.params, { key: '', value: '', enabled: true }]);
};

const updateParam = (index: number, field: 'key' | 'value' | 'enabled', value: string | boolean) => {
  const newParams = [...props.params];
  newParams[index] = { ...newParams[index], [field]: value };
  emit('params-change', newParams);
};

const removeParam = (index: number) => {
  const newParams = props.params.filter((_, i) => i !== index);
  emit('params-change', newParams);
};

const updateAuthConfig = (key: string, value: string) => {
  emit('auth-change', props.authType, { ...props.authConfig, [key]: value });
};

import { UrlEncodedFormEntry, FormDataEntry } from '../types';

const updateBodyType = (type: 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary') => {
  const data =
    type === 'form-data' || type === 'x-www-form-urlencoded' ? [] : '';
  emit('body-change', { type, data });
};

const handleSave = () => {
  emit('save');
  showSaveDropdown.value = false;
};

const handleSaveAs = () => {
  emit('save-as');
  showSaveDropdown.value = false;
};
</script>
