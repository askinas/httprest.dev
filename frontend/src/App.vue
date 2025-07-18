<script setup lang="ts">
import { onMounted } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import { useDataStore } from '@/stores/dataStore'
import MainLayout from '@/components/layout/MainLayout.vue'

const uiStore = useUIStore()
const dataStore = useDataStore()

onMounted(async () => {
  // Initialize stores
  uiStore.initialize()
  await dataStore.initialize()
})
</script>

<template>
  <div id="app" class="min-h-screen bg-background text-foreground">
    <MainLayout v-if="dataStore.isDataLoaded" />
    <div v-else class="flex items-center justify-center min-h-screen">
      Loading application...
    </div>
  </div>
</template>

<style>
/* Global styles are handled by Tailwind CSS */
</style>
