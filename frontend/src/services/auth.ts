const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:4000';

type BackendUser = {
  user: {
    id: string;
    email: string;
    user_metadata?: Record<string, any>;
  };
};

export const authApi = {
  async me(): Promise<BackendUser | null> {
    const res = await fetch(`${API_BASE}/me`, {
      method: 'GET',
      credentials: 'include'
    });
    if (res.status === 401) return null;
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`GET /me failed: ${res.status} ${t}`);
    }
    return res.json();
  },

  async register(email: string, password: string): Promise<BackendUser> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const msg = (data?.error?.message as string) || `Register failed: ${res.status}`;
      throw new Error(msg);
    }
    return res.json();
  },

  async login(email: string, password: string): Promise<BackendUser> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const msg = (data?.error?.message as string) || `Login failed: ${res.status}`;
      throw new Error(msg);
    }
    return res.json();
  },

  async startGoogle(returnTo?: string): Promise<void> {
    const url = new URL(`${API_BASE}/auth/start`);
    url.searchParams.set('provider', 'google');
    if (returnTo) url.searchParams.set('returnTo', returnTo);
    const res = await fetch(url.toString(), {
      method: 'GET',
      credentials: 'include'
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`GET /auth/start failed: ${res.status} ${t}`);
    }
    const data = (await res.json()) as { url: string };
    window.location.href = data.url;
  },

  async logout(): Promise<void> {
    const res = await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include'
    });
    if (!res.ok && res.status !== 204) {
      const t = await res.text();
      throw new Error(`POST /auth/logout failed: ${res.status} ${t}`);
    }
  }
};