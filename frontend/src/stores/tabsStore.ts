import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { type Request, type Tab } from '@/types'

// Create initial tab
const createNewTab = (request?: Request): Tab => ({
  id: Date.now().toString(),
  name: request?.name || 'Untitled Request',
  method: request?.method || 'GET',
  url: request?.url || '',
  headers: [
    { key: 'Content-Type', value: 'application/json', enabled: true },
    { key: 'Authorization', value: '', enabled: false },
  ],
  params: [
    { key: 'limit', value: '10', enabled: true },
    { key: 'offset', value: '0', enabled: false },
  ],
  body: `{
  "key": "value"
}`,
  authType: 'No Auth',
  authConfig: {},
  preScript: '',
  postScript: '',
  response: null,
  isLoading: false,
  isDirty: false,
});

export const useTabsStore = defineStore('tabs', () => {
  const tabs = ref<Tab[]>([createNewTab()]);
  const activeTabId = ref<string>(tabs.value[0]?.id);

  const activeTab = computed(() => tabs.value.find(tab => tab.id === activeTabId.value) || tabs.value[0]);

  const addTab = (request?: Request) => {
    const newTab = createNewTab(request);
    tabs.value.push(newTab);
    activeTabId.value = newTab.id;
  };

  const closeTab = (tabId: string) => {
    if (tabs.value.length === 1) return; // Don't close the last tab

    const tabIndex = tabs.value.findIndex(tab => tab.id === tabId);
    tabs.value.splice(tabIndex, 1);

    // If closing active tab, switch to adjacent tab
    if (tabId === activeTabId.value) {
      const newActiveIndex = tabIndex > 0 ? tabIndex - 1 : 0;
      activeTabId.value = tabs.value[newActiveIndex].id;
    }
  };

  const setActiveTab = (tabId: string) => {
    activeTabId.value = tabId;
  };

  const updateTabState = (updates: Partial<Tab>) => {
    tabs.value = tabs.value.map(tab =>
      tab.id === activeTabId.value
        ? { ...tab, ...updates, isDirty: true }
        : tab
    );
  };

  return {
    tabs,
    activeTabId,
    activeTab,
    addTab,
    closeTab,
    setActiveTab,
    updateTabState,
  };
});
