import { defineStore } from 'pinia';
import { ref } from 'vue';
import { History } from '../types';
import { getHistory, addHistory as dbAddHistory, clearHistory as dbClearHistory } from '../services/db';

export const useHistoryStore = defineStore('history', () => {
  const history = ref<History[]>([]);

  const fetchHistory = async () => {
    history.value = await getHistory();
  };

  const addHistory = async (item: Omit<History, 'id' | 'timestamp' | 'count'>) => {
    const plainItem = JSON.parse(JSON.stringify(item));
    const newHistoryItem: Omit<History, 'id' | 'count'> = {
      ...plainItem,
      timestamp: Date.now(),
    };
    await dbAddHistory(newHistoryItem);
    await fetchHistory();
  };

  const clearHistory = async () => {
    await dbClearHistory();
    history.value = [];
  };

  return {
    history,
    fetchHistory,
    addHistory,
    clearHistory,
  };
});
