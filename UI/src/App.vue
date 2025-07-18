<template>
  <div class="h-screen bg-gray-100 dark:bg-gray-900 flex">
    <Sidebar
      :collections="collections"
      :history="history"
      @select-request="handleSelectRequest"
      @create-collection="handleCreateCollection"
      @update-collection="handleUpdateCollection"
    />

    <div class="flex-1 flex flex-col">
      <Navbar
        :environments="environments"
        :active-environment="activeEnvironment"
        :user="user"
        @environment-select="(env) => activeEnvironment = env"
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
          :auth-type="activeTab.authType"
          :auth-config="activeTab.authConfig"
          :pre-script="activeTab.preScript"
          :post-script="activeTab.postScript"
          @method-change="(method) => updateActiveTab({ method })"
          @url-change="(url) => updateActiveTab({ url })"
          @headers-change="(headers) => updateActiveTab({ headers })"
          @params-change="(params) => updateActiveTab({ params })"
          @body-change="(body) => updateActiveTab({ body })"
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
import { ref, computed } from 'vue';
import Sidebar from './components/Sidebar.vue';
import Navbar from './components/Navbar.vue';
import TabBar from './components/TabBar.vue';
import RequestPanel from './components/RequestPanel.vue';
import ResponsePanel from './components/ResponsePanel.vue';
import { Tab, Collection, Request, Header, Param, ResponseData, Environment, User } from './types';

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
  body: '{\n  "key": "value"\n}',
  authType: 'No Auth',
  authConfig: {},
  preScript: '',
  postScript: '',
  response: null,
  isLoading: false,
  isDirty: false,
});

const tabs = ref<Tab[]>([createNewTab()]);
const activeTabId = ref<string>(tabs.value[0]?.id);

// Environment and user state
const environments = ref<Environment[]>([
  {
    id: '1',
    name: 'Development',
    variables: {
      'base_url': 'https://api-dev.example.com',
      'api_key': 'dev_key_123',
      'timeout': '5000'
    }
  },
  {
    id: '2',
    name: 'Production',
    variables: {
      'base_url': 'https://api.example.com',
      'api_key': 'prod_key_456',
      'timeout': '10000'
    }
  }
]);

const activeEnvironment = ref<Environment | null>(environments.value[0]);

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

const history = ref<Request[]>([
  { id: '1', name: 'Get Users', method: 'GET', url: 'https://jsonplaceholder.typicode.com/users' },
  { id: '2', name: 'Get Posts', method: 'GET', url: 'https://jsonplaceholder.typicode.com/posts' },
  { id: '3', name: 'Create Post', method: 'POST', url: 'https://jsonplaceholder.typicode.com/posts' },
]);

const activeTab = computed(() => tabs.value.find(tab => tab.id === activeTabId.value) || tabs.value[0]);

const updateActiveTab = (updates: Partial<Tab>) => {
  tabs.value = tabs.value.map(tab => 
    tab.id === activeTabId.value 
      ? { ...tab, ...updates, isDirty: true }
      : tab
  );
};

const handleSendRequest = async () => {
  if (!activeTab.value.url.trim()) return;

  updateActiveTab({ isLoading: true });
  const startTime = Date.now();

  try {
    const requestHeaders: Record<string, string> = {};
    activeTab.value.headers.forEach(header => {
      if (header.enabled && header.key && header.value) {
        requestHeaders[header.key] = header.value;
      }
    });

    const requestOptions: RequestInit = {
      method: activeTab.value.method,
      headers: requestHeaders,
    };

    if (activeTab.value.method !== 'GET' && activeTab.value.method !== 'HEAD' && activeTab.value.body.trim()) {
      requestOptions.body = activeTab.value.body;
    }

    const response = await fetch(activeTab.value.url, requestOptions);
    const responseData = await response.json();
    const endTime = Date.now();

    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    const responseResult: ResponseData = {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      data: responseData,
      time: endTime - startTime,
      size: JSON.stringify(responseData).length,
    };

    updateActiveTab({ 
      response: responseResult,
      isLoading: false 
    });
  } catch (error) {
    const endTime = Date.now();
    const errorResponse: ResponseData = {
      status: 0,
      statusText: 'Network Error',
      headers: {},
      data: { error: 'Failed to fetch: ' + (error as Error).message },
      time: endTime - startTime,
      size: 0,
    };

    updateActiveTab({ 
      response: errorResponse,
      isLoading: false 
    });
  }
};

const handleSelectRequest = (request: Request) => {
  const newTab = createNewTab(request);
  tabs.value = [...tabs.value, newTab];
  activeTabId.value = newTab.id;
};

const handleAuthChange = (type: string, config: Record<string, string>) => {
  updateActiveTab({ authType: type, authConfig: config });
};

const handleCreateCollection = () => {
  console.log('Create new collection');
};

const handleNewTab = () => {
  const newTab = createNewTab();
  tabs.value = [...tabs.value, newTab];
  activeTabId.value = newTab.id;
};

const handleTabClose = (tabId: string) => {
  if (tabs.value.length === 1) return; // Don't close the last tab

  const tabIndex = tabs.value.findIndex(tab => tab.id === tabId);
  const newTabs = tabs.value.filter(tab => tab.id !== tabId);
  
  tabs.value = newTabs;
  
  // If closing active tab, switch to adjacent tab
  if (tabId === activeTabId.value) {
    const newActiveIndex = tabIndex > 0 ? tabIndex - 1 : 0;
    activeTabId.value = newTabs[newActiveIndex].id;
  }
};

const handleSave = () => {
  updateActiveTab({ isDirty: false });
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
  const newEnv: Environment = {
    id: Date.now().toString(),
    name,
    variables
  };
  environments.value = [...environments.value, newEnv];
};

const handleEnvironmentUpdate = (id: string, name: string, variables: Record<string, string>) => {
  environments.value = environments.value.map(env =>
    env.id === id ? { ...env, name, variables } : env
  );
};

const handleEnvironmentDelete = (id: string) => {
  environments.value = environments.value.filter(env => env.id !== id);
  if (activeEnvironment.value?.id === id) {
    activeEnvironment.value = null;
  }
};
</script>