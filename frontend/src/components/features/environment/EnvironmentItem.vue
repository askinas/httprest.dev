<template>
  <div class="p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
    <div class="flex items-center justify-between">
      <!-- Environment Info -->
      <div class="flex items-center space-x-3 flex-1">
        <!-- Active Indicator -->
        <div class="flex items-center">
          <div
            :class="[
              'w-3 h-3 rounded-full',
              isActive ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
            ]"
            :title="isActive ? 'Active Environment' : 'Inactive Environment'"
          />
        </div>

        <!-- Environment Details -->
        <div class="flex-1 min-w-0">
          <div class="flex items-center space-x-2">
            <h3 class="font-medium text-gray-900 dark:text-white truncate">
              {{ environment.name }}
            </h3>
            <Badge v-if="isActive" variant="success" size="sm">
              Active
            </Badge>
            <Badge variant="secondary" size="sm">
              {{ variableCount }} var{{ variableCount !== 1 ? 's' : '' }}
            </Badge>
          </div>
          
          <p
            v-if="environment.description"
            class="text-sm text-gray-600 dark:text-gray-400 truncate mt-1"
          >
            {{ environment.description }}
          </p>
          
          <div class="flex items-center space-x-4 mt-2 text-xs text-gray-500">
            <span>
              Updated {{ formatDate(environment.updated_at) }}
            </span>
            <span v-if="usageStats.totalRequests > 0">
              {{ usageStats.totalRequests }} requests
            </span>
            <span v-if="usageStats.lastUsed">
              Last used {{ formatDate(usageStats.lastUsed) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center space-x-1">
        <!-- Quick Actions -->
        <Button
          v-if="!isActive"
          @click="$emit('activate', environment)"
          variant="ghost"
          size="sm"
          title="Activate Environment"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
        </Button>

        <Button
          @click="$emit('edit', environment)"
          variant="ghost"
          size="sm"
          title="Edit Environment"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </Button>

        <!-- Context Menu -->
        <div class="relative">
          <Button
            @click="toggleContextMenu"
            variant="ghost"
            size="sm"
            title="More Actions"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </Button>

          <!-- Context Menu Dropdown -->
          <div
            v-if="showContextMenu"
            class="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 z-50"
            @click.stop
          >
            <div class="py-1">
              <button
                v-if="!isActive"
                @click="handleActivate"
                class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <svg class="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
                Set as Active
              </button>

              <button
                @click="handleEdit"
                class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <svg class="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit
              </button>

              <button
                @click="handleDuplicate"
                class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <svg class="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Duplicate
              </button>

              <button
                @click="handleExport"
                class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <svg class="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Export
              </button>

              <hr class="my-1 border-gray-200 dark:border-gray-700" />

              <button
                @click="handleDelete"
                class="flex items-center w-full px-4 py-2 text-sm text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <svg class="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Variables Preview -->
    <div v-if="showVariablesPreview" class="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
      <div class="flex items-center justify-between mb-2">
        <h4 class="text-sm font-medium text-gray-700 dark:text-gray-300">Variables</h4>
        <Button
          @click="showVariablesPreview = false"
          variant="ghost"
          size="sm"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </Button>
      </div>

      <div class="space-y-1 max-h-32 overflow-y-auto">
        <div
          v-for="([key, value], index) in Object.entries(environment.variables).slice(0, 5)"
          :key="index"
          class="flex items-center justify-between text-xs"
        >
          <span class="font-mono text-blue-600 dark:text-blue-400">{{ key }}</span>
          <span class="text-gray-500 dark:text-gray-400 truncate ml-2 max-w-32">
            {{ isSecretVariable(key) ? '••••••••' : value }}
          </span>
        </div>
        
        <div v-if="Object.keys(environment.variables).length > 5" class="text-xs text-gray-500 dark:text-gray-400">
          and {{ Object.keys(environment.variables).length - 5 }} more...
        </div>
      </div>
    </div>

    <!-- Show Variables Button -->
    <div v-if="variableCount > 0 && !showVariablesPreview" class="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
      <Button
        @click="showVariablesPreview = true"
        variant="ghost"
        size="sm"
        class="text-xs"
      >
        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
        Show Variables
      </Button>
    </div>

    <!-- Validation Status -->
    <div v-if="validationStatus" class="mt-2 flex items-center text-xs">
      <svg
        :class="[
          'w-4 h-4 mr-1',
          validationStatus.isValid ? 'text-green-500' : 'text-red-500'
        ]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          v-if="validationStatus.isValid"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M5 13l4 4L19 7"
        />
        <path
          v-else
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M6 18L18 6M6 6l12 12"
        />
      </svg>
      <span :class="validationStatus.isValid ? 'text-green-600' : 'text-red-600'">
        {{ validationStatus.message }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import type { Environment } from '@/lib/db'
import type { EnvironmentUsageStats } from '@/types/environment'
import { validateVariableName } from '@/types/environment'

import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'

// Props
interface Props {
  environment: Environment
  isActive: boolean
  usageStats: EnvironmentUsageStats
}

const props = defineProps<Props>()

// Emits
const emit = defineEmits<{
  activate: [environment: Environment]
  edit: [environment: Environment]
  duplicate: [environment: Environment]
  delete: [environment: Environment]
  export: [environment: Environment]
}>()

// State
const showContextMenu = ref(false)
const showVariablesPreview = ref(false)

// Computed properties
const variableCount = computed(() => Object.keys(props.environment.variables).length)

const validationStatus = computed(() => {
  const variables = Object.keys(props.environment.variables)
  const invalidVariables = variables.filter(name => !validateVariableName(name).isValid)
  
  if (invalidVariables.length === 0) {
    return {
      isValid: true,
      message: 'All variables valid'
    }
  } else {
    return {
      isValid: false,
      message: `${invalidVariables.length} invalid variable${invalidVariables.length > 1 ? 's' : ''}`
    }
  }
})

// Methods
function formatDate(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  
  return date.toLocaleDateString()
}

function isSecretVariable(key: string): boolean {
  const secretPatterns = ['key', 'token', 'secret', 'password', 'auth']
  return secretPatterns.some(pattern => key.toLowerCase().includes(pattern))
}

function toggleContextMenu() {
  showContextMenu.value = !showContextMenu.value
}

function handleActivate() {
  emit('activate', props.environment)
  showContextMenu.value = false
}

function handleEdit() {
  emit('edit', props.environment)
  showContextMenu.value = false
}

function handleDuplicate() {
  emit('duplicate', props.environment)
  showContextMenu.value = false
}

function handleExport() {
  emit('export', props.environment)
  showContextMenu.value = false
}

function handleDelete() {
  emit('delete', props.environment)
  showContextMenu.value = false
}

// Click outside to close context menu
function handleClickOutside(event: Event) {
  if (showContextMenu.value) {
    const target = event.target as HTMLElement
    if (!target.closest('.relative')) {
      showContextMenu.value = false
    }
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>