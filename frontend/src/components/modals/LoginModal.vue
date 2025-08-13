<template>
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-sm mx-4">
      <div class="p-5 space-y-4">
        <h3 class="text-base font-semibold text-gray-800 dark:text-white">Sign In</h3>

        <div class="space-y-2">
          <label class="block text-xs font-medium text-gray-700 dark:text-gray-300">Email</label>
          <input v-model="email" type="email" placeholder="you@example.com"
                 class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div class="space-y-2">
          <label class="block text-xs font-medium text-gray-700 dark:text-gray-300">Password</label>
          <input v-model="password" type="password" placeholder="********"
                 class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div v-if="error" class="text-xs text-red-600">{{ error }}</div>

        <div class="flex flex-col space-y-2">
          <button id="login-submit-btn" :disabled="submitting"
                  @click="onSubmit"
                  class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
            {{ submitting ? 'Signing in...' : 'Sign In' }}
          </button>

          <button id="login-google-btn"
                  @click="onGoogle"
                  class="px-4 py-2 bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 rounded-lg text-xs dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600">
            Continue with Google
          </button>

          <div class="text-center text-xs text-gray-600 dark:text-gray-300">
            <span>Don't have an account?</span>
            <a id="login-signup-link" href="#" @click.prevent="onSignup" class="text-blue-600 hover:underline dark:text-blue-400">Sign up</a>
          </div>
        </div>

        <div class="flex justify-end pt-2">
          <button id="login-cancel-btn" @click="$emit('close')"
                  class="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
            Cancel
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useAuthStore } from '../../stores/auth';

const emit = defineEmits(['close', 'logged-in', 'open-signup']);

const email = ref('');
const password = ref('');
const submitting = ref(false);
const error = ref<string | null>(null);

const authStore = useAuthStore();

const onSubmit = async () => {
  error.value = null;
  submitting.value = true;
  try {
    await authStore.login(email.value.trim(), password.value);
    emit('logged-in');
    emit('close');
  } catch (e: any) {
    error.value = e?.message || 'Login failed';
  } finally {
    submitting.value = false;
  }
};

const onGoogle = async () => {
  // Persist current path as returnTo; backend validates same-origin
  const returnTo = window.location.pathname + window.location.search + window.location.hash;
  await authStore.startGoogle(returnTo);
};

const onSignup = () => {
  emit('open-signup');
};
</script>