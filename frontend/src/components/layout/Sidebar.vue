<template>
  <div class="flex flex-col h-full">
    <!-- Sidebar Header -->
    <div class="p-4 border-b">
      <div v-if="!isSidebarCollapsed" class="flex items-center justify-between">
        <h2 class="font-semibold text-lg">HTTPRest.dev</h2>
        <Button
          variant="ghost"
          size="icon"
          @click="toggleSidebarCollapse"
          :aria-label="isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        >
          <ChevronIcon :direction="isSidebarCollapsed ? 'right' : 'left'" />
        </Button>
      </div>
      <div v-else class="flex justify-center">
        <Button
          variant="ghost"
          size="icon"
          @click="toggleSidebarCollapse"
          :aria-label="isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        >
          <ChevronIcon direction="right" />
        </Button>
      </div>
    </div>

    <!-- Section Navigation -->
    <nav class="border-b">
      <div v-if="!isSidebarCollapsed" class="flex">
        <button
          v-for="section in sections"
          :key="section.id"
          @click="setSelectedSection(section.id)"
          :class="getSectionButtonClass(section.id)"
          :aria-label="`Switch to ${section.label}`"
        >
          <component :is="section.icon" :size="16" />
          <span class="ml-2">{{ section.label }}</span>
          <Badge
            v-if="section.count > 0"
            variant="secondary"
            size="sm"
            class="ml-auto"
          >
            {{ section.count }}
          </Badge>
        </button>
      </div>
      <div v-else class="flex flex-col">
        <button
          v-for="section in sections"
          :key="section.id"
          @click="setSelectedSection(section.id)"
          :class="getSectionButtonClass(section.id, true)"
          :aria-label="`Switch to ${section.label}`"
        >
          <component :is="section.icon" :size="16" />
        </button>
      </div>
    </nav>

    <!-- Section Content -->
    <div class="flex-1 overflow-hidden">
      <!-- Collections Section -->
      <div v-if="selectedSection === 'collections'" class="h-full">
        <CollectionsList v-if="!isSidebarCollapsed" />
        <div v-else class="p-2">
          <div
            v-for="collection in collections"
            :key="collection.id"
            class="p-2 rounded hover:bg-accent cursor-pointer mb-1"
            @click="setSelectedSection('collections')"
          >
            <div class="flex justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <!-- History Section -->
      <div v-else-if="selectedSection === 'history'" class="h-full">
        <HistoryList v-if="!isSidebarCollapsed" />
        <div v-else class="p-2">
          <div
            v-for="item in history.slice(0, 10)"
            :key="item.id"
            class="p-2 rounded hover:bg-accent cursor-pointer mb-1"
            @click="setSelectedSection('history')"
          >
            <div class="flex justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12,6 12,12 16,14"/>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <!-- Environments Section -->
      <div v-else-if="selectedSection === 'environments'" class="h-full flex flex-col">
        <div v-if="!isSidebarCollapsed" class="p-3 border-b">
          <div class="flex items-center justify-between mb-2">
            <h3 class="font-medium">Environments</h3>
            <Button
              variant="ghost"
              size="icon"
              @click="createEnvironment"
              aria-label="Create new environment"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 5v14M5 12h14"/>
              </svg>
            </Button>
          </div>
          <SidebarSearch
            v-model="environmentSearch"
            placeholder="Search environments..."
            :enable-suggestions="false"
            :enable-advanced="false"
          />
        </div>
        
        <div class="flex-1 overflow-y-auto">
          <div v-if="filteredEnvironments.length === 0" class="p-4 text-center text-muted-foreground">
            <p v-if="!isSidebarCollapsed">No environments found</p>
          </div>
          <div v-else class="p-2">
            <div
              v-for="environment in filteredEnvironments"
              :key="environment.id"
              :class="getEnvironmentItemClass(environment)"
              @click="setActiveEnvironment(environment.id!)"
            >
              <div class="flex items-center">
                <div class="flex-1 min-w-0">
                  <div v-if="!isSidebarCollapsed" class="flex items-center justify-between">
                    <span class="font-medium text-sm truncate">{{ environment.name }}</span>
                    <div class="flex items-center">
                      <div v-if="environment.is_active" class="w-2 h-2 bg-green-500 rounded-full mr-2" />
                      <Badge variant="outline" size="sm">{{ Object.keys(environment.variables).length }}</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import { useDataStore } from '@/stores/dataStore'
import { useRequestStore } from '@/stores/requestStore'
import type { Environment } from '@/lib/db'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import ChevronIcon from '@/components/icons/ChevronIcon.vue'
import CollectionsList from '@/components/features/sidebar/CollectionsList.vue'
import HistoryList from '@/components/features/sidebar/HistoryList.vue'
import SidebarSearch from '@/components/features/sidebar/SidebarSearch.vue'

// Icon components
const FolderIcon = {
  template: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
  </svg>`
}

const ClockIcon = {
  template: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12,6 12,12 16,14"/>
  </svg>`
}

const GlobeIcon = {
  template: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <circle cx="12" cy="12" r="10"/>
    <line x1="2" y1="12" x2="22" y2="12"/>
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>`
}

const uiStore = useUIStore()
const dataStore = useDataStore()
const requestStore = useRequestStore()

// Local search state for environments
const environmentSearch = ref('')

// Sidebar state
const isSidebarCollapsed = computed(() => uiStore.isSidebarCollapsed)
const selectedSection = computed(() => uiStore.sidebarState.selectedSection)

// Data
const collections = computed(() => dataStore.collections)
const history = computed(() => dataStore.history)
const environments = computed(() => dataStore.environments)
const activeEnvironmentId = computed(() => dataStore.activeEnvironmentId)

// Section configuration with proper icons
const sections = computed(() => [
  {
    id: 'collections',
    label: 'Collections',
    icon: FolderIcon,
    count: collections.value.length
  },
  {
    id: 'history',
    label: 'History',
    icon: ClockIcon,
    count: history.value.length
  },
  {
    id: 'environments',
    label: 'Environments',
    icon: GlobeIcon,
    count: environments.value.length
  }
])

// Filtered environments (collections and history filtering is handled by their respective components)
const filteredEnvironments = computed(() => {
  if (!environmentSearch.value) return environments.value
  return environments.value.filter(environment =>
    environment.name.toLowerCase().includes(environmentSearch.value.toLowerCase())
  )
})

// Actions
const toggleSidebarCollapse = () => uiStore.toggleSidebarCollapse()
const setSelectedSection = (section: string) => {
  uiStore.setSidebarSection(section)
  // Expand sidebar if collapsed when switching sections
  if (isSidebarCollapsed.value) {
    uiStore.toggleSidebarCollapse()
  }
}

const createEnvironment = async () => {
  try {
    await dataStore.createEnvironment({
      name: 'New Environment',
      variables: {},
      is_active: false
    })
    uiStore.showSuccess('Environment created', 'New environment has been created successfully')
  } catch (error) {
    uiStore.showError('Failed to create environment', error instanceof Error ? error.message : 'Unknown error')
  }
}

const setActiveEnvironment = async (environmentId: number) => {
  try {
    await dataStore.setActiveEnvironment(environmentId)
    uiStore.showSuccess('Environment activated', 'Environment has been activated successfully')
  } catch (error) {
    uiStore.showError('Failed to activate environment', error instanceof Error ? error.message : 'Unknown error')
  }
}

// Helper functions
const getSectionButtonClass = (sectionId: string, collapsed = false) => {
  const isActive = selectedSection.value === sectionId
  return [
    'flex items-center px-4 py-2 text-sm font-medium transition-colors',
    collapsed ? 'justify-center' : 'justify-start',
    isActive
      ? 'bg-accent text-accent-foreground border-r-2 border-primary'
      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
  ]
}

const getEnvironmentItemClass = (environment: Environment) => {
  const isActive = activeEnvironmentId.value === environment.id
  return [
    'flex items-center p-2 rounded cursor-pointer transition-colors',
    isActive
      ? 'bg-accent text-accent-foreground'
      : 'hover:bg-accent'
  ]
}

// Initialize data on mount
onMounted(async () => {
  if (!dataStore.isDataLoaded) {
    await dataStore.initialize()
  }
})
</script>