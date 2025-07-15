<template>
  <Badge :variant="statusVariant" :size="size">
    {{ statusCode }}
  </Badge>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Badge from './Badge.vue'

interface StatusBadgeProps {
  statusCode: number
  size?: 'default' | 'sm' | 'lg'
}

const props = withDefaults(defineProps<StatusBadgeProps>(), {
  size: 'default'
})

const statusVariant = computed(() => {
  const code = props.statusCode
  
  if (code >= 200 && code < 300) {
    return 'default' // Success (green-ish)
  } else if (code >= 300 && code < 400) {
    return 'secondary' // Redirect (blue-ish)
  } else if (code >= 400 && code < 500) {
    return 'destructive' // Client error (red)
  } else if (code >= 500) {
    return 'destructive' // Server error (red)
  } else {
    return 'outline' // Unknown/info
  }
})
</script>