import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { Tab, Request } from '../types';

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
  body: [],
  bodyType: 'form-data',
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

  const updateActiveTab = (updates: Partial<Tab>) => {
    tabs.value = tabs.value.map(tab =>
      tab.id === activeTabId.value
        ? { ...tab, ...updates, isDirty: true }
        : tab
    );
  };

  const handleNewTab = () => {
    const newTab = createNewTab();
    tabs.value = [...tabs.value, newTab];
    activeTabId.value = newTab.id;
  };

  const handleTabClose = (tabId: string) => {
    if (tabs.value.length === 1) return;

    const tabIndex = tabs.value.findIndex(tab => tab.id === tabId);
    const newTabs = tabs.value.filter(tab => tab.id !== tabId);

    tabs.value = newTabs;

    if (tabId === activeTabId.value) {
      const newActiveIndex = tabIndex > 0 ? tabIndex - 1 : 0;
      activeTabId.value = newTabs[newActiveIndex].id;
    }
  };

  const handleSelectRequest = (request: Request) => {
    const newTab = createNewTab(request);
    tabs.value = [...tabs.value, newTab];
    activeTabId.value = newTab.id;
  };

  return {
    tabs,
    activeTabId,
    activeTab,
    updateActiveTab,
    handleNewTab,
    handleTabClose,
    handleSelectRequest,
  };
});