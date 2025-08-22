/**
 * Mock Admin API Router
 *
 * curl smoke tests:
 * - List mocks in workspace:
 *   curl -H "Authorization: Bearer $JWT" "http://localhost:4000/v1/mocks?workspaceId=00000000-0000-0000-0000-000000000000"
 *
 * - Create mock from existing collection:
 *   curl -X POST -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \
 *     -d '{"workspaceId":"<ws-id>","name":"Catalog","visibility":"public","collectionId":"<collection-id>","runtime":{"latency":{"mode":"fixed","fixedMs":50}},"defaultExampleStrategy":"first"}' \
 *     http://localhost:4000/v1/mocks
 *
 * - Create mock with new collection:
 *   curl -X POST -H "Authorization: Bearer $JWT" -H "Content-Type: application/json" \
 *     -d '{"workspaceId":"<ws-id>","name":"NewMock","visibility":"private","newCollection":{"name":"My New Collection"}}' \
 *     http://localhost:4000/v1/mocks
 *
 * - List routes:
 *   curl -H "Authorization: Bearer $JWT" "http://localhost:4000/v1/mocks/<mockId>/routes"
 *
 * Notes:
 * - All endpoints require Bearer JWT for the user; Supabase RLS enforces RBAC.
 * - No service-role bypass used here.
 */

import express from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config.js';
import { asyncHandler, sendJSON, sendError } from '../utils/http.js';
import { getTokenFromRequest } from '../middleware/auth.js';
import crypto from 'node:crypto';

type Json = Record<string, any>;

const router = express.Router();

// Helpers

function slugifyName(name: string) {
  return (name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
}

function buildBaseUrl(name: string, id: string) {
  const slug = slugifyName(name);
  const short = (id || '').replace(/-/g, '').slice(0, 6);
  return `https://${slug}-${short}.mock.httprest.dev`;
}

function getUserClient(req: express.Request): { client: SupabaseClient | null; token: string | null } {
  const token = getTokenFromRequest(req);
  if (!token) return { client: null, token: null };
  const client = createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  return { client, token };
}

function isUUID(v: any): v is string {
  return typeof v === 'string' && /^[0-9a-fA-F-]{36}$/.test(v);
}

function coerceString(v: any): string | null {
  if (typeof v === 'string') return v.trim();
  return null;
}

function parseLatency(body: any): { mode: 'none' | 'fixed' | 'range'; fixed_ms?: number | null; min_ms?: number | null; max_ms?: number | null } {
  // Accept either { runtime: { latency: { mode, fixedMs, minMs, maxMs } } } or flat in body.runtime
  const rt = body?.runtime || {};
  const lat = rt.latency || rt;
  const mode = (lat?.mode as string) || 'none';
  const fixedMs = lat?.fixedMs ?? lat?.fixed_ms ?? null;
  const minMs = lat?.minMs ?? lat?.min_ms ?? null;
  const maxMs = lat?.maxMs ?? lat?.max_ms ?? null;
  let m: 'none' | 'fixed' | 'range' = 'none';
  if (mode === 'fixed') m = 'fixed';
  else if (mode === 'range') m = 'range';
  return {
    mode: m,
    fixed_ms: m === 'fixed' ? (typeof fixedMs === 'number' ? Math.max(0, fixedMs) : null) : null,
    min_ms: m === 'range' ? (typeof minMs === 'number' ? Math.max(0, minMs) : null) : null,
    max_ms: m === 'range' ? (typeof maxMs === 'number' ? Math.max(0, maxMs) : null) : null
  };
}

function parseDefaultExamplePrefs(body: any): { strategy?: 'first' | 'named' | 'statusPreferred'; name?: string | null; status?: number | null } {
  const strategy = body?.defaultExampleStrategy || body?.runtime?.defaultExampleStrategy;
  const name = body?.defaultExampleName || body?.runtime?.defaultExampleName || null;
  const statusPreferred = body?.statusPreferred ?? body?.runtime?.statusPreferred ?? null;
  let s: 'first' | 'named' | 'statusPreferred' | undefined = undefined;
  if (strategy === 'first' || strategy === 'named' || strategy === 'statusPreferred') s = strategy;
  return { strategy: s, name: typeof name === 'string' ? name : null, status: typeof statusPreferred === 'number' ? statusPreferred : null };
}

function safeJson(v: any): Json | null {
  if (v == null) return null;
  if (typeof v === 'object') return v as Json;
  try {
    const p = JSON.parse(String(v));
    return typeof p === 'object' ? (p as Json) : null;
  } catch {
    return null;
  }
}

function parseLogQuery(q: string | undefined): { method?: string; status?: number; path?: string } {
  const out: { method?: string; status?: number; path?: string } = {};
  if (!q) return out;
  const parts = q.split(/\s+/).filter(Boolean);
  for (const p of parts) {
    const [k, ...rest] = p.split(':');
    const val = rest.join(':');
    if (!val) continue;
    if (k === 'method') out.method = val.toUpperCase();
    else if (k === 'status') {
      const n = parseInt(val, 10);
      if (!Number.isNaN(n)) out.status = n;
    } else if (k === 'path') out.path = val;
  }
  return out;
}

function sha256Hex(s: string) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

// Middleware to require auth on all routes in this router
router.use((req, res, next) => {
  const { client } = getUserClient(req);
  if (!client) return sendError(res, 401, 'UNAUTHORIZED', 'Missing or invalid token');
  (res.locals as any).supabase = client;
  next();
});

// GET /v1/mocks?workspaceId=UUID
router.get('/mocks', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const workspaceId = coerceString(req.query.workspaceId);
  if (!workspaceId || !isUUID(workspaceId)) {
    return sendError(res, 400, 'BAD_REQUEST', 'workspaceId (uuid) is required');
  }
  const { data, error } = await supabase
    .from('mocks')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[mocks.list] supabase error', error);
    return sendError(res, 500, 'INTERNAL', 'Failed to list mocks');
  }
  return sendJSON(res, 200, data || []);
}));

// POST /v1/mocks
router.post('/mocks', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;

  const body = req.body || {};
  const name = coerceString(body.name);
  const workspaceId = coerceString(body.workspaceId);
  const visibility = coerceString(body.visibility) as 'public' | 'private' | null;
  if (!workspaceId || !isUUID(workspaceId)) return sendError(res, 400, 'BAD_REQUEST', 'workspaceId (uuid) is required');
  if (!name) return sendError(res, 400, 'BAD_REQUEST', 'name is required');
  if (visibility !== 'public' && visibility !== 'private') return sendError(res, 400, 'BAD_REQUEST', 'visibility must be public|private');

  const collectionId = coerceString(body.collectionId);
  const collectionVersionTag = coerceString(body.collectionVersionTag) || null;
  const environmentId = body.environmentId ? coerceString(body.environmentId) : null;

  const { mode, fixed_ms, min_ms, max_ms } = parseLatency(body);
  const { strategy, name: defName, status } = parseDefaultExamplePrefs(body);

  // Ensure either existing collection or newCollection provided
  const hasExisting = !!(collectionId && isUUID(collectionId));
  const hasNew = !!body.newCollection && typeof body.newCollection?.name === 'string';
  console.debug('[mocks.create] flags', { hasExisting, hasNew, workspaceId, name, newCollectionName: body?.newCollection?.name });
  if (!hasExisting && !hasNew) {
    return sendError(res, 400, 'BAD_REQUEST', 'Provide collectionId or newCollection{name}');
  }

  // Optionally create new collection first
  let newCollectionId: string | null = null;
  if (hasNew) {
    const collId = crypto.randomUUID();
    const collName = String(body.newCollection.name).trim();
    if (!collName) return sendError(res, 400, 'BAD_REQUEST', 'newCollection.name required');

    const { error: collErr } = await supabase.from('collections').insert({
      id: collId,
      workspace_id: workspaceId,
      name: collName
    });
    if (collErr) {
      console.error('[mocks.create] insert collection error', collErr);
      // RLS violations will come back as 401/403 typically; normalize
      const code = String((collErr as any).code || '');
      if (code === '23505') return sendError(res, 409, 'CONFLICT', 'Collection already exists');
      return sendError(res, 403, 'FORBIDDEN', 'Not allowed to create collection in this workspace');
    }
    newCollectionId = collId;
    console.debug('[mocks.create] created collection', { id: collId, name: collName });
  }

  // Create mock
  const mockId = crypto.randomUUID();
  const effCollectionId = hasExisting ? (collectionId as string) : (newCollectionId as string);
  const baseUrl = buildBaseUrl(name, mockId);

  const insertRow: any = {
    id: mockId,
    workspace_id: workspaceId,
    collection_id: effCollectionId,
    collection_version_tag: collectionVersionTag,
    environment_id: environmentId,
    name,
    base_url: baseUrl,
    visibility,
    runtime_latency_mode: mode,
    fixed_ms,
    min_ms,
    max_ms,
    default_example_strategy: strategy ?? 'first',
    default_example_name: defName ?? null,
    status_preferred: status ?? null
  };

  const { data, error } = await supabase.from('mocks').insert(insertRow).select('*').single();
  if (error) {
    console.error('[mocks.create] insert mock error', error);
    const code = String((error as any).code || '');
    if (code === '23505') return sendError(res, 409, 'CONFLICT', 'Mock name already exists in this workspace');
    if ((error as any).hint?.includes('violates row-level security') || (error as any).message?.includes('permission')) {
      return sendError(res, 403, 'FORBIDDEN', 'Not allowed to create mock in this workspace');
    }
    return sendError(res, 500, 'INTERNAL', 'Failed to create mock');
  }
 
  console.debug('[mocks.create] created mock', { id: (data as any)?.id, collection_id: (data as any)?.collection_id });
  return sendJSON(res, 201, data);
}));

// GET /v1/mocks/:mockId
router.get('/mocks/:mockId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');
  const { data, error } = await supabase.from('mocks').select('*').eq('id', mockId).single();
  if (error) {
    if ((error as any).details?.includes('Results contain 0 rows')) return sendError(res, 404, 'NOT_FOUND', 'Mock not found');
    return sendError(res, 500, 'INTERNAL', 'Failed to fetch mock');
  }
  if (!data) return sendError(res, 404, 'NOT_FOUND', 'Mock not found');
  return sendJSON(res, 200, data);
}));

// PATCH /v1/mocks/:mockId
router.patch('/mocks/:mockId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  const body = req.body || {};
  const patch: any = {};
  if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
  if (body.visibility === 'public' || body.visibility === 'private') patch.visibility = body.visibility;
  if (body.environmentId === null) patch.environment_id = null;
  else if (typeof body.environmentId === 'string' && isUUID(body.environmentId)) patch.environment_id = body.environmentId;

  if (body.runtime) {
    const { mode, fixed_ms, min_ms, max_ms } = parseLatency({ runtime: body.runtime });
    patch.runtime_latency_mode = mode;
    patch.fixed_ms = fixed_ms ?? null;
    patch.min_ms = min_ms ?? null;
    patch.max_ms = max_ms ?? null;

    const { strategy, name, status } = parseDefaultExamplePrefs({ runtime: body.runtime });
    if (strategy) patch.default_example_strategy = strategy;
    if (name !== undefined) patch.default_example_name = name;
    if (status !== undefined) patch.status_preferred = status;
  } else {
    // Also accept top-level default example prefs
    const { strategy, name, status } = parseDefaultExamplePrefs(body);
    if (strategy) patch.default_example_strategy = strategy;
    if (name !== undefined) patch.default_example_name = name;
    if (status !== undefined) patch.status_preferred = status;
  }

  if (Object.keys(patch).length === 0) return sendError(res, 400, 'BAD_REQUEST', 'No valid fields to update');

  const { data, error } = await supabase.from('mocks').update(patch).eq('id', mockId).select('*').single();
  if (error) {
    if ((error as any).details?.includes('Results contain 0 rows')) return sendError(res, 404, 'NOT_FOUND', 'Mock not found');
    return sendError(res, 500, 'INTERNAL', 'Failed to update mock');
  }
  return sendJSON(res, 200, data);
}));

// DELETE /v1/mocks/:mockId
router.delete('/mocks/:mockId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  // Ensure exists (gives 404 under RLS when not accessible)
  const exists = await supabase.from('mocks').select('id').eq('id', mockId).single();
  if (exists.error) return sendError(res, 404, 'NOT_FOUND', 'Mock not found');

  const { error } = await supabase.from('mocks').delete().eq('id', mockId);
  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to delete mock');
  res.status(204).end();
}));

// Routes CRUD

// GET /v1/mocks/:mockId/routes
router.get('/mocks/:mockId/routes', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  const { data, error } = await supabase
    .from('routes')
    .select('*')
    .eq('mock_id', mockId)
    .order('priority', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to list routes');
  return sendJSON(res, 200, data || []);
}));

// POST /v1/mocks/:mockId/routes
router.post('/mocks/:mockId/routes', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  const b = req.body || {};
  const method = coerceString(b.method)?.toUpperCase();
  const pathPattern = coerceString(b.path_pattern) || coerceString(b.pathPattern);
  if (!method) return sendError(res, 400, 'BAD_REQUEST', 'method is required');
  if (!pathPattern) return sendError(res, 400, 'BAD_REQUEST', 'path_pattern/pathPattern is required');

  const toInsert: any = {
    mock_id: mockId,
    method,
    path_pattern: pathPattern,
    priority: typeof b.priority === 'number' ? b.priority : 0,
    required_headers: safeJson(b.required_headers ?? b.requiredHeaders) ?? {},
    body_match: safeJson(b.body_match ?? b.bodyMatch) ?? null,
    default_example_id: b.default_example_id ?? b.defaultExampleId ?? null
  };

  const { data, error } = await supabase.from('routes').insert(toInsert).select('*').single();
  if (error) {
    console.error('[routes.create] error', error);
    return sendError(res, 500, 'INTERNAL', 'Failed to create route');
  }
  return sendJSON(res, 201, data);
}));

// Helper to verify route belongs to mock
async function ensureRouteBelongs(client: SupabaseClient, mockId: string, routeId: string) {
  const { data, error } = await client.from('routes').select('id,mock_id').eq('id', routeId).single();
  if (error || !data) return { ok: false, error: 'Route not found' as const };
  if (data.mock_id !== mockId) return { ok: false, error: 'Route does not belong to this mock' as const };
  return { ok: true as const };
}

// GET /v1/mocks/:mockId/routes/:routeId
router.get('/mocks/:mockId/routes/:routeId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const { data, error } = await supabase.from('routes').select('*').eq('id', routeId).eq('mock_id', mockId).single();
  if (error || !data) return sendError(res, 404, 'NOT_FOUND', 'Route not found');
  return sendJSON(res, 200, data);
}));

// PATCH /v1/mocks/:mockId/routes/:routeId
router.patch('/mocks/:mockId/routes/:routeId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const chk = await ensureRouteBelongs(supabase, mockId, routeId);
  if (!chk.ok) return sendError(res, 404, 'NOT_FOUND', chk.error);

  const b = req.body || {};
  const patch: any = {};
  if (typeof b.method === 'string') patch.method = String(b.method).toUpperCase();
  if (typeof b.path_pattern === 'string') patch.path_pattern = b.path_pattern;
  if (typeof b.pathPattern === 'string') patch.path_pattern = b.pathPattern;
  if (typeof b.priority === 'number') patch.priority = b.priority;
  if (b.required_headers !== undefined || b.requiredHeaders !== undefined) patch.required_headers = safeJson(b.required_headers ?? b.requiredHeaders) ?? {};
  if (b.body_match !== undefined || b.bodyMatch !== undefined) patch.body_match = safeJson(b.body_match ?? b.bodyMatch);
  if (b.default_example_id !== undefined || b.defaultExampleId !== undefined) patch.default_example_id = b.default_example_id ?? b.defaultExampleId;

  if (Object.keys(patch).length === 0) return sendError(res, 400, 'BAD_REQUEST', 'No valid fields to update');

  const { data, error } = await supabase.from('routes').update(patch).eq('id', routeId).select('*').single();
  if (error || !data) return sendError(res, 500, 'INTERNAL', 'Failed to update route');
  return sendJSON(res, 200, data);
}));

// DELETE /v1/mocks/:mockId/routes/:routeId
router.delete('/mocks/:mockId/routes/:routeId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const chk = await ensureRouteBelongs(supabase, mockId, routeId);
  if (!chk.ok) return sendError(res, 404, 'NOT_FOUND', chk.error);

  const { error } = await supabase.from('routes').delete().eq('id', routeId);
  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to delete route');
  res.status(204).end();
}));

// Examples sub-resources

// GET /v1/mocks/:mockId/routes/:routeId/examples
router.get('/mocks/:mockId/routes/:routeId/examples', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const chk = await ensureRouteBelongs(supabase, mockId, routeId);
  if (!chk.ok) return sendError(res, 404, 'NOT_FOUND', chk.error);

  const { data, error } = await supabase.from('examples').select('*').eq('route_id', routeId).order('created_at', { ascending: true });
  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to list examples');
  return sendJSON(res, 200, data || []);
}));

// POST /v1/mocks/:mockId/routes/:routeId/examples
router.post('/mocks/:mockId/routes/:routeId/examples', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const chk = await ensureRouteBelongs(supabase, mockId, routeId);
  if (!chk.ok) return sendError(res, 404, 'NOT_FOUND', chk.error);

  const b = req.body || {};
  const name = coerceString(b.name);
  const status = typeof b.status === 'number' ? b.status : null;
  const headers = safeJson(b.headers) ?? {};
  const body = typeof b.body === 'string' ? b.body : JSON.stringify(b.body ?? '', null, 2);
  if (!name) return sendError(res, 400, 'BAD_REQUEST', 'name is required');
  if (status == null) return sendError(res, 400, 'BAD_REQUEST', 'status is required');

  const { data, error } = await supabase.from('examples').insert({
    route_id: routeId,
    name,
    status,
    headers,
    body
  }).select('*').single();

  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to create example');
  return sendJSON(res, 201, data);
}));

// GET /v1/mocks/:mockId/routes/:routeId/examples/:exampleId
router.get('/mocks/:mockId/routes/:routeId/examples/:exampleId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId, exampleId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId) || !isUUID(exampleId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const chk = await ensureRouteBelongs(supabase, mockId, routeId);
  if (!chk.ok) return sendError(res, 404, 'NOT_FOUND', chk.error);

  const { data, error } = await supabase.from('examples').select('*').eq('id', exampleId).eq('route_id', routeId).single();
  if (error || !data) return sendError(res, 404, 'NOT_FOUND', 'Example not found');
  return sendJSON(res, 200, data);
}));

// PATCH /v1/mocks/:mockId/routes/:routeId/examples/:exampleId
router.patch('/mocks/:mockId/routes/:routeId/examples/:exampleId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId, exampleId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId) || !isUUID(exampleId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const chk = await ensureRouteBelongs(supabase, mockId, routeId);
  if (!chk.ok) return sendError(res, 404, 'NOT_FOUND', chk.error);

  const b = req.body || {};
  const patch: any = {};
  if (typeof b.name === 'string') patch.name = b.name.trim();
  if (typeof b.status === 'number') patch.status = b.status;
  if (b.headers !== undefined) patch.headers = safeJson(b.headers) ?? {};
  if (b.body !== undefined) patch.body = typeof b.body === 'string' ? b.body : JSON.stringify(b.body, null, 2);

  if (Object.keys(patch).length === 0) return sendError(res, 400, 'BAD_REQUEST', 'No valid fields to update');

  const { data, error } = await supabase.from('examples').update(patch).eq('id', exampleId).eq('route_id', routeId).select('*').single();
  if (error || !data) return sendError(res, 500, 'INTERNAL', 'Failed to update example');
  return sendJSON(res, 200, data);
}));

// DELETE /v1/mocks/:mockId/routes/:routeId/examples/:exampleId
router.delete('/mocks/:mockId/routes/:routeId/examples/:exampleId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, routeId, exampleId } = req.params;
  if (!isUUID(mockId) || !isUUID(routeId) || !isUUID(exampleId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  const chk = await ensureRouteBelongs(supabase, mockId, routeId);
  if (!chk.ok) return sendError(res, 404, 'NOT_FOUND', chk.error);

  const { error } = await supabase.from('examples').delete().eq('id', exampleId).eq('route_id', routeId);
  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to delete example');
  res.status(204).end();
}));

// API Keys

// GET /v1/mocks/:mockId/keys
router.get('/mocks/:mockId/keys', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  const { data, error } = await supabase
    .from('api_keys')
    .select('id,mock_id,prefix,scopes,last_used_at,created_at')
    .eq('mock_id', mockId)
    .order('created_at', { ascending: false });

  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to list API keys');
  return sendJSON(res, 200, data || []);
}));

// POST /v1/mocks/:mockId/keys
router.post('/mocks/:mockId/keys', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  const b = req.body || {};
  const scopes = Array.isArray(b.scopes) ? b.scopes.map((s: any) => String(s)) : ['runtime:read'];

  // Generate plaintext once
  const rnd = crypto.randomBytes(16).toString('hex'); // 32 hex chars
  const plaintext = `msk_live_${rnd}`;
  const prefix = plaintext.slice(0, 16); // store short prefix
  const hashed = sha256Hex(plaintext);

  const { data, error } = await supabase
    .from('api_keys')
    .insert({ mock_id: mockId, prefix, hashed_key: hashed, scopes })
    .select('id,mock_id,prefix,scopes,created_at')
    .single();

  if (error) {
    if ((error as any).hint?.includes('violates row-level security') || (error as any).message?.includes('permission')) {
      return sendError(res, 403, 'FORBIDDEN', 'Not allowed to create keys (requires owner/admin)');
    }
    return sendError(res, 500, 'INTERNAL', 'Failed to create API key');
  }

  return sendJSON(res, 201, { ...data, plaintext });
}));

// DELETE /v1/mocks/:mockId/keys/:keyId
router.delete('/mocks/:mockId/keys/:keyId', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId, keyId } = req.params;
  if (!isUUID(mockId) || !isUUID(keyId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid ids');

  // Ensure key belongs to mock
  const k = await supabase.from('api_keys').select('id,mock_id').eq('id', keyId).single();
  if (k.error || !k.data || k.data.mock_id !== mockId) return sendError(res, 404, 'NOT_FOUND', 'Key not found');

  const { error } = await supabase.from('api_keys').delete().eq('id', keyId);
  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to revoke API key');
  res.status(204).end();
}));

// Logs

// GET /v1/mocks/:mockId/logs?limit=100&q=...
router.get('/mocks/:mockId/logs', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  const limit = Math.min(1000, Math.max(1, parseInt(String(req.query.limit ?? '100'), 10) || 100));
  const { method, status, path } = parseLogQuery(typeof req.query.q === 'string' ? req.query.q : undefined);

  let q = supabase.from('logs').select('*').eq('mock_id', mockId).order('ts', { ascending: false }).limit(limit);
  if (method) q = q.eq('method', method);
  if (typeof status === 'number') q = q.eq('status', status);
  if (path) q = q.ilike('path', `%${path}%`);

  const { data, error } = await q;
  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to fetch logs');
  return sendJSON(res, 200, data || []);
}));

// Analytics

// GET /v1/mocks/:mockId/analytics
router.get('/mocks/:mockId/analytics', asyncHandler(async (req, res) => {
  const supabase: SupabaseClient = (res.locals as any).supabase;
  const { mockId } = req.params;
  if (!isUUID(mockId)) return sendError(res, 400, 'BAD_REQUEST', 'Invalid mockId');

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Fetch limited set for simple aggregates
  const { data, error } = await supabase
    .from('logs')
    .select('status,latency_ms')
    .eq('mock_id', mockId)
    .gte('ts', since)
    .order('ts', { ascending: false })
    .limit(2000);

  if (error) return sendError(res, 500, 'INTERNAL', 'Failed to compute analytics');

  const byStatus: Record<string, number> = {};
  const latencies: number[] = [];

  for (const row of data || []) {
    const s = String((row as any).status);
    byStatus[s] = (byStatus[s] || 0) + 1;
    const l = (row as any).latency_ms;
    if (typeof l === 'number') latencies.push(l);
  }

  latencies.sort((a, b) => a - b);
  const pct = (p: number) => {
    if (latencies.length === 0) return 0;
    const idx = Math.floor((p / 100) * (latencies.length - 1));
    return latencies[Math.max(0, Math.min(latencies.length - 1, idx))];
  };

  const result = {
    window: '24h',
    totalRequests: (data || []).length,
    byStatus,
    p50LatencyMs: pct(50),
    p95LatencyMs: pct(95)
  };

  return sendJSON(res, 200, result);
}));

export const mocksRouter = router;