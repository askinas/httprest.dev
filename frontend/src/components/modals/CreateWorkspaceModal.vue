<template>
  <div
    class="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="'create-workspace-title'"
  >
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
      <h2
        id="create-workspace-title"
        class="text-lg font-semibold text-gray-900 dark:text-white mb-4"
      >
        Create New Workspace
      </h2>
      <form @submit.prevent="onCreate">
        <div class="mb-4">
          <label
            for="workspace-name"
            class="block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Workspace Name
          </label>
          <input
            v-model="name"
            id="workspace-name"
            type="text"
            class="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="My Workspace"
            autocomplete="off"
            autofocus
          />
        </div>
        <div class="mt-6 flex justify-end space-x-2">
          <button
            type="button"
            @click="emit('close')"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="!isValid"
            class="px-4 py-2 text-sm font-medium text-white bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Create
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const emit = defineEmits<{ (e: 'close'): void; (e: 'create', name: string): void }>();

const name = ref('');

const isValid = computed(() => name.value.trim().length > 0);

const onCreate = () => {
  const trimmed = name.value.trim();
  if (!trimmed) return;
  emit('create', trimmed);
  emit('close');
};
</script>