<template>
  <div class="request-composer">
    <!-- Environment Selector - Always visible at the top -->
    <div class="environment-selector-container border-b bg-background">
      <div class="flex items-center justify-between p-3">
        <div class="flex items-center space-x-2">
          <span class="text-sm font-medium">Environment:</span>
          <EnvironmentSelector
            @environment-changed="handleEnvironmentChanged"
            @create-environment="handleCreateEnvironment"
            @edit-environment="handleEditEnvironment"
            @manage-environments="handleManageEnvironments"
          />
        </div>
        
        <!-- Environment Quick Actions -->
        <div class="flex items-center space-x-2">
          <Button
            v-if="activeEnvironment"
            @click="showVariablePreview = !showVariablePreview"
            variant="ghost"
            size="sm"
            :class="{ 'bg-gray-100 dark:bg-gray-800': showVariablePreview }"
          >
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Variables
          </Button>
          
          <Button
            @click="showEnvironmentManager = true"
            variant="ghost"
            size="sm"
          >
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Manage
          </Button>
        </div>
      </div>
      
      <!-- Variable Preview -->
      <div v-if="showVariablePreview && activeEnvironment" class="border-t">
        <div class="p-3">
          <div class="flex flex-wrap gap-2">
            <div
              v-for="([key, value], index) in Object.entries(activeEnvironment.variables).slice(0, 6)"
              :key="index"
              class="flex items-center space-x-2 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-xs"
            >
              <span class="font-mono text-blue-600 dark:text-blue-400">{{ key }}</span>
              <span class="text-gray-500 dark:text-gray-400">
                {{ isSecretVariable(key) ? '••••••••' : (value.length > 20 ? value.substring(0, 20) + '...' : value) }}
              </span>
            </div>
            <div v-if="Object.keys(activeEnvironment.variables).length > 6" class="text-xs text-gray-500 dark:text-gray-400 self-center">
              +{{ Object.keys(activeEnvironment.variables).length - 6 }} more
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- URL Bar - Always visible at the top -->
    <URLBar />

    <!-- Tabbed Interface for Request Configuration -->
    <div class="request-tabs">
      <Tabs v-model="activeTab" :tabs="tabs" class="h-full">
        <!-- Query Parameters Tab -->
        <template #params>
          <div class="tab-content">
            <QueryParamsEditor />
          </div>
        </template>

        <!-- Headers Tab -->
        <template #headers>
          <div class="tab-content">
            <HeadersEditor />
          </div>
        </template>

        <!-- Body Tab -->
        <template #body>
          <div class="tab-content">
            <RequestBody />
          </div>
        </template>

        <!-- Authentication Tab -->
        <template #auth>
          <div class="tab-content">
            <AuthenticationTab />
          </div>
        </template>

        <!-- Settings Tab -->
        <template #settings>
          <div class="tab-content">
            <div class="settings-panel p-4">
              <h3 class="text-lg font-semibold mb-4">Request Settings</h3>
              
              <div class="space-y-4">
                <div class="flex items-center justify-between">
                  <div>
                    <label class="font-medium">Follow Redirects</label>
                    <p class="text-sm text-muted-foreground">Automatically follow HTTP redirects</p>
                  </div>
                  <input type="checkbox" v-model="settings.followRedirects" class="rounded">
                </div>

                <div class="flex items-center justify-between">
                  <div>
                    <label class="font-medium">Verify SSL</label>
                    <p class="text-sm text-muted-foreground">Verify SSL certificates</p>
                  </div>
                  <input type="checkbox" v-model="settings.verifySsl" class="rounded">
                </div>

                <div>
                  <label class="block font-medium mb-2">Request Timeout (seconds)</label>
                  <Input 
                    v-model.number="settings.timeout" 
                    type="number" 
                    min="1" 
                    max="300"
                    class="w-32"
                  />
                </div>

                <div>
                  <label class="block font-medium mb-2">User Agent</label>
                  <Input 
                    v-model="settings.userAgent" 
                    placeholder="HTTPRest/1.0"
                  />
                </div>
              </div>
            </div>
          </div>
        </template>
      </Tabs>
    </div>

    <!-- Request Actions - Always visible at the bottom -->
    <RequestActions />
    
    <!-- Environment Manager Dialog -->
    <div v-if="showEnvironmentManager" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-background rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div class="flex items-center justify-between p-4 border-b">
          <h2 class="text-lg font-semibold">Environment Management</h2>
          <button @click="showEnvironmentManager = false" class="text-gray-500 hover:text-gray-700">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
        <div class="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
          <EnvironmentsList @close="showEnvironmentManager = false" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import { useDataStore } from '@/stores/dataStore'
import type { Environment } from '@/lib/db'
import Tabs from '@/components/ui/Tabs.vue'
import Input from '@/components/ui/Input.vue'
import Button from '@/components/ui/Button.vue'
import URLBar from './URLBar.vue'
import QueryParamsEditor from './QueryParamsEditor.vue'
import HeadersEditor from './HeadersEditor.vue'
import RequestBody from './RequestBody.vue'
import AuthenticationTab from './AuthenticationTab.vue'
import RequestActions from './RequestActions.vue'
import EnvironmentSelector from '@/components/features/environment/EnvironmentSelector.vue'
import EnvironmentsList from '@/components/features/environment/EnvironmentsList.vue'

// Store instances
const uiStore = useUIStore()
const dataStore = useDataStore()

// Component state
const activeTab = ref('params')
const showVariablePreview = ref(false)
const showEnvironmentManager = ref(false)
const settings = ref({
  followRedirects: true,
  verifySsl: true,
  timeout: 30,
  userAgent: 'HTTPRest/1.0'
})

// Computed properties
const activeEnvironment = computed(() => dataStore.activeEnvironment)

// Methods
function handleEnvironmentChanged(environment: Environment | null) {
  // Handle environment change
  if (environment) {
    uiStore.showSuccess('Environment Changed', `Switched to "${environment.name}"`)
  } else {
    uiStore.showInfo('Environment Cleared', 'No environment is now active')
  }
}

function handleCreateEnvironment() {
  showEnvironmentManager.value = true
}

function handleEditEnvironment(environment: Environment) {
  showEnvironmentManager.value = true
  // TODO: Pass environment to editor
}

function handleManageEnvironments() {
  showEnvironmentManager.value = true
}

function isSecretVariable(key: string): boolean {
  const secretPatterns = ['key', 'token', 'secret', 'password', 'auth']
  return secretPatterns.some(pattern => key.toLowerCase().includes(pattern))
}

// Tab configuration
const tabs = [
  { value: 'params', label: 'Parameters' },
  { value: 'headers', label: 'Headers' },
  { value: 'body', label: 'Body' },
  { value: 'auth', label: 'Auth' },
  { value: 'settings', label: 'Settings' }
]

// Initialize
onMounted(() => {
  // Set the active tab from UI store if available
  if (uiStore.currentTab) {
    activeTab.value = uiStore.currentTab
  }
})
</script>

<style scoped>
.request-composer {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: hsl(var(--background));
}

.request-tabs {
  flex: 1;
  overflow: hidden;
}

.tab-content {
  padding: 1rem;
  height: 100%;
  overflow-y: auto;
}

.settings-panel {
  max-width: 42rem;
}
</style>