<template>
  <div class="space-y-4">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-2">
        <h3 class="text-sm font-medium">Variable Preview</h3>
        <Badge v-if="substitution.variables.length > 0" variant="secondary" size="sm">
          {{ substitution.variables.length }} variable{{ substitution.variables.length !== 1 ? 's' : '' }}
        </Badge>
      </div>
      <Button
        @click="toggleExpanded"
        variant="ghost"
        size="sm"
      >
        <svg
          :class="[
            'w-4 h-4 transition-transform',
            isExpanded ? 'rotate-180' : ''
          ]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
      </Button>
    </div>

    <!-- Preview Content -->
    <div v-if="isExpanded || alwaysExpanded" class="space-y-3">
      <!-- Original Text -->
      <div class="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-medium text-gray-600 dark:text-gray-400">Original</span>
          <div class="flex items-center space-x-2">
            <Button
              @click="copyToClipboard(text)"
              variant="ghost"
              size="sm"
              class="p-1 h-6 w-6"
              title="Copy original text"
            >
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </Button>
          </div>
        </div>
        <div class="font-mono text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
          <span v-html="highlightVariables(text)" />
        </div>
      </div>

      <!-- Resolved Text -->
      <div class="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-medium text-green-700 dark:text-green-400">Resolved</span>
          <div class="flex items-center space-x-2">
            <Button
              @click="copyToClipboard(substitution.resolved)"
              variant="ghost"
              size="sm"
              class="p-1 h-6 w-6"
              title="Copy resolved text"
            >
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </Button>
          </div>
        </div>
        <div class="font-mono text-sm text-green-800 dark:text-green-200 whitespace-pre-wrap">
          {{ substitution.resolved }}
        </div>
      </div>

      <!-- Variables Used -->
      <div v-if="substitution.variables.length > 0" class="space-y-2">
        <h4 class="text-xs font-medium text-gray-600 dark:text-gray-400">Variables Used</h4>
        <div class="space-y-1">
          <div
            v-for="(variable, index) in substitution.variables"
            :key="index"
            class="flex items-center justify-between p-2 rounded-lg text-sm"
            :class="[
              variable.found 
                ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200' 
                : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200'
            ]"
          >
            <div class="flex items-center space-x-2">
              <svg
                :class="[
                  'w-4 h-4',
                  variable.found ? 'text-green-500' : 'text-red-500'
                ]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  v-if="variable.found"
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
              <span class="font-mono">{{ variable.key }}</span>
            </div>
            <div class="flex items-center space-x-2">
              <span v-if="variable.found" class="font-mono text-xs bg-white dark:bg-gray-800 px-2 py-1 rounded">
                {{ variable.value || '(empty)' }}
              </span>
              <span v-else class="text-xs">Not found</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Missing Variables Warning -->
      <div v-if="missingVariables.length > 0" class="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
        <div class="flex items-center space-x-2 mb-2">
          <svg class="w-4 h-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 14c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span class="text-sm font-medium text-yellow-800 dark:text-yellow-200">Missing Variables</span>
        </div>
        <div class="text-sm text-yellow-700 dark:text-yellow-300">
          <p class="mb-2">The following variables are not defined in the active environment:</p>
          <div class="flex flex-wrap gap-1">
            <span
              v-for="variable in missingVariables"
              :key="variable"
              class="inline-flex items-center px-2 py-1 bg-yellow-100 dark:bg-yellow-800/50 rounded text-xs font-mono"
            >
              {{ variable }}
            </span>
          </div>
        </div>
      </div>

      <!-- Usage Statistics -->
      <div v-if="showUsageStats && usageStats" class="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <h4 class="text-xs font-medium text-blue-700 dark:text-blue-400 mb-2">Usage Statistics</h4>
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span class="text-blue-600 dark:text-blue-300">Total Usage:</span>
            <span class="font-medium ml-1">{{ usageStats.totalUsage }}</span>
          </div>
          <div>
            <span class="text-blue-600 dark:text-blue-300">Recent Usage:</span>
            <span class="font-medium ml-1">{{ usageStats.recentUsage }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Collapsed View -->
    <div v-else class="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
      <div class="flex items-center space-x-2">
        <div
          :class="[
            'w-2 h-2 rounded-full',
            hasErrors ? 'bg-red-500' : hasWarnings ? 'bg-yellow-500' : 'bg-green-500'
          ]"
        />
        <span class="text-sm">
          {{ substitution.variables.length }} variable{{ substitution.variables.length !== 1 ? 's' : '' }}
          {{ hasErrors ? 'with errors' : hasWarnings ? 'with warnings' : 'resolved' }}
        </span>
      </div>
      <div class="flex items-center space-x-2">
        <Badge v-if="hasErrors" variant="destructive" size="sm">
          {{ missingVariables.length }} missing
        </Badge>
        <Badge v-else-if="hasWarnings" variant="warning" size="sm">
          Warnings
        </Badge>
        <Badge v-else variant="success" size="sm">
          All resolved
        </Badge>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import { processVariableSubstitution } from '@/types/environment'

import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'

// Props
interface Props {
  text: string
  variables?: Record<string, string>
  alwaysExpanded?: boolean
  showUsageStats?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  alwaysExpanded: false,
  showUsageStats: false
})

// Stores
const dataStore = useDataStore()
const uiStore = useUIStore()

// State
const isExpanded = ref(props.alwaysExpanded)

// Computed properties
const activeEnvironment = computed(() => dataStore.activeEnvironment)

const currentVariables = computed(() => {
  if (props.variables) {
    return props.variables
  }
  return activeEnvironment.value?.variables || {}
})

const substitution = computed(() => {
  return processVariableSubstitution(props.text, currentVariables.value)
})

const missingVariables = computed(() => {
  return substitution.value.variables
    .filter(v => !v.found)
    .map(v => v.key)
})

const hasErrors = computed(() => {
  return missingVariables.value.length > 0
})

const hasWarnings = computed(() => {
  // Add logic for warnings if needed
  return false
})

const usageStats = computed(() => {
  if (!props.showUsageStats) return null
  
  // Mock usage stats - in real app, this would come from actual usage tracking
  return {
    totalUsage: substitution.value.variables.length * 10,
    recentUsage: substitution.value.variables.length * 2
  }
})

// Methods
function toggleExpanded() {
  isExpanded.value = !isExpanded.value
}

function highlightVariables(text: string): string {
  return text.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    const variable = substitution.value.variables.find(v => v.key === trimmedKey)
    const className = variable?.found ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
    
    return `<span class="bg-gray-200 dark:bg-gray-700 px-1 rounded ${className} font-semibold" title="${variable?.found ? `Resolves to: ${variable.value}` : 'Variable not found'}">${match}</span>`
  })
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    uiStore.showSuccess('Copied', 'Text copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy text to clipboard')
  }
}

// Watch for changes in text to auto-expand when there are errors
watch(() => hasErrors.value, (newHasErrors) => {
  if (newHasErrors && !props.alwaysExpanded) {
    isExpanded.value = true
  }
})
</script>