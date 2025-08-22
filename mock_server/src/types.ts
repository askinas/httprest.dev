/**
 * Types aligned with Supabase schema (see supabase/migrations/0002_mock_server.sql)
 * and architecture spec sections 6, 10, 11.
 */

export type UUID = string;
export type Visibility = 'public' | 'private';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD' | string;

export type LatencyMode = 'none' | 'fixed' | 'range';
export type DefaultExampleStrategy = 'first' | 'named' | 'statusPreferred';

export interface RuntimeSettings {
  latency: {
    mode: LatencyMode;
    fixedMs?: number | null;
    minMs?: number | null;
    maxMs?: number | null;
  };
  defaultExampleStrategy: DefaultExampleStrategy;
  defaultExampleName?: string | null;
  statusPreferred?: number | null;
}

export interface Mock {
  id: UUID;
  workspace_id: UUID;
  collection_id: UUID | null;
  collection_version_tag: string | null;
  environment_id: UUID | null;
  name: string;
  base_url: string;
  visibility: Visibility;
  runtime_latency_mode: LatencyMode;
  fixed_ms: number | null;
  min_ms: number | null;
  max_ms: number | null;
  default_example_strategy: DefaultExampleStrategy;
  default_example_name: string | null;
  status_preferred: number | null;
  created_at: string; // ISO
}

export type HeaderMatcher = {
  value: string;
  regex?: boolean;
};

export type BodyMatch =
  | {
      mode: 'none';
      schema?: unknown;
      contains?: string | null;
    }
  | {
      mode: 'contains';
      schema?: unknown;
      contains: string;
    }
  | {
    // Reserved for future strictness
      mode: 'exact' | 'schema';
      schema?: unknown;
      contains?: string | null;
    };

export interface Route {
  id: UUID;
  mock_id: UUID;
  method: string;
  path_pattern: string;
  priority: number;
  required_headers: Record<string, HeaderMatcher>;
  body_match: BodyMatch | null;
  default_example_id: UUID | null;
  created_at: string; // ISO
}

export interface Example {
  id: UUID;
  route_id: UUID;
  name: string;
  status: number;
  headers: Record<string, string>;
  body: string;
  created_at: string; // ISO
}

export interface Environment {
  id: UUID;
  workspace_id: UUID;
  name: string;
  created_at?: string;
  variables: Variable[];
}

export interface Variable {
  environment_id: UUID;
  key: string;
  value: string;
  secret: boolean;
}

export type ResolvedEnv = {
  values: Record<string, string>;
  secretKeys: Set<string>;
};

/**
 * API keys
 */
export interface ApiKey {
  id: UUID;
  mock_id: UUID;
  prefix: string;
  hashed_key: string;
  scopes: string[];
  last_used_at: string | null;
  created_at: string;
}

/**
 * Public logs insert shape
 */
export interface LogInsertEntry {
  mock_id: UUID;
  method: string;
  path: string;
  status: number;
  example_id?: UUID | null;
  latency_ms: number;
  route_id?: UUID | null;
  error?: string | null;
  req_headers?: Record<string, string> | null;
  req_query?: Record<string, string | string[]> | null;
  req_body?: string | null;
}

/**
 * Matching artifacts
 */
export interface MatchParams {
  [key: string]: string;
}

export interface MatchCandidateScore {
  route: Route;
  params: MatchParams;
  score: number;
  wildcards: number;
  staticSegments: number;
}

export interface SelectedExampleResult {
  example: Example | null;
  reason: 'header-name' | 'header-status' | 'default' | 'first' | 'none';
}