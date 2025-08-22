<template>
  <div class="w-full h-full flex flex-col min-h-0">
    <div class="flex-1 min-h-0">
      <div v-if="mockView === 'create'" class="h-full">
        <MockCreate />
      </div>

      <div v-else class="h-full">
        <template v-if="hasMocks">
          <MockDetailPage />
        </template>
        <template v-else>
          <div class="h-full flex items-center justify-center">
            <div class="text-center">
              <h3 class="text-base font-semibold text-gray-800 dark:text-gray-100 mb-2">No mock servers yet</h3>
              <p class="text-xs text-gray-600 dark:text-gray-300 mb-4">Create your first mock server to get started</p>
              <button
                type="button"
                class="px-3 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700"
                @click="uiStore.openCreateMock()"
              >
                Create mock server
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, watch, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useUIStore } from '../../stores/ui';
import { useMockStore } from '../../stores/mock';
import MockCreate from './MockCreate.vue';
import MockDetailPage from './MockDetailPage.vue';

const uiStore = useUIStore();
const mockStore = useMockStore();

const { mockView, selectedMockId } = storeToRefs(uiStore);
const hasMocks = computed(() => mockStore.mocks.length > 0);
const firstMockId = computed(() => (mockStore.mocks[0]?.id as string | undefined));

function ensureDefaultSelection() {
  if (mockView.value === 'create') return;
  if (hasMocks.value) {
    if (!selectedMockId.value && firstMockId.value) {
      uiStore.openMockDetailPage(firstMockId.value);
    }
  } else {
    // no mocks: stay on detail view with empty state; user can click "Create mock server"
  }
}

onMounted(() => {
  ensureDefaultSelection();
});

watch(
  () => mockStore.mocks.length,
  () => {
    ensureDefaultSelection();
  }
);

watch(
  () => mockView.value,
  () => {
    ensureDefaultSelection();
  }
);
</script>