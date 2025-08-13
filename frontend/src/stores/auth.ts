import { defineStore } from 'pinia';
import type { User } from '../types';
import { authApi } from '../services/auth';

type BackendUser = {
  user: {
    id: string;
    email: string;
    user_metadata?: Record<string, any>;
  };
};

function mapBackendToUser(bu: BackendUser['user']): User {
  const meta = bu.user_metadata || {};
  const displayName: string =
    meta.displayName ||
    meta.full_name ||
    (bu.email ? bu.email.split('@')[0] : 'User');

  const avatar: string | undefined = meta.avatar_url || undefined;

  return {
    id: bu.id,
    name: displayName,
    email: bu.email,
    avatar
  };
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    // Start in "checking" state to show blurred icon + spinner immediately on first paint
    checking: true as boolean
  }),
  getters: {
    isAuthenticated: (s) => !!s.user
  },
  actions: {
    async checkAuth() {
      try {
        this.checking = true;
        const data = await authApi.me();
        if (data?.user) {
          this.user = mapBackendToUser(data.user);
        } else {
          this.user = null;
        }
      } finally {
        this.checking = false;
      }
    },
    async login(email: string, password: string) {
      const data = await authApi.login(email, password);
      this.user = mapBackendToUser(data.user);
    },
    async register(email: string, password: string) {
      const data = await authApi.register(email, password);
      this.user = mapBackendToUser(data.user);
    },
    async startGoogle(returnTo?: string) {
      await authApi.startGoogle(returnTo);
    },
    async logout() {
      await authApi.logout();
      this.user = null;
    }
  }
});