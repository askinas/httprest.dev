<template>
  <div v-if="isFolder" :key="item.id">
    <div class="flex items-center group hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
      <button
        :id="`folder-toggle-${item.id}`"
        @click="() => handleFolderToggle(item.id)"
        :class="`flex-1 flex items-center space-x-2 py-1.5 text-left`"
        :style="{ paddingLeft }"
      >
        <template v-if="isExpanded">
          <ChevronDown class="w-3 h-3 text-gray-500" />
        </template>
        <template v-else>
          <ChevronRight class="w-3 h-3 text-gray-500" />
        </template>
        <template v-if="isExpanded">
          <FolderOpen class="w-3 h-3 text-yellow-500 dark:text-yellow-400" />
        </template>
        <template v-else>
          <Folder class="w-3 h-3 text-yellow-500 dark:text-yellow-400" />
        </template>
        <span class="text-xs font-medium text-gray-800 dark:text-white">{{ item.name }}</span>
      </button>
      
      <div class="relative" v-click-outside="closeDropdown">
        <button
          :id="`folder-options-${item.id}`"
          @click="(e) => {
            e.stopPropagation();
            openDropdown = openDropdown === `folder-${item.id}` ? null : `folder-${item.id}`;
          }"
          class="opacity-0 group-hover:opacity-100 p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-all mr-2"
        >
          <MoreVertical class="w-3 h-3" />
        </button>
        
        <div v-if="openDropdown === `folder-${item.id}`" class="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
            <div class="py-1">
              <button
                :id="`rename-folder-${item.id}`"
                @click="() => handleFolderDropdownAction('edit', item.id)"
                class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <Edit2 class="w-3 h-3" />
                <span>Rename</span>
              </button>
              
              <button
                :id="`add-subfolder-${item.id}`"
                @click="() => handleFolderDropdownAction('addFolder', item.id)"
                class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <FolderPlus class="w-3 h-3" />
                <span>Add Subfolder</span>
              </button>
              
              <button
                :id="`add-request-to-folder-${item.id}`"
                @click="() => handleFolderDropdownAction('newRequest', item.id)"
                class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <FileText class="w-3 h-3" />
                <span>Add Request</span>
              </button>
              
              <div class="border-t border-gray-100 my-1"></div>
              
              <button
                :id="`duplicate-folder-${item.id}`"
                @click="() => handleFolderDropdownAction('duplicate', item.id)"
                class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <Copy class="w-3 h-3" />
                <span>Duplicate</span>
              </button> 

              <button
                :id="`export-folder-${item.id}`"
                @click="() => handleFolderDropdownAction('export', item.id)"
                class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <Download class="w-3 h-3" />
                <span>Export</span>
              </button>
              
              <button
                :id="`delete-folder-${item.id}`"
                @click="() => handleFolderDropdownAction('delete', item.id)"
                class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <Trash2 class="w-3 h-3" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    
    <div v-if="isExpanded && (childFolders.length > 0 || childRequests.length > 0)">
        <template v-for="childFolder in childFolders" :key="childFolder.id">
          <TreeItem
              :item="childFolder"
              :collection="collection"
              :level="level + 1"
              @select-request="emit('select-request', $event)"
              @folder-dropdown-action="handleFolderDropdownAction"
              @request-dropdown-action="handleRequestDropdownAction"
              @toggle-folder="handleFolderToggle"
              :expanded-folders="expandedFolders"
              :is-modal-open="isModalOpen"
            />
        </template>
        <template v-for="request in childRequests" :key="request.id">
          <TreeItem
              :item="request"
              :collection="collection"
              :level="level + 1"
              @select-request="emit('select-request', $event)"
              @folder-dropdown-action="handleFolderDropdownAction"
              @request-dropdown-action="handleRequestDropdownAction"
              @toggle-folder="handleFolderToggle"
              :expanded-folders="expandedFolders"
              :is-modal-open="isModalOpen"
            />
        </template>
    </div>
  </div>
  <div v-else :key="item.id" class="flex items-center group hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
    <button
      :id="`request-item-${item.id}`"
      @click="() => handleRequestClick(item as Request)"
      :class="`flex-1 flex items-center space-x-2 py-1.5 text-left`"
      :style="{ paddingLeft }"
    >
      <span class="text-xs font-mono font-bold" :class="getMethodColor((item as Request).method)">
        {{ (item as Request).method }}
      </span>
      <span class="text-xs text-gray-700 dark:text-gray-300 truncate">{{ (item as Request).name }}</span>
    </button>
    
    <div class="relative" v-click-outside="closeDropdown">
      <button
        :id="`request-options-${item.id}`"
        @click="(e) => {
          e.stopPropagation();
          openDropdown = openDropdown === `request-${item.id}` ? null : `request-${item.id}`;
        }"
        class="opacity-0 group-hover:opacity-100 p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-all mr-2"
      >
        <MoreVertical class="w-3 h-3" />
      </button>
      
      <div v-if="openDropdown === `request-${item.id}`" class="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
        <div class="py-1">
          <button
            :id="`rename-request-${item.id}`"
            @click="() => handleRequestDropdownAction('edit', item.id)"
            class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Edit2 class="w-3 h-3" />
            <span>Rename</span>
          </button>
          
          <button
            :id="`duplicate-request-${item.id}`"
            @click="() => handleRequestDropdownAction('duplicate', item.id)"
            class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Copy class="w-3 h-3" />
            <span>Duplicate</span>
          </button>
          
          <button
            :id="`share-request-${item.id}`"
            @click="() => handleRequestDropdownAction('share', item.id)"
            class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Share2 class="w-3 h-3" />
            <span>Share</span>
          </button>
          
          <div class="border-t border-gray-100 my-1"></div>
          
          <button
            :id="`delete-request-${item.id}`"
            @click="() => handleRequestDropdownAction('delete', item.id)"
            class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <Trash2 class="w-3 h-3" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { Folder, FolderOpen, ChevronRight, ChevronDown, MoreVertical, Edit2, FolderPlus, FileText, Share2, Copy, Trash2, Download } from 'lucide-vue-next';
import { Request, Folder as FolderType, Collection } from '../types';

interface TreeItemProps {
  item: Request | FolderType;
  collection: Collection;
  level: number;
  expandedFolders: Set<string>;
  isModalOpen: boolean;
}

const props = defineProps<TreeItemProps>();

const emit = defineEmits([
  'select-request',
  'folder-dropdown-action',
  'request-dropdown-action',
  'toggle-folder',
]);

const isFolder = computed(() => 'isExpanded' in props.item);
const isExpanded = computed(() => isFolder.value && props.expandedFolders.has((props.item as FolderType).id));
const paddingLeft = computed(() => `${(props.level + 1) * 16}px`);
const openDropdown = ref<string | null>(null);

const closeDropdown = () => {
  if (!props.isModalOpen) {
    openDropdown.value = null;
  }
};

const vClickOutside = {
  beforeMount: (el: any, binding: any) => {
    el.clickOutsideEvent = (event: MouseEvent) => {
      if (!(el === event.target || el.contains(event.target))) {
        binding.value();
      }
    };
    document.body.addEventListener('click', el.clickOutsideEvent);
  },
  unmounted: (el: any) => {
    document.body.removeEventListener('click', el.clickOutsideEvent);
  },
};

const childFolders = computed(() => 
  isFolder.value ? props.collection.folders.filter(f => f.parentId === (props.item as FolderType).id) : []
);
const childRequests = computed(() => 
  isFolder.value ? props.collection.requests.filter(r => r.parentId === (props.item as FolderType).id) : []
);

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

const handleRequestClick = (request: Request) => {
  emit('select-request', { ...request, collectionId: props.collection.id });
};

const handleFolderToggle = (folderId: string) => {
  emit('toggle-folder', folderId);
};

const handleFolderDropdownAction = (action: string, folderId: string) => {
  openDropdown.value = null;
  emit('folder-dropdown-action', action, folderId, props.collection.id);
};

const handleRequestDropdownAction = (action: string, requestId: string) => {
  openDropdown.value = null;
  emit('request-dropdown-action', action, requestId);
};
</script>