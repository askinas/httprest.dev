import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

interface Message {
  type: 'success' | 'error' | 'info';
  text: string;
}

export const useUIStore = defineStore('ui', () => {
  // Online/message state
  const isOnline = ref(localStorage.getItem('isOnline') === 'true' || false);
  const message = ref<Message | null>(null);

  watch(isOnline, (newVal) => {
    localStorage.setItem('isOnline', newVal.toString());
  });

  const toggleOnlineMode = () => {
    isOnline.value = !isOnline.value;
  };

  const showMessage = (type: 'success' | 'error' | 'info', text: string, duration = 3000) => {
    message.value = { type, text };
    if (duration > 0) {
      setTimeout(() => {
        message.value = null;
      }, duration);
    }
  };

  // Global navigation (left rail)
  const activeNav = ref<'collections' | 'history' | 'environments' | 'mockserver'>('collections');

  // Mock Server main-panel state
  const mockView = ref<'detail' | 'create'>('detail');
  const createMockMode = ref<'fromCollection' | 'newCollection'>('fromCollection');
  const selectedMockId = ref<string | null>(null);

  // Actions: navigation
  const setActiveNav = (nav: 'collections' | 'history' | 'environments' | 'mockserver') => {
    activeNav.value = nav;
  };

  // Actions: Mock Server (main panel)
  const openCreateMock = (mode: 'fromCollection' | 'newCollection' = 'fromCollection') => {
    createMockMode.value = mode;
    mockView.value = 'create';
    activeNav.value = 'mockserver';
  };

  const openMockDetailPage = (mockId: string) => {
    selectedMockId.value = mockId;
    mockView.value = 'detail';
    activeNav.value = 'mockserver';
  };

  // Deprecated shims (previous modal/drawer API). Kept for type-compatibility.
  const openCreateMockFromCollectionModal = () => openCreateMock('fromCollection');
  const closeCreateMockFromCollectionModal = () => { /* no modal now */ };
  const openCreateMockWithNewCollectionModal = () => openCreateMock('newCollection');
  const closeCreateMockWithNewCollectionModal = () => { /* no modal now */ };
  const openMockDetailDrawer = (mockId: string) => openMockDetailPage(mockId);
  const closeMockDetailDrawer = () => { selectedMockId.value = null; };

  // Setter for selected mock id
  const setSelectedMockId = (mockId: string | null) => {
    selectedMockId.value = mockId;
  };

  return {
    // base
    isOnline,
    toggleOnlineMode,
    message,
    showMessage,

    // navigation
    activeNav,
    setActiveNav,

    // mock server main-panel state/actions
    mockView,
    createMockMode,
    selectedMockId,
    openCreateMock,
    openMockDetailPage,

    // deprecated shims
    openCreateMockFromCollectionModal,
    closeCreateMockFromCollectionModal,
    openCreateMockWithNewCollectionModal,
    closeCreateMockWithNewCollectionModal,
    openMockDetailDrawer,
    closeMockDetailDrawer,

    // misc
    setSelectedMockId,
  };
});