<template>
  <div class="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Import Collection</h2>
      <form @submit.prevent="handleImport">
        <div 
          @dragover.prevent="handleDragOver"
          @dragleave.prevent="handleDragLeave"
          @drop.prevent="handleDrop"
          @click="triggerFileInput"
          :class="['border-2 border-dashed rounded-md p-6 text-center cursor-pointer transition-colors',
            isDragOver ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
          ]"
        >
          <input
            id="import-collection-file-input"
            type="file"
            ref="fileInput"
            accept=".json"
            @change="handleFileChange"
            class="hidden"
          />
          <Upload class="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
          <p class="mt-2 text-sm text-gray-600 dark:text-gray-300">
            Drag and drop your collection file here, or <span class="font-medium text-blue-600 dark:text-blue-400">click to browse</span>
          </p>
          <p v-if="selectedFile" class="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Selected file: {{ selectedFile.name }}
          </p>
        </div>

        <div v-if="isLoading" class="mt-4 flex flex-col items-center justify-center">
          <Loading class="animate-spin h-5 w-5 text-blue-500" />
          <span class="ml-2 text-sm text-gray-600 dark:text-gray-300">{{ importProgress.message || 'Importing...' }}</span>
          <div v-if="importProgress.percentage > 0" class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mt-2">
            <div class="bg-blue-600 h-2.5 rounded-full" :style="{ width: importProgress.percentage + '%' }"></div>
          </div>
          <span v-if="importProgress.percentage > 0" class="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {{ importProgress.percentage.toFixed(0) }}%
          </span>
        </div>

        <div v-if="modalMessage" :class="[
          'mt-4 p-3 rounded-md text-white',
          modalMessage.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        ]">
          {{ modalMessage.text }}
          <div v-if="importResultMetadata" class="mt-2 text-sm">
            <p v-if="importResultMetadata.renamedItems.length > 0">
              Renamed: {{ importResultMetadata.renamedItems.map(item => `${item.originalName} -> ${item.newName}`).join(', ') }}
            </p>
            <p v-if="importResultMetadata.skippedItems.length > 0">
              Skipped: {{ importResultMetadata.skippedItems.map(item => item.name).join(', ') }}
            </p>
            <p v-if="importResultMetadata.overwrittenItems.length > 0">
              Overwritten: {{ importResultMetadata.overwrittenItems.map(item => item.name).join(', ') }}
            </p>
          </div>
        </div>

        <div v-if="validationErrors.length > 0" class="mt-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 rounded-md">
          <p class="font-semibold mb-2">Validation Errors:</p>
          <ul class="list-disc list-inside text-sm">
            <li v-for="(error, index) in validationErrors" :key="index">
              <strong>{{ error.field || 'General' }}:</strong> {{ error.message }}
              <span v-if="error.value"> (Value: {{ error.value }})</span>
            </li>
          </ul>
        </div>

        <div class="mt-4">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            If a collection with the same name exists:
          </label>
          <div class="mt-2 space-y-2">
            <div class="flex items-center">
              <input type="radio" id="renameNew" value="rename_new" v-model="selectedConflictResolution" class="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 dark:border-gray-600 dark:bg-gray-700">
              <label for="renameNew" class="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                Rename new collection (e.g., "My Collection (Copy)")
              </label>
            </div>
            <div class="flex items-center">
              <input type="radio" id="skip" value="skip" v-model="selectedConflictResolution" class="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 dark:border-gray-600 dark:bg-gray-700">
              <label for="skip" class="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                Skip new collection
              </label>
            </div>
            <div class="flex items-center">
              <input type="radio" id="overwrite" value="overwrite" v-model="selectedConflictResolution" class="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 dark:border-gray-600 dark:bg-gray-700">
              <label for="overwrite" class="ml-2 block text-sm text-gray-900 dark:text-gray-300">
                Overwrite existing collection
              </label>
            </div>
          </div>
          <p v-if="selectedConflictResolution === 'overwrite'" class="mt-2 text-sm text-red-600 dark:text-red-400">
            <span class="font-semibold">Warning:</span> Overwriting will permanently delete the existing collection and its contents. This action cannot be undone.
          </p>
        </div>

        <div class="mt-6 flex justify-end space-x-4">
          <button
            id="cancel-import-collection-btn"
            type="button"
            @click="emit('close')"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button
            id="import-collection-submit-btn"
            type="submit"
            :disabled="!selectedFile || isLoading"
            class="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Import
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { Upload, Loader2 as Loading } from 'lucide-vue-next';
import { useCollectionStore } from '../../stores/collection';
import { useUIStore } from '../../stores/ui'; // Import the new UI store
import { ImportValidationError, ImportProgress, ImportPhase, ConflictResolution, ImportResultMetadata } from '../../types/collection-import';

const emit = defineEmits(['close', 'import']);

const fileInput = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const isDragOver = ref(false);
const isLoading = ref(false);
const modalMessage = ref<{ type: 'success' | 'error', text: string } | null>(null); // Renamed to avoid conflict
const validationErrors = ref<ImportValidationError[]>([]);
const selectedConflictResolution = ref<ConflictResolution>(ConflictResolution.RENAME_NEW);
const importResultMetadata = ref<ImportResultMetadata | null>(null);

const importProgress = reactive<ImportProgress>({
  phase: ImportPhase.INITIALIZING,
  message: '',
  percentage: 0,
  processed: 0,
  total: 0,
  successCount: 0,
  errorCount: 0,
  skippedCount: 0,
});

const collectionStore = useCollectionStore();
const uiStore = useUIStore(); // Use the UI store

const triggerFileInput = () => {
  fileInput.value?.click();
};

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    const file = target.files[0];
    if (file.type === 'application/json' || file.name.endsWith('.json')) {
      if (file.size === 0) {
        uiStore.showMessage('error', 'The selected file is empty. Please select a valid JSON file.'); // Use global showMessage
        selectedFile.value = null;
      } else {
        selectedFile.value = file;
        modalMessage.value = null; // Clear previous modal messages
      }
    } else {
      uiStore.showMessage('error', 'Invalid file type. Please select a JSON file.'); // Use global showMessage
      selectedFile.value = null;
    }
  }
};

const handleDragOver = () => {
  isDragOver.value = true;
};

const handleDragLeave = () => {
  isDragOver.value = false;
};

const handleDrop = (event: DragEvent) => {
  isDragOver.value = false;
  if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
    const file = event.dataTransfer.files[0];
    if (file.type === 'application/json' || file.name.endsWith('.json')) {
      if (file.size === 0) {
        uiStore.showMessage('error', 'The selected file is empty. Please select a valid JSON file.'); // Use global showMessage
        selectedFile.value = null;
      } else {
        selectedFile.value = file;
        modalMessage.value = null; // Clear previous modal messages
      }
    } else {
      uiStore.showMessage('error', 'Invalid file type. Please select a JSON file.'); // Use global showMessage
      selectedFile.value = null;
    }
  }
};

const handleImport = async () => {
  if (selectedFile.value) {
    isLoading.value = true;
    modalMessage.value = null; // Clear previous modal messages
    validationErrors.value = []; // Clear previous validation errors

    try {
      // Reset progress for a new import
      importProgress.phase = ImportPhase.INITIALIZING;
      importProgress.message = '';
      importProgress.percentage = 0;
      importProgress.processed = 0;
      importProgress.total = 0;
      importProgress.successCount = 0;
      importProgress.errorCount = 0;
      importProgress.skippedCount = 0;

      const fileContent = await selectedFile.value.text();
      const result = await collectionStore.importCollection(fileContent, {
        onConflict: selectedConflictResolution.value,
        onProgress: (progress) => {
          Object.assign(importProgress, progress); // Update reactive progress object
        },
        validationLevel: 'standard', // Assuming a default validation level
        preserveIds: false, // Assuming default to not preserve IDs
        autoFix: false, // Assuming default to not auto-fix
        maxFileSize: 5 * 1024 * 1024, // 5MB, should match service constant
        importEnvironments: true, // Assuming default to import environments
        importScripts: true, // Assuming default to import scripts
        allowMerge: false, // Assuming default to not allow merge for now
      });

      if (result.success) {
        modalMessage.value = { type: 'success', text: result.message }; // Use modalMessage for persistence
        importResultMetadata.value = result.metadata || null;
        emit('close'); // Close modal on successful import
      } else {
        modalMessage.value = { type: 'error', text: result.message }; // Use modalMessage for persistence
        if (result.validationErrors && result.validationErrors.length > 0) {
          validationErrors.value = result.validationErrors;
        }
        importResultMetadata.value = result.metadata || null;
      }
    } catch (error: any) {
      modalMessage.value = { type: 'error', text: `An unexpected error occurred during import: ${error.message || 'Unknown error'}` }; // Use modalMessage for persistence
      console.error('Import process error:', error);
    } finally {
      isLoading.value = false;
      // No need for setTimeout to clear progress, modal will close.
    }
  } else {
    uiStore.showMessage('error', 'Please select a file to import.'); // Use global showMessage
  }
};
</script>