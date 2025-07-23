import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

export const useUIStore = defineStore('ui', () => {
  const isOnline = ref(localStorage.getItem('isOnline') === 'true' || false);

  watch(isOnline, (newVal) => {
    localStorage.setItem('isOnline', newVal.toString());
  });

  const toggleOnlineMode = () => {
    isOnline.value = !isOnline.value;
  };

  return {
    isOnline,
    toggleOnlineMode,
  };
});