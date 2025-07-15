<template>
  <div class="relative">
    <!-- Selector Button -->
    <Button
      @click="toggleDropdown"
      variant="ghost"
      size="sm"
      class="min-w-[200px] justify-between"
      :class="{ 'bg-gray-100 dark:bg-gray-800': isOpen }"
    >
      <div class="flex items-center space-x-2">
        <div
          :class="[
            'w-2 h-2 rounded-full',
            activeEnvironment ? 'bg-green-500' : 'bg-gray-400'
          ]"
        />
        <span class="text-sm font-medium truncate">
          {{ activeEnvironment ? activeEnvironment.name : 'No Environment' }}
        </span>
      </div>
      <svg
        :class="[
          'w-4 h-4 transition-transform',
          isOpen ? 'rotate-180' : ''
        ]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </Button>

    <!-- Dropdown Menu -->
    <div
      v-if="isOpen"
      class="absolute z-50 mt-2 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-80 overflow-hidden"
      @click.stop
    >
      <!-- Search -->
      <div class="p-3 border-b border-gray-200 dark:border-gray-700">
        <div class="relative">
          <svg class="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <Input
            v-model="searchTerm"
            placeholder="Search environments..."
            class="pl-10 text-sm"
            @click.stop
          />
        </div>
      </div>

      <!-- Environment List -->
      <div class="max-h-60 overflow-y-auto">
        <!-- No Environment Option -->
        <div
          @click="selectEnvironment(null)"
          class="flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
          :class="{ 'bg-blue-50 dark:bg-blue-900/20': !activeEnvironment }"
        >
          <div class="flex items-center space-x-3">
            <div class="w-2 h-2 rounded-full bg-gray-400" />
            <span class="text-sm font-medium">No Environment</span>
          </div>
          <svg v-if="!activeEnvironment" class="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <!-- Environment Options -->
        <div
          v-for="environment in filteredEnvironments"
          :key="environment.id"
          @click="selectEnvironment(environment)"
          class="flex items-center justify-between px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
          :class="{ 'bg-blue-50 dark:bg-blue-900/20': activeEnvironment?.id === environment.id }"
        >
          <div class="flex items-center space-x-3 flex-1 min-w-0">
            <div
              :class="[
                'w-2 h-2 rounded-full',
                environment.is_active ? 'bg-green-500' : 'bg-gray-400'
              ]"
            />
            <div class="flex-1 min-w-0">
              <div class="flex items-center space-x-2">
                <span class="text-sm font-medium truncate">{{ environment.name }}</span>
                <Badge v-if="environment.is_active" variant="success" size="sm">Active</Badge>
              </div>
              <div class="flex items-center space-x-3 text-xs text-gray-500 mt-1">
                <span>{{ Object.keys(environment.variables).length }} vars</span>
                <span>{{ formatDate(environment.updated_at) }}</span>
              </div>
            </div>
          </div>
          
          <div class="flex items-center space-x-2">
            <svg v-if="activeEnvironment?.id === environment.id" class="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            
            <!-- Quick Actions -->
            <div class="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                @click.stop="editEnvironment(environment)"
                variant="ghost"
                size="sm"
                class="p-1 h-6 w-6"
                title="Edit Environment"
              >
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </Button>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="filteredEnvironments.length === 0" class="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
          <svg class="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p class="text-sm">No environments found</p>
        </div>
      </div>

      <!-- Footer Actions -->
      <div class="border-t border-gray-200 dark:border-gray-700 p-3">
        <div class="flex items-center justify-between">
          <Button
            @click="createEnvironment"
            variant="ghost"
            size="sm"
            class="text-blue-600 hover:text-blue-700"
          >
            <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            New Environment
          </Button>
          
          <Button
            @click="manageEnvironments"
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
    </div>

    <!-- Confirmation Dialog -->
    <div v-if="showConfirmation" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div class="p-6">
          <h3 class="text-lg font-semibold mb-4">Switch Environment</h3>
          <p class="text-gray-600 dark:text-gray-400 mb-6">
            Are you sure you want to switch to "{{ pendingEnvironment?.name || 'No Environment' }}"? 
            This will change the variable values used in your requests.
          </p>
          <div class="flex justify-end space-x-3">
            <Button @click="cancelSwitch" variant="ghost">
              Cancel
            </Button>
            <Button @click="confirmSwitch">
              Switch Environment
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

import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Badge from '@/components/ui/Badge.vue'

// Props
interface Props {
  showConfirmation?: boolean
  allowNoEnvironment?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showConfirmation: true,
  allowNoEnvironment: true
})

// Emits
const emit = defineEmits<{
  environmentChanged: [environment: Environment | null]
  createEnvironment: []
  editEnvironment: [environment: Environment]
  manageEnvironments: []
}>()

// Stores
const dataStore = useDataStore()
const uiStore = useUIStore()

// State
const isOpen = ref(false)
const searchTerm = ref('')
const showConfirmation = ref(false)
const pendingEnvironment = ref<Environment | null>(null)

// Computed properties
const activeEnvironment = computed(() => dataStore.activeEnvironment)
const environments = computed(() => dataStore.environments)

const filteredEnvironments = computed(() => {
  if (!searchTerm.value) return environments.value
  
  const search = searchTerm.value.toLowerCase()
  return environments.value.filter(env => 
    env.name.toLowerCase().includes(search) ||
    env.description?.toLowerCase().includes(search) ||
    Object.keys(env.variables).some(key => key.toLowerCase().includes(search))
  )
})

// Methods
function toggleDropdown() {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    searchTerm.value = ''
  }
}

function selectEnvironment(environment: Environment | null) {
  if (environment?.id === activeEnvironment.value?.id) {
    isOpen.value = false
    return
  }

  if (props.showConfirmation) {
    pendingEnvironment.value = environment
    showConfirmation.value = true
    isOpen.value = false
  } else {
    switchEnvironment(environment)
  }
}

async function switchEnvironment(environment: Environment | null) {
  try {
    if (environment) {
      await dataStore.setActiveEnvironment(environment.id!)
      uiStore.showSuccess('Environment Switched', `"${environment.name}" is now active`)
    } else {
      await dataStore.clearActiveEnvironment()
      uiStore.showSuccess('Environment Cleared', 'No environment is now active')
    }
    
    emit('environmentChanged', environment)
    isOpen.value = false
  } catch (error) {
    uiStore.showError('Switch Failed', 'Failed to switch environment')
  }
}

function confirmSwitch() {
  switchEnvironment(pendingEnvironment.value)
  showConfirmation.value = false
  pendingEnvironment.value = null
}

function cancelSwitch() {
  showConfirmation.value = false
  pendingEnvironment.value = null
}

function createEnvironment() {
  emit('createEnvironment')
  isOpen.value = false
}

function editEnvironment(environment: Environment) {
  emit('editEnvironment', environment)
  isOpen.value = false
}

function manageEnvironments() {
  emit('manageEnvironments')
  isOpen.value = false
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes}m`
  if (hours < 24) return `${hours}h`
  if (days < 7) return `${days}d`
  
  return date.toLocaleDateString()
}

// Click outside to close dropdown
function handleClickOutside(event: Event) {
  if (isOpen.value) {
    const target = event.target as HTMLElement
    if (!target.closest('.relative')) {
      isOpen.value = false
    }
  }
}

// Keyboard navigation
function handleKeyDown(event: KeyboardEvent) {
  if (isOpen.value) {
    switch (event.key) {
      case 'Escape':
        isOpen.value = false
        break
      case 'Enter':
        // Handle enter key for selection
        break
      case 'ArrowDown':
      case 'ArrowUp':
        // Handle arrow navigation
        event.preventDefault()
        break
    }
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeyDown)
})
</script>