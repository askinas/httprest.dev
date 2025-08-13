import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export interface Workspace { id: string; name: string; createdAt: string }

const WORKSPACES_KEY = 'httprest.workspaces';
const ACTIVE_WORKSPACE_ID_KEY = 'httprest.activeWorkspaceId';

function generateWorkspaceId(): string {
  return 'ws_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function isValidWorkspace(obj: any): obj is Workspace {
  return obj && typeof obj === 'object'
    && typeof obj.id === 'string'
    && typeof obj.name === 'string'
    && typeof obj.createdAt === 'string';
}

export const useWorkspaceStore = defineStore('workspace', () => {
  const workspaces = ref<Workspace[]>([]);
  const activeWorkspaceId = ref<string | null>(null);

  const activeWorkspace = computed<Workspace | null>(() => {
    const id = activeWorkspaceId.value;
    return id ? (workspaces.value.find(w => w.id === id) || null) : null;
  });

  let hydrated = false;

  const load = () => {
    if (hydrated) return;

    let parsedWorkspaces: unknown = null;
    let parsedActiveId: unknown = null;

    // Load workspaces
    try {
      const wsStr = localStorage.getItem(WORKSPACES_KEY);
      if (wsStr) {
        const candidate = JSON.parse(wsStr);
        parsedWorkspaces = candidate;
      }
    } catch {
      parsedWorkspaces = null;
    }

    // Load active workspace id (support both raw string and JSON string formats)
    try {
      const idStr = localStorage.getItem(ACTIVE_WORKSPACE_ID_KEY);
      if (idStr != null) {
        try {
          parsedActiveId = JSON.parse(idStr);
        } catch {
          parsedActiveId = idStr;
        }
      } else {
        parsedActiveId = null;
      }
    } catch {
      parsedActiveId = null;
    }

    const validWorkspaces: Workspace[] = Array.isArray(parsedWorkspaces)
      ? (parsedWorkspaces as any[]).filter(isValidWorkspace).map(ws => ({
          id: String(ws.id),
          name: String(ws.name),
          createdAt: String(ws.createdAt),
        }))
      : [];

    workspaces.value = validWorkspaces;

    if (typeof parsedActiveId === 'string' && validWorkspaces.some(w => w.id === parsedActiveId)) {
      activeWorkspaceId.value = parsedActiveId;
    } else {
      activeWorkspaceId.value = validWorkspaces[0]?.id ?? null;
    }

    hydrated = true;
  };

  const save = () => {
    try {
      const wsPayload = JSON.stringify(workspaces.value);
      const idPayload = JSON.stringify(activeWorkspaceId.value);
      localStorage.setItem(WORKSPACES_KEY, wsPayload);
      localStorage.setItem(ACTIVE_WORKSPACE_ID_KEY, idPayload);
    } catch {
      // Swallow errors to avoid throwing during persistence
    }
  };

  const ensureDefaultWorkspace = () => {
    if (!hydrated) load();

    if (workspaces.value.length === 0) {
      const ws: Workspace = {
        id: generateWorkspaceId(),
        name: 'My Workspace',
        createdAt: new Date().toISOString(),
      };
      workspaces.value = [ws];
      activeWorkspaceId.value = ws.id;
      save();
    } else if (!activeWorkspaceId.value || !workspaces.value.some(w => w.id === activeWorkspaceId.value)) {
      activeWorkspaceId.value = workspaces.value[0]?.id ?? null;
      save();
    }
  };

  const createWorkspace = (name: string) => {
    const trimmed = (name ?? '').trim();
    if (!trimmed) return;

    if (!hydrated) load();

    const ws: Workspace = {
      id: generateWorkspaceId(),
      name: trimmed,
      createdAt: new Date().toISOString(),
    };

    workspaces.value = [...workspaces.value, ws];
    activeWorkspaceId.value = ws.id;
    save();
  };

  const setActiveWorkspace = (id: string) => {
    if (!hydrated) load();

    const exists = workspaces.value.some(w => w.id === id);
    if (!exists) return;

    activeWorkspaceId.value = id;
    save();
  };

  return {
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    load,
    save,
    ensureDefaultWorkspace,
    createWorkspace,
    setActiveWorkspace,
  };
});