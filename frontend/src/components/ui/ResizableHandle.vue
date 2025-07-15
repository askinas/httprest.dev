<template>
  <div
    :class="handleClass"
    @mousedown="handleMouseDown"
    @touchstart="handleTouchStart"
    :style="{ cursor: orientation === 'vertical' ? 'col-resize' : 'row-resize' }"
  >
    <div v-if="showIndicator" :class="indicatorClass">
      <div class="w-1 h-1 bg-current rounded-full"></div>
      <div class="w-1 h-1 bg-current rounded-full"></div>
      <div class="w-1 h-1 bg-current rounded-full"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { cn } from '@/lib/utils'

interface ResizableHandleProps {
  orientation?: 'vertical' | 'horizontal'
  showIndicator?: boolean
  disabled?: boolean
}

const props = withDefaults(defineProps<ResizableHandleProps>(), {
  orientation: 'vertical',
  showIndicator: true,
  disabled: false
})

const emit = defineEmits<{
  resize: [delta: number]
  resizeStart: []
  resizeEnd: []
}>()

const isResizing = ref(false)
const startPos = ref(0)

const handleClass = computed(() => {
  return cn(
    'relative flex items-center justify-center group transition-colors',
    props.orientation === 'vertical' 
      ? 'w-1 h-full hover:w-2 hover:bg-border/50' 
      : 'h-1 w-full hover:h-2 hover:bg-border/50',
    props.disabled ? 'cursor-not-allowed opacity-50' : '',
    isResizing.value ? 'bg-border' : ''
  )
})

const indicatorClass = computed(() => {
  return cn(
    'absolute flex opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground',
    props.orientation === 'vertical' 
      ? 'flex-col space-y-1' 
      : 'flex-row space-x-1'
  )
})

const handleMouseDown = (e: MouseEvent) => {
  if (props.disabled) return
  
  e.preventDefault()
  isResizing.value = true
  startPos.value = props.orientation === 'vertical' ? e.clientX : e.clientY
  
  emit('resizeStart')
  
  document.addEventListener('mousemove', handleMouseMove)
  document.addEventListener('mouseup', handleMouseUp)
}

const handleTouchStart = (e: TouchEvent) => {
  if (props.disabled) return
  
  e.preventDefault()
  isResizing.value = true
  const touch = e.touches[0]
  startPos.value = props.orientation === 'vertical' ? touch.clientX : touch.clientY
  
  emit('resizeStart')
  
  document.addEventListener('touchmove', handleTouchMove)
  document.addEventListener('touchend', handleTouchEnd)
}

const handleMouseMove = (e: MouseEvent) => {
  if (!isResizing.value) return
  
  const currentPos = props.orientation === 'vertical' ? e.clientX : e.clientY
  const delta = currentPos - startPos.value
  
  emit('resize', delta)
  startPos.value = currentPos
}

const handleTouchMove = (e: TouchEvent) => {
  if (!isResizing.value) return
  
  const touch = e.touches[0]
  const currentPos = props.orientation === 'vertical' ? touch.clientX : touch.clientY
  const delta = currentPos - startPos.value
  
  emit('resize', delta)
  startPos.value = currentPos
}

const handleMouseUp = () => {
  if (!isResizing.value) return
  
  isResizing.value = false
  emit('resizeEnd')
  
  document.removeEventListener('mousemove', handleMouseMove)
  document.removeEventListener('mouseup', handleMouseUp)
}

const handleTouchEnd = () => {
  if (!isResizing.value) return
  
  isResizing.value = false
  emit('resizeEnd')
  
  document.removeEventListener('touchmove', handleTouchMove)
  document.removeEventListener('touchend', handleTouchEnd)
}

onUnmounted(() => {
  document.removeEventListener('mousemove', handleMouseMove)
  document.removeEventListener('mouseup', handleMouseUp)
  document.removeEventListener('touchmove', handleTouchMove)
  document.removeEventListener('touchend', handleTouchEnd)
})
</script>