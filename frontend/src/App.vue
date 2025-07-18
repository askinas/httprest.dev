<template>
  <div class="h-screen bg-gray-100 dark:bg-gray-900 flex">
    <Sidebar
      :collections="collections"
      :history="history"
      @select-request="handleSelectRequest"
      @select-history="handleSelectHistory"
      @create-collection="handleCreateCollection"
      @update-collection="handleUpdateCollection"
    />

    <div class="flex-1 flex flex-col">
      <Navbar
        :environments="environments"
        :active-environment="activeEnvironment"
        :user="user"
        @environment-select="(env) => environmentStore.selectEnvironment(env ? env.id : null)"
        @environment-create="handleEnvironmentCreate"
        @environment-update="handleEnvironmentUpdate"
        @environment-delete="handleEnvironmentDelete"
      />

      <TabBar
        :tabs="tabs"
        :active-tab-id="activeTabId"
        @tab-select="(id) => activeTabId = id"
        @tab-close="handleTabClose"
        @new-tab="handleNewTab"
      />

      <div class="flex-1 flex flex-col min-h-0">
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
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed, ref } from 'vue';
import { useEnvironmentStore } from './stores/environment';
import { useHistoryStore } from './stores/history';
import { useTabsStore } from './stores/tabs';
import { storeToRefs } from 'pinia';
import { apiClient } from './services/api';
import Sidebar from './components/Sidebar.vue';
import Navbar from './components/Navbar.vue';
import TabBar from './components/TabBar.vue';
import RequestPanel from './components/RequestPanel.vue';
import ResponsePanel from './components/ResponsePanel.vue';
import { Tab, Collection, Request, ResponseData, User, History } from './types';

    const environmentStore = useEnvironmentStore();
    const { environments, activeEnvironment } = storeToRefs(environmentStore);
    const historyStore = useHistoryStore();
    const { history } = storeToRefs(historyStore);
    const tabsStore = useTabsStore();
    const { tabs, activeTabId, activeTab } = storeToRefs(tabsStore);

    onMounted(async () => {
      await environmentStore.fetchEnvironments();
      await historyStore.fetchHistory();
    });

const user = ref<User>({
  id: '1',
  name: 'John Doe',
  email: 'john.doe@example.com'
});

// Sample data
const collections = ref<Collection[]>([
  {
    id: '1',
    name: 'My API Collection',
    folders: [
      { id: 'f1', name: 'Authentication', parentId: undefined, isExpanded: true },
      { id: 'f2', name: 'User Management', parentId: undefined, isExpanded: false },
      { id: 'f3', name: 'Admin', parentId: 'f2', isExpanded: false },
    ],
    requests: [
      { id: '1', name: 'Get Users', method: 'GET', url: 'https://jsonplaceholder.typicode.com/users', parentId: 'f2' },
      { id: '2', name: 'Create User', method: 'POST', url: 'https://jsonplaceholder.typicode.com/users', parentId: 'f2' },
      { id: '3', name: 'Update User', method: 'PUT', url: 'https://jsonplaceholder.typicode.com/users/1', parentId: 'f3' },
      { id: '6', name: 'Get Profile', method: 'GET', url: 'https://jsonplaceholder.typicode.com/users/me' },
    ],
  },
  {
    id: '2',
    name: 'Auth API',
    folders: [],
    requests: [
      { id: '4', name: 'Login', method: 'POST', url: 'https://api.example.com/auth/login', parentId: undefined },
      { id: '5', name: 'Logout', method: 'POST', url: 'https://api.example.com/auth/logout', parentId: undefined },
    ],
  },
]);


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
  tabsStore.handleSelectRequest(request);
};

const handleSelectHistory = (history: History) => {
  tabsStore.handleSelectRequest(history);
};

const handleAuthChange = (type: string, config: Record<string, string>) => {
  tabsStore.updateActiveTab({ authType: type, authConfig: config });
};

const handleCreateCollection = () => {
  console.log('Create new collection');
};

const handleNewTab = () => {
  tabsStore.handleNewTab();
};

const handleTabClose = (tabId: string) => {
  tabsStore.handleTabClose(tabId);
};

const handleSave = () => {
  tabsStore.updateActiveTab({ isDirty: false });
  console.log('Save request');
};

const handleSaveAs = () => {
  console.log('Save as new request');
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
</script>