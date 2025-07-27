<template>
  <div class="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Delete Collection</h2>
      <p class="text-sm text-gray-600 dark:text-gray-300 mb-6">
        Are you sure you want to delete the collection "<strong>{{ collectionName }}</strong>"? This action cannot be undone.
      </p>
      <div class="flex justify-end space-x-4">
        <button
          id="cancel-delete-collection-btn"
          type="button"
          @click="emit('close')"
          class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Cancel
        </button>
        <button
          id="delete-collection-submit-btn"
          type="button"
          @click="handleDelete"
          class="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          Delete
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineProps } from 'vue';

interface Props {
  collectionName: string;
}

const props = defineProps<Props>();
const emit = defineEmits(['close', 'delete']);

const handleDelete = () => {
  emit('delete');
  emit('close');
};
</script>