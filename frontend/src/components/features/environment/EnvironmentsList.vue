<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="flex items-center justify-between p-4 border-b">
      <div class="flex items-center space-x-3">
        <h2 class="text-lg font-semibold">Environments</h2>
        <Badge variant="secondary">{{ environments.length }}</Badge>
      </div>
      <div class="flex items-center space-x-2">
        <Button
          @click="openImportDialog"
          variant="ghost"
          size="sm"
          title="Import Environment"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
          </svg>
        </Button>
        <Button
          @click="openExportDialog"
          variant="ghost"
          size="sm"
          title="Export Environments"
          :disabled="environments.length === 0"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </Button>
        <Button
          @click="createEnvironment"
          size="sm"
          title="Create Environment"
        >
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          New
        </Button>
      </div>
    </div>

    <!-- Search and Filter -->
    <div class="p-4 border-b">
      <div class="relative">
        <svg class="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <Input
          v-model="searchTerm"
          placeholder="Search environments..."
          class="pl-10"
        />
      </div>
      <div class="flex items-center space-x-2 mt-3">
        <Button
          @click="showActiveOnly = !showActiveOnly"
          :variant="showActiveOnly ? 'default' : 'ghost'"
          size="sm"
        >
          Active Only
        </Button>
        <Button
          @click="sortBy = sortBy === 'name' ? 'updated' : 'name'"
          variant="ghost"
          size="sm"
        >
          Sort by {{ sortBy === 'name' ? 'Name' : 'Updated' }}
        </Button>
      </div>
    </div>

    <!-- Environment List -->
    <div class="flex-1 overflow-auto">
      <div v-if="isLoading" class="flex items-center justify-center h-32">
        <LoadingSpinner />
      </div>
      
      <div v-else-if="filteredEnvironments.length === 0" class="flex flex-col items-center justify-center h-32 text-gray-500">
        <svg class="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
        <p class="text-sm">{{ searchTerm ? 'No environments match your search' : 'No environments found' }}</p>
        <Button
          v-if="!searchTerm"
          @click="createEnvironment"
          variant="link"
          size="sm"
          class="mt-2"
        >
          Create your first environment
        </Button>
      </div>

      <div v-else class="divide-y">
        <EnvironmentItem
          v-for="environment in filteredEnvironments"
          :key="environment.id"
          :environment="environment"
          :is-active="environment.id === activeEnvironmentId"
          :usage-stats="getUsageStats(environment.id!)"
          @activate="activateEnvironment"
          @edit="editEnvironment"
          @duplicate="duplicateEnvironment"
          @delete="deleteEnvironment"
          @export="exportEnvironment"
        />
      </div>
    </div>

    <!-- Environment Editor Dialog -->
    <div v-if="showEditor" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden">
        <EnvironmentEditor
          :environment="editingEnvironment"
          @save="saveEnvironment"
          @cancel="closeEditor"
        />
      </div>
    </div>

    <!-- Import Dialog -->
    <div v-if="showImport" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div class="p-6">
          <h3 class="text-lg font-semibold mb-4">Import Environment</h3>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">Select JSON file</label>
              <input
                ref="fileInput"
                type="file"
                accept=".json"
                @change="handleFileImport"
                class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-gray-50 file:text-gray-700 hover:file:bg-gray-100"
              />
            </div>
            <div class="flex justify-end space-x-3">
              <Button @click="closeImportDialog" variant="ghost">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Export Dialog -->
    <div v-if="showExport" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div class="p-6">
          <h3 class="text-lg font-semibold mb-4">Export Environments</h3>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">Export Options</label>
              <div class="space-y-2">
                <label class="flex items-center">
                  <input
                    v-model="exportAll"
                    type="checkbox"
                    class="mr-2"
                  />
                  Export all environments
                </label>
                <label class="flex items-center">
                  <input
                    v-model="includeSecrets"
                    type="checkbox"
                    class="mr-2"
                  />
                  Include secret variables
                </label>
              </div>
            </div>
            <div class="flex justify-end space-x-3">
              <Button @click="closeExportDialog" variant="ghost">
                Cancel
              </Button>
              <Button @click="exportEnvironments">
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Dialog -->
    <div v-if="showDeleteConfirm" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div class="p-6">
          <h3 class="text-lg font-semibold mb-4">Delete Environment</h3>
          <p class="text-gray-600 dark:text-gray-400 mb-6">
            Are you sure you want to delete "{{ deletingEnvironment?.name }}"? This action cannot be undone.
          </p>
          <div class="flex justify-end space-x-3">
            <Button @click="closeDeleteConfirm" variant="ghost">
              Cancel
            </Button>
            <Button @click="confirmDelete" variant="destructive">
              Delete
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import type { Environment } from '@/lib/db'
import { ENVIRONMENT_TEMPLATES, type EnvironmentUsageStats } from '@/types/environment'

import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Badge from '@/components/ui/Badge.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EnvironmentItem from './EnvironmentItem.vue'
import EnvironmentEditor from './EnvironmentEditor.vue'

// Stores
const dataStore = useDataStore()
const uiStore = useUIStore()

// State
const searchTerm = ref('')
const showActiveOnly = ref(false)
const sortBy = ref<'name' | 'updated'>('name')
const showEditor = ref(false)
const showImport = ref(false)
const showExport = ref(false)
const showDeleteConfirm = ref(false)
const editingEnvironment = ref<Environment | null>(null)
const deletingEnvironment = ref<Environment | null>(null)
const isLoading = ref(false)
const exportAll = ref(true)
const includeSecrets = ref(false)

// File input ref
const fileInput = ref<HTMLInputElement>()

// Computed properties
const environments = computed(() => dataStore.environments)
const activeEnvironmentId = computed(() => dataStore.activeEnvironmentId)

const filteredEnvironments = computed(() => {
  let filtered = environments.value

  // Filter by search term
  if (searchTerm.value) {
    const search = searchTerm.value.toLowerCase()
    filtered = filtered.filter(env => 
      env.name.toLowerCase().includes(search) ||
      env.description?.toLowerCase().includes(search) ||
      Object.keys(env.variables).some(key => key.toLowerCase().includes(search))
    )
  }

  // Filter by active status
  if (showActiveOnly.value) {
    filtered = filtered.filter(env => env.is_active)
  }

  // Sort
  if (sortBy.value === 'name') {
    filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name))
  } else {
    filtered = [...filtered].sort((a, b) => b.updated_at - a.updated_at)
  }

  return filtered
})

// Methods
async function loadEnvironments() {
  isLoading.value = true
  try {
    await dataStore.refreshEnvironments()
  } catch (error) {
    uiStore.showError('Load Failed', 'Failed to load environments')
  } finally {
    isLoading.value = false
  }
}

function createEnvironment() {
  editingEnvironment.value = null
  showEditor.value = true
}

function editEnvironment(environment: Environment) {
  editingEnvironment.value = environment
  showEditor.value = true
}

async function saveEnvironment(environmentData: Omit<Environment, 'id' | 'created_at' | 'updated_at'>) {
  try {
    if (editingEnvironment.value?.id) {
      await dataStore.updateEnvironment(editingEnvironment.value.id, environmentData)
      uiStore.showSuccess('Environment Updated', `"${environmentData.name}" has been updated`)
    } else {
      await dataStore.createEnvironment(environmentData)
      uiStore.showSuccess('Environment Created', `"${environmentData.name}" has been created`)
    }
    closeEditor()
  } catch (error) {
    uiStore.showError('Save Failed', 'Failed to save environment')
  }
}

function closeEditor() {
  showEditor.value = false
  editingEnvironment.value = null
}

async function activateEnvironment(environment: Environment) {
  try {
    if (environment.id) {
      await dataStore.setActiveEnvironment(environment.id)
      uiStore.showSuccess('Environment Activated', `"${environment.name}" is now active`)
    }
  } catch (error) {
    uiStore.showError('Activation Failed', 'Failed to activate environment')
  }
}

async function duplicateEnvironment(environment: Environment) {
  try {
    const duplicateData = {
      name: `${environment.name} (Copy)`,
      description: environment.description,
      variables: { ...environment.variables },
      is_active: false
    }
    await dataStore.createEnvironment(duplicateData)
    uiStore.showSuccess('Environment Duplicated', `"${duplicateData.name}" has been created`)
  } catch (error) {
    uiStore.showError('Duplicate Failed', 'Failed to duplicate environment')
  }
}

function deleteEnvironment(environment: Environment) {
  deletingEnvironment.value = environment
  showDeleteConfirm.value = true
}

async function confirmDelete() {
  if (!deletingEnvironment.value?.id) return

  try {
    await dataStore.deleteEnvironment(deletingEnvironment.value.id)
    uiStore.showSuccess('Environment Deleted', `"${deletingEnvironment.value.name}" has been deleted`)
    closeDeleteConfirm()
  } catch (error) {
    uiStore.showError('Delete Failed', 'Failed to delete environment')
  }
}

function closeDeleteConfirm() {
  showDeleteConfirm.value = false
  deletingEnvironment.value = null
}

function exportEnvironment(environment: Environment) {
  const exportData = {
    name: environment.name,
    description: environment.description,
    variables: includeSecrets.value ? environment.variables : filterSecrets(environment.variables)
  }
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${environment.name.replace(/\s+/g, '-').toLowerCase()}-environment.json`
  a.click()
  URL.revokeObjectURL(url)
  
  uiStore.showSuccess('Export Complete', `"${environment.name}" has been exported`)
}

function openImportDialog() {
  showImport.value = true
}

function closeImportDialog() {
  showImport.value = false
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

async function handleFileImport(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  try {
    const text = await file.text()
    const importData = JSON.parse(text)
    
    const environmentData = {
      name: importData.name || 'Imported Environment',
      description: importData.description || 'Imported from JSON file',
      variables: importData.variables || {},
      is_active: false
    }
    
    await dataStore.createEnvironment(environmentData)
    uiStore.showSuccess('Import Complete', `"${environmentData.name}" has been imported`)
    closeImportDialog()
  } catch (error) {
    uiStore.showError('Import Failed', 'Failed to import environment. Please check the file format.')
  }
}

function openExportDialog() {
  showExport.value = true
}

function closeExportDialog() {
  showExport.value = false
  exportAll.value = true
  includeSecrets.value = false
}

async function exportEnvironments() {
  try {
    const envsToExport = exportAll.value ? environments.value : environments.value.filter(env => env.is_active)
    
    const exportData = {
      version: 1,
      timestamp: Date.now(),
      environments: envsToExport.map(env => ({
        name: env.name,
        description: env.description,
        variables: includeSecrets.value ? env.variables : filterSecrets(env.variables)
      }))
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `httprest-environments-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    
    uiStore.showSuccess('Export Complete', `${envsToExport.length} environment(s) exported`)
    closeExportDialog()
  } catch (error) {
    uiStore.showError('Export Failed', 'Failed to export environments')
  }
}

function filterSecrets(variables: Record<string, string>): Record<string, string> {
  // In a real implementation, you'd track which variables are secrets
  // For now, we'll assume variables with 'key', 'token', 'secret', 'password' in name are secrets
  const secretPatterns = ['key', 'token', 'secret', 'password', 'auth']
  
  return Object.entries(variables).reduce((acc, [key, value]) => {
    const isSecret = secretPatterns.some(pattern => key.toLowerCase().includes(pattern))
    acc[key] = isSecret ? '[HIDDEN]' : value
    return acc
  }, {} as Record<string, string>)
}

function getUsageStats(environmentId: number): EnvironmentUsageStats {
  // Mock implementation - in real app, this would come from actual usage data
  return {
    totalRequests: Math.floor(Math.random() * 100),
    recentRequests: Math.floor(Math.random() * 20),
    lastUsed: Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)
  }
}

// Lifecycle
onMounted(() => {
  loadEnvironments()
})

// Keyboard shortcuts
function handleKeyDown(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey) {
    switch (event.key) {
      case 'n':
        event.preventDefault()
        createEnvironment()
        break
      case 'f':
        event.preventDefault()
        const searchInput = document.querySelector('input[placeholder="Search environments..."]') as HTMLInputElement
        searchInput?.focus()
        break
    }
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown)
})
</script>