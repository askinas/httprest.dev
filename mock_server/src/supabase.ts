import type { ApiKey, Environment, Example, LogInsertEntry, Mock, Route, UUID, Variable } from './types';
import { fetch } from 'undici';

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL) {
  // eslint-disable-next-line no-console
  console.warn('[supabase] SUPABASE_URL is not set');
}
if (!SERVICE_ROLE) {
  // eslint-disable-next-line no-console
  console.warn('[supabase] SUPABASE_SERVICE_ROLE_KEY is not set');
}

const BASE = SUPABASE_URL ? new URL('/rest/v1/', SUPABASE_URL).toString().replace(/\/+$/, '/') : '';

function authHeaders() {
  return {
    apikey: SERVICE_ROLE,
    Authorization: `Bearer ${SERVICE_ROLE}`
  };
}

async function getJson<T>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
  if (!BASE) throw new Error('Supabase BASE URL not configured');
  const url = new URL(path, BASE);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, String(v));
    }
  }
  const resp = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      ...authHeaders(),
      Accept: 'application/json'
    }
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Supabase GET ${url.pathname} failed: ${resp.status} ${resp.statusText} - ${text}`);
  }
  return (await resp.json()) as T;
}

async function postJson<TReq extends object, TRes = unknown>(path: string, body: TReq, options?: { returnRepresentation?: boolean }): Promise<TRes> {
  if (!BASE) throw new Error('Supabase BASE URL not configured');
  const url = new URL(path, BASE);
  if (options?.returnRepresentation) {
    url.searchParams.set('select', '*');
    // Prefer representation ensures PostgREST returns the created rows
    // but not strictly required for logs insert
  }
  const resp = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      ...authHeaders(),
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Supabase POST ${url.pathname} failed: ${resp.status} ${resp.statusText} - ${text}`);
  }
  if (resp.status === 204) return undefined as unknown as TRes;
  const ct = resp.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return (await resp.json()) as TRes;
  }
  return undefined as unknown as TRes;
}

async function patchJson<TReq extends object, TRes = unknown>(path: string, params: Record<string, string>, body: TReq): Promise<TRes> {
  if (!BASE) throw new Error('Supabase BASE URL not configured');
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const resp = await fetch(url.toString(), {
    method: 'PATCH',
    headers: {
      ...authHeaders(),
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Supabase PATCH ${url.pathname} failed: ${resp.status} ${resp.statusText} - ${text}`);
  }
  if (resp.status === 204) return undefined as unknown as TRes;
  const ct = resp.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return (await resp.json()) as TRes;
  }
  return undefined as unknown as TRes;
}

// Data access functions

export async function getMockById(mockId: UUID): Promise<Mock | null> {
  type Row = Mock;
  const rows = await getJson<Row[]>('mocks', {
    id: `eq.${mockId}`,
    select: '*',
    limit: '1'
  });
  return rows[0] || null;
}

export async function getRoutesByMock(mockId: UUID): Promise<Route[]> {
  type Row = Route;
  const rows = await getJson<Row[]>('routes', {
    mock_id: `eq.${mockId}`,
    select: '*',
    order: 'priority.desc,created_at.asc'
  });
  return rows;
}

export async function getExamplesByRoute(routeId: UUID): Promise<Example[]> {
  type Row = Example;
  const rows = await getJson<Row[]>('examples', {
    route_id: `eq.${routeId}`,
    select: '*',
    order: 'created_at.asc'
  });
  return rows;
}

export async function getEnvironment(envId: UUID): Promise<Environment | null> {
  // environments
  type EnvRow = { id: UUID; workspace_id: UUID; name: string; created_at: string };
  const envRows = await getJson<EnvRow[]>('environments', {
    id: `eq.${envId}`,
    select: 'id,workspace_id,name,created_at',
    limit: '1'
  });
  const env = envRows[0];
  if (!env) return null;

  // variables
  type VarRow = { environment_id: UUID; key: string; value: string; secret: boolean };
  const vars = await getJson<VarRow[]>('environment_variables', {
    environment_id: `eq.${envId}`,
    select: 'environment_id,key,value,secret'
  });

  const mapped: Variable[] = vars.map((v) => ({
    environment_id: v.environment_id,
    key: v.key,
    value: v.value,
    secret: !!v.secret
  }));

  const result: Environment = {
    id: env.id,
    workspace_id: env.workspace_id,
    name: env.name,
    created_at: env.created_at,
    variables: mapped
  };
  return result;
}

export async function getApiKeysByMock(mockId: UUID): Promise<ApiKey[]> {
  type Row = ApiKey;
  const rows = await getJson<Row[]>('api_keys', {
    mock_id: `eq.${mockId}`,
    select: '*',
    order: 'created_at.asc'
  });
  return rows;
}

export async function touchApiKeyLastUsed(keyId: UUID): Promise<void> {
  await patchJson('api_keys', { id: `eq.${keyId}` }, { last_used_at: new Date().toISOString() });
}

export async function insertLog(entry: LogInsertEntry): Promise<void> {
  await postJson('logs', entry, { returnRepresentation: false });
}