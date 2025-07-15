<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="flex items-center justify-between p-6 border-b">
      <h2 class="text-xl font-semibold">
        {{ isEditing ? 'Edit Environment' : 'Create Environment' }}
      </h2>
      <Button
        @click="$emit('cancel')"
        variant="ghost"
        size="sm"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </Button>
    </div>

    <!-- Form -->
    <div class="flex-1 overflow-auto">
      <div class="p-6 space-y-6">
        <!-- Basic Information -->
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">
              Name <span class="text-red-500">*</span>
            </label>
            <Input
              v-model="form.name"
              placeholder="Environment name"
              :class="{ 'border-red-500': errors.name }"
              @blur="validateName"
            />
            <p v-if="errors.name" class="text-red-500 text-sm mt-1">
              {{ errors.name }}
            </p>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">
              Description
            </label>
            <Textarea
              v-model="form.description"
              placeholder="Optional description for this environment"
              rows="3"
            />
          </div>

          <div v-if="!isEditing">
            <label class="flex items-center space-x-2">
              <input
                v-model="form.is_active"
                type="checkbox"
                class="rounded border-gray-300"
              />
              <span class="text-sm">Set as active environment</span>
            </label>
          </div>
        </div>

        <!-- Template Selection -->
        <div v-if="!isEditing && showTemplateSelection" class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-medium">Start from Template</h3>
            <Button
              @click="showTemplateSelection = false"
              variant="ghost"
              size="sm"
            >
              Skip
            </Button>
          </div>

          <div class="grid grid-cols-1 gap-3">
            <div
              v-for="template in ENVIRONMENT_TEMPLATES"
              :key="template.name"
              class="p-4 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              :class="{ 'border-blue-500 bg-blue-50 dark:bg-blue-900/20': selectedTemplate === template.name }"
              @click="selectTemplate(template)"
            >
              <div class="flex items-center justify-between">
                <div>
                  <h4 class="font-medium">{{ template.name }}</h4>
                  <p class="text-sm text-gray-600 dark:text-gray-400">{{ template.description }}</p>
                </div>
                <div class="text-sm text-gray-500">
                  {{ template.variables.length }} variables
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Variables Section -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-medium">Variables</h3>
            <div class="flex items-center space-x-2">
              <Button
                @click="showBulkEditor = !showBulkEditor"
                variant="ghost"
                size="sm"
              >
                {{ showBulkEditor ? 'Form Editor' : 'Bulk Editor' }}
              </Button>
              <Button
                @click="importVariables"
                variant="ghost"
                size="sm"
              >
                <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
                Import
              </Button>
            </div>
          </div>

          <!-- Variable Editor -->
          <VariableEditor
            v-if="!showBulkEditor"
            v-model="form.variables"
            @validate="handleVariableValidation"
          />

          <!-- Bulk Editor -->
          <div v-else class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">
                Bulk Edit (JSON format)
              </label>
              <Textarea
                v-model="bulkEditText"
                placeholder='{"key1": "value1", "key2": "value2"}'
                rows="10"
                class="font-mono text-sm"
                :class="{ 'border-red-500': bulkEditError }"
                @blur="parseBulkEdit"
              />
              <p v-if="bulkEditError" class="text-red-500 text-sm mt-1">
                {{ bulkEditError }}
              </p>
            </div>
            <div class="flex justify-end space-x-2">
              <Button
                @click="formatBulkEdit"
                variant="ghost"
                size="sm"
              >
                Format JSON
              </Button>
              <Button
                @click="applyBulkEdit"
                size="sm"
                :disabled="!!bulkEditError"
              >
                Apply Changes
              </Button>
            </div>
          </div>
        </div>

        <!-- Variable Preview -->
        <div v-if="form.variables.length > 0" class="space-y-4">
          <h3 class="text-lg font-medium">Preview</h3>
          <div class="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div class="space-y-2">
              <div class="text-sm text-gray-600 dark:text-gray-400">
                Test variable substitution:
              </div>
              <Input
                v-model="previewText"
                placeholder="Enter text with {{variables}} to test substitution"
                class="font-mono text-sm"
              />
              <div v-if="previewText" class="text-sm">
                <span class="text-gray-600 dark:text-gray-400">Result: </span>
                <span class="font-mono bg-yellow-100 dark:bg-yellow-900 px-1 rounded">
                  {{ getPreviewResult() }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="flex items-center justify-between p-6 border-t bg-gray-50 dark:bg-gray-800">
      <div class="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
        <span>{{ form.variables.length }} variable{{ form.variables.length !== 1 ? 's' : '' }}</span>
        <span v-if="hasValidationErrors" class="text-red-500">
          {{ validationErrorCount }} error{{ validationErrorCount !== 1 ? 's' : '' }}
        </span>
      </div>
      
      <div class="flex items-center space-x-3">
        <Button
          @click="$emit('cancel')"
          variant="ghost"
        >
          Cancel
        </Button>
        <Button
          @click="save"
          :disabled="!canSave"
          :loading="isSaving"
        >
          {{ isEditing ? 'Update' : 'Create' }} Environment
        </Button>
      </div>
    </div>

    <!-- Import Dialog -->
    <div v-if="showImportDialog" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
        <div class="p-6">
          <h3 class="text-lg font-semibold mb-4">Import Variables</h3>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">Import Method</label>
              <div class="space-y-2">
                <label class="flex items-center">
                  <input
                    v-model="importMethod"
                    type="radio"
                    value="file"
                    class="mr-2"
                  />
                  From JSON file
                </label>
                <label class="flex items-center">
                  <input
                    v-model="importMethod"
                    type="radio"
                    value="text"
                    class="mr-2"
                  />
                  From JSON text
                </label>
              </div>
            </div>

            <div v-if="importMethod === 'file'">
              <input
                ref="importFileInput"
                type="file"
                accept=".json"
                @change="handleImportFile"
                class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-gray-50 file:text-gray-700 hover:file:bg-gray-100"
              />
            </div>

            <div v-if="importMethod === 'text'">
              <Textarea
                v-model="importText"
                placeholder="Paste JSON variables here..."
                rows="6"
                class="font-mono text-sm"
              />
            </div>

            <div class="flex justify-end space-x-3">
              <Button @click="closeImportDialog" variant="ghost">
                Cancel
              </Button>
              <Button
                @click="processImport"
                :disabled="!canImport"
              >
                Import
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import type { Environment } from '@/lib/db'
import { 
  ENVIRONMENT_TEMPLATES, 
  type EnvironmentVariable, 
  convertEnvironmentVariables,
  convertToEnvironmentVariables,
  processVariableSubstitution
} from '@/types/environment'

import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Textarea from '@/components/ui/Textarea.vue'
import VariableEditor from './VariableEditor.vue'

// Props
interface Props {
  environment?: Environment | null
}

const props = defineProps<Props>()

// Emits
const emit = defineEmits<{
  save: [data: Omit<Environment, 'id' | 'created_at' | 'updated_at'>]
  cancel: []
}>()

// State
const form = ref({
  name: '',
  description: '',
  variables: [] as EnvironmentVariable[],
  is_active: false
})

const errors = ref({
  name: '',
  variables: [] as string[]
})

const showTemplateSelection = ref(true)
const selectedTemplate = ref<string | null>(null)
const showBulkEditor = ref(false)
const bulkEditText = ref('')
const bulkEditError = ref('')
const previewText = ref('{{baseUrl}}/api/{{version}}/users')
const isSaving = ref(false)
const showImportDialog = ref(false)
const importMethod = ref('file')
const importText = ref('')
const importFileInput = ref<HTMLInputElement>()

// Computed
const isEditing = computed(() => !!props.environment)

const canSave = computed(() => {
  return form.value.name.trim() !== '' && 
         !errors.value.name && 
         !hasValidationErrors.value
})

const hasValidationErrors = computed(() => {
  return errors.value.variables.length > 0
})

const validationErrorCount = computed(() => {
  return errors.value.variables.length
})

const canImport = computed(() => {
  return (importMethod.value === 'file' && importFileInput.value?.files?.length) ||
         (importMethod.value === 'text' && importText.value.trim())
})

// Methods
function initializeForm() {
  if (props.environment) {
    form.value = {
      name: props.environment.name,
      description: props.environment.description || '',
      variables: convertEnvironmentVariables(props.environment.variables),
      is_active: props.environment.is_active
    }
    showTemplateSelection.value = false
    updateBulkEditText()
  } else {
    form.value = {
      name: '',
      description: '',
      variables: [],
      is_active: false
    }
  }
}

function validateName() {
  if (!form.value.name.trim()) {
    errors.value.name = 'Environment name is required'
  } else {
    errors.value.name = ''
  }
}

function selectTemplate(template: typeof ENVIRONMENT_TEMPLATES[0]) {
  selectedTemplate.value = template.name
  form.value.variables = [...template.variables]
  showTemplateSelection.value = false
  updateBulkEditText()
}

function updateBulkEditText() {
  const variables = convertToEnvironmentVariables(form.value.variables)
  bulkEditText.value = JSON.stringify(variables, null, 2)
}

function parseBulkEdit() {
  try {
    const parsed = JSON.parse(bulkEditText.value)
    if (typeof parsed === 'object' && parsed !== null) {
      bulkEditError.value = ''
    } else {
      bulkEditError.value = 'Invalid JSON: must be an object'
    }
  } catch (error) {
    bulkEditError.value = 'Invalid JSON format'
  }
}

function formatBulkEdit() {
  try {
    const parsed = JSON.parse(bulkEditText.value)
    bulkEditText.value = JSON.stringify(parsed, null, 2)
    bulkEditError.value = ''
  } catch (error) {
    bulkEditError.value = 'Cannot format invalid JSON'
  }
}

function applyBulkEdit() {
  try {
    const parsed = JSON.parse(bulkEditText.value)
    form.value.variables = convertEnvironmentVariables(parsed)
    bulkEditError.value = ''
  } catch (error) {
    bulkEditError.value = 'Failed to apply changes'
  }
}

function handleVariableValidation(validationErrors: string[]) {
  errors.value.variables = validationErrors
}

function getPreviewResult(): string {
  const variables = convertToEnvironmentVariables(form.value.variables)
  return processVariableSubstitution(previewText.value, variables).resolved
}

function importVariables() {
  showImportDialog.value = true
}

function closeImportDialog() {
  showImportDialog.value = false
  importMethod.value = 'file'
  importText.value = ''
  if (importFileInput.value) {
    importFileInput.value.value = ''
  }
}

async function handleImportFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  try {
    const text = await file.text()
    importText.value = text
  } catch (error) {
    console.error('Failed to read file:', error)
  }
}

function processImport() {
  try {
    const parsed = JSON.parse(importText.value)
    
    // Handle different import formats
    let variables: Record<string, string> = {}
    
    if (parsed.variables) {
      // Environment export format
      variables = parsed.variables
    } else if (parsed.environments && Array.isArray(parsed.environments)) {
      // Multiple environments - use first one
      variables = parsed.environments[0]?.variables || {}
    } else if (typeof parsed === 'object') {
      // Direct variables object
      variables = parsed
    }
    
    // Merge with existing variables
    const existingVariables = convertToEnvironmentVariables(form.value.variables)
    const mergedVariables = { ...existingVariables, ...variables }
    
    form.value.variables = convertEnvironmentVariables(mergedVariables)
    updateBulkEditText()
    
    closeImportDialog()
  } catch (error) {
    console.error('Failed to import variables:', error)
  }
}

function save() {
  validateName()
  
  if (!canSave.value) return

  isSaving.value = true
  
  const environmentData = {
    name: form.value.name.trim(),
    description: form.value.description.trim() || undefined,
    variables: convertToEnvironmentVariables(form.value.variables),
    is_active: form.value.is_active
  }

  emit('save', environmentData)
}

// Watch for prop changes
watch(() => props.environment, initializeForm, { immediate: true })

// Watch variables to update bulk edit text
watch(() => form.value.variables, updateBulkEditText, { deep: true })

onMounted(() => {
  initializeForm()
})
</script>