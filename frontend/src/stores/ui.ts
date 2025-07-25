import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

interface Message {
  type: 'success' | 'error' | 'info';
  text: string;
}

export const useUIStore = defineStore('ui', () => {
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

  return {
    isOnline,
    toggleOnlineMode,
    message,
    showMessage,
  };
});