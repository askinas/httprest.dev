<template>
  <div class="p-3">
    <div class="space-y-2">
      <div v-for="(param, index) in entries" :key="index" class="flex items-center space-x-2">
        <input
          :id="`form-data-enabled-${index}`"
          type="checkbox"
          :checked="param.enabled"
          @change="(e) => updateEntry(index, 'enabled', (e.target as HTMLInputElement).checked)"
          class="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 dark:bg-gray-700"
        />
        <input
          :id="`form-data-key-${index}`"
          type="text"
          :value="param.key"
          @input="(e) => updateEntry(index, 'key', (e.target as HTMLInputElement).value)"
          placeholder="Parameter key"
          class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
        />
        <input
          v-if="param.type === 'text'"
          :id="`form-data-value-${index}`"
          type="text"
          :value="param.value"
          @input="(e) => updateEntry(index, 'value', (e.target as HTMLInputElement).value)"
          placeholder="Parameter value"
          class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
        />
        <input
          v-else
          :id="`form-data-value-${index}`"
          type="file"
          @change="(e) => updateEntry(index, 'value', (e.target as HTMLInputElement).files?.[0])"
          class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
        />
        <select
          :id="`form-data-type-${index}`"
          :value="param.type"
          @change="(e) => updateEntry(index, 'type', (e.target as HTMLSelectElement).value)"
          class="flex-1 px-2 py-1 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
        >
          <option value="text">Text</option>
          <option value="file">File</option>
        </select>
        <button
          :id="`form-data-remove-${index}`"
          @click="removeEntry(index)"
          class="p-1 text-gray-400 dark:text-gray-500 hover:text-red-500 transition-colors"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
      <button
        id="add-form-data-entry"
        @click="addEntry"
        class="flex items-center space-x-1 px-2 py-1.5 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
      >
        <Plus class="w-4 h-4" />
        <span>Add Parameter</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Plus, X } from 'lucide-vue-next';
import { FormDataEntry } from '../types';

interface FormDataProps {
  entries: FormDataEntry[];
}

const props = defineProps<FormDataProps>();

const emit = defineEmits(['entries-change']);

const addEntry = () => {
  emit('entries-change', [...props.entries, { key: '', value: '', type: 'text', enabled: true }]);
};

const updateEntry = (index: number, field: 'key' | 'value' | 'type' | 'enabled', value: string | boolean | File | null) => {
  const newEntries = [...props.entries];
  (newEntries[index] as any)[field] = value;
  emit('entries-change', newEntries);
};

const removeEntry = (index: number) => {
  const newEntries = props.entries.filter((_, i) => i !== index);
  emit('entries-change', newEntries);
};
</script>