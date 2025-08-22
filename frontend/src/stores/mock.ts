import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import type { MockServer, MockRoute, MockExample, MockEnvironment } from '../types';
import { useUIStore } from './ui';
import { useWorkspaceStore } from './workspace';
import { useCollectionStore } from './collection';

// Lightweight ID generator for demo/in-memory usage
function genId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// Simple base URL builder for display purposes
function buildBaseUrl(name: string, id: string) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return `https://${slug}-${id.slice(-4)}.mock.local`;
}

// Payload types (frontend-only)
export interface CreateFromCollectionPayload {
  name: string;
  visibility: 'public' | 'private';
  collectionId: string;
  environmentId?: string | null;
  versionTag?: string | null;
  matching?: {
    strictHeaders?: boolean;
    bodyValidationMode?: 'none' | 'schema' | 'contains' | 'exact';
  };
  defaultExampleStrategy?: 'first' | 'named' | 'statusPreferred';
  defaultExampleName?: string | null;
  defaultStatusPreferred?: number | null;
  latency?: {
    mode: 'none' | 'fixed' | 'range';
    fixedMs?: number;
    minMs?: number;
    maxMs?: number;
  };
}

export interface StarterEndpoint {
  method: string;
  path: string;
  exampleName?: string;
  status?: number;
  body?: string;
}

export interface CreateWithNewCollectionPayload {
  name: string; // mock name
  collectionName: string; // new collection name (meta only for now)
  visibility?: 'public' | 'private';
  environment?: {
    name?: string;
    variables?: Array<{ key: string; value: string; secret?: boolean }>;
  };
  starterEndpoints?: StarterEndpoint[];
  latency?: {
    mode: 'none' | 'fixed' | 'range';
    fixedMs?: number;
    minMs?: number;
    maxMs?: number;
  };
}

export const useMockStore = defineStore('mock', () => {
  // State
  const mocks = ref<MockServer[]>([]);
  const routes = ref<MockRoute[]>([]);
  const examples = ref<MockExample[]>([]);
  const environments = ref<MockEnvironment[]>([]);

  // Local persistence (workspace-scoped)
  let hydrated = false;

  function resolveWorkspaceId(): string | null {
    try {
      const ws: any = useWorkspaceStore();
      return (
        ws.currentWorkspaceId ||
        ws.activeWorkspaceId ||
        ws.activeWorkspace?.id ||
        ws.workspace?.id ||
        null
      );
    } catch {
      // Fallback to persisted active workspace id used by workspace store
      // ACTIVE_WORKSPACE_ID_KEY = 'httprest.activeWorkspaceId'
      try {
        const raw = localStorage.getItem('httprest.activeWorkspaceId');
        if (raw == null) return null;
        try {
          const parsed = JSON.parse(raw);
          return typeof parsed === 'string' ? parsed : null;
        } catch {
          return raw || null;
        }
      } catch {
        return null;
      }
    }
  }

  function localKey(wsId: string) {
    return `httprest.mock.${wsId}`;
  }

  type PersistShape = {
    version: number;
    mocks: MockServer[];
    routes: MockRoute[];
    examples: MockExample[];
    environments: MockEnvironment[];
  };

  function loadFromLocal() {
    const wsId = resolveWorkspaceId();
    if (!wsId) return;
    try {
      const raw = localStorage.getItem(localKey(wsId));
      if (raw) {
        const parsed: any = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          mocks.value = Array.isArray(parsed.mocks) ? parsed.mocks : [];
          routes.value = Array.isArray(parsed.routes) ? parsed.routes : [];
          examples.value = Array.isArray(parsed.examples) ? parsed.examples : [];
          environments.value = Array.isArray(parsed.environments) ? parsed.environments : [];
        }
      }
    } catch {
      // ignore parse errors
    } finally {
      hydrated = true;
    }
  }

  function saveToLocal() {
    const wsId = resolveWorkspaceId();
    if (!wsId) return;
    try {
      const payload: PersistShape = {
        version: 1,
        mocks: mocks.value,
        routes: routes.value,
        examples: examples.value,
        environments: environments.value,
      };
      localStorage.setItem(localKey(wsId), JSON.stringify(payload));
    } catch {
      // ignore quota or serialization errors
    }
  }

  // Public rehydrate API (used by App bootstrap)
  function rehydrate() {
    hydrated = false;
    loadFromLocal();
  }

  // hydrate once on first use
  loadFromLocal();

  // Rehydrate when active workspace changes (workspace is initialized in App onMounted)
  const __ws = useWorkspaceStore();
  watch(
    () => __ws.activeWorkspaceId,
    () => {
      hydrated = false;
      loadFromLocal();
    }
  );

  // Getters
  const getMockById = (mockId: string) => computed(() => mocks.value.find(m => m.id === mockId) || null);
  const routesByMock = (mockId: string) => computed(() => routes.value.filter(r => r.mockId === mockId));
  const examplesByRoute = (routeId: string) => computed(() => examples.value.filter(e => e.routeId === routeId));

  // Seed demo data
  const seedDemoData = () => {
    // Try to bring back any persisted data first; if it exists, do not seed
    if (!hydrated) loadFromLocal();
    if (mocks.value.length > 0) return;

    // Optional demo environment
    const envId = genId('env');
    const env: MockEnvironment = {
      id: envId,
      name: 'Demo',
      variables: [
        { key: 'API_VERSION', value: 'v1' },
        { key: 'REGION', value: 'us-east-1' },
      ],
    };
    environments.value.push(env);

    const mockId = genId('mock');
    const mock: MockServer = {
      id: mockId,
      name: 'Product Catalog Mock',
      baseUrl: buildBaseUrl('Product Catalog Mock', mockId),
      visibility: 'public',
      runtime: { latencyMode: 'fixed', fixedMs: 50 },
      environmentId: envId,
    };
    mocks.value.push(mock);

    // Routes
    const r1: MockRoute = {
      id: genId('route'),
      mockId,
      method: 'GET',
      pathPattern: '/products',
      priority: 0,
      defaultExampleId: undefined,
      requiredHeaders: {},
      bodyMatch: { mode: 'none' },
    };
    const r2: MockRoute = {
      id: genId('route'),
      mockId,
      method: 'GET',
      pathPattern: '/products/:id',
      priority: 0,
      defaultExampleId: undefined,
      requiredHeaders: {},
      bodyMatch: { mode: 'none' },
    };
    const r3: MockRoute = {
      id: genId('route'),
      mockId,
      method: 'POST',
      pathPattern: '/products',
      priority: 0,
      defaultExampleId: undefined,
      requiredHeaders: {},
      bodyMatch: { mode: 'none' },
    };
    routes.value.push(r1, r2, r3);

    // Examples
    const e1: MockExample = {
      id: genId('ex'),
      routeId: r1.id,
      name: 'Product List',
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ products: [{ id: 'p1', name: 'Laptop', price: 999 }] }, null, 2),
    };
    const e2: MockExample = {
      id: genId('ex'),
      routeId: r2.id,
      name: 'Single Product',
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'p1', name: 'Laptop', price: 999 }, null, 2),
    };
    const e3: MockExample = {
      id: genId('ex'),
      routeId: r3.id,
      name: 'Created Product',
      status: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'p2', name: 'Phone', price: 499 }, null, 2),
    };
    examples.value.push(e1, e2, e3);

    // Set defaults
    updateRoute(r1.id, { defaultExampleId: e1.id });
    updateRoute(r2.id, { defaultExampleId: e2.id });
    updateRoute(r3.id, { defaultExampleId: e3.id });
    saveToLocal();
  };

  // Actions
  const createMockFromCollection = (payload: CreateFromCollectionPayload) => {
    const ws = useWorkspaceStore();
    const collStore = useCollectionStore();
    void ws.ensureDefaultWorkspace(); // ensure presence; non-blocking

    const id = genId('mock');
    const mock: MockServer = {
      id,
      name: payload.name,
      baseUrl: buildBaseUrl(payload.name, id),
      visibility: payload.visibility,
      runtime: {
        latencyMode: payload.latency?.mode ?? 'none',
        fixedMs: payload.latency?.fixedMs,
        minMs: payload.latency?.minMs,
        maxMs: payload.latency?.maxMs,
      },
      environmentId: payload.environmentId ?? null,
    };
    mocks.value.push(mock);

    // Optional: derive basic routes from selected collection (best-effort)
    try {
      const collection = collStore.collections.find(c => c.id === payload.collectionId);
      if (collection) {
        for (const req of collection.requests) {
          const routeId = genId('route');
          const route: MockRoute = {
            id: routeId,
            mockId: id,
            method: (req.method || 'GET').toUpperCase(),
            pathPattern: req.url || '/path',
            priority: 0,
            defaultExampleId: undefined,
            requiredHeaders: {},
            bodyMatch: { mode: payload.matching?.bodyValidationMode ?? 'none' },
          };
          routes.value.push(route);

          // If a default example name or status is provided, create and attach it
          const defaultName = payload.defaultExampleName ?? 'Default';
          const status = payload.defaultStatusPreferred ?? 200;
          const exId = genId('ex');
          const example: MockExample = {
            id: exId,
            routeId: routeId,
            name: defaultName,
            status,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ok: true }, null, 2),
          };
          examples.value.push(example);
          updateRoute(routeId, { defaultExampleId: exId });
        }
      }
    } catch {
      // ignore best-effort derivation errors
    }

    saveToLocal();
    return id;
  };

  const createMockWithNewCollection = (payload: CreateWithNewCollectionPayload) => {
    const id = genId('mock');
    const mock: MockServer = {
      id,
      name: payload.name,
      baseUrl: buildBaseUrl(payload.name, id),
      visibility: payload.visibility ?? 'public',
      runtime: {
        latencyMode: payload.latency?.mode ?? 'none',
        fixedMs: payload.latency?.fixedMs,
        minMs: payload.latency?.minMs,
        maxMs: payload.latency?.maxMs,
      },
      environmentId: null,
    };
    mocks.value.push(mock);

    // Optional environment scoped to this mock (local concept for demo)
    if (payload.environment) {
      const envId = genId('env');
      environments.value.push({
        id: envId,
        name: payload.environment.name || `${payload.collectionName} Env`,
        variables: payload.environment.variables || [],
      });
      mock.environmentId = envId;
      updateMock(id, { environmentId: envId });
    }

    // Starter endpoints -> routes + examples
    const starters = payload.starterEndpoints ?? [];
    for (const s of starters) {
      const routeId = genId('route');
      const route: MockRoute = {
        id: routeId,
        mockId: id,
        method: (s.method || 'GET').toUpperCase(),
        pathPattern: s.path || '/path',
        priority: 0,
        defaultExampleId: undefined,
        requiredHeaders: {},
        bodyMatch: { mode: 'none' },
      };
      routes.value.push(route);

      const exId = genId('ex');
      const example: MockExample = {
        id: exId,
        routeId,
        name: s.exampleName || 'Default',
        status: s.status ?? 200,
        headers: { 'Content-Type': 'application/json' },
        body: s.body ?? JSON.stringify({ ok: true }, null, 2),
      };
      examples.value.push(example);
      updateRoute(routeId, { defaultExampleId: exId });
    }

    saveToLocal();
    // persist new mock + optional env/routes/examples
    saveToLocal();
    return id;
  };

  const updateMock = (mockId: string, patch: Partial<MockServer>) => {
    mocks.value = mocks.value.map(m => (m.id === mockId ? { ...m, ...patch } : m));
    saveToLocal();
  };

  // Helper to coordinate UI
  const openMockDetail = (mockId: string) => {
    const ui = useUIStore();
    ui.openMockDetailPage(mockId);
  };

  const createRoute = (mockId: string, routeData: Omit<MockRoute, 'id' | 'mockId'>) => {
    const id = genId('route');
    routes.value.push({ ...routeData, id, mockId });
    saveToLocal();
    return id;
  };

  const updateRoute = (routeId: string, patch: Partial<MockRoute>) => {
    routes.value = routes.value.map(r => (r.id === routeId ? { ...r, ...patch } : r));
    saveToLocal();
  };

  const deleteRoute = (routeId: string) => {
    // Remove examples tied to this route
    const toDelete = examples.value.filter(e => e.routeId === routeId).map(e => e.id);
    examples.value = examples.value.filter(e => e.routeId !== routeId);
    routes.value = routes.value.filter(r => r.id !== routeId);

    // Clean up any defaultExampleId references already removed above via routes update
    for (const r of routes.value) {
      if (toDelete.includes(r.defaultExampleId || '')) {
        r.defaultExampleId = null;
      }
    }
    saveToLocal();
  };

  const createExample = (routeId: string, data: Omit<MockExample, 'id' | 'routeId'>) => {
    const id = genId('ex');
    examples.value.push({ ...data, id, routeId });
    saveToLocal();
    return id;
  };

  const updateExample = (exampleId: string, patch: Partial<MockExample>) => {
    examples.value = examples.value.map(e => (e.id === exampleId ? { ...e, ...patch } : e));
    saveToLocal();
  };

  const deleteExample = (exampleId: string) => {
    examples.value = examples.value.filter(e => e.id !== exampleId);
    // Clear default reference if any route used this example
    routes.value = routes.value.map(r => (r.defaultExampleId === exampleId ? { ...r, defaultExampleId: null } : r));
    saveToLocal();
  };

  return {
    // state
    mocks,
    routes,
    examples,
    environments,
    // getters
    getMockById,
    routesByMock,
    examplesByRoute,
    // actions
    rehydrate,
    seedDemoData,
    createMockFromCollection,
    createMockWithNewCollection,
    updateMock,
    openMockDetail,
    createRoute,
    updateRoute,
    deleteRoute,
    createExample,
    updateExample,
    deleteExample,
  };
});