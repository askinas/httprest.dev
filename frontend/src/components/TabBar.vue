<template>
  <div class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center">
    <div class="flex-1 flex items-center overflow-x-auto">
      <div
        v-for="tab in tabs"
        :key="tab.id"
        :id="`tab-${tab.id}`"
        :class="[`flex items-center space-x-2 px-3 py-2 border-r border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-w-0`, {
          'bg-blue-50 dark:bg-gray-700 border-b-2 border-b-blue-500': activeTabId === tab.id
        }]"
        @click="emit('tab-select', tab.id)"
      >
        <span :class="[`text-xs font-mono font-bold`, getMethodColor(tab.method)]">
          {{ tab.method }}
        </span>
        <span class="text-xs text-gray-700 dark:text-gray-300 truncate max-w-32">
          {{ getTabName(tab) }}
          <span v-if="tab.isDirty" class="text-orange-500 ml-1">•</span>
        </span>
        <button
          :id="`close-tab-${tab.id}`"
          v-if="tabs.length > 1"
          @click.stop="emit('tab-close', tab.id)"
          class="p-0.5 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
        >
          <X class="w-3 h-3" />
        </button>
      </div>
    </div>
    
    <button
      id="new-tab-btn"
      @click="emit('new-tab')"
      class="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-l border-gray-200 dark:border-gray-700"
      title="New Tab"
    >
      <Plus class="w-4 h-4" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { Plus, X } from 'lucide-vue-next';
import { Tab } from '../types';

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string;
}

const props = defineProps<TabBarProps>();

const emit = defineEmits([
  'tab-select',
  'tab-close',
  'new-tab',
]);

const getMethodColor = (method: string) => {
  switch (method.toUpperCase()) {
    case 'GET': return 'text-green-600';
    case 'POST': return 'text-blue-600';
    case 'PUT': return 'text-yellow-600';
    case 'DELETE': return 'text-red-600';
    case 'PATCH': return 'text-purple-600';
    default: return 'text-gray-600';
  }
};

const getTabName = (tab: Tab) => {
  if (tab.name && tab.name !== 'Untitled Request') {
    return tab.name;
  }
  if (tab.url) {
    try {
      const url = new URL(tab.url);
      return url.hostname;
    } catch {
      return tab.url.length > 20 ? tab.url.substring(0, 20) + '...' : tab.url;
    }
  }
  return 'Untitled Request';
};
</script>
