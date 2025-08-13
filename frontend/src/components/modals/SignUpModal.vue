<template>
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-sm mx-4">
      <div class="p-5 space-y-4">
        <h3 class="text-base font-semibold text-gray-800 dark:text-white">Create Account</h3>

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

        <div class="space-y-2">
          <label class="block text-xs font-medium text-gray-700 dark:text-gray-300">Confirm Password</label>
          <input v-model="confirm" type="password" placeholder="********"
                 class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div v-if="error" class="text-xs text-red-600">{{ error }}</div>

        <div class="flex flex-col space-y-2">
          <button id="signup-submit-btn" :disabled="submitting"
                  @click="onSubmit"
                  class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
            {{ submitting ? 'Creating account...' : 'Sign Up' }}
          </button>
        </div>

        <div class="text-center text-xs text-gray-600 dark:text-gray-300">
          <span>Already have an account?</span>
          <a id="signup-login-link" href="#" @click.prevent="emit('open-login')" class="text-blue-600 hover:underline dark:text-blue-400">Log in</a>
        </div>

        <div class="flex justify-end pt-2">
          <button id="signup-cancel-btn" @click="emit('close')"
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

const emit = defineEmits(['close', 'registered', 'open-login']);

const email = ref('');
const password = ref('');
const confirm = ref('');
const submitting = ref(false);
const error = ref<string | null>(null);

const authStore = useAuthStore();

const onSubmit = async () => {
  error.value = null;
  if (!email.value.trim() || !password.value) {
    error.value = 'Email and password are required';
    return;
  }
  if (password.value !== confirm.value) {
    error.value = 'Passwords do not match';
    return;
  }
  submitting.value = true;
  try {
    await authStore.register(email.value.trim(), password.value);
    emit('registered');
    emit('close');
  } catch (e: any) {
    error.value = e?.message || 'Registration failed';
  } finally {
    submitting.value = false;
  }
};
</script>