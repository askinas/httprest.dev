<template>
  <div class="flex h-screen bg-background text-foreground">
    <!-- Mobile Header -->
    <header class="lg:hidden fixed top-0 left-0 right-0 z-50 bg-background border-b px-4 py-3 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Button 
          variant="ghost" 
          size="icon" 
          @click="toggleSidebar"
          :aria-label="isSidebarVisible ? 'Hide sidebar' : 'Show sidebar'"
        >
          <MenuIcon />
        </Button>
        <h1 class="text-lg font-semibold">HTTPRest.dev</h1>
      </div>
      <div class="flex items-center gap-2">
        <OfflineStatus />
        <ThemeToggle />
      </div>
    </header>

    <!-- Sidebar -->
    <aside 
      v-show="isSidebarVisible" 
      :class="sidebarClass"
      :style="sidebarStyle"
    >
      <Sidebar />
    </aside>

    <!-- Sidebar Resize Handle -->
    <ResizableHandle 
      v-if="isSidebarVisible && !isMobile"
      orientation="vertical"
      @resize="handleSidebarResize"
      @resize-start="handleResizeStart"
      @resize-end="handleResizeEnd"
    />

    <!-- Main Content Area -->
    <main :class="mainContentClass">
      <!-- Desktop Header -->
      <header class="hidden lg:flex items-center justify-between px-4 py-3 border-b bg-background">
        <div class="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            @click="toggleSidebar"
            :aria-label="isSidebarVisible ? 'Hide sidebar' : 'Show sidebar'"
          >
            <MenuIcon />
          </Button>
          <h1 class="text-xl font-semibold">HTTPRest.dev</h1>
        </div>
        <div class="flex items-center gap-2">
          <OfflineStatus />
          <ThemeToggle />
        </div>
      </header>

      <!-- Request and Response Panels -->
      <div class="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <!-- Request Panel -->
        <section 
          :class="requestPanelClass"
          :style="requestPanelStyle"
        >
          <RequestPanel />
        </section>

        <!-- Request/Response Resize Handle -->
        <ResizableHandle 
          v-if="!isMobile"
          :orientation="isMobile ? 'horizontal' : 'vertical'"
          @resize="handleRequestResponseResize"
          @resize-start="handleResizeStart"
          @resize-end="handleResizeEnd"
        />

        <!-- Response Panel -->
        <section 
          :class="responsePanelClass"
          :style="responsePanelStyle"
        >
          <ResponsePanel />
        </section>
      </div>
    </main>

    <!-- Mobile Sidebar Overlay -->
    <div 
      v-if="isSidebarVisible && isMobile"
      class="fixed inset-0 bg-black/50 z-40 lg:hidden"
      @click="hideSidebar"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useUIStore } from '@/stores/uiStore'
import Button from '@/components/ui/Button.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import OfflineStatus from '@/components/ui/OfflineStatus.vue'
import ResizableHandle from '@/components/ui/ResizableHandle.vue'
import MenuIcon from '@/components/icons/MenuIcon.vue'
import Sidebar from './Sidebar.vue'
import RequestPanel from './RequestPanel.vue'
import ResponsePanel from './ResponsePanel.vue'

const uiStore = useUIStore()

// Responsive breakpoints
const isMobile = ref(false)
const isTablet = ref(false)

// Layout dimensions
const sidebarWidth = ref(300)
const requestPanelWidth = ref(50) // Percentage of main content

// Sidebar state
const isSidebarVisible = computed(() => uiStore.isSidebarVisible)
const isSidebarCollapsed = computed(() => uiStore.isSidebarCollapsed)

// Actions
const toggleSidebar = () => uiStore.toggleSidebar()
const hideSidebar = () => uiStore.setSidebarVisibility(false)

// Resize handlers
const handleSidebarResize = (delta: number) => {
  const newWidth = sidebarWidth.value + delta
  sidebarWidth.value = Math.max(250, Math.min(500, newWidth))
}

const handleRequestResponseResize = (delta: number) => {
  const mainContentWidth = window.innerWidth - (isSidebarVisible.value ? sidebarWidth.value : 0)
  const currentRequestWidth = (requestPanelWidth.value / 100) * mainContentWidth
  const newRequestWidth = currentRequestWidth + delta
  const newPercentage = (newRequestWidth / mainContentWidth) * 100
  
  requestPanelWidth.value = Math.max(20, Math.min(80, newPercentage))
}

const handleResizeStart = () => {
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
}

const handleResizeEnd = () => {
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
}

// Responsive handling
const checkResponsive = () => {
  const width = window.innerWidth
  isMobile.value = width < 1024
  isTablet.value = width >= 768 && width < 1024
  
  // Auto-hide sidebar on mobile
  if (isMobile.value && isSidebarVisible.value) {
    // Keep sidebar visible but make it overlay
  }
}

onMounted(() => {
  checkResponsive()
  window.addEventListener('resize', checkResponsive)
  
  // Initialize UI store
  uiStore.initialize()
  
  // Load sidebar width from store
  sidebarWidth.value = uiStore.sidebarState.width
})

onUnmounted(() => {
  window.removeEventListener('resize', checkResponsive)
})

// Computed styles
const sidebarClass = computed(() => {
  return [
    'flex flex-col bg-card border-r transition-all duration-300',
    isMobile.value
      ? 'fixed top-0 left-0 h-full z-50 shadow-lg'
      : 'relative h-full',
    isSidebarCollapsed.value ? 'w-16' : ''
  ]
})

const sidebarStyle = computed(() => {
  if (isMobile.value) {
    return {
      width: '280px',
      transform: isSidebarVisible.value ? 'translateX(0)' : 'translateX(-100%)'
    }
  }
  return {
    width: isSidebarCollapsed.value ? '64px' : `${sidebarWidth.value}px`
  }
})

const mainContentClass = computed(() => {
  return [
    'flex-1 flex flex-col overflow-hidden',
    isMobile.value ? 'pt-16' : ''
  ]
})

const requestPanelClass = computed(() => {
  return [
    'flex flex-col border-b lg:border-b-0 lg:border-r bg-background',
    isMobile.value ? 'h-1/2' : ''
  ]
})

const requestPanelStyle = computed(() => {
  if (isMobile.value) {
    return {}
  }
  return {
    width: `${requestPanelWidth.value}%`
  }
})

const responsePanelClass = computed(() => {
  return [
    'flex flex-col bg-background',
    isMobile.value ? 'h-1/2' : ''
  ]
})

const responsePanelStyle = computed(() => {
  if (isMobile.value) {
    return {}
  }
  return {
    width: `${100 - requestPanelWidth.value}%`
  }
})
</script>