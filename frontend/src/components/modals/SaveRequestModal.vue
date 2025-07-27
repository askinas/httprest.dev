<template>
  <div class="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Save Request As</h2>
      <form @submit.prevent="handleSubmit">
        <div class="mb-4">
          <label for="request-name" class="block text-sm font-medium text-gray-700 dark:text-gray-300">Request Name</label>
          <input
            type="text"
            id="request-name"
            v-model="requestName"
            class="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            placeholder="New Request"
            required
          />
        </div>

        <div class="mb-4">
          <label for="collection-select" class="block text-sm font-medium text-gray-700 dark:text-gray-300">Collection</label>
          <select
            id="collection-select"
            v-model="selectedCollection"
            class="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
          >
            <option disabled value="">Select a collection</option>
            <option v-for="collection in collections" :key="collection.id" :value="collection.id">
              {{ collection.name }}
            </option>
          </select>
        </div>
        
        <div class="mb-6">
            <button
                id="create-new-collection-btn"
                type="button"
                @click="emit('create-collection')"
                class="text-sm text-blue-600 hover:underline"
            >
                Create New Collection
            </button>
        </div>

        <div class="flex justify-end space-x-4">
          <button
            id="cancel-save-request-btn"
            type="button"
            @click="emit('close')"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button
            id="save-request-submit-btn"
            type="submit"
            class="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            :disabled="!requestName || !selectedCollection"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, defineProps } from 'vue';
import { Collection } from '../../types';

interface Props {
  collections: Collection[];
  defaultName: string;
  defaultCollectionId?: string;
  defaultFolderId?: string;
}

const props = defineProps<Props>();
const emit = defineEmits(['close', 'save', 'create-collection']);

const requestName = ref(props.defaultName);
const selectedCollection = ref(props.defaultCollectionId || '');

const handleSubmit = () => {
  if (requestName.value && selectedCollection.value) {
    emit('save', {
      name: requestName.value,
      collectionId: selectedCollection.value,
      folderId: props.defaultFolderId,
    });
    emit('close');
  }
};
</script>