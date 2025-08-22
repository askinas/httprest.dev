/**
 * Runtime handler for mock requests.
 *
 * cURL examples:
 * - Public mock:
 *   curl http://localhost:4500/m/{mockId}/products
 *
 * - Private with API key:
 *   curl -H "x-api-key: msk_live_xxx" http://localhost:4500/m/{mockId}/products
 *
 * - Example selection:
 *   curl -H "x-mock-example: Empty Cart" http://localhost:4500/m/{mockId}/cart
 *   curl -H "x-mock-status: 404" http://localhost:4500/m/{mockId}/products/xyz
 *
 * - Debug:
 *   curl "http://localhost:4500/m/{mockId}/products?debug=true" -v
 */

import type { Request, Response } from 'express';
import { getApiKeysByMock, getEnvironment, getExamplesByRoute, getMockById, getRoutesByMock, insertLog } from './supabase';
import type { Example, Mock, ResolvedEnv, Route, UUID } from './types';
import { cacheKeys, getCached, setCached } from './cache';
import { ensureAuthorized } from './auth';
import { normalizeHeaders as normalizeReqHeaders, redactSecrets, renderHeaders, renderTemplate } from './templating';
import { findBestRoute, selectExample } from './matching';

const BASE_HOST = process.env.RUNTIME_BASE_HOST || 'mock.httprest.dev';

type AnyHeaders = Record<string, string>;
type AnyQuery = Record<string, string | string[]>;

function getMockIdFromHost(hostHeader: string | undefined): string | null {
  if (!hostHeader) return null;
  const host = hostHeader.split(':')[0].toLowerCase();
  // Expect pattern: {mockId}.{BASE_HOST}
  if (!BASE_HOST) return null;
  const base = BASE_HOST.toLowerCase();
  if (host === base) return null;
  if (host.endsWith('.' + base)) {
    const firstLabel = host.slice(0, -(base.length + 1));
    if (firstLabel) return firstLabel;
  }
  return null;
}

function getPathAfterPrefix(path: string, mockId: string): string {
  // remove leading "/m/{mockId}" if present
  const prefix = `/m/${mockId}`;
  if (path === prefix) return '/';
  if (path.startsWith(prefix + '/')) {
    return path.slice(prefix.length);
  }
  return path;
}

async function loadMock(mockId: UUID): Promise<Mock | null> {
  const ck = cacheKeys.mock(mockId);
  const cached = getCached<Mock>(ck);
  if (cached) return cached;
  const mock = await getMockById(mockId);
  if (mock) setCached(ck, mock);
  return mock;
}

async function loadRoutes(mockId: UUID): Promise<Route[]> {
  const ck = cacheKeys.routes(mockId);
  const cached = getCached<Route[]>(ck);
  if (cached) return cached;
  const routes = await getRoutesByMock(mockId);
  setCached(ck, routes);
  return routes;
}

async function loadExamples(routeId: UUID): Promise<Example[]> {
  const ck = cacheKeys.examples(routeId);
  const cached = getCached<Example[]>(ck);
  if (cached) return cached;
  const ex = await getExamplesByRoute(routeId);
  setCached(ck, ex);
  return ex;
}

async function loadEnvironment(envId: UUID | null): Promise<ResolvedEnv> {
  if (!envId) return { values: {}, secretKeys: new Set<string>() };
  const ck = cacheKeys.environment(envId);
  const cached = getCached<ResolvedEnv>(ck);
  if (cached) return cached;
  const env = await getEnvironment(envId);
  const values: Record<string, string> = {};
  const secretKeys = new Set<string>();
  if (env?.variables) {
    for (const v of env.variables) {
      values[v.key] = v.value;
      if (v.secret) secretKeys.add(v.key);
    }
  }
  const resolved: ResolvedEnv = { values, secretKeys };
  setCached(ck, resolved);
  return resolved;
}

function mergeEnvWithOverrides(resolved: ResolvedEnv, headers: AnyHeaders): ResolvedEnv {
  const merged: Record<string, string> = { ...resolved.values };
  const prefix = 'x-mock-var-';
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase().startsWith(prefix)) {
      const varKey = k.slice(prefix.length);
      if (varKey) merged[varKey] = v;
    }
  }
  return { values: merged, secretKeys: resolved.secretKeys };
}

function toQueryRecord(qs: any): AnyQuery {
  // Express query is ParsedQs; map to string | string[]
  const out: AnyQuery = {};
  for (const [k, v] of Object.entries(qs || {})) {
    if (Array.isArray(v)) out[k] = v.map((x) => String(x));
    else if (v != null && typeof v === 'object') {
      // flatten simple objects by JSON
      out[k] = JSON.stringify(v);
    } else if (v != null) out[k] = String(v);
  }
  return out;
}

function sleep(ms: number): Promise<void> {
  return new Promise((res) => setTimeout(res, ms));
}

function computeLatencyMs(mock: Mock): number {
  const mode = mock.runtime_latency_mode;
  if (mode === 'none') return 0;
  if (mode === 'fixed') return Math.max(0, mock.fixed_ms ?? 0);
  if (mode === 'range') {
    const min = Math.max(0, mock.min_ms ?? 0);
    const max = Math.max(min, mock.max_ms ?? min);
    if (max <= min) return min;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  return 0;
}

export async function runtimeHandler(req: Request, res: Response) {
  const start = Date.now();
  try {
    const method = req.method.toUpperCase();
    const hostHeader = req.headers['host'] ? String(req.headers['host']) : undefined;

    // Derive mockId
    let mockId: string | null = null;
    // from route param
    if (typeof (req as any).params?.mockId === 'string') {
      mockId = (req as any).params.mockId;
    }
    // from host if not present
    if (!mockId) {
      mockId = getMockIdFromHost(hostHeader);
    }
    if (!mockId) {
      res.status(400).json({ error: 'Mock ID not found in host or path' });
      return;
    }

    // Determine path for matching
    let reqPath = req.path;
    if ((req as any).params?.mockId) {
      reqPath = getPathAfterPrefix(req.originalUrl?.split('?')[0] || req.path, mockId);
    }

    const headersNorm = normalizeReqHeaders(req.headers as Record<string, unknown>);
    const queryNorm = toQueryRecord(req.query);

    // Load data
    const mock = await loadMock(mockId);
    if (!mock) {
      res.status(404).json({ error: 'Mock not found' });
      return;
    }

    // Auth if private
    const auth = await ensureAuthorized({ mock, headers: headersNorm, query: queryNorm });
    if (!auth.ok) {
      res.status(auth.status).json({ error: auth.message });
      return;
    }

    // Environment
    const boundEnv = await loadEnvironment(mock.environment_id);
    const resolvedEnv = mergeEnvWithOverrides(boundEnv, headersNorm);

    // Routes and matching
    const routes = await loadRoutes(mock.id);
    const bodyRaw = typeof req.body === 'string' ? req.body : (req.body ? JSON.stringify(req.body) : undefined);
    const candidate = findBestRoute({
      routes,
      method,
      path: reqPath,
      headers: headersNorm,
      bodyRaw
    });

    if (!candidate) {
      const latencyMs = computeLatencyMs(mock);
      if (latencyMs) await sleep(latencyMs);
      const debug = String(queryNorm['debug'] ?? '').toLowerCase() === 'true';
      if (debug) {
        res.set('x-mock-info', JSON.stringify({ match: 'none', method, path: reqPath }));
      }
      res.status(404).json({ error: 'Mock Route Not Found' });
      // Log miss
      await insertLog({
        mock_id: mock.id,
        method,
        path: reqPath,
        status: 404,
        example_id: null,
        latency_ms: Date.now() - start + latencyMs,
        route_id: null,
        error: 'NO_ROUTE',
        req_headers: redactSecrets(headersNorm, resolvedEnv.secretKeys),
        req_query: redactSecrets(queryNorm, resolvedEnv.secretKeys),
        req_body: bodyRaw ?? null
      }).catch(() => {});
      return;
    }

    // Examples
    const examples = await loadExamples(candidate.route.id);
    const selection = selectExample({
      examples,
      route: candidate.route,
      headers: headersNorm,
      query: queryNorm
    });

    if (!selection.example) {
      const latencyMs = computeLatencyMs(mock);
      if (latencyMs) await sleep(latencyMs);
      const debug = String(queryNorm['debug'] ?? '').toLowerCase() === 'true';
      if (debug) {
        res.set(
          'x-mock-info',
          JSON.stringify({ match: 'route_found_example_missing', routeId: candidate.route.id, method, path: reqPath })
        );
      }
      res.status(404).json({ error: 'Example not found' });
      await insertLog({
        mock_id: mock.id,
        method,
        path: reqPath,
        status: 404,
        example_id: null,
        latency_ms: Date.now() - start + latencyMs,
        route_id: candidate.route.id,
        error: 'NO_EXAMPLE',
        req_headers: redactSecrets(headersNorm, resolvedEnv.secretKeys),
        req_query: redactSecrets(queryNorm, resolvedEnv.secretKeys),
        req_body: bodyRaw ?? null
      }).catch(() => {});
      return;
    }

    // Prepare templating context
    const ctx = {
      env: resolvedEnv.values,
      request: {
        path: candidate.params,
        query: queryNorm,
        header: headersNorm,
        method: req.method,
        url: req.originalUrl
      }
    };

    const renderedHeaders = renderHeaders(selection.example.headers || {}, ctx);
    const renderedBody = renderTemplate(selection.example.body || '', ctx);

    const latencyMs = computeLatencyMs(mock);
    if (latencyMs) await sleep(latencyMs);

    const debug = String(queryNorm['debug'] ?? '').toLowerCase() === 'true';
    if (debug) {
      res.set(
        'x-mock-info',
        JSON.stringify({
          routeId: candidate.route.id,
          exampleId: selection.example.id,
          matchScore: candidate.score,
          wildcards: candidate.wildcards,
          staticSegments: candidate.staticSegments,
          latencyMs
        })
      );
    }

    // Apply headers
    for (const [k, v] of Object.entries(renderedHeaders)) {
      res.set(k, v);
    }

    // Default content-type if not provided
    if (!Object.keys(renderedHeaders).some((h) => h.toLowerCase() === 'content-type')) {
      res.set('Content-Type', 'application/json; charset=utf-8');
    }

    res.status(selection.example.status).send(renderedBody);

    // Log
    await insertLog({
      mock_id: mock.id,
      method,
      path: reqPath,
      status: selection.example.status,
      example_id: selection.example.id,
      latency_ms: Date.now() - start,
      route_id: candidate.route.id,
      error: null,
      req_headers: redactSecrets(headersNorm, resolvedEnv.secretKeys),
      req_query: redactSecrets(queryNorm, resolvedEnv.secretKeys),
      req_body: bodyRaw ?? null
    }).catch(() => {});
  } catch (err: any) {
    const msg = err?.message || 'Runtime error';
    // eslint-disable-next-line no-console
    console.error('[runtime] error', msg);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}