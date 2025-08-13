<template>
  <div class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
    <div class="flex items-center space-x-4">
      <h1 class="text-base font-semibold text-gray-800 dark:text-white">API Tester</h1>
    </div>

    <div class="flex items-center space-x-4">
      <!-- Environment Selector -->
      <div class="relative">
        <button
          id="env-selector-btn"
          @click="showEnvironments = !showEnvironments"
          class="flex items-center space-x-2 px-2 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        >
          <span>{{ activeEnvironment ? activeEnvironment.name : 'No Environment' }}</span>
          <ChevronDown class="w-4 h-4" />
        </button>

        <div v-if="showEnvironments" class="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
          <div class="p-2">
            <div class="mb-2">
              <button
                id="no-environment-btn"
                @click="emit('environment-select', null); showEnvironments = false;"
                :class="[`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors dark:text-gray-300`, {
                  'bg-blue-50 text-blue-600': !activeEnvironment,
                  'text-gray-700 hover:bg-gray-50': activeEnvironment
                }, 'dark:hover:bg-gray-700']"
              >
                No Environment
              </button>
            </div>
            
            <div v-if="environments.length > 0" class="border-t border-gray-100 pt-2 mb-2">
              <div v-for="env in environments" :key="env.id" class="flex items-center group">
                <button
                  :id="`env-select-${env.id}`"
                  @click="emit('environment-select', env); showEnvironments = false;"
                  :class="[`flex-1 text-left px-3 py-2 text-xs rounded-lg transition-colors dark:text-gray-300`, {
                    'bg-blue-50 text-blue-600': activeEnvironment?.id === env.id,
                    'text-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700': activeEnvironment?.id !== env.id
                  }, 'dark:hover:bg-gray-700']"
                >
                  {{ env.name }}
                </button>
                <div class="opacity-0 group-hover:opacity-100 flex items-center space-x-1 pr-2">
                  <button
                    :id="`edit-env-${env.id}`"
                    @click="openEnvModal(env)"
                    class="p-1 text-gray-400 dark:text-gray-500 hover:text-blue-600 transition-colors"
                  >
                    <Edit2 class="w-3 h-3" />
                  </button>
                  <button
                    :id="`delete-env-${env.id}`"
                    @click="emit('environment-delete', env.id)"
                    class="p-1 text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors"
                  >
                    <Trash2 class="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
            
            <div class="border-t border-gray-100 pt-2">
              <button
                id="add-env-btn"
                @click="openEnvModal()"
                class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Plus class="w-4 h-4" />
                <span>Add Environment</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Theme Toggle -->
      <button
        id="theme-toggle-btn"
        @click="toggleTheme"
        class="p-1.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        :title="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
      >
        <Sun v-if="isDark" class="w-4 h-4" />
        <Moon v-else class="w-4 h-4" />
      </button>

      <!-- Offline/Online Toggle -->
      <div class="relative group flex items-center">
        <button
          id="online-mode-toggle-btn"
          @click="uiStore.toggleOnlineMode"
          class="p-1.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          :title="isOnline ? 'Switch to offline mode' : 'Switch to online mode'"
        >
          <Wifi v-if="isOnline" class="w-4 h-4 text-green-500" />
          <WifiOff v-else class="w-4 h-4 text-gray-500" />
        </button>
        <span class="text-xs font-medium" :class="isOnline ? 'text-green-500' : 'text-gray-500'">
          {{ isOnline ? 'Online' : 'Offline' }}
        </span>
        <div class="absolute right-0 top-full mt-2 w-64 bg-gray-800 text-white text-xs rounded-lg p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          <p v-if="!isOnline"><b>Offline Mode:</b> Unlimited requests, executed in-browser. But you may encounter CORS issues if the endpoint you hit has COSR setting. You can set "Access-Control-Allow-Origin:*" in your endpoint or switch to online mode to bypass CORS.</p>
          <p v-else><b>Online Mode:</b> Bypasses CORS via proxy, use this mode if you face CORS issues, you will have limited requests, only use online mode if you face CORS issues.</p>
          <div class="absolute top-[-4px] right-2 w-2 h-2 bg-gray-800 transform rotate-45"></div>
        </div>
      </div>

      <!-- Profile / Auth -->
      <div class="relative">
        <!-- Loading/Verifying Layer -->
        <div
          v-show="checking"
          class="absolute inset-0 flex items-center justify-center transition-opacity duration-300 ease-out pointer-events-none"
          :aria-busy="checking"
        >
          <div class="relative">
            <div class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center filter blur-sm transition-all">
              <User class="w-4 h-4 text-gray-500 dark:text-gray-400" />
            </div>
            <Loader2 class="w-4 h-4 absolute inset-0 m-auto text-gray-500 dark:text-gray-400 animate-spin" />
          </div>
        </div>

        <!-- Final Layer - Authenticated -->
        <div
          v-if="isAuthenticated"
          class="relative transition-opacity duration-300 ease-out"
          :class="checking ? 'opacity-0 pointer-events-none' : 'opacity-100'"
        >
          <button
            id="profile-btn"
            @click="showProfile = !showProfile"
            class="flex items-center justify-center p-1.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors w-8 h-8"
            aria-label="User menu"
          >
            <img v-if="user.avatar" :src="user.avatar" :alt="user.name" class="w-6 h-6 rounded-full" />
            <div v-else class="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-[10px] font-semibold text-white">
              {{ userInitials }}
            </div>
          </button>

          <div v-if="showProfile" class="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
            <div class="p-2">
              <div class="px-3 py-2 border-b border-gray-100 dark:border-gray-700 mb-2">
                <p class="text-xs font-medium text-gray-800 dark:text-white truncate">{{ user.name }}</p>
                <p class="text-xs text-gray-500 dark:text-gray-400 truncate">{{ user.email }}</p>
              </div>
              
              <button id="settings-btn" class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <Settings class="w-4 h-4" />
                <span>Settings</span>
              </button>
              
              <button id="sign-out-btn" @click="emit('sign-out')" class="w-full flex items-center space-x-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                <LogOut class="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Final Layer - Not Authenticated -->
        <div
          v-else
          class="transition-opacity duration-300 ease-out"
          :class="checking ? 'opacity-0 pointer-events-none' : 'opacity-100'"
        >
          <button
            id="sign-in-btn"
            @click="emit('sign-in')"
            class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg transition-colors"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Environment Modal -->
  <div v-if="showEnvModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4">
      <div class="p-6">
        <h3 class="text-base font-semibold text-gray-800 dark:text-white mb-4">
          {{ editingEnv ? 'Edit Environment' : 'Create Environment' }}
        </h3>
        
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Environment Name
            </label>
            <input
              id="env-name-input"
              type="text"
              v-model="envName"
              placeholder="e.g., Development, Production"
              class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
            />
          </div>
          
          <div>
            <label class="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              Variables
            </label>
            <div class="space-y-2 max-h-48 overflow-y-auto">
              <div v-for="(variable, index) in envVariables" :key="index" class="flex items-center space-x-2">
                <input
                  :id="`env-var-key-${index}`"
                  type="text"
                  v-model="variable.key"
                  placeholder="Variable name"
                  class="flex-1 px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
                />
                <input
                  :id="`env-var-value-${index}`"
                  type="text"
                  v-model="variable.value"
                  placeholder="Variable value"
                  class="flex-1 px-2 py-1.5 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
                />
                <button
                  :id="`remove-env-var-${index}`"
                  @click="removeVariable(index)"
                  class="p-1.5 text-gray-400 dark:text-gray-500 hover:text-red-500 transition-colors"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>
            
            <button
              id="add-env-var-btn"
              @click="addVariable"
              class="mt-2 flex items-center space-x-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Plus class="w-4 h-4" />
              <span>Add Variable</span>
            </button>
          </div>
        </div>
        
        <div class="flex justify-end space-x-3 mt-6">
          <button
            id="cancel-env-modal-btn"
            @click="closeEnvModal"
            class="px-4 py-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            id="save-env-btn"
            @click="saveEnvironment"
            :disabled="!envName.trim()"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {{ editingEnv ? 'Update' : 'Create' }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Click outside to close dropdowns -->
  <div 
    v-if="showEnvironments || showProfile" 
    class="fixed inset-0 z-40" 
    @click="showEnvironments = false; showProfile = false;"
  />
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useUIStore } from '../stores/ui';
import { ChevronDown, Plus, Edit2, Trash2, Settings, LogOut, Moon, Sun, Wifi, WifiOff, Loader2, User } from 'lucide-vue-next';
import { Environment, User as UserType } from '../types';

const uiStore = useUIStore();
const { isOnline } = storeToRefs(uiStore);

interface NavbarProps {
  environments: Environment[];
  activeEnvironment: Environment | null;
  user: UserType;
  isAuthenticated: boolean; checking: boolean;
}

const props = defineProps<NavbarProps>();

const emit = defineEmits([
  'environment-select',
  'environment-create',
  'environment-update',
  'environment-delete',
  'sign-in',
  'sign-out',
  ]);
const showEnvironments = ref(false);
const showProfile = ref(false);
const showEnvModal = ref(false);
const editingEnv = ref<Environment | null>(null);
const envName = ref('');
const envVariables = ref<Array<{key: string, value: string}>>([]);

// Theme logic
const isDark = ref(localStorage.getItem('theme') === 'dark');

watch(isDark, (newVal) => {
  if (newVal) {
    document.documentElement.classList.add('dark');
    localStorage.setItem('theme', 'dark');
  } else {
    document.documentElement.classList.remove('dark');
    localStorage.setItem('theme', 'light');
  }
}, { immediate: true });

const toggleTheme = () => {
  isDark.value = !isDark.value;
};

const openEnvModal = (env?: Environment) => {
  if (env) {
    editingEnv.value = env;
    envName.value = env.name;
    envVariables.value = Object.entries(env.variables).map(([key, value]) => ({ key, value }));
  } else {
    editingEnv.value = null;
    envName.value = '';
    envVariables.value = [{ key: '', value: '' }];
  }
  showEnvModal.value = true;
  showEnvironments.value = false;
};

const closeEnvModal = () => {
  showEnvModal.value = false;
  editingEnv.value = null;
  envName.value = '';
  envVariables.value = [];
};

const saveEnvironment = () => {
  if (!envName.value.trim()) return;

  const variables: Record<string, string> = {};
  envVariables.value.forEach(({ key, value }) => {
    if (key.trim()) {
      variables[key.trim()] = value;
    }
  });

  if (editingEnv.value) {
    emit('environment-update', editingEnv.value.id, envName.value, variables);
  } else {
    emit('environment-create', envName.value, variables);
  }
  closeEnvModal();
};

const addVariable = () => {
  envVariables.value.push({ key: '', value: '' });
};

const updateVariable = (index: number, field: 'key' | 'value', value: string) => {
  envVariables.value[index][field] = value;
};

const removeVariable = (index: number) => {
  envVariables.value.splice(index, 1);
};

const userInitials = computed(() => {
  const name = props.user?.name || '';
  const email = props.user?.email || '';
  const base = name || email;
  if (!base) return 'U';
  const parts = base.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
});
</script>
