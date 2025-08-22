import type {
  Example,
  MatchCandidateScore,
  MatchParams,
  Route,
  SelectedExampleResult
} from './types.js';

type NormalizedHeaders = Record<string, string>;

function normalizeHeaders(headers: Record<string, unknown> | undefined): NormalizedHeaders {
  const out: NormalizedHeaders = {};
  if (!headers) return out;
  for (const [k, v] of Object.entries(headers)) {
    if (typeof v === 'string') out[k.toLowerCase()] = v;
    else if (Array.isArray(v)) out[k.toLowerCase()] = v.join(', ');
    else if (v != null) out[k.toLowerCase()] = String(v);
  }
  return out;
}

function splitPath(path: string): string[] {
  const p = path.split('?')[0];
  return p
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '')
    .split('/')
    .filter(Boolean);
}

function isWildcardSegment(seg: string): boolean {
  return seg.startsWith('*');
}
function isParamSegment(seg: string): boolean {
  return seg.startsWith(':');
}
function paramName(seg: string): string {
  return seg.replace(/^[:*]/, '') || 'wildcard';
}

type SegmentMatchScore = {
  ok: boolean;
  score: number;
  wildcards: number;
  staticSegments: number;
  params: MatchParams;
};

/**
 * Compare a single pattern segment vs an actual segment, or wildcard.
 */
function matchSegment(patternSeg: string, actualSeg: string): SegmentMatchScore {
  if (patternSeg === actualSeg) {
    return { ok: true, score: 3, wildcards: 0, staticSegments: 1, params: {} };
  }
  if (isParamSegment(patternSeg)) {
    const name = paramName(patternSeg);
    return { ok: true, score: 2, wildcards: 0, staticSegments: 0, params: { [name]: actualSeg } };
  }
  if (isWildcardSegment(patternSeg)) {
    const name = paramName(patternSeg);
    return { ok: true, score: 1, wildcards: 1, staticSegments: 0, params: { [name]: actualSeg } };
  }
  return { ok: false, score: 0, wildcards: 0, staticSegments: 0, params: {} };
}

/**
 * Attempt to match a path pattern against an actual path.
 * Supports:
 * - Static segments (/users/list)
 * - Params (/users/:id)
 * - Trailing wildcard (/files/*path) [greedy across remaining segments]
 */
function matchPathPattern(pattern: string, actualPath: string): { ok: boolean; params: MatchParams; score: number; wildcards: number; staticSegments: number } {
  const pSegs = splitPath(pattern);
  const aSegs = splitPath(actualPath);

  // Handle trailing wildcard greedily
  const hasTrailingWildcard = pSegs.length > 0 && isWildcardSegment(pSegs[pSegs.length - 1]);
  if (!hasTrailingWildcard && pSegs.length !== aSegs.length) {
    return { ok: false, params: {}, score: 0, wildcards: 0, staticSegments: 0 };
  }

  let score = 0;
  let wildcards = 0;
  let staticSegments = 0;
  const params: MatchParams = {};

  const lastIndex = pSegs.length - 1;

  for (let i = 0; i < pSegs.length; i++) {
    const p = pSegs[i];

    if (i === lastIndex && hasTrailingWildcard) {
      // Greedy: capture rest, including possibly zero segments
      const rest = aSegs.slice(i).join('/');
      const name = paramName(p);
      params[name] = rest;
      // If there are no remaining segments, still counts as a wildcard match
      score += 1;
      wildcards += 1;
      continue;
    }

    const a = aSegs[i];
    if (a == null) {
      return { ok: false, params: {}, score: 0, wildcards: 0, staticSegments: 0 };
    }
    const seg = matchSegment(p, a);
    if (!seg.ok) return { ok: false, params: {}, score: 0, wildcards: 0, staticSegments: 0 };
    score += seg.score;
    wildcards += seg.wildcards;
    staticSegments += seg.staticSegments;
    Object.assign(params, seg.params);
  }

  // If actual has extra segments but no trailing wildcard to absorb them => fail
  if (!hasTrailingWildcard && aSegs.length !== pSegs.length) {
    return { ok: false, params: {}, score: 0, wildcards: 0, staticSegments: 0 };
  }

  return { ok: true, params, score, wildcards, staticSegments };
}

function regexTestSafe(pattern: string, value: string): boolean {
  try {
    const re = new RegExp(pattern);
    return re.test(value);
  } catch {
    return false;
  }
}

/**
 * Minimal strict header/body checks as per scope.
 */
function strictChecksPass(route: Route, reqHeaders: NormalizedHeaders, bodyRaw: string | undefined): boolean {
  // required_headers subset check; allow regex
  const required = route.required_headers || {};
  for (const [k, matcher] of Object.entries(required)) {
    const key = k.toLowerCase();
    const expected = (matcher as any).value as string;
    const isRegex = !!(matcher as any).regex;
    const actual = reqHeaders[key];
    if (actual == null) return false;
    if (isRegex) {
      if (!regexTestSafe(expected, actual)) return false;
    } else {
      if (actual !== expected) return false;
    }
  }

  // body_match minimal: none|contains|exact
  const bm = route.body_match;
  if (!bm || bm.mode === 'none') return true;
  const body = bodyRaw ?? '';
  if (bm.mode === 'contains') {
    const needle = bm.contains ?? '';
    if (!needle) return true;
    return body.includes(needle);
  }
  if (bm.mode === 'exact') {
    const needle = bm.contains ?? '';
    return body === needle;
  }

  // schema mode deferred
  return true;
}

/**
 * Filter by method (exact only; no ANY here), then path matching with scoring/tie-breakers.
 */
export function findBestRoute(options: {
  routes: Route[];
  method: string;
  path: string;
  headers?: Record<string, unknown>;
  bodyRaw?: string;
}): MatchCandidateScore | null {
  const { routes, method, path, headers, bodyRaw } = options;
  const hdrs = normalizeHeaders(headers as Record<string, unknown>);

  const candidates: MatchCandidateScore[] = [];
  for (const r of routes) {
    if (r.method && r.method.toUpperCase() !== method.toUpperCase()) continue;

    const res = matchPathPattern(r.path_pattern, path);
    if (!res.ok) continue;

    // Strict checks
    if (!strictChecksPass(r, hdrs, bodyRaw)) continue;

    candidates.push({
      route: r,
      params: res.params,
      score: res.score,
      wildcards: res.wildcards,
      staticSegments: res.staticSegments
    });
  }

  if (candidates.length === 0) return null;

  // Sort by score desc, then fewer wildcards, then more static segments, then higher route.priority, then earlier created_at
  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.wildcards !== b.wildcards) return a.wildcards - b.wildcards;
    if (b.staticSegments !== a.staticSegments) return b.staticSegments - a.staticSegments;
    if ((b.route.priority ?? 0) !== (a.route.priority ?? 0)) return (b.route.priority ?? 0) - (a.route.priority ?? 0);
    const at = Date.parse(a.route.created_at);
    const bt = Date.parse(b.route.created_at);
    return at - bt; // earlier first
  });

  return candidates[0];
}

/**
 * Example selection order:
 * - header x-mock-example or x-mock-response-name (by name)
 * - header x-mock-status or x-mock-response-code (by status)
 * - route.default_example_id
 * - first by created_at
 */
export function selectExample(options: {
  examples: Example[];
  route: Route;
  headers?: Record<string, unknown>;
  query?: Record<string, string | string[]>;
}): SelectedExampleResult {
  const { examples, route } = options;
  const hdrs = normalizeHeaders(options.headers as Record<string, unknown>);
  const q = options.query || {};

  const pickByName =
    hdrs['x-mock-example'] ||
    hdrs['x-mock-response-name'] ||
    (Array.isArray(q['example']) ? q['example'][0] : (q['example'] as string | undefined));
  if (pickByName) {
    const ex = examples.find((e) => e.name === pickByName);
    if (ex) return { example: ex, reason: 'header-name' };
  }

  const pickByStatusHeader = hdrs['x-mock-status'] || hdrs['x-mock-response-code'] || (Array.isArray(q['status']) ? q['status'][0] : (q['status'] as string | undefined));
  if (pickByStatusHeader) {
    const code = Number(pickByStatusHeader);
    if (!Number.isNaN(code)) {
      const ex = examples.find((e) => e.status === code);
      if (ex) return { example: ex, reason: 'header-status' };
    }
  }

  if (route.default_example_id) {
    const ex = examples.find((e) => e.id === route.default_example_id);
    if (ex) return { example: ex, reason: 'default' };
  }

  const first = examples
    .slice()
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))[0] || null;
  return { example: first, reason: 'first' };
}