<template>
  <div class="space-y-4">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-2">
        <span class="text-sm font-medium">Variables</span>
        <Badge variant="secondary" size="sm">{{ modelValue.length }}</Badge>
      </div>
      <div class="flex items-center space-x-2">
        <Button
          @click="addVariable"
          variant="ghost"
          size="sm"
        >
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Variable
        </Button>
        <Button
          @click="showBulkActions = !showBulkActions"
          variant="ghost"
          size="sm"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
          </svg>
        </Button>
      </div>
    </div>

    <!-- Bulk Actions -->
    <div v-if="showBulkActions" class="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
      <div class="flex items-center justify-between mb-3">
        <span class="text-sm font-medium">Bulk Actions</span>
        <Button
          @click="showBulkActions = false"
          variant="ghost"
          size="sm"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </Button>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button
          @click="enableAll"
          variant="ghost"
          size="sm"
        >
          Enable All
        </Button>
        <Button
          @click="disableAll"
          variant="ghost"
          size="sm"
        >
          Disable All
        </Button>
        <Button
          @click="deleteDisabled"
          variant="ghost"
          size="sm"
          class="text-red-600"
        >
          Delete Disabled
        </Button>
        <Button
          @click="sortVariables"
          variant="ghost"
          size="sm"
        >
          Sort A-Z
        </Button>
        <Button
          @click="clearAllValues"
          variant="ghost"
          size="sm"
          class="text-red-600"
        >
          Clear All Values
        </Button>
      </div>
    </div>

    <!-- Variable List -->
    <div class="space-y-2">
      <div v-if="modelValue.length === 0" class="text-center py-8 text-gray-500 dark:text-gray-400">
        <svg class="w-12 h-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
        </svg>
        <p class="text-sm">No variables defined</p>
        <Button
          @click="addVariable"
          variant="link"
          size="sm"
          class="mt-2"
        >
          Add your first variable
        </Button>
      </div>

      <div
        v-for="(variable, index) in modelValue"
        :key="index"
        class="group flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        :class="{ 'opacity-50': !variable.enabled }"
      >
        <!-- Enable/Disable Toggle -->
        <div class="flex items-center">
          <input
            :checked="variable.enabled"
            @change="toggleVariable(index)"
            type="checkbox"
            class="rounded border-gray-300"
          />
        </div>

        <!-- Variable Key -->
        <div class="flex-1 min-w-0">
          <Input
            :value="variable.key"
            @input="updateVariable(index, 'key', $event.target.value)"
            placeholder="Variable name"
            class="font-mono text-sm"
            :class="{ 'border-red-500': getKeyError(variable.key) }"
          />
          <p v-if="getKeyError(variable.key)" class="text-red-500 text-xs mt-1">
            {{ getKeyError(variable.key) }}
          </p>
        </div>

        <!-- Variable Value -->
        <div class="flex-1 min-w-0">
          <div class="relative">
            <Input
              :value="variable.value"
              @input="updateVariable(index, 'value', $event.target.value)"
              :type="variable.type === 'secret' ? 'password' : 'text'"
              placeholder="Variable value"
              class="font-mono text-sm"
              :class="{ 'pr-20': variable.type === 'secret' }"
            />
            <div v-if="variable.type === 'secret'" class="absolute right-2 top-1/2 transform -translate-y-1/2">
              <Button
                @click="toggleSecretVisibility(index)"
                variant="ghost"
                size="sm"
                class="p-1 h-6 w-6"
              >
                <svg v-if="!secretVisibility[index]" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L12 12m-6.878-6.878L21 21" />
                </svg>
              </Button>
            </div>
          </div>
        </div>

        <!-- Type Selector -->
        <div class="w-20">
          <select
            :value="variable.type"
            @change="updateVariable(index, 'type', $event.target.value)"
            class="w-full text-xs border rounded px-2 py-1 bg-white dark:bg-gray-800"
          >
            <option value="string">String</option>
            <option value="number">Number</option>
            <option value="boolean">Boolean</option>
            <option value="secret">Secret</option>
          </select>
        </div>

        <!-- Actions -->
        <div class="flex items-center space-x-1">
          <Button
            @click="duplicateVariable(index)"
            variant="ghost"
            size="sm"
            class="p-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Duplicate Variable"
          >
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </Button>
          
          <Button
            @click="removeVariable(index)"
            variant="ghost"
            size="sm"
            class="p-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-red-500"
            title="Remove Variable"
          >
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </Button>

          <!-- Drag Handle -->
          <div
            class="cursor-move opacity-0 group-hover:opacity-100 transition-opacity p-1"
            title="Drag to reorder"
          >
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
            </svg>
          </div>
        </div>
      </div>
    </div>

    <!-- Description Editor -->
    <div v-if="editingDescription !== null" class="mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm font-medium">Edit Description</span>
        <Button
          @click="editingDescription = null"
          variant="ghost"
          size="sm"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </Button>
      </div>
      <Textarea
        :value="modelValue[editingDescription]?.description || ''"
        @input="updateVariable(editingDescription, 'description', $event.target.value)"
        placeholder="Variable description (optional)"
        rows="3"
        class="text-sm"
      />
    </div>

    <!-- Add Variable Button -->
    <div v-if="modelValue.length > 0" class="flex justify-center">
      <Button
        @click="addVariable"
        variant="ghost"
        size="sm"
        class="text-blue-600 hover:text-blue-700"
      >
        <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Add Another Variable
      </Button>
    </div>

    <!-- Presets -->
    <div v-if="showPresets" class="mt-6 p-4 border rounded-lg">
      <div class="flex items-center justify-between mb-3">
        <h4 class="font-medium">Variable Presets</h4>
        <Button
          @click="showPresets = false"
          variant="ghost"
          size="sm"
        >
          Hide
        </Button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <Button
          v-for="preset in VARIABLE_PRESETS"
          :key="preset.name"
          @click="addPreset(preset)"
          variant="ghost"
          size="sm"
          class="justify-start"
        >
          <span class="font-mono text-xs mr-2">{{ preset.key }}</span>
          <span class="text-xs text-gray-500">{{ preset.description }}</span>
        </Button>
      </div>
    </div>

    <!-- Show Presets Button -->
    <div v-if="!showPresets && modelValue.length === 0" class="flex justify-center">
      <Button
        @click="showPresets = true"
        variant="link"
        size="sm"
      >
        Show common variable presets
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { EnvironmentVariable } from '@/types/environment'
import { validateVariableName } from '@/types/environment'

import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Textarea from '@/components/ui/Textarea.vue'
import Badge from '@/components/ui/Badge.vue'

// Props
interface Props {
  modelValue: EnvironmentVariable[]
}

const props = defineProps<Props>()

// Emits
const emit = defineEmits<{
  'update:modelValue': [value: EnvironmentVariable[]]
  validate: [errors: string[]]
}>()

// State
const showBulkActions = ref(false)
const editingDescription = ref<number | null>(null)
const showPresets = ref(false)
const secretVisibility = ref<Record<number, boolean>>({})

// Variable presets
const VARIABLE_PRESETS = [
  { name: 'Base URL', key: 'baseUrl', value: 'https://api.example.com', description: 'API base URL' },
  { name: 'API Key', key: 'apiKey', value: '', description: 'API authentication key' },
  { name: 'Token', key: 'token', value: '', description: 'Bearer token' },
  { name: 'Version', key: 'version', value: 'v1', description: 'API version' },
  { name: 'User ID', key: 'userId', value: '12345', description: 'Current user ID' },
  { name: 'Timeout', key: 'timeout', value: '30000', description: 'Request timeout (ms)' },
  { name: 'Environment', key: 'environment', value: 'development', description: 'Environment name' },
  { name: 'Debug', key: 'debug', value: 'true', description: 'Debug mode flag' }
]

// Computed
const validationErrors = computed(() => {
  const errors: string[] = []
  
  props.modelValue.forEach((variable, index) => {
    if (!variable.key) {
      errors.push(`Variable ${index + 1}: Key is required`)
    } else {
      const validation = validateVariableName(variable.key)
      if (!validation.isValid) {
        errors.push(`Variable "${variable.key}": ${validation.errors.join(', ')}`)
      }
    }
    
    // Check for duplicate keys
    const duplicateIndex = props.modelValue.findIndex((v, i) => 
      i !== index && v.key === variable.key && variable.key !== ''
    )
    if (duplicateIndex !== -1) {
      errors.push(`Duplicate variable key: "${variable.key}"`)
    }
  })
  
  return errors
})

// Methods
function addVariable() {
  const newVariable: EnvironmentVariable = {
    key: '',
    value: '',
    type: 'string',
    enabled: true,
    description: undefined
  }
  
  emit('update:modelValue', [...props.modelValue, newVariable])
}

function removeVariable(index: number) {
  const updated = props.modelValue.filter((_, i) => i !== index)
  emit('update:modelValue', updated)
}

function updateVariable(index: number, field: keyof EnvironmentVariable, value: any) {
  const updated = [...props.modelValue]
  updated[index] = { ...updated[index], [field]: value }
  emit('update:modelValue', updated)
}

function toggleVariable(index: number) {
  updateVariable(index, 'enabled', !props.modelValue[index].enabled)
}

function duplicateVariable(index: number) {
  const original = props.modelValue[index]
  const duplicate: EnvironmentVariable = {
    ...original,
    key: `${original.key}_copy`,
    description: original.description
  }
  
  const updated = [...props.modelValue]
  updated.splice(index + 1, 0, duplicate)
  emit('update:modelValue', updated)
}

function toggleSecretVisibility(index: number) {
  secretVisibility.value[index] = !secretVisibility.value[index]
}

function getKeyError(key: string): string | null {
  if (!key) return null
  
  const validation = validateVariableName(key)
  return validation.isValid ? null : validation.errors[0]
}

// Bulk actions
function enableAll() {
  const updated = props.modelValue.map(v => ({ ...v, enabled: true }))
  emit('update:modelValue', updated)
}

function disableAll() {
  const updated = props.modelValue.map(v => ({ ...v, enabled: false }))
  emit('update:modelValue', updated)
}

function deleteDisabled() {
  const updated = props.modelValue.filter(v => v.enabled)
  emit('update:modelValue', updated)
}

function sortVariables() {
  const updated = [...props.modelValue].sort((a, b) => a.key.localeCompare(b.key))
  emit('update:modelValue', updated)
}

function clearAllValues() {
  const updated = props.modelValue.map(v => ({ ...v, value: '' }))
  emit('update:modelValue', updated)
}

function addPreset(preset: typeof VARIABLE_PRESETS[0]) {
  const newVariable: EnvironmentVariable = {
    key: preset.key,
    value: preset.value,
    type: preset.key.includes('key') || preset.key.includes('token') ? 'secret' : 'string',
    enabled: true,
    description: preset.description
  }
  
  emit('update:modelValue', [...props.modelValue, newVariable])
}

// Watch for validation changes
watch(validationErrors, (errors) => {
  emit('validate', errors)
}, { immediate: true })
</script>