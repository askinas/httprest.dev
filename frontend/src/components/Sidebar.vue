<template>
  <div class="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
    <!-- Header -->
    <div class="p-4 border-b border-gray-200 dark:border-gray-700">
      <div class="flex items-center space-x-1 mb-4">
        <img src="/logo-small.png" alt="Logo" class="w-6 h-6" />
        <h1 class="text-lg font-bold text-gray-800 dark:text-white">HTTPRest<span class="font-normal">.dev</span></h1>
      </div>
    </div>

    <!-- Content -->
    <div class="flex-1 flex flex-col">
      <!-- Workspace header row -->
      <div class="h-10 min-h-[40px] flex items-center justify-between px-4 border-b border-gray-200 dark:border-gray-700">
        <div class="text-sm font-semibold text-gray-800 dark:text-white truncate">{{ currentWorkspaceName }}</div>
        <button
          id="create-workspace-btn"
          @click="isCreateWorkspaceModalOpen = true"
          aria-label="Create workspace"
          class="w-10 h-10 inline-flex items-center justify-center rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Plus class="w-5 h-5" />
        </button>
      </div>

      <!-- Main area: left icon navbar + right content panel -->
      <div class="flex min-h-0 flex-1">
        <!-- Left icon navbar -->
        <div class="w-14 border-r border-gray-200 dark:border-gray-700 flex flex-col items-center py-2 space-y-1">
          <button
            aria-label="Collections"
            @click="activeNav = 'collections'"
            :class="['w-10 h-10 flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500', activeNav === 'collections' ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700']"
          >
            <Folder class="w-5 h-5" />
          </button>
          <button
            aria-label="History"
            @click="activeNav = 'history'"
            :class="['w-10 h-10 flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500', activeNav === 'history' ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700']"
          >
            <HistoryIcon class="w-5 h-5" />
          </button>
          <button
            aria-label="Environments"
            @click="activeNav = 'environments'"
            :class="['w-10 h-10 flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500', activeNav === 'environments' ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700']"
          >
            <Globe class="w-5 h-5" />
          </button>
          <button
            aria-label="Mock Server"
            @click="activeNav = 'mockserver'"
            :class="['w-10 h-10 flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500', activeNav === 'mockserver' ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700']"
          >
            <Server class="w-5 h-5" />
          </button>
        </div>
        <!-- Right content panel -->
        <div class="flex-1 min-w-0 overflow-y-auto">
          <div v-if="activeNav === 'collections'" class="p-4">
            <!-- Content header row -->
              <div class="flex items-center space-x-2 mb-4">
                <button
                  id="create-collection-btn"
                  @click="emit('create-collection')"
                  aria-label="New Collection"
                  class="flex-1 flex items-center px-3 py-2 text-xs  text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <Plus class="w-4 h-4 mr-1.5" />
                  <span>New Collection</span>
                </button>
                <div class="relative group">
                  <button
                    id="import-collection-btn"
                    @click="isImportCollectionModalOpen = true"
                    aria-label="Import Collections"
                    class="inline-flex items-center justify-center w-10 h-10 text-xs text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-gray-700 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <Upload class="w-4 h-4" />
                  </button>
                  <div class="absolute z-50 right-0 bottom-0 mr-2 w-max bg-gray-800 text-white text-xs px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    Import Collections
                  </div>
                </div>
            </div>

            <!-- Existing collections list -->
            <div class="space-y-2">
              <div v-for="collection in collections" :key="collection.id"
                :class="['border border-gray-200 dark:border-gray-700 rounded-lg', { 'flash-animation': flashingCollectionId === collection.id }]"
              >
                <div class="flex items-center group">
                  <button
                    :id="`collection-toggle-${collection.id}`"
                    @click="toggleCollection(collection.id)"
                    class="flex-1 flex items-center space-x-2 px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 rounded-l-lg transition-colors"
                  >
                    <ChevronDown v-if="expandedCollections.has(collection.id)" class="w-4 h-4 text-gray-500" />
                    <ChevronRight v-else class="w-4 h-4 text-gray-500" />
                    <Folder class="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <span class="text-xs font-medium text-gray-800 dark:text-white">{{ collection.name }}</span>
                  </button>
                  
                  <div class="relative">
                    <button
                      :id="`collection-options-${collection.id}`"
                      @click.stop="setOpenDropdown(openDropdown === collection.id ? null : collection.id)"
                      class="opacity-0 group-hover:opacity-100 p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-r-lg transition-all"
                    >
                      <MoreVertical class="w-4 h-4" />
                    </button>
                    
                    <div v-if="openDropdown === collection.id" class="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                      <div class="py-1">
                        <button
                          :id="`rename-collection-${collection.id}`"
                          @click="handleDropdownAction('edit', collection.id)"
                          class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <Edit2 class="w-4 h-4" />
                          <span>Rename Collection</span>
                        </button>
                        
                        <div class="border-t border-gray-100 my-1" />
                        
                        <button
                          :id="`add-folder-${collection.id}`"
                          @click="handleDropdownAction('addFolder', collection.id)"
                          class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <FolderPlus class="w-4 h-4" />
                          <span>Add Subfolder</span>
                        </button>
                        
                        <button
                          :id="`add-request-${collection.id}`"
                          @click="handleDropdownAction('newRequest', collection.id)"
                          class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <FileText class="w-4 h-4" />
                          <span>Add Request</span>
                        </button>
                        
                        <div class="border-t border-gray-100 my-1" />
                        
                        <button
                          :id="`duplicate-collection-${collection.id}`"
                          @click="handleDropdownAction('duplicate', collection.id)"
                          class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <Copy class="w-4 h-4" />
                          <span>Duplicate</span>
                        </button>
                        
                        <button
                          :id="`export-collection-${collection.id}`"
                          @click="handleDropdownAction('export', collection.id)"
                          :disabled="isLoading"
                          :class="{ 'opacity-50 cursor-not-allowed': isLoading }"
                          class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <Loading v-if="isLoading" class="w-4 h-4 animate-spin" />
                          <Download v-else class="w-4 h-4" />
                          <span>{{ isLoading ? 'Exporting...' : 'Export' }}</span>
                        </button>
                        
                        <button
                          :id="`share-collection-${collection.id}`"
                          @click="handleDropdownAction('share', collection.id)"
                          class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <Share2 class="w-4 h-4" />
                          <span>Share Collection</span>
                        </button>
                        
                        <div class="border-t border-gray-100 my-1" />
                        
                        <button
                          :id="`delete-collection-${collection.id}`"
                          @click="handleDropdownAction('delete', collection.id)"
                          class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        >
                          <Trash2 class="w-4 h-4" />
                          <span>Delete Collection</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div v-if="expandedCollections.has(collection.id)" class="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
                  <!-- Root level folders -->
                  <TreeItem v-for="folder in collection.folders.filter(f => f.parentId === undefined)" :key="folder.id" :item="folder" :collection="collection" :level="0" @select-request="emit('select-request', $event)" @folder-dropdown-action="handleFolderDropdownAction" @request-dropdown-action="handleRequestDropdownAction" @toggle-folder="toggleFolder" :expanded-folders="expandedFolders" :is-modal-open="isModalOpen" />
                  
                  <!-- Root level requests -->
                  <TreeItem v-for="request in collection.requests.filter(r => r.parentId === undefined)" :key="request.id" :item="request" :collection="collection" :level="0" @select-request="emit('select-request', $event)" @folder-dropdown-action="handleFolderDropdownAction" @request-dropdown-action="handleRequestDropdownAction" @toggle-folder="toggleFolder" :expanded-folders="expandedFolders" :is-modal-open="isModalOpen" />
                </div>
              </div>
            </div>
          </div>
          <div v-else-if="activeNav === 'history'" class="p-4">
            <HistoryComponent :history="history" @select-history="emit('select-history', $event)" />
          </div>
          <div v-else-if="activeNav === 'environments'" class="p-4">
            <div class="text-sm text-gray-600 dark:text-gray-300">Environments coming soon</div>
          </div>
          <div v-else-if="activeNav === 'mockserver'" class="p-4">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-semibold text-gray-800 dark:text-gray-100">Mock Servers</h3>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="px-2 py-1 text-xs rounded-md bg-blue-600 text-white hover:bg-blue-700"
                  @click="uiStore.openCreateMock()"
                >
                  Create mock
                </button>
              </div>
            </div>

            <div class="space-y-2">
              <div
                v-for="m in mockStore.mocks"
                :key="m.id"
                class="flex items-center justify-between border border-gray-200 dark:border-gray-700 rounded-md px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                @click="mockStore.openMockDetail(m.id)"
              >
                <div>
                  <div class="text-sm font-medium text-gray-900 dark:text-gray-100">{{ m.name }}</div>
                  <div class="text-xs text-gray-500">{{ m.baseUrl }}</div>
                </div>
                <span
                  class="text-[10px] px-2 py-0.5 rounded border"
                  :class="m.visibility === 'public' ? 'text-green-700 border-green-300' : 'text-yellow-700 border-yellow-300'"
                >
                  {{ m.visibility }}
                </span>
              </div>

              <div v-if="mockStore.mocks.length === 0" class="text-xs text-gray-500">
                No mock servers yet. Use the button above to create one.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="p-4 border-t border-gray-200 dark:border-gray-700">
      <button id="settings-btn" class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
        <Settings class="w-4 h-4" />
        <span>Settings</span>
      </button>
    </div>
    <div v-if="openDropdown" class="fixed inset-0 z-40" @click="openDropdown = null" />
    
    <div v-if="uiStore.message" :class="[
      'fixed bottom-4 right-4 p-3 rounded-md text-white z-50',
      uiStore.message.type === 'success' ? 'bg-green-500' : (uiStore.message.type === 'error' ? 'bg-red-500' : 'bg-blue-500')
    ]">
      {{ uiStore.message.text }}
    </div>

    <RenameFolderModal
      v-if="isRenameFolderModalOpen"
      :folder-name="folderToRename?.name || ''"
      @close="closeRenameFolderModal"
      @rename="handleRenameFolder"
    />

    <RenameRequestModal
      v-if="isRenameRequestModalOpen"
      :request-name="requestToRename?.name || ''"
      @close="closeRenameRequestModal"
      @rename="handleRenameRequest"
    />

    <ImportCollectionModal
      v-if="isImportCollectionModalOpen"
      @close="isImportCollectionModalOpen = false"
    />
    <CreateWorkspaceModal
      v-if="isCreateWorkspaceModalOpen"
      @close="isCreateWorkspaceModalOpen = false"
      @create="(name) => { workspaceStore.createWorkspace(name); isCreateWorkspaceModalOpen = false; }"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'; // Import watch
import { useTabsStore } from '../stores/tabs';
import { useCollectionStore } from '../stores/collection';
import { useWorkspaceStore } from '../stores/workspace';
import { useUIStore } from '../stores/ui'; // Import the new UI store
import { Folder, History as HistoryIcon, Plus, ChevronRight, ChevronDown, Globe, Server, Settings, MoreVertical, Edit2, FolderPlus, FileText, Share2, Copy, Trash2, Download, Upload, Loader2 as Loading } from 'lucide-vue-next';
import { useMockStore } from '../stores/mock';
import TreeItem from './TreeItem.vue';
import HistoryComponent from './History.vue';
import RenameFolderModal from './modals/RenameFolderModal.vue';
import RenameRequestModal from './modals/RenameRequestModal.vue';
import ImportCollectionModal from './modals/ImportCollectionModal.vue';
import CreateWorkspaceModal from './modals/CreateWorkspaceModal.vue';
import { Collection, Folder as FolderType, History, Request } from '../types';

interface SidebarProps {
  collections: Collection[];
  history: History[];
}

const props = defineProps<SidebarProps>();

const emit = defineEmits([
    'select-request',
    'select-history',
    'create-collection',
    'import-collection',
    'update-collection',
    'rename-collection',
    'rename-folder',
    'rename-request',
    'delete-collection',
    'delete-request',
    'add-folder',
]);

const activeTab = ref<'collections' | 'history'>('collections');
const activeNav = computed<'collections' | 'history' | 'environments' | 'mockserver'>({ get: () => uiStore.activeNav, set: (v) => uiStore.setActiveNav(v) });
const isCreateWorkspaceModalOpen = ref(false);
const expandedCollections = ref<Set<string>>(new Set());
const expandedFolders = ref<Set<string>>(new Set());
const openDropdown = ref<string | null>(null);
const tabsStore = useTabsStore();
const collectionStore = useCollectionStore();
const uiStore = useUIStore(); // Use the UI store
const workspaceStore = useWorkspaceStore();
const mockStore = useMockStore();
workspaceStore.ensureDefaultWorkspace();
const currentWorkspaceName = computed(() => workspaceStore.activeWorkspace?.name || 'My Workspace');

const isLoading = ref(false);
const flashingCollectionId = ref<string | null>(null); // New ref for flashing

watch(() => collectionStore.lastImportedCollectionId, (newId) => {
  if (newId) {
    flashingCollectionId.value = newId;
    setTimeout(() => {
      flashingCollectionId.value = null;
      collectionStore.lastImportedCollectionId = null; // Reset the store value as well
    }, 2000); // Flash for 2 seconds (adjust as needed)
  }
});

// Sync preserved tabs with left nav rail
watch(activeTab, (tab) => {
  if (tab === 'collections' || tab === 'history') {
    if (activeNav.value !== tab) activeNav.value = tab;
  }
});

watch(activeNav, (nav) => {
  if (nav === 'collections' || nav === 'history') {
    if (activeTab.value !== nav) activeTab.value = nav;
  }
});

const isRenameFolderModalOpen = ref(false);
const folderToRename = ref<FolderType | null>(null);
const isRenameRequestModalOpen = ref(false);
const requestToRename = ref<Request | null>(null);
const isImportCollectionModalOpen = ref(false);

const isModalOpen = computed(() => isRenameFolderModalOpen.value || isRenameRequestModalOpen.value || isImportCollectionModalOpen.value);

const setOpenDropdown = (value: string | null) => {
  openDropdown.value = value;
};

const toggleCollection = (collectionId: string) => {
  const newExpanded = new Set(expandedCollections.value);
  if (newExpanded.has(collectionId)) {
    newExpanded.delete(collectionId);
  } else {
    newExpanded.add(collectionId);
  }
  expandedCollections.value = newExpanded;
};

const toggleFolder = (folderId: string) => {
  const newExpanded = new Set(expandedFolders.value);
  if (newExpanded.has(folderId)) {
    newExpanded.delete(folderId);
  } else {
    newExpanded.add(folderId);
  }
  expandedFolders.value = newExpanded;
};

const getMethodColor = (method: string) => {
  switch (method.toUpperCase()) {
    case 'GET': return 'text-green-600';
    case 'POST': return 'text-blue-600';
    case 'PUT': return 'text-yellow-600';
    case 'DELETE': return 'text-red-600';
    case 'PATCH': return 'text-purple-600';
    default: return 'text-gray-600';
  }
};

const handleDropdownAction = async (action: string, collectionId: string) => {
  openDropdown.value = null;
  
  switch (action) {
    case 'edit':
      {
        const collection = props.collections.find(c => c.id === collectionId);
        if (collection) {
          emit('rename-collection', collection);
        }
      }
      break;
    case 'addFolder':
      emit('add-folder', collectionId);
      break;
    case 'newRequest':
      tabsStore.handleNewTab(collectionId);
      break;
    case 'duplicate':
      console.log('Duplicate collection:', collectionId);
      break;
    case 'export':
      isLoading.value = true;
      try {
        const exportedData = await collectionStore.exportCollection(collectionId);
        if (exportedData) {
          const collection = props.collections.find(c => c.id === collectionId);
          const filename = `${collection?.name || 'collection'}-HTTPRest-collection.json`;
          const blob = new Blob([JSON.stringify(exportedData, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          uiStore.showMessage('success', 'Collection exported successfully!');
        } else {
          uiStore.showMessage('error', 'Failed to export collection: No data found.');
        }
      } catch (error) {
        console.error('Error exporting collection:', error);
        uiStore.showMessage('error', `Failed to export collection: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        isLoading.value = false;
      }
      break;
    case 'share':
      console.log('Share collection:', collectionId);
      break;
    case 'delete':
      {
        const collection = props.collections.find(c => c.id === collectionId);
        if (collection) {
          emit('delete-collection', collection);
        }
      }
      break;
  }
};

const handleRequestDropdownAction = (action: string, requestId: string) => {
  openDropdown.value = null;
  
  switch (action) {
    case 'edit':
      {
        for (const collection of props.collections) {
          const request = collection.requests.find(r => r.id === requestId);
          if (request) {
            requestToRename.value = { ...request, collectionId: collection.id };
            isRenameRequestModalOpen.value = true;
            break;
          }
        }
      }
      break;
    case 'duplicate':
      console.log('Duplicate request:', requestId);
      break;
    case 'share':
      console.log('Share request:', requestId);
      break;
    case 'delete':
      {
        const collection = props.collections.find(c => c.id === openDropdown.value?.split('-')[0]);
        const request = collection?.requests.find(r => r.id === requestId);
        if (collection && request) {
          emit('delete-request', { collectionId: collection.id, requestId: request.id, requestName: request.name });
        }
      }
      break;
  }
};

const handleFolderDropdownAction = (action: string, folderId: string, collectionId: string) => {
  openDropdown.value = null;
  
  switch (action) {
    case 'edit':
      {
        const collection = props.collections.find(c => c.id === collectionId);
        const folder = collection?.folders.find(f => f.id === folderId);
        if (folder) {
          folderToRename.value = folder;
          isRenameFolderModalOpen.value = true;
        }
      }
      break;
    case 'addFolder':
      console.log('Add subfolder to folder:', folderId);
      break;
    case 'newRequest':
      tabsStore.handleNewTab(collectionId, folderId);
      break;
    case 'duplicate':
      console.log('Duplicate folder:', folderId);
      break;
    case 'delete':
      console.log('Delete folder:', folderId);
      break;
  }
};

const closeRenameFolderModal = () => {
  isRenameFolderModalOpen.value = false;
  folderToRename.value = null;
};

const handleRenameFolder = (newName: string) => {
  if (folderToRename.value) {
    emit('rename-folder', { ...folderToRename.value, name: newName });
  }
  closeRenameFolderModal();
};

const closeRenameRequestModal = () => {
  isRenameRequestModalOpen.value = false;
  requestToRename.value = null;
};

const handleRenameRequest = (newName: string) => {
  if (requestToRename.value) {
    emit('rename-request', { ...requestToRename.value, name: newName });
  }
  closeRenameRequestModal();
};
</script>
