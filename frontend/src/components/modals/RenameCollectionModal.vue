<template>
  <div class="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Rename Collection</h2>
      <form @submit.prevent="handleSubmit">
        <label for="collection-name" class="block text-sm font-medium text-gray-700 dark:text-gray-300">New Name</label>
        <input
          type="text"
          id="rename-collection-input"
          v-model="name"
          class="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          :placeholder="collectionName"
          required
        />
        <div class="mt-6 flex justify-end space-x-4">
          <button
            id="cancel-rename-collection-btn"
            type="button"
            @click="emit('close')"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button
            id="rename-collection-submit-btn"
            type="submit"
            class="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Rename
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, defineProps } from 'vue';

interface Props {
  collectionName: string;
}

const props = defineProps<Props>();
const emit = defineEmits(['close', 'rename']);

const name = ref(props.collectionName);

const handleSubmit = () => {
  if (name.value.trim()) {
    emit('rename', name.value.trim());
    emit('close');
  }
};
</script>