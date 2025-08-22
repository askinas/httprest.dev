<template>
  <div class="w-full h-full overflow-auto">
    <div class="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">Create Mock Server</h2>
    </div>

    <div class="p-4 space-y-4">
      <!-- Mode switch -->
      <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
        <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Mode</div>
        <div class="flex items-center gap-4">
          <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="radio" value="fromCollection" v-model="selectedMode" />
            From existing collection
          </label>
          <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="radio" value="newCollection" v-model="selectedMode" />
            Create with new collection
          </label>
        </div>
      </div>

      <!-- From existing collection form -->
      <form v-if="selectedMode === 'fromCollection'" @submit.prevent="handleCreateFromCollection" class="space-y-4">
        <!-- Mock Name -->
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300">Mock Name</label>
          <input
            v-model="fromCollectionForm.name"
            type="text"
            placeholder="e.g., Product Catalog Mock"
            class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <!-- Collection select -->
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300">Collection</label>
          <select
            v-model="fromCollectionForm.collectionId"
            required
            class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option disabled value="">Select collection...</option>
            <option v-for="c in collections" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>

        <!-- Version -->
        <div>
          <span class="block text-sm font-medium text-gray-700 dark:text-gray-300">Version</span>
          <div class="mt-2 flex items-center gap-4">
            <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="radio" value="latest" v-model="fromCollectionForm.versionMode" />
              Latest
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="radio" value="tag" v-model="fromCollectionForm.versionMode" />
              Tagged
            </label>
            <input
              v-if="fromCollectionForm.versionMode === 'tag'"
              v-model="fromCollectionForm.versionTag"
              type="text"
              placeholder="v1.0.0"
              class="ml-2 flex-1 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <!-- Environment select -->
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300">Environment (optional)</label>
          <select
            v-model="fromCollectionForm.environmentId"
            class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option :value="null">None</option>
            <option v-for="e in environments" :key="e.id" :value="e.id">{{ e.name }}</option>
          </select>
        </div>

        <!-- Request Matching -->
        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Request Matching</div>
          <div class="flex flex-col gap-2">
            <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" v-model="fromCollectionForm.matching.strictHeaders" />
              Enable strict header matching
            </label>

            <div class="flex items-center gap-2">
              <span class="text-sm text-gray-700 dark:text-gray-300">Body validation</span>
              <select
                v-model="fromCollectionForm.matching.bodyValidationMode"
                class="ml-auto rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm text-gray-900 dark:text-gray-100"
              >
                <option value="none">None</option>
                <option value="schema">Schema</option>
                <option value="contains">Contains</option>
                <option value="exact">Exact</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Default Example Strategy -->
        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Default Response</div>
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-700 dark:text-gray-300">Strategy</span>
            <select
              v-model="fromCollectionForm.defaultExampleStrategy"
              class="ml-auto rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm text-gray-900 dark:text-gray-100"
            >
              <option value="first">First example</option>
              <option value="named">Named</option>
              <option value="statusPreferred">Status preferred</option>
            </select>
          </div>

          <div v-if="fromCollectionForm.defaultExampleStrategy === 'named' " class="mt-2">
            <label class="block text-sm text-gray-700 dark:text-gray-300">Description</label>
            <input
              v-model="fromCollectionForm.defaultExampleName"
              type="text"
              placeholder="Success"
              class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div v-if="fromCollectionForm.defaultExampleStrategy === 'statusPreferred'" class="mt-2">
            <label class="block text-sm text-gray-700 dark:text-gray-300">Status code</label>
            <input
              v-model.number="fromCollectionForm.defaultStatusPreferred"
              type="number"
              min="100"
              max="599"
              placeholder="200"
              class="mt-1 w-40 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <!-- Latency -->
        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Latency</div>
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-700 dark:text-gray-300">Mode</span>
            <select
              v-model="fromCollectionForm.latency.mode"
              class="ml-auto rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm text-gray-900 dark:text-gray-100"
            >
              <option value="none">None</option>
              <option value="fixed">Fixed</option>
              <option value="range">Range</option>
            </select>
          </div>
          <div v-if="fromCollectionForm.latency.mode === 'fixed'" class="mt-2">
            <label class="block text-sm text-gray-700 dark:text-gray-300">Fixed (ms)</label>
            <input
              v-model.number="fromCollectionForm.latency.fixedMs"
              type="number"
              min="0"
              class="mt-1 w-40 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div v-if="fromCollectionForm.latency.mode === 'range'" class="mt-2 flex items-center gap-3">
            <div>
              <label class="block text-sm text-gray-700 dark:text-gray-300">Min (ms)</label>
              <input
                v-model.number="fromCollectionForm.latency.minMs"
                type="number"
                min="0"
                class="mt-1 w-32 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="block text-sm text-gray-700 dark:text-gray-300">Max (ms)</label>
              <input
                v-model.number="fromCollectionForm.latency.maxMs"
                type="number"
                min="0"
                class="mt-1 w-32 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <!-- Visibility -->
        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Visibility</div>
          <div class="flex items-center gap-4">
            <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="radio" value="public" v-model="fromCollectionForm.visibility" />
              Public
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="radio" value="private" v-model="fromCollectionForm.visibility" />
              Private
            </label>
          </div>
        </div>
      </form>

      <!-- New collection form -->
      <form v-else @submit.prevent="handleCreateWithNewCollection" class="space-y-4">
        <!-- Names -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300">Mock Server Name</label>
            <input
              v-model="newCollectionForm.mockName"
              type="text"
              placeholder="e.g., Product Catalog Mock"
              required
              class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300">New Collection Name</label>
            <input
              v-model="newCollectionForm.collectionName"
              type="text"
              placeholder="e.g., Product Catalog API"
              required
              class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <!-- OpenAPI dropzone placeholder -->
        <div class="border border-dashed border-gray-300 dark:border-gray-600 rounded-md p-4">
          <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Import from OpenAPI (optional)</div>
          <div class="flex items-center gap-3">
            <input type="file" accept=".json,.yaml,.yml" @change="onOpenApiChange" />
            <div v-if="openApiFileName" class="text-xs text-gray-600 dark:text-gray-300">
              Selected: {{ openApiFileName }} (placeholder only)
            </div>
          </div>
          <div class="mt-2 text-xs text-gray-500">Drop/OpenAPI file is just a placeholder; no parsing will occur.</div>
        </div>

        <!-- Starter Endpoints -->
        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="flex items-center justify-between">
            <div class="text-sm font-semibold text-gray-800 dark:text-gray-100">Starter Endpoints</div>
            <button type="button" class="px-2 py-1 text-xs rounded-md bg-blue-600 text-white hover:bg-blue-700" @click="addEndpoint">
              + Add Endpoint
            </button>
          </div>
          <div v-if="newCollectionForm.starterEndpoints.length === 0" class="mt-2 text-xs text-gray-500">No endpoints. Click "Add Endpoint" to create one.</div>
          <div class="mt-2 space-y-2">
            <div v-for="(ep, index) in newCollectionForm.starterEndpoints" :key="index" class="border border-gray-200 dark:border-gray-700 rounded-md p-2">
              <div class="flex items-center gap-2">
                <div>
                  <label class="block text-xs text-gray-700 dark:text-gray-300">Method</label>
                  <select v-model="ep.method" class="w-28 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm">
                    <option>GET</option>
                    <option>POST</option>
                    <option>PUT</option>
                    <option>PATCH</option>
                    <option>DELETE</option>
                    <option>HEAD</option>
                    <option>OPTIONS</option>
                  </select>
                </div>
                <div class="flex-1">
                  <label class="block text-xs text-gray-700 dark:text-gray-300">Path</label>
                  <input
                    v-model="ep.path"
                    type="text"
                    class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm"
                    placeholder="/products or /products/:id"
                  />
                </div>
                <button type="button" class="px-2 py-1 text-xs rounded-md border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700" @click="removeEndpoint(index)">
                  Remove
                </button>
              </div>
              <div class="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2">
                <div>
                  <label class="block text-xs text-gray-700 dark:text-gray-300">Description</label>
                  <input
                    v-model="ep.exampleName"
                    type="text"
                    class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm"
                    placeholder="Example name (e.g., Default)"
                  />
                </div>
                <div>
                  <label class="block text-xs text-gray-700 dark:text-gray-300">Status</label>
                  <input
                    v-model.number="ep.status"
                    type="number"
                    min="100"
                    max="599"
                    class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm"
                    placeholder="Status (e.g., 200)"
                  />
                </div>
                <div>
                  <label class="block text-xs text-gray-700 dark:text-gray-300">Response Body</label>
                  <input
                    v-model="ep.body"
                    type="text"
                    class="mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm"
                    placeholder='Body (stringified), e.g., {"ok":true}'
                  />
                </div></div>
            </div>
          </div>
        </div>

        <!-- Environment Variables -->
        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="flex items-center justify-between">
            <div class="text-sm font-semibold text-gray-800 dark:text-gray-100">Environment Variables</div>
            <button type="button" class="px-2 py-1 text-xs rounded-md bg-blue-600 text-white hover:bg-blue-700" @click="addEnvVar">
              + Add Variable
            </button>
          </div>
          <div v-if="newCollectionForm.environment.variables.length === 0" class="mt-2 text-xs text-gray-500">No variables. Click "Add Variable" to create one.</div>
          <div class="mt-2 space-y-2">
            <div v-for="(v, idx) in newCollectionForm.environment.variables" :key="idx" class="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
              <input v-model="v.key" placeholder="KEY" class="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm" />
              <input v-model="v.value" placeholder="value" class="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm" />
              <label class="inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                <input type="checkbox" v-model="v.secret" /> Secret
              </label>
              <button type="button" class="px-2 py-1 text-xs rounded-md border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700" @click="removeEnvVar(idx)">
                Remove
              </button>
            </div>
          </div>
        </div>

        <!-- Latency and Visibility -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
            <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Latency</div>
            <div class="flex items-center gap-2">
              <span class="text-sm text-gray-700 dark:text-gray-300">Mode</span>
              <select v-model="newCollectionForm.latency.mode" class="ml-auto rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm">
                <option value="none">None</option>
                <option value="fixed">Fixed</option>
                <option value="range">Range</option>
              </select>
            </div>
            <div v-if="newCollectionForm.latency.mode === 'fixed'" class="mt-2">
              <label class="block text-sm text-gray-700 dark:text-gray-300">Fixed (ms)</label>
              <input v-model.number="newCollectionForm.latency.fixedMs" type="number" min="0" class="mt-1 w-40 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm" />
            </div>
            <div v-if="newCollectionForm.latency.mode === 'range'" class="mt-2 flex items-center gap-3">
              <div>
                <label class="block text-sm text-gray-700 dark:text-gray-300">Min (ms)</label>
                <input v-model.number="newCollectionForm.latency.minMs" type="number" min="0" class="mt-1 w-32 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-sm text-gray-700 dark:text-gray-300">Max (ms)</label>
                <input v-model.number="newCollectionForm.latency.maxMs" type="number" min="0" class="mt-1 w-32 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm" />
              </div>
            </div>
          </div>

          <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
            <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Visibility</div>
            <div class="flex items-center gap-4">
              <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                <input type="radio" value="public" v-model="newCollectionForm.visibility" /> Public
              </label>
              <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                <input type="radio" value="private" v-model="newCollectionForm.visibility" /> Private
              </label>
            </div>
          </div>
        </div>
      </form>
    </div>

    <!-- Footer -->
    <div class="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-2">
      <button type="button" @click="cancel" class="px-3 py-2 text-sm rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
        Cancel
      </button>
      <button
        v-if="selectedMode === 'fromCollection'"
        type="button"
        class="px-3 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
        :disabled="isSubmitting || !fromCollectionForm.collectionId"
        @click="handleCreateFromCollection"
      >
        {{ isSubmitting ? 'Creating...' : 'Create' }}
      </button>
      <button
        v-else
        type="button"
        class="px-3 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
        :disabled="isSubmitting || !newCollectionForm.mockName || !newCollectionForm.collectionName"
        @click="handleCreateWithNewCollection"
      >
        {{ isSubmitting ? 'Creating...' : 'Create' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useUIStore } from '../../stores/ui';
import { useCollectionStore } from '../../stores/collection';
import { useEnvironmentStore } from '../../stores/environment';
import * as mockService from '../../services/mock';

const uiStore = useUIStore();
const { createMockMode, mockView } = storeToRefs(uiStore);

const collectionStore = useCollectionStore();
const environmentStore = useEnvironmentStore();
const { collections } = storeToRefs(collectionStore);
const { environments } = storeToRefs(environmentStore);

const selectedMode = computed({
  get: () => createMockMode.value,
  set: (v: 'fromCollection' | 'newCollection') => {
    createMockMode.value = v;
  }
});

const isSubmitting = ref(false);

// From existing collection form state
const fromCollectionForm = ref({
  name: '',
  collectionId: '' as string,
  versionMode: 'latest' as 'latest' | 'tag',
  versionTag: '' as string | null,
  environmentId: null as string | null,
  matching: {
    strictHeaders: false,
    bodyValidationMode: 'none' as 'none' | 'schema' | 'contains' | 'exact',
  },
  defaultExampleStrategy: 'first' as 'first' | 'named' | 'statusPreferred',
  defaultExampleName: '' as string | null,
  defaultStatusPreferred: 200 as number | null,
  latency: {
    mode: 'none' as 'none' | 'fixed' | 'range',
    fixedMs: 0 as number | undefined,
    minMs: 0 as number | undefined,
    maxMs: 0 as number | undefined,
  },
  visibility: 'public' as 'public' | 'private',
});

const derivedName = computed(() => {
  if (fromCollectionForm.value.name?.trim()) return fromCollectionForm.value.name.trim();
  const col = collections.value.find(c => c.id === fromCollectionForm.value.collectionId);
  return col ? `${col.name} Mock` : 'New Mock';
});

// New collection form state
const openApiFileName = ref<string | null>(null);
const newCollectionForm = ref({
  mockName: '',
  collectionName: '',
  visibility: 'public' as 'public' | 'private',
  latency: {
    mode: 'none' as 'none' | 'fixed' | 'range',
    fixedMs: 0 as number | undefined,
    minMs: 0 as number | undefined,
    maxMs: 0 as number | undefined,
  },
  starterEndpoints: [] as Array<{ method: string; path: string; exampleName?: string; status?: number; body?: string }>,
  environment: {
    name: '',
    variables: [] as Array<{ key: string; value: string; secret?: boolean }>,
  },
});

function onOpenApiChange(e: Event) {
  const files = (e.target as HTMLInputElement).files;
  if (files && files[0]) {
    openApiFileName.value = files[0].name;
  } else {
    openApiFileName.value = null;
  }
}

function addEndpoint() {
  newCollectionForm.value.starterEndpoints.push({ method: 'GET', path: '/path', exampleName: 'Default', status: 200, body: '{"ok":true}' });
}

function removeEndpoint(index: number) {
  newCollectionForm.value.starterEndpoints.splice(index, 1);
}

function addEnvVar() {
  newCollectionForm.value.environment.variables.push({ key: '', value: '', secret: false });
}

function removeEnvVar(idx: number) {
  newCollectionForm.value.environment.variables.splice(idx, 1);
}

async function handleCreateFromCollection() {
  if (!fromCollectionForm.value.collectionId) return;
  isSubmitting.value = true;
  try {
    const payload = {
      name: derivedName.value,
      visibility: fromCollectionForm.value.visibility,
      collectionId: fromCollectionForm.value.collectionId,
      environmentId: fromCollectionForm.value.environmentId,
      versionTag: fromCollectionForm.value.versionMode === 'tag' ? (fromCollectionForm.value.versionTag || null) : null,
      matching: {
        strictHeaders: fromCollectionForm.value.matching.strictHeaders,
        bodyValidationMode: fromCollectionForm.value.matching.bodyValidationMode,
      },
      defaultExampleStrategy: fromCollectionForm.value.defaultExampleStrategy,
      defaultExampleName: fromCollectionForm.value.defaultExampleStrategy === 'named' ? (fromCollectionForm.value.defaultExampleName || 'Default') : null,
      defaultStatusPreferred: fromCollectionForm.value.defaultExampleStrategy === 'statusPreferred' ? (fromCollectionForm.value.defaultStatusPreferred || 200) : null,
      latency: {
        mode: fromCollectionForm.value.latency.mode,
        fixedMs: fromCollectionForm.value.latency.mode === 'fixed' ? (fromCollectionForm.value.latency.fixedMs || 0) : undefined,
        minMs: fromCollectionForm.value.latency.mode === 'range' ? (fromCollectionForm.value.latency.minMs || 0) : undefined,
        maxMs: fromCollectionForm.value.latency.mode === 'range' ? (fromCollectionForm.value.latency.maxMs || 0) : undefined,
      },
    };
    const id = await mockService.createFromCollection(payload as any);
    uiStore.openMockDetailPage(id);
  } finally {
    isSubmitting.value = false;
  }
}

async function handleCreateWithNewCollection() {
  if (!newCollectionForm.value.mockName || !newCollectionForm.value.collectionName) return;
  isSubmitting.value = true;
  try {
    const payload = {
      name: newCollectionForm.value.mockName.trim(),
      collectionName: newCollectionForm.value.collectionName.trim(),
      visibility: newCollectionForm.value.visibility,
      latency: {
        mode: newCollectionForm.value.latency.mode,
        fixedMs: newCollectionForm.value.latency.mode === 'fixed' ? (newCollectionForm.value.latency.fixedMs || 0) : undefined,
        minMs: newCollectionForm.value.latency.mode === 'range' ? (newCollectionForm.value.latency.minMs || 0) : undefined,
        maxMs: newCollectionForm.value.latency.mode === 'range' ? (newCollectionForm.value.latency.maxMs || 0) : undefined,
      },
      starterEndpoints: newCollectionForm.value.starterEndpoints.map(ep => ({
        method: ep.method,
        path: ep.path,
        exampleName: ep.exampleName || 'Default',
        status: ep.status ?? 200,
        body: ep.body ?? '{"ok":true}',
      })),
      environment: {
        name: newCollectionForm.value.environment.name || 'New Environment',
        variables: newCollectionForm.value.environment.variables,
      },
    } as any;
    console.debug('[MockCreate] submit createWithNewCollection payload', payload);
    const id = await mockService.createWithNewCollection(payload);
    console.debug('[MockCreate] created mock id', id);
    uiStore.openMockDetailPage(id);
  } finally {
    isSubmitting.value = false;
  }
}

function cancel() {
  mockView.value = 'detail';
}
</script>