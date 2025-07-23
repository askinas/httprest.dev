import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { Environment } from '../types';
import {
  getEnvironments,
  createEnvironment,
  updateEnvironment,
  deleteEnvironment,
} from '../services/db';

export const useEnvironmentStore = defineStore('environment', () => {
  const environments = ref<Environment[]>([]);
  const activeEnvironmentId = ref<string | null>(null);

  const activeEnvironment = computed(() => {
    return environments.value.find((env) => env.id === activeEnvironmentId.value) || null;
  });

  const fetchEnvironments = async () => {
    environments.value = await getEnvironments();
    if (!activeEnvironmentId.value && environments.value.length > 0) {
      activeEnvironmentId.value = environments.value[0].id;
    }
  };

  const addEnvironment = async (env: Omit<Environment, 'id'>) => {
    await createEnvironment(env);
    await fetchEnvironments();
  };

  const editEnvironment = async (id: string, updates: Partial<Environment>) => {
    await updateEnvironment(id, updates);
    await fetchEnvironments();
  };

  const removeEnvironment = async (id: string) => {
    await deleteEnvironment(id);
    if (activeEnvironmentId.value === id) {
      activeEnvironmentId.value = environments.value[0]?.id || null;
    }
    await fetchEnvironments();
  };

  const selectEnvironment = (id: string | null) => {
    activeEnvironmentId.value = id;
  };

  return {
    environments,
    activeEnvironment,
    activeEnvironmentId,
    fetchEnvironments,
    addEnvironment,
    editEnvironment,
    removeEnvironment,
    selectEnvironment,
  };
});