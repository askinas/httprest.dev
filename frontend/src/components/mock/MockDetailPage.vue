<template>
  <div v-if="mock" class="w-full h-full overflow-auto">
    <!-- Header -->
    <div class="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
      <div>
        <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {{ mock.name }}
        </h2>
        <div class="mt-1 flex items-center gap-2">
          <span class="text-xs text-gray-500">Base URL</span>
          <div class="flex items-center gap-2">
            <code class="px-2 py-1 text-xs rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700">
              {{ mock.baseUrl }}
            </code>
            <button
              type="button"
              class="px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
              @click="copyBaseUrl"
            >
              Copy
            </button>
          </div>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-[10px] px-2 py-0.5 rounded border"
              :class="mock.visibility === 'public' ? 'text-green-700 border-green-300' : 'text-yellow-700 border-yellow-300'">
          {{ mock.visibility }}
        </span>
      </div>
    </div>

    <!-- Content -->
    <div class="p-4 space-y-4">
      <!-- Visibility and Latency -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Visibility</div>
          <div class="flex items-center gap-4">
            <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="radio" value="public" v-model="localVisibility" @change="saveVisibility" />
              Public
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="radio" value="private" v-model="localVisibility" @change="saveVisibility" />
              Private
            </label>
          </div>
        </div>

        <div class="border border-gray-200 dark:border-gray-700 rounded-md p-3">
          <div class="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-2">Latency</div>
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-700 dark:text-gray-300">Mode</span>
            <select v-model="latency.mode" @change="saveLatency" class="ml-auto rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm">
              <option value="none">None</option>
              <option value="fixed">Fixed</option>
              <option value="range">Range</option>
            </select>
          </div>
          <div v-if="latency.mode === 'fixed' " class="mt-2">
            <label class="block text-sm text-gray-700 dark:text-gray-300">Fixed (ms)</label>
            <input
              v-model.number="latency.fixedMs"
              type="number"
              min="0"
              class="mt-1 w-40 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
              @change="saveLatency"
            />
          </div>
          <div v-if="latency.mode === 'range'" class="mt-2 flex items-center gap-3">
            <div>
              <label class="block text-sm text-gray-700 dark:text-gray-300">Min (ms)</label>
              <input
                v-model.number="latency.minMs"
                type="number"
                min="0"
                class="mt-1 w-32 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                @change="saveLatency"
              />
            </div>
            <div>
              <label class="block text-sm text-gray-700 dark:text-gray-300">Max (ms)</label>
              <input
                v-model.number="latency.maxMs"
                type="number"
                min="0"
                class="mt-1 w-32 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                @change="saveLatency"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Routes table (simplified) -->
      <div class="border border-gray-200 dark:border-gray-700 rounded-md">
        <div class="px-3 py-2 border-b border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-800 dark:text-gray-100">
          Routes
        </div>
        <div class="overflow-x-auto">
          <table class="min-w-full text-sm">
            <thead class="bg-gray-50 dark:bg-gray-800/60">
              <tr>
                <th class="text-left px-3 py-2 text-gray-700 dark:text-gray-300">Method</th>
                <th class="text-left px-3 py-2 text-gray-700 dark:text-gray-300">Path</th>
                <th class="text-left px-3 py-2 text-gray-700 dark:text-gray-300">Default Example</th>
                <th class="text-left px-3 py-2 text-gray-700 dark:text-gray-300">Status</th>
                <th class="text-left px-3 py-2 text-gray-700 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in tableRows" :key="row.route.id" class="border-t border-gray-100 dark:border-gray-800">
                <td class="px-3 py-2 font-semibold" :class="methodClass(row.route.method)">
                  {{ row.route.method }}
                </td>
                <td class="px-3 py-2 text-gray-800 dark:text-gray-200">
                  {{ row.route.pathPattern }}
                </td>
                <td class="px-3 py-2">
                  <div v-if="editRowId !== row.route.id" class="text-gray-800 dark:text-gray-200">
                    {{ row.exampleName }}
                  </div>
                  <div v-else>
                    <input
                      v-model="editForm.exampleName"
                      type="text"
                      class="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm"
                    />
                  </div>
                </td>
                <td class="px-3 py-2">
                  <div v-if="editRowId !== row.route.id" class="text-gray-800 dark:text-gray-200">
                    {{ row.status }}
                  </div>
                  <div v-else>
                    <input
                      v-model.number="editForm.status"
                      type="number"
                      min="100"
                      max="599"
                      class="w-24 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-sm"
                    />
                  </div>
                </td>
                <td class="px-3 py-2">
                  <div v-if="editRowId !== row.route.id" class="flex items-center gap-2">
                    <button
                      type="button"
                      class="px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
                      @click="startEdit(row)"
                    >
                      Edit
                    </button>
                  </div>
                  <div v-else class="flex items-center gap-2">
                    <button
                      type="button"
                      class="px-2 py-1 text-xs rounded bg-blue-600 text-white hover:bg-blue-700"
                      @click="saveEdit(row)"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      class="px-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
                      @click="cancelEdit"
                    >
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="tableRows.length === 0">
                <td colspan="5" class="px-3 py-6 text-center text-xs text-gray-500">No routes yet. Add starter endpoints or create from a collection.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  </div>
  <div v-else class="w-full h-full flex items-center justify-center text-sm text-gray-500">
    Select a mock server from the list.
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useUIStore } from '../../stores/ui';
import { useMockStore } from '../../stores/mock';
import { useTabsStore } from '../../stores/tabs';
import type { MockRoute, MockExample } from '../../types';

const uiStore = useUIStore();
const mockStore = useMockStore();
const tabsStore = useTabsStore();

const { selectedMockId } = storeToRefs(uiStore);

const mock = computed(() => {
  const id = selectedMockId.value;
  return id ? mockStore.mocks.find(m => m.id === id) || null : null;
});

// Local copies for latency and visibility editing
const latency = reactive({
  mode: 'none' as 'none' | 'fixed' | 'range',
  fixedMs: undefined as number | undefined,
  minMs: undefined as number | undefined,
  maxMs: undefined as number | undefined,
});

const localVisibility = ref<'public' | 'private'>('public');

watch(
  mock,
  (m) => {
    if (!m) return;
    localVisibility.value = m.visibility;
    latency.mode = m.runtime.latencyMode;
    latency.fixedMs = m.runtime.fixedMs;
    latency.minMs = m.runtime.minMs;
    latency.maxMs = m.runtime.maxMs;

    // Ensure a tab exists and is active for the opened mock
    tabsStore.openMockTab({ id: m.id, name: m.name, baseUrl: m.baseUrl });
  },
  { immediate: true }
);

// Routes table rows with default example info
const tableRows = computed(() => {
  if (!mock.value) return [];
  const routes = mockStore.routes.filter(r => r.mockId === mock.value!.id);
  return routes.map(r => {
    const ex = r.defaultExampleId ? mockStore.examples.find(e => e.id === r.defaultExampleId) : null;
    return {
      route: r,
      example: ex,
      exampleName: ex?.name ?? '—',
      status: ex?.status ?? 200,
    };
  });
});

// Edit state
const editRowId = ref<string | null>(null);
const editForm = reactive({
  exampleName: '' as string,
  status: 200 as number,
});

function startEdit(row: { route: MockRoute; example: MockExample | null; exampleName: string; status: number }) {
  editRowId.value = row.route.id;
  editForm.exampleName = row.example?.name || row.exampleName || 'Default';
  editForm.status = row.example?.status ?? row.status ?? 200;
}

function cancelEdit() {
  editRowId.value = null;
  editForm.exampleName = '';
  editForm.status = 200;
}

function saveEdit(row: { route: MockRoute; example: MockExample | null }) {
  // If route already has default example, update it. Otherwise create a new example and set as default.
  if (row.example) {
    mockStore.updateExample(row.example.id, {
      name: editForm.exampleName || 'Default',
      status: editForm.status || 200,
    });
  } else {
    const newId = mockStore.createExample(row.route.id, {
      name: editForm.exampleName || 'Default',
      status: editForm.status || 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true }, null, 2),
    });
    mockStore.updateRoute(row.route.id, { defaultExampleId: newId });
  }
  cancelEdit();
}

function saveLatency() {
  if (!mock.value) return;
  mockStore.updateMock(mock.value.id, {
    runtime: {
      latencyMode: latency.mode,
      fixedMs: latency.mode === 'fixed' ? latency.fixedMs ?? 0 : undefined,
      minMs: latency.mode === 'range' ? latency.minMs ?? 0 : undefined,
      maxMs: latency.mode === 'range' ? latency.maxMs ?? 0 : undefined,
    } as any,
  });
}

function saveVisibility() {
  if (!mock.value) return;
  mockStore.updateMock(mock.value.id, { visibility: localVisibility.value });
}

function copyBaseUrl() {
  if (!mock.value) return;
  navigator.clipboard?.writeText(mock.value.baseUrl).then(() => {
    uiStore.showMessage('success', 'Base URL copied');
  }).catch(() => {
    uiStore.showMessage('error', 'Copy failed');
  });
}

function methodClass(method: string) {
  switch ((method || '').toUpperCase()) {
    case 'GET': return 'text-green-600';
    case 'POST': return 'text-blue-600';
    case 'PUT': return 'text-yellow-600';
    case 'DELETE': return 'text-red-600';
    case 'PATCH': return 'text-purple-600';
    default: return 'text-gray-600';
  }
}
</script>