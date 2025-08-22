import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { Tab, Request } from '../types';

const TABS_KEY = 'httprest.tabs';

function loadTabsFromStorage(): { tabs: Tab[]; activeTabId: string | null } | null {
  try {
    const raw = localStorage.getItem(TABS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const t = Array.isArray(parsed.tabs) ? parsed.tabs : [];
    const id = typeof parsed.activeTabId === 'string' ? parsed.activeTabId : null;
    return { tabs: t, activeTabId: id };
  } catch {
    return null;
  }
}

function saveTabsToStorage(tabs: Tab[], activeId: string | null) {
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify({ tabs, activeTabId: activeId }));
  } catch {
    // ignore storage errors
  }
}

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
  body: (request as any)?.body ?? [],
  bodyType: (request as any)?.bodyType ?? 'form-data',
  authType: (request as any)?.authType ?? 'No Auth',
  authConfig: (request as any)?.authConfig ?? {},
  preScript: (request as any)?.preScript ?? '',
  postScript: (request as any)?.postScript ?? '',
  response: null,
  isLoading: false,
  isDirty: false,
});

export const useTabsStore = defineStore('tabs', () => {
  // State
  const initial = loadTabsFromStorage();
  const tabs = ref<Tab[]>(initial?.tabs && initial.tabs.length > 0 ? initial.tabs : [createNewTab()]);
  const activeTabId = ref<string>(initial?.activeTabId || tabs.value[0]?.id);

  // Derived
  const activeTab = computed(() => tabs.value.find(tab => tab.id === activeTabId.value) || tabs.value[0]);

  // Determine if a tab is a mock tab
  const isMockTab = (t: Tab | undefined) =>
    !!t && ((t as any).mockId != null || String((t as any).method || '') === 'MOCK');

  // Track last non-mock (request) tab so it can be restored when leaving Mock view
  const lastRequestTabId = ref<string | null>(
    activeTab.value && !isMockTab(activeTab.value) ? activeTab.value.id : null
  );

  // Mutations
  const updateActiveTab = (updates: Partial<Tab>) => {
    // Filter out undefined values to prevent prop validation errors
    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    ) as Partial<Tab>;

    if (Object.keys(filteredUpdates).length === 0) return;

    tabs.value = tabs.value.map(tab =>
      tab.id === activeTabId.value ? { ...tab, ...filteredUpdates, isDirty: true } : tab
    );
  };

  const setActiveTab = (id: string) => {
    activeTabId.value = id;
    const found = tabs.value.find(t => t.id === id);
    if (found && !isMockTab(found)) {
      lastRequestTabId.value = id;
    }
  };

  const handleNewTab = (collectionId?: string, parentId?: string) => {
    const newTab = createNewTab(undefined, collectionId, parentId);
    tabs.value = [...tabs.value, newTab];
    setActiveTab(newTab.id);
  };

  const handleTabClose = (tabId: string) => {
    if (tabs.value.length === 1) return;

    const tabIndex = tabs.value.findIndex(tab => tab.id === tabId);
    const newTabs = tabs.value.filter(tab => tab.id !== tabId);

    tabs.value = newTabs;

    if (tabId === activeTabId.value) {
      const newActiveIndex = tabIndex > 0 ? tabIndex - 1 : 0;
      activeTabId.value = newTabs[newActiveIndex].id;
      const newActive = newTabs[newActiveIndex];
      if (!isMockTab(newActive)) {
        lastRequestTabId.value = newActive.id;
      }
    }
  };

  const handleSelectRequest = (request: Request, collectionId?: string) => {
    const newTab = createNewTab(request, collectionId);
    tabs.value = [...tabs.value, newTab];
    setActiveTab(newTab.id);
  };

  const openMockTab = (mock: { id: string; name: string; baseUrl: string }) => {
    const existing = tabs.value.find(t => (t as any).mockId === mock.id);
    if (existing) {
      setActiveTab(existing.id);
      return;
    }
    const id = `mock-${mock.id}`;
    const newTab: Tab = {
      id,
      mockId: mock.id as any,
      collectionId: undefined,
      parentId: undefined,
      requestId: undefined,
      name: mock.name || 'Mock Server',
      method: 'MOCK',
      url: mock.baseUrl || '',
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
    };
    tabs.value = [...tabs.value, newTab];
    setActiveTab(newTab.id);
  };

  const updateTabName = (requestId: string, newName: string) => {
    tabs.value = tabs.value.map(tab =>
      tab.requestId === requestId ? { ...tab, name: newName } : tab
    );
  };

  const restoreLastRequestTab = () => {
    if (lastRequestTabId.value) {
      setActiveTab(lastRequestTabId.value);
    } else {
      const firstReq = tabs.value.find(t => !isMockTab(t));
      if (firstReq) setActiveTab(firstReq.id);
    }
  };

  // Persistence
  watch([tabs, activeTabId], () => saveTabsToStorage(tabs.value, activeTabId.value), { deep: true });

  return {
    // state
    tabs,
    activeTabId,
    activeTab,
    // actions
    updateActiveTab,
    handleNewTab,
    handleTabClose,
    handleSelectRequest,
    updateTabName,
    // new APIs
    setActiveTab,
    openMockTab,
    restoreLastRequestTab,
  };
});