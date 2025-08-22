import crypto from 'crypto';
import type { ApiKey, Mock } from './types';
import { getApiKeysByMock, touchApiKeyLastUsed } from './supabase';
import { cacheKeys, getCached, setCached } from './cache';

export type AuthResult =
  | { ok: true; key?: ApiKey }
  | { ok: false; status: 401 | 403; message: string };

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function extractProvidedKey(headers: Record<string, string>, query: Record<string, string | string[]>): string | null {
  const headerKey = headers['x-api-key'] || headers['x_api_key'];
  if (headerKey) return headerKey;
  const q = query['api_key'];
  if (Array.isArray(q)) return q[0] ?? null;
  if (typeof q === 'string') return q;
  return null;
}

/**
 * Extract a prefix to narrow candidate lookup.
 * We support formats like "msk_live_xxxxxx" where stored prefix would be "msk_live".
 * Fallback to the first token if only one underscore is present; if none, return entire key.
 */
export function derivePrefix(apiKey: string): string {
  const parts = apiKey.split('_');
  if (parts.length >= 2) return `${parts[0]}_${parts[1]}`;
  if (parts.length === 1) return parts[0];
  return apiKey;
}

async function getApiKeysCached(mockId: string): Promise<ApiKey[]> {
  const key = cacheKeys.apiKeys(mockId);
  const cached = getCached<ApiKey[]>(key);
  if (cached) return cached;
  const rows = await getApiKeysByMock(mockId);
  setCached(key, rows);
  return rows;
}

/**
 * API key auth for private mocks.
 * - Extract x-api-key header or api_key query
 * - Validate by SHA-256 against stored hashed_key; prefix check optimization
 * - Update last_used_at best-effort
 */
export async function ensureAuthorized(options: {
  mock: Mock;
  headers: Record<string, string>;
  query: Record<string, string | string[]>;
}): Promise<AuthResult> {
  const { mock, headers, query } = options;

  if (mock.visibility === 'public') {
    return { ok: true };
  }

  const provided = extractProvidedKey(headers, query);
  if (!provided) {
    return { ok: false, status: 401, message: 'API key required' };
  }

  const providedPrefix = derivePrefix(provided);
  const providedHash = sha256Hex(provided);

  const keys = await getApiKeysCached(mock.id);
  // Narrow by prefix first
  const candidates = keys.filter((k) => k.prefix === providedPrefix);
  const pool = candidates.length > 0 ? candidates : keys;

  for (const k of pool) {
    if (k.hashed_key === providedHash) {
      // Best-effort update
      touchApiKeyLastUsed(k.id).catch(() => {});
      return { ok: true, key: k };
    }
  }

  return { ok: false, status: 401, message: 'Invalid API key' };
}