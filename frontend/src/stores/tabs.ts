import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { Tab, Request } from '../types';

const createNewTab = (request?: Request, collectionId?: string, parentId?: string): Tab => ({
  id: Date.now().toString(),
  collectionId: collectionId,
  parentId: parentId,
  requestId: request?.id,
  name: request?.name || 'Untitled Request',
  method: request?.method || 'GET',
  url: request?.url || '',
  headers: request?.headers || [
    { key: 'Content-Type', value: 'application/json', enabled: true },
    { key: 'Authorization', value: '', enabled: false },
  ],
  params: request?.params || [
    { key: 'limit', value: '10', enabled: true },
    { key: 'offset', value: '0', enabled: false },
  ],
  body: request?.body || [],
  bodyType: request?.bodyType || 'form-data',
  authType: request?.authType || 'No Auth',
  authConfig: request?.authConfig || {},
  preScript: request?.preScript || '',
  postScript: request?.postScript || '',
  response: null,
  isLoading: false,
  isDirty: false,
});

export const useTabsStore = defineStore('tabs', () => {
  const tabs = ref<Tab[]>([createNewTab()]);
  const activeTabId = ref<string>(tabs.value[0]?.id);

  const activeTab = computed(() => tabs.value.find(tab => tab.id === activeTabId.value) || tabs.value[0]);

  const updateActiveTab = (updates: Partial<Tab>) => {
    // Filter out undefined values to prevent prop validation errors
    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    ) as Partial<Tab>;
    
    if (Object.keys(filteredUpdates).length === 0) {
      return;
    }
    
    tabs.value = tabs.value.map(tab =>
      tab.id === activeTabId.value
        ? { ...tab, ...filteredUpdates, isDirty: true }
        : tab
    );
  };

  const handleNewTab = (collectionId?: string, parentId?: string) => {
    const newTab = createNewTab(undefined, collectionId, parentId);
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

  const handleSelectRequest = (request: Request, collectionId?: string) => {
    const newTab = createNewTab(request, collectionId);
    tabs.value = [...tabs.value, newTab];
    activeTabId.value = newTab.id;
  };

  const updateTabName = (requestId: string, newName: string) => {
    tabs.value = tabs.value.map(tab =>
      tab.requestId === requestId ? { ...tab, name: newName } : tab
    );
  };

  return {
    tabs,
    activeTabId,
    activeTab,
    updateActiveTab,
    handleNewTab,
    handleTabClose,
    handleSelectRequest,
    updateTabName,
  };
});