<template>
  <div class="h-screen bg-gray-100 dark:bg-gray-900 flex">
    <Sidebar
      :collections="dataStore.collections"
      :history="dataStore.history"
      @select-request="tabsStore.addTab"
      @create-collection="dataStore.createCollection"
      @update-collection="dataStore.updateCollection"
    />

    <div class="flex-1 flex flex-col">
      <Navbar
        :environments="dataStore.environments"
        :active-environment="dataStore.activeEnvironment"
        :user="{ id: '1', name: 'John Doe', email: 'john.doe@example.com' }"
        @environment-select="dataStore.setActiveEnvironment"
        @environment-create="dataStore.createEnvironment"
        @environment-update="dataStore.updateEnvironment"
        @environment-delete="dataStore.deleteEnvironment"
      />

      <TabBar
        :tabs="tabsStore.tabs"
        :active-tab-id="tabsStore.activeTabId"
        @tab-select="tabsStore.setActiveTab"
        @tab-close="tabsStore.closeTab"
        @new-tab="tabsStore.addTab"
      />

      <div class="flex-1 flex flex-col min-h-0">
        <RequestPanel
          :method="tabsStore.activeTab.method"
          :url="tabsStore.activeTab.url"
          :headers="tabsStore.activeTab.headers"
          :params="tabsStore.activeTab.params"
          :body="tabsStore.activeTab.body"
          :auth-type="tabsStore.activeTab.authType"
          :auth-config="tabsStore.activeTab.authConfig"
          :pre-script="tabsStore.activeTab.preScript"
          :post-script="tabsStore.activeTab.postScript"
          @method-change="(method) => tabsStore.updateTabState({ method })"
          @url-change="(url) => tabsStore.updateTabState({ url })"
          @headers-change="(headers) => tabsStore.updateTabState({ headers })"
          @params-change="(params) => tabsStore.updateTabState({ params })"
          @body-change="(body) => tabsStore.updateTabState({ body })"
          @auth-change="(authType, authConfig) => tabsStore.updateTabState({ authType, authConfig })"
          @pre-script-change="(preScript) => tabsStore.updateTabState({ preScript })"
          @post-script-change="(postScript) => tabsStore.updateTabState({ postScript })"
          @send-request="requestStore.sendRequest"
          @save="() => {} /* Implement save logic */"
          @save-as="() => {} /* Implement save as logic */"
          :is-loading="requestStore.execution.isLoading"
        />

        <ResponsePanel
          :response="requestStore.execution.response"
          :is-loading="requestStore.execution.isLoading"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">import { useDataStore } from '@/stores/dataStore';
import { useRequestStore } from '@/stores/requestStore';
import { useTabsStore } from '@/stores/tabsStore';
import { useUIStore } from '@/stores/uiStore';

import Sidebar from '../Sidebar.vue';
import Navbar from '../Navbar.vue';
import TabBar from '../TabBar.vue';
import RequestPanel from '../RequestPanel.vue';
import ResponsePanel from '../ResponsePanel.vue';

const dataStore = useDataStore();
const requestStore = useRequestStore();
const tabsStore = useTabsStore();
const uiStore = useUIStore();
</script>
