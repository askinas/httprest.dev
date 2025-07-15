<template>
  <div class="request-panel h-full">
    <RequestComposer />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import RequestComposer from '@/components/features/request/RequestComposer.vue'

// Store instances
const dataStore = useDataStore()
const uiStore = useUIStore()

// Initialize the request panel
onMounted(async () => {
  // Initialize data store if not already initialized
  if (!dataStore.isDataLoaded) {
    await dataStore.initialize()
  }
  
  // Initialize UI store
  uiStore.initialize()
})
</script>

<style scoped>
.request-panel {
  @apply flex flex-col bg-background;
}
</style>