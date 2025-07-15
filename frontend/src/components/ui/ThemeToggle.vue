<template>
  <Button
    variant="ghost"
    size="icon"
    @click="toggleTheme"
    :aria-label="currentTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
  >
    <svg
      v-if="currentTheme === 'dark'"
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
    <svg
      v-else
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  </Button>
</template>

<script setup lang="ts">
import { computed, watch, onMounted } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import Button from './Button.vue'

const uiStore = useUIStore()

const currentTheme = computed(() => uiStore.currentTheme)
const isDarkMode = computed(() => uiStore.isDarkMode)

const toggleTheme = () => {
  const newTheme = currentTheme.value === 'dark' ? 'light' : 'dark'
  uiStore.setTheme(newTheme)
}

const updateDocumentTheme = () => {
  const root = document.documentElement
  if (isDarkMode.value) {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

watch(isDarkMode, updateDocumentTheme, { immediate: true })

onMounted(() => {
  updateDocumentTheme()
})
</script>