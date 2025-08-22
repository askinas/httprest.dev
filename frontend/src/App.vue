<template>
  <div class="h-screen bg-gray-100 dark:bg-gray-900 flex">
    <Sidebar
      :collections="collections"
      :history="history"
      @select-request="handleSelectRequest"
      @select-history="handleSelectHistory"
      @create-collection="isCreateCollectionModalOpen = true"
            @update-collection="handleUpdateCollection"
            @rename-collection="openRenameCollectionModal"
            @delete-collection="openDeleteCollectionModal"
            @rename-folder="openRenameFolderModal"
            @rename-request="openRenameRequestModal"
            @delete-request="openDeleteRequestModal"
            @add-folder="openAddFolderModal"
          />
          <div class="flex-1 flex flex-col">
      <Navbar
        :environments="environments"
        :active-environment="activeEnvironment"
        :user="navbarUser"
        :is-authenticated="isAuthenticated"
        :checking="authStore.checking"
        @environment-select="(env) => environmentStore.selectEnvironment(env ? env.id : null)"
        @environment-create="handleEnvironmentCreate"
        @environment-update="handleEnvironmentUpdate"
        @environment-delete="handleEnvironmentDelete"
        @sign-in="showLoginModal = true"
        @sign-out="handleSignOut"
      />

      <TabBar
        :tabs="visibleTabs"
        :active-tab-id="activeTabIdForView"
        @tab-select="tabsStore.setActiveTab"
        @tab-close="handleTabClose"
        @new-tab="handleNewTab"
      />

      <div class="flex-1 flex flex-col min-h-0">
        <template v-if="uiActiveNav === 'mockserver'">
          <MockServerPanel />
        </template>
        <template v-else>
          <RequestPanel
            :method="activeTab.method"
            :url="activeTab.url"
            :headers="activeTab.headers"
            :params="activeTab.params"
            :body="activeTab.body"
            :body-type="activeTab.bodyType"
            :auth-type="activeTab.authType"
            :auth-config="activeTab.authConfig"
            :pre-script="activeTab.preScript"
            :post-script="activeTab.postScript"
            @method-change="(method) => updateActiveTab({ method })"
            @url-change="(url) => updateActiveTab({ url })"
            @headers-change="(headers) => updateActiveTab({ headers })"
            @params-change="(params) => updateActiveTab({ params })"
            @body-change="(body) => updateActiveTab({ body: body.data, bodyType: body.type })"
            @auth-change="handleAuthChange"
            @pre-script-change="(preScript) => updateActiveTab({ preScript })"
            @post-script-change="(postScript) => updateActiveTab({ postScript })"
            @send-request="handleSendRequest"
            @save="handleSave"
            @save-as="handleSaveAs"
            :is-loading="activeTab.isLoading"
          />
          <ResponsePanel
            :response="activeTab.response"
            :is-loading="activeTab.isLoading"
          />
        </template>
      </div>
    </div>
     <CreateCollectionModal
           v-if="isCreateCollectionModalOpen"
           @close="isCreateCollectionModalOpen = false"
           @create="handleCreateCollection"
         />
         <SaveRequestModal
           v-if="isSaveRequestModalOpen"
           :collections="collections"
           :default-name="activeTab.name"
           :default-collection-id="activeTab.collectionId"
           :default-folder-id="activeTab.parentId"
           @close="isSaveRequestModalOpen = false"
           @save="handleSaveRequest"
           @create-collection="isCreateCollectionModalOpen = true"
         />
         <RenameCollectionModal
               v-if="isRenameCollectionModalOpen && collectionToRename"
               :collection-name="collectionToRename.name"
               @close="isRenameCollectionModalOpen = false"
               @rename="handleRenameCollection"
             />
             <DeleteCollectionModal
                   v-if="isDeleteCollectionModalOpen && collectionToDelete"
                   :collection-name="collectionToDelete.name"
                   @close="isDeleteCollectionModalOpen = false"
                   @delete="handleDeleteCollection"
                 />
                 <DeleteRequestModal
                       v-if="isDeleteRequestModalOpen && requestToDelete"
                       :request-name="requestToDelete.requestName"
                       @close="isDeleteRequestModalOpen = false"
                       @delete="handleDeleteRequest"
                     />
                     <AddFolderModal
                       v-if="isAddFolderModalOpen"
                       @close="isAddFolderModalOpen = false"
                       @add="handleAddFolder"
                     />
                     <RenameFolderModal
                       v-if="isRenameFolderModalOpen && folderToRename"
                       :folder-name="folderToRename.name"
                       @close="isRenameFolderModalOpen = false"
                       @rename="handleRenameFolder"
                     />
                     <RenameRequestModal
                       v-if="isRenameRequestModalOpen && requestToRename"
                       :request-name="requestToRename.name"
                       @close="isRenameRequestModalOpen = false"
                       @rename="handleRenameRequest"
                     />

     <LoginModal v-if="showLoginModal" @close="showLoginModal = false" @logged-in="onLoggedIn" @open-signup="() => { showLoginModal = false; showSignupModal = true; }" />
     <SignUpModal
       v-if="showSignupModal"
       @close="showSignupModal = false"
       @registered="onRegistered"
       @open-login="() => { showSignupModal = false; showLoginModal = true; }"
     />
     
     
                   </div>
                 </template>

<script setup lang="ts">
import { onMounted, computed, ref, watch } from 'vue';
import { useEnvironmentStore } from './stores/environment';
import { useHistoryStore } from './stores/history';
import { useTabsStore } from './stores/tabs';
import { useCollectionStore } from './stores/collection';
import { useUIStore } from './stores/ui';
import { useWorkspaceStore } from './stores/workspace';
import { storeToRefs } from 'pinia';
import { apiClient } from './services/api';
import Sidebar from './components/Sidebar.vue';
import Navbar from './components/Navbar.vue';
import TabBar from './components/TabBar.vue';
import RequestPanel from './components/RequestPanel.vue';
import ResponsePanel from './components/ResponsePanel.vue';
import CreateCollectionModal from './components/modals/CreateCollectionModal.vue';
import SaveRequestModal from './components/modals/SaveRequestModal.vue';
import RenameCollectionModal from './components/modals/RenameCollectionModal.vue';
import DeleteCollectionModal from './components/modals/DeleteCollectionModal.vue';
import DeleteRequestModal from './components/modals/DeleteRequestModal.vue';
import AddFolderModal from './components/modals/AddFolderModal.vue';
import RenameFolderModal from './components/modals/RenameFolderModal.vue';
import RenameRequestModal from './components/modals/RenameRequestModal.vue';
import LoginModal from './components/modals/LoginModal.vue';
import SignUpModal from './components/modals/SignUpModal.vue';
import MockServerPanel from './components/mock/MockServerPanel.vue';

import { Tab, Collection, Folder, Request, ResponseData, User, History } from './types';
import { useAuthStore } from './stores/auth';
import { useMockStore } from './stores/mock';

    const environmentStore = useEnvironmentStore();
    const { environments, activeEnvironment } = storeToRefs(environmentStore);
    const historyStore = useHistoryStore();
    const { history } = storeToRefs(historyStore);
    const tabsStore = useTabsStore();
    const { tabs, activeTabId, activeTab } = storeToRefs(tabsStore);
    const collectionStore = useCollectionStore();
    const { collections } = storeToRefs(collectionStore);
    const uiStore = useUIStore();
    const uiActiveNav = computed(() => uiStore.activeNav);

    // Show only mock tabs in mockserver, and only request tabs elsewhere
    const isMockTab = (t: Tab) => (t as any)?.mockId != null || String((t as any)?.method || '') === 'MOCK';
    const visibleTabs = computed(() => uiActiveNav.value === 'mockserver'
      ? tabs.value.filter(isMockTab)
      : tabs.value.filter(t => !isMockTab(t))
    );
    const activeTabIdForView = computed(() => {
      const ids = visibleTabs.value.map(t => t.id);
      return ids.includes(activeTabId.value) ? activeTabId.value : (ids[0] || activeTabId.value);
    });
    const authStore = useAuthStore();
    const workspaceStore = useWorkspaceStore();
    const mockStore = useMockStore();
    
    const showLoginModal = ref(false);
    const showSignupModal = ref(false);
    
    onMounted(async () => {
      await workspaceStore.ensureDefaultWorkspace();
      await environmentStore.fetchEnvironments();
      await historyStore.fetchHistory();
      await collectionStore.fetchCollections();
      await authStore.checkAuth();

      // Rehydrate mock store from local persistence now that workspaceId is known
      mockStore.rehydrate();

      // Only seed demo data if, after rehydrate, nothing exists in local store
      if (mockStore.mocks.length === 0) {
        mockStore.seedDemoData();
      }
    });
    
    const isAuthenticated = computed(() => authStore.isAuthenticated);

    // When switching away from Mock Server view, restore the last request tab
    watch(uiActiveNav, (nav) => {
      if (nav !== 'mockserver') {
        tabsStore.restoreLastRequestTab?.();
      }
    });

    const navbarUser = computed<User>(() => {
      if (authStore.user) {
        return authStore.user;
      }
      // default guest-like user (no avatar)
      return { id: '', name: 'Guest', email: '' };
    });
    
    const isCreateCollectionModalOpen = ref(false);
    const isSaveRequestModalOpen = ref(false);
    const isRenameCollectionModalOpen = ref(false);
    const isDeleteCollectionModalOpen = ref(false);
    const isDeleteRequestModalOpen = ref(false);
    const isAddFolderModalOpen = ref(false);
    const isRenameFolderModalOpen = ref(false);
    const isRenameRequestModalOpen = ref(false);
    const collectionToRename = ref<Collection | null>(null);
    const folderToRename = ref<Folder | null>(null);
    const requestToRename = ref<Request | null>(null);
    const collectionToDelete = ref<Collection | null>(null);
    const requestToDelete = ref<{ collectionId: string, requestId: string, requestName: string } | null>(null);
    const collectionToAddTo = ref<string | null>(null);
    
    const updateActiveTab = (updates: Partial<Tab>) => {
  tabsStore.updateActiveTab(updates);
};

const handleSendRequest = async () => {
  if (!activeTab.value.url.trim()) return;

  updateActiveTab({ isLoading: true });

  try {
    const rawResponse = await apiClient.sendRequest(activeTab.value);
    
    // Parse the body if content-type is JSON
    let parsedBody = rawResponse.body;
    if (
      rawResponse.headers['content-type'] &&
      rawResponse.headers['content-type'].includes('application/json')
    ) {
      try {
        parsedBody = JSON.parse(rawResponse.body);
      } catch {
        parsedBody = rawResponse.body; // fallback to raw string
      }
    }

    // Pass to ResponsePanel
    const response = {
      status: rawResponse.status,
      statusText: rawResponse.statusText ?? '',
      headers: rawResponse.headers,
      data: parsedBody,
      time: rawResponse.time,
      size: rawResponse.size,
    };

    updateActiveTab({
      response,
      isLoading: false,
    });
    
    await historyStore.addHistory({
      ...activeTab.value,
      response,
    });
  } catch (error) {
    const errorResponse: ResponseData = {
      status: 0,
      statusText: 'Error',
      headers: {},
      data: { error: (error as Error).message },
      time: 0,
      size: 0,
    };
    
    updateActiveTab({
      response: errorResponse,
      isLoading: false,
    });
  }
};

const handleSelectRequest = (request: Request) => {
  tabsStore.handleSelectRequest(request, request.collectionId);
};

const handleSelectHistory = (history: History) => {
  tabsStore.handleSelectRequest(history);
};

const handleAuthChange = (type: string, config: Record<string, string>) => {
  tabsStore.updateActiveTab({ authType: type, authConfig: config });
};

const handleCreateCollection = async (name: string) => {
  await collectionStore.createCollection(name);
  isCreateCollectionModalOpen.value = false;
};

const handleNewTab = () => {
  tabsStore.handleNewTab();
};

const handleTabClose = (tabId: string) => {
  tabsStore.handleTabClose(tabId);
};

const handleSave = async () => {
  const tab = activeTab.value;
  if (tab.requestId && tab.collectionId) {
    const request_data = JSON.parse(JSON.stringify(tab));
    delete request_data.isDirty;
    
    await collectionStore.updateRequestInCollection(tab.collectionId, tab.requestId, request_data);
    tabsStore.updateActiveTab({ isDirty: false });
  } else {
    handleSaveAs();
  }
};

const handleSaveAs = () => {
  isSaveRequestModalOpen.value = true;
};

const handleSaveRequest = async (data: { name: string, collectionId: string, folderId?: string }) => {
  const { name, collectionId, folderId } = data;
  const request_data = JSON.parse(JSON.stringify(activeTab.value));
  delete request_data.response;
  delete request_data.isLoading;
  delete request_data.isDirty;

  if (activeTab.value.requestId && activeTab.value.collectionId) {
    // Update existing request
    await collectionStore.updateRequestInCollection(activeTab.value.collectionId, activeTab.value.requestId, {
      ...request_data,
      name,
      parentId: folderId,
    });
  } else {
    // Add new request
    const newRequest = await collectionStore.addRequestToCollection(collectionId, {
      ...request_data,
      name,
      parentId: folderId,
    });
    tabsStore.updateActiveTab({ requestId: newRequest.id, collectionId: collectionId, name: newRequest.name, isDirty: false });
  }
  isSaveRequestModalOpen.value = false;
  tabsStore.updateActiveTab({ isDirty: false });
};

const handleUpdateCollection = (updatedCollection: Collection) => {
  collections.value = collections.value.map(c =>
    c.id === updatedCollection.id ? updatedCollection : c
  );
};

const handleEnvironmentCreate = (name: string, variables: Record<string, string>) => {
  environmentStore.addEnvironment({ name, variables });
};

const handleEnvironmentUpdate = (id: string, name: string, variables: Record<string, string>) => {
  environmentStore.editEnvironment(id, { name, variables });
};

const handleEnvironmentDelete = (id: string) => {
  environmentStore.removeEnvironment(id);
};

const openRenameCollectionModal = (collection: Collection) => {
  collectionToRename.value = collection;
  isRenameCollectionModalOpen.value = true;
};

const handleRenameCollection = async (newName: string) => {
  if (collectionToRename.value) {
    await collectionStore.renameCollection(collectionToRename.value.id, newName);
    isRenameCollectionModalOpen.value = false;
    collectionToRename.value = null;
  }
};

const openRenameFolderModal = (folder: Folder) => {
  folderToRename.value = folder;
  isRenameFolderModalOpen.value = true;
};

const handleRenameFolder = async (newName: string) => {
  if (folderToRename.value) {
    await collectionStore.renameFolder(folderToRename.value.collectionId, folderToRename.value.id, newName);
    isRenameFolderModalOpen.value = false;
    folderToRename.value = null;
  }
};

const openRenameRequestModal = (request: Request) => {
  requestToRename.value = request;
  isRenameRequestModalOpen.value = true;
};

const handleRenameRequest = async (newName: string) => {
  if (requestToRename.value) {
    await collectionStore.renameRequest(requestToRename.value.collectionId, requestToRename.value.id, { name: newName });
    tabsStore.updateTabName(requestToRename.value.id, newName);
    isRenameRequestModalOpen.value = false;
    requestToRename.value = null;
  }
};

const openDeleteCollectionModal = (collection: Collection) => {
  collectionToDelete.value = collection;
  isDeleteCollectionModalOpen.value = true;
};

const handleDeleteCollection = async () => {
  if (collectionToDelete.value) {
    await collectionStore.deleteCollection(collectionToDelete.value.id);
    isDeleteCollectionModalOpen.value = false;
    collectionToDelete.value = null;
  }
};

const openDeleteRequestModal = (data: { collectionId: string, requestId: string, requestName: string }) => {
  requestToDelete.value = data;
  isDeleteRequestModalOpen.value = true;
};

const handleDeleteRequest = async () => {
  if (requestToDelete.value) {
    await collectionStore.deleteRequestFromCollection(requestToDelete.value.collectionId, requestToDelete.value.requestId);
    isDeleteRequestModalOpen.value = false;
    requestToDelete.value = null;
  }
};

const openAddFolderModal = (collectionId: string) => {
  collectionToAddTo.value = collectionId;
  isAddFolderModalOpen.value = true;
};

const handleAddFolder = async (name: string) => {
  if (collectionToAddTo.value) {
    await collectionStore.addFolderToCollection(collectionToAddTo.value, { name });
    isAddFolderModalOpen.value = false;
    collectionToAddTo.value = null;
  }
};

const onLoggedIn = () => {
  // nothing else required; navbar will update via store
};

const onRegistered = () => {
  // nothing else required; navbar will update via store
};

const handleSignOut = async () => {
  await authStore.logout();
};
</script>