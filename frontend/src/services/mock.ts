import { useMockStore } from '../stores/mock';
import { useWorkspaceStore } from '../stores/workspace';
import { useCollectionStore } from '../stores/collection';
import type { CreateFromCollectionPayload, CreateWithNewCollectionPayload } from '../stores/mock';
import type { MockServer, MockRoute, MockExample } from '../types';

const API_BASE: string =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE_URL) ||
  'http://localhost:4000/v1';

function getToken(): string | null {
  try {
    return (
      localStorage.getItem('access_token') ||
      localStorage.getItem('sb-access-token') ||
      localStorage.getItem('token') ||
      null
    );
  } catch {
    return null;
  }
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  if (!token) {
    console.debug('[services/mock] http: no token; request may fail', { path });
  }
  console.debug('[services/mock] http: request', { path, method: (init?.method || 'GET') });

  const res = await fetch(`${API_BASE}${path}`, { headers, ...init });
  if (!res.ok) {
    console.warn('[services/mock] http: non-ok response', { path, status: res.status, statusText: res.statusText });
    let message = `${res.status} ${res.statusText}`;
    try {
      const err = await res.json();
      if (err?.error?.message) message = err.error.message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as unknown as T;
  }
  return (await res.json()) as T;
}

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
    try {
      return localStorage.getItem('workspaceId');
    } catch {
      return null;
    }
  }
}

function mapMock(row: any): MockServer {
  const mode = (row.runtime_latency_mode as 'none' | 'fixed' | 'range') || 'none';
  return {
    id: row.id,
    name: row.name,
    baseUrl: row.base_url,
    visibility: row.visibility,
    runtime: {
      latencyMode: mode,
      fixedMs: row.fixed_ms ?? undefined,
      minMs: row.min_ms ?? undefined,
      maxMs: row.max_ms ?? undefined,
    },
    environmentId: row.environment_id ?? null,
  };
}

function mapRoute(row: any): MockRoute {
  return {
    id: row.id,
    mockId: row.mock_id,
    method: row.method,
    pathPattern: row.path_pattern,
    priority: row.priority ?? 0,
    requiredHeaders: row.required_headers ?? {},
    bodyMatch: row.body_match ?? { mode: 'none' },
    defaultExampleId: row.default_example_id ?? null,
  };
}

function mapExample(row: any): MockExample {
  return {
    id: row.id,
    routeId: row.route_id,
    name: row.name,
    status: row.status,
    headers: row.headers ?? {},
    body: row.body ?? '',
  };
}

// List mocks (requires workspaceId). Falls back to in-memory store if no workspace or API failure.
export async function listMocks(): Promise<MockServer[]> {
  const store = useMockStore();
  const workspaceId = resolveWorkspaceId();
  const hasToken = !!getToken();
  console.debug('[services/mock] listMocks', { workspaceId, hasToken });

  if (!workspaceId) {
    console.debug('[services/mock] listMocks: no workspaceId => returning local store');
    return store.mocks;
  }
  if (!hasToken) {
    // Offline/off-auth: do not attempt backend; rely on local persistence
    console.debug('[services/mock] listMocks: no token => returning local store');
    return store.mocks;
  }
  try {
    const rows = await http<any[]>(`/mocks?workspaceId=${encodeURIComponent(workspaceId)}`);
    const mapped = rows.map(mapMock);
    (store as any).mocks = mapped;
    return mapped;
  } catch (e) {
    console.warn('[services/mock] listMocks fallback:', e);
    return store.mocks;
  }
}

export async function getMockDetail(mockId: string): Promise<MockServer | null> {
  const store = useMockStore();
  try {
    const row = await http<any>(`/mocks/${encodeURIComponent(mockId)}`);
    const mapped = mapMock(row);
    const idx = store.mocks.findIndex(m => m.id === mapped.id);
    if (idx >= 0) {
      (store as any).mocks = store.mocks.map(m => (m.id === mapped.id ? mapped : m));
    } else {
      (store as any).mocks = [...store.mocks, mapped];
    }
    return mapped;
  } catch (e) {
    console.warn('[services/mock] getMockDetail fallback:', e);
    return store.mocks.find(m => m.id === mockId) || null;
  }
}

export async function listRoutes(mockId: string): Promise<MockRoute[]> {
  const store = useMockStore();
  try {
    const rows = await http<any[]>(`/mocks/${encodeURIComponent(mockId)}/routes`);
    const mapped = rows.map(mapRoute);
    (store as any).routes = [...store.routes.filter(r => r.mockId !== mockId), ...mapped];
    return mapped;
  } catch (e) {
    console.warn('[services/mock] listRoutes fallback:', e);
    return store.routes.filter(r => r.mockId === mockId);
  }
}

export async function listExamples(routeId: string): Promise<MockExample[]> {
  const store = useMockStore();
  const route = store.routes.find(r => r.id === routeId);
  const mockId = route?.mockId;
  if (!mockId) {
    // cannot call backend without mockId; fallback
    return store.examples.filter(e => e.routeId === routeId);
  }
  try {
    const rows = await http<any[]>(
      `/mocks/${encodeURIComponent(mockId)}/routes/${encodeURIComponent(routeId)}/examples`
    );
    const mapped = rows.map(mapExample);
    (store as any).examples = [
      ...store.examples.filter(e => e.routeId !== routeId),
      ...mapped,
    ];
    return mapped;
  } catch (e) {
    console.warn('[services/mock] listExamples fallback:', e);
    return store.examples.filter(e => e.routeId === routeId);
  }
}

export async function createFromCollection(payload: CreateFromCollectionPayload): Promise<string> {
  const store = useMockStore();
  const workspaceId = resolveWorkspaceId();
  if (!workspaceId) {
    // Fallback to in-memory if no workspace context yet
    return store.createMockFromCollection(payload);
  }
  try {
    const body: any = {
      workspaceId,
      name: payload.name,
      visibility: payload.visibility,
      collectionId: payload.collectionId,
      collectionVersionTag: payload.versionTag ?? null,
      environmentId: payload.environmentId ?? null,
      runtime: {
        latency: {
          mode: payload.latency?.mode ?? 'none',
          fixedMs: payload.latency?.fixedMs,
          minMs: payload.latency?.minMs,
          maxMs: payload.latency?.maxMs,
        },
      },
      defaultExampleStrategy: payload.defaultExampleStrategy,
      defaultExampleName: payload.defaultExampleName,
      statusPreferred: payload.defaultStatusPreferred,
    };

    const row = await http<any>(`/mocks`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    const mapped = mapMock(row);
    (store as any).mocks = [...store.mocks, mapped];
    return mapped.id;
  } catch (e) {
    console.warn('[services/mock] createFromCollection fallback:', e);
    return store.createMockFromCollection(payload);
  }
}

async function upsertLocalCollectionWithStarters(
  collectionName: string,
  starters?: Array<{ method?: string; path?: string; body?: string }>
) {
  try {
    const coll = useCollectionStore();
    try { await (coll as any).fetchCollections?.(); } catch {}
    const lower = String(collectionName || '').trim().toLowerCase();
    let target = Array.isArray((coll as any).collections?.value)
      ? (coll as any).collections.value.find((c: any) => String(c?.name || '').trim().toLowerCase() === lower)
      : null;
    let collectionId: string | null = target?.id || null;
    if (!collectionId) {
      const createdId = await (coll as any).createCollection(collectionName);
      try { await (coll as any).fetchCollections?.(); } catch {}
      target = Array.isArray((coll as any).collections?.value)
        ? (coll as any).collections.value.find((c: any) => String(c?.name || '').trim().toLowerCase() === lower)
        : null;
      collectionId = target?.id || (typeof createdId === 'string' ? createdId : null);
    }
    if (collectionId) {
      const list = (Array.isArray(starters) && starters.length > 0)
        ? starters
        : [{ method: 'GET', path: '/', body: '{"ok":true}' }];
      for (const s of list) {
        const method = String(s?.method || 'GET').toUpperCase();
        const path = String(s?.path || '/');
        const body = s?.body ?? '';
        const req: any = {
          name: `${method} ${path}`,
          method,
          url: path,
          headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
          params: [],
          body,
          bodyType: 'raw',
          authType: 'none',
          authConfig: {},
          preScript: '',
          postScript: '',
        };
        try { await (coll as any).addRequestToCollection(collectionId, req); } catch {}
      }
    }
  } catch {}
}
export async function createWithNewCollection(payload: CreateWithNewCollectionPayload): Promise<string> {
  const store = useMockStore();
  const workspaceId = resolveWorkspaceId();
  const hasToken = !!getToken();
  console.debug('[services/mock] createWithNewCollection init', { workspaceId, hasToken });
  if (!workspaceId) {
    console.debug('[services/mock] createWithNewCollection: no workspaceId -> using local store fallback');
    await upsertLocalCollectionWithStarters(payload.collectionName, payload.starterEndpoints);
    return store.createMockWithNewCollection(payload);
  }
  try {
    const body: any = {
      workspaceId,
      name: payload.name,
      visibility: payload.visibility ?? 'public',
      newCollection: { name: payload.collectionName },
      runtime: {
        latency: {
          mode: payload.latency?.mode ?? 'none',
          fixedMs: payload.latency?.fixedMs,
          minMs: payload.latency?.minMs,
          maxMs: payload.latency?.maxMs,
        },
      },
      // Note: optional environment creation is not handled by be-api in this route yet
    };
    console.debug('[services/mock] createWithNewCollection request body', body);

    const row = await http<any>(`/mocks`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    const mapped = mapMock(row);
    console.debug('[services/mock] createWithNewCollection response', { id: mapped.id });
    (store as any).mocks = [...store.mocks, mapped];
    // Mirror collection and starter requests locally so UI shows it
    await upsertLocalCollectionWithStarters(payload.collectionName, payload.starterEndpoints);
    return mapped.id;
  } catch (e) {
    console.warn('[services/mock] createWithNewCollection fallback:', e);
    await upsertLocalCollectionWithStarters(payload.collectionName, payload.starterEndpoints);
    return store.createMockWithNewCollection(payload);
  }
}

export async function updateRuntimeSettings(
  mockId: string,
  patch: Partial<Pick<MockServer, 'runtime' | 'visibility' | 'environmentId'>>
): Promise<void> {
  const store = useMockStore();
  try {
    const body: any = {};
    if (patch.visibility) body.visibility = patch.visibility;
    if ('environmentId' in patch) body.environmentId = patch.environmentId ?? null;
    if (patch.runtime) {
      body.runtime = {
        latency: {
          mode: patch.runtime.latencyMode,
          fixedMs: patch.runtime.fixedMs,
          minMs: patch.runtime.minMs,
          maxMs: patch.runtime.maxMs,
        },
      };
    }
    const row = await http<any>(`/mocks/${encodeURIComponent(mockId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    const mapped = mapMock(row);
    (store as any).mocks = store.mocks.map(m => (m.id === mapped.id ? mapped : m));
  } catch (e) {
    console.warn('[services/mock] updateRuntimeSettings fallback (store only):', e);
    store.updateMock(mockId, patch as any);
  }
}
// Backend-backed CRUD for routes and examples (with store fallbacks)

export async function createRoute(
  mockId: string,
  routeData: Omit<MockRoute, 'id' | 'mockId'>
): Promise<string> {
  const store = useMockStore();
  try {
    const body: any = {
      method: routeData.method,
      pathPattern: routeData.pathPattern,
      priority: routeData.priority ?? 0,
      requiredHeaders: routeData.requiredHeaders ?? {},
      bodyMatch: routeData.bodyMatch ?? null,
      defaultExampleId: routeData.defaultExampleId ?? null,
    };
    const row = await http<any>(`/mocks/${encodeURIComponent(mockId)}/routes`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    const mapped = mapRoute(row);
    (store as any).routes = [...store.routes, mapped];
    return mapped.id;
  } catch (e) {
    console.warn('[services/mock] createRoute fallback:', e);
    return store.createRoute(mockId, routeData as any);
  }
}

export async function updateRoute(
  mockId: string,
  routeId: string,
  patch: Partial<MockRoute>
): Promise<void> {
  const store = useMockStore();
  try {
    const body: any = {};
    if (patch.method) body.method = patch.method;
    if (patch.pathPattern) body.pathPattern = patch.pathPattern;
    if (typeof patch.priority === 'number') body.priority = patch.priority;
    if (patch.requiredHeaders !== undefined) body.requiredHeaders = patch.requiredHeaders;
    if (patch.bodyMatch !== undefined) body.bodyMatch = patch.bodyMatch;
    if (patch.defaultExampleId !== undefined) body.defaultExampleId = patch.defaultExampleId;

    const row = await http<any>(
      `/mocks/${encodeURIComponent(mockId)}/routes/${encodeURIComponent(routeId)}`,
      { method: 'PATCH', body: JSON.stringify(body) }
    );
    const mapped = mapRoute(row);
    (store as any).routes = store.routes.map(r => (r.id === routeId ? mapped : r));
  } catch (e) {
    console.warn('[services/mock] updateRoute fallback:', e);
    store.updateRoute(routeId, patch as any);
  }
}

export async function deleteRoute(mockId: string, routeId: string): Promise<void> {
  const store = useMockStore();
  try {
    await http<void>(`/mocks/${encodeURIComponent(mockId)}/routes/${encodeURIComponent(routeId)}`, {
      method: 'DELETE',
    });
    // Mirror store cleanup semantics
    const toDelete = store.examples.filter(e => e.routeId === routeId).map(e => e.id);
    (store as any).examples = store.examples.filter(e => e.routeId !== routeId);
    (store as any).routes = store.routes.filter(r => r.id !== routeId);
    (store as any).routes = store.routes.map(r =>
      toDelete.includes((r as any).defaultExampleId || '') ? { ...r, defaultExampleId: null } : r
    );
  } catch (e) {
    console.warn('[services/mock] deleteRoute fallback:', e);
    store.deleteRoute(routeId);
  }
}

export async function createExample(
  mockId: string,
  routeId: string,
  data: Omit<MockExample, 'id' | 'routeId'>
): Promise<string> {
  const store = useMockStore();
  try {
    const body: any = {
      name: data.name,
      status: data.status,
      headers: data.headers ?? {},
      body: typeof data.body === 'string' ? data.body : JSON.stringify(data.body ?? '', null, 2),
    };
    const row = await http<any>(
      `/mocks/${encodeURIComponent(mockId)}/routes/${encodeURIComponent(routeId)}/examples`,
      { method: 'POST', body: JSON.stringify(body) }
    );
    const mapped = mapExample(row);
    (store as any).examples = [...store.examples, mapped];
    return mapped.id;
  } catch (e) {
    console.warn('[services/mock] createExample fallback:', e);
    return store.createExample(routeId, data as any);
  }
}

export async function updateExample(
  mockId: string,
  routeId: string,
  exampleId: string,
  patch: Partial<MockExample>
): Promise<void> {
  const store = useMockStore();
  try {
    const body: any = {};
    if (patch.name !== undefined) body.name = patch.name;
    if (typeof patch.status === 'number') body.status = patch.status;
    if (patch.headers !== undefined) body.headers = patch.headers;
    if (patch.body !== undefined) {
      body.body = typeof patch.body === 'string' ? patch.body : JSON.stringify(patch.body, null, 2);
    }
    const row = await http<any>(
      `/mocks/${encodeURIComponent(mockId)}/routes/${encodeURIComponent(routeId)}/examples/${encodeURIComponent(exampleId)}`,
      { method: 'PATCH', body: JSON.stringify(body) }
    );
    const mapped = mapExample(row);
    (store as any).examples = store.examples.map(e => (e.id === exampleId ? mapped : e));
  } catch (e) {
    console.warn('[services/mock] updateExample fallback:', e);
    store.updateExample(exampleId, patch as any);
  }
}

export async function deleteExample(
  mockId: string,
  routeId: string,
  exampleId: string
): Promise<void> {
  const store = useMockStore();
  try {
    await http<void>(
      `/mocks/${encodeURIComponent(mockId)}/routes/${encodeURIComponent(routeId)}/examples/${encodeURIComponent(exampleId)}`,
      { method: 'DELETE' }
    );
    (store as any).examples = store.examples.filter(e => e.id !== exampleId);
    (store as any).routes = store.routes.map(r =>
      r.defaultExampleId === exampleId ? { ...r, defaultExampleId: null } : r
    );
  } catch (e) {
    console.warn('[services/mock] deleteExample fallback:', e);
    store.deleteExample(exampleId);
  }
}