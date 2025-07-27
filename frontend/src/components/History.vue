<template>
  <div>
    <h3 class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">History</h3>
    <ul>
      <li
        v-for="item in history"
        :id="`history-item-${item.id}`"
        :key="item.id"
        class="flex items-center space-x-2 p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
        @click="$emit('select-history', item)"
      >
        <span
          class="text-xs font-semibold"
          :class="{
            'text-green-500': item.method === 'GET',
            'text-blue-500': item.method === 'POST',
            'text-yellow-500': item.method === 'PUT',
            'text-red-500': item.method === 'DELETE',
            'text-purple-500': item.method === 'PATCH',

          }"
        >{{ item.method }}</span>
        <span class="text-sm truncate">{{ item.name }}</span>
        <span v-if="item.count > 1" class="text-xs text-gray-400">({{ item.count }})</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { History } from '../types';

defineProps<{
  history: History[];
}>();

defineEmits(['select-history']);
</script>