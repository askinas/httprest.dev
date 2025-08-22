import { v4 as uuidv4 } from 'uuid';

export type TemplateContext = {
  env: Record<string, string>;
  request: {
    path: Record<string, string>;
    query: Record<string, string | string[]>;
    header: Record<string, string>;
    method?: string;
    url?: string;
  };
  now?: {
    iso?: string;
    epochMs?: number;
  };
  uuid?: {
    v4?: string;
  };
};

type Attrs = Record<string, string>;

const TOKEN_RE = /{{\s*([^}]+?)\s*}}/g;

function parseAttrs(parts: string[]): Attrs {
  const attrs: Attrs = {};
  for (let i = 1; i < parts.length; i++) {
    const kv = parts[i].split('=');
    if (kv.length === 2) {
      const k = kv[0].trim();
      const v = kv[1].trim().replace(/^"|"$/g, '');
      attrs[k] = v;
    }
  }
  return attrs;
}

function getFromContext(ctx: TemplateContext, path: string): string | undefined {
  // path examples:
  // env.API_KEY
  // request.path.id
  // request.query.page
  // request.header.authorization
  // now.iso
  // uuid.v4
  const segs = path
    .split('.')
    .map((s) => s.trim())
    .filter(Boolean);
  if (segs.length === 0) return undefined;

  // helpers with attributes: "random.int min=1 max=10"
  if (segs[0] === 'random') {
    const parts = path.split(/\s+/); // e.g., ['random.int','min=1','max=10']
    const head = parts[0];
    const attrs = parseAttrs(parts);
    if (head === 'random.int') {
      const min = Number(attrs.min ?? '0');
      const max = Number(attrs.max ?? '100');
      if (Number.isFinite(min) && Number.isFinite(max)) {
        const lo = Math.ceil(Math.min(min, max));
        const hi = Math.floor(Math.max(min, max));
        const val = Math.floor(Math.random() * (hi - lo + 1)) + lo;
        return String(val);
      }
    }
    return undefined;
  }

  // simple dot paths
  let cur: any = ctx;
  for (const s of segs) {
    if (cur == null) return undefined;
    cur = cur[s];
  }
  if (typeof cur === 'string' || typeof cur === 'number' || typeof cur === 'boolean') {
    return String(cur);
  }
  return undefined;
}

export function renderTemplate(input: string, ctx: TemplateContext): string {
  if (!input || typeof input !== 'string') return input;
  const seed: TemplateContext = {
    ...ctx,
    now: { iso: new Date().toISOString(), epochMs: Date.now() },
    uuid: { v4: uuidv4() }
  };
  return input.replace(TOKEN_RE, (_m, p1: string) => {
    const token = String(p1).trim();
    const val = getFromContext(seed, token);
    return val != null ? val : '';
  });
}

export function renderHeaders(headers: Record<string, string> | undefined, ctx: TemplateContext): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  for (const [k, v] of Object.entries(headers)) {
    out[k] = renderTemplate(String(v), ctx);
  }
  return out;
}

export function normalizeHeaders(input: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input) return out;
  for (const [k, v] of Object.entries(input)) {
    if (typeof v === 'string') out[k.toLowerCase()] = v;
    else if (Array.isArray(v)) out[k.toLowerCase()] = v.map(String).join(', ');
    else if (v != null) out[k.toLowerCase()] = String(v);
  }
  return out;
}

/**
 * Redact secrets for logging: replaces secret values with "***"
 * For objects, if key matches any secret key (case-sensitive), value is redacted.
 */
export function redactSecrets(obj: any, secretKeys: Set<string>): any {
  if (obj == null) return obj;
  if (typeof obj !== 'object') return obj;

  if (Array.isArray(obj)) {
    return obj.map((v) => redactSecrets(v, secretKeys));
  }

  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (secretKeys.has(k)) {
      out[k] = '***';
    } else if (v && typeof v === 'object') {
      out[k] = redactSecrets(v, secretKeys);
    } else {
      out[k] = v;
    }
  }
  return out;
}