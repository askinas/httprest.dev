/**
 * Mock server domain types for frontend-only in-memory store
 */

export interface MockServer {
  id: string;
  name: string;
  baseUrl: string;
  visibility: 'public' | 'private';
  runtime: {
    latencyMode: 'none' | 'fixed' | 'range';
    fixedMs?: number;
    minMs?: number;
    maxMs?: number;
  };
  environmentId?: string | null;
}

export interface Route {
  id: string;
  mockId: string;
  method: string;
  pathPattern: string;
  defaultExampleId?: string | null;
  priority?: number;
  requiredHeaders?: Record<string, { value: string; regex?: boolean }>;
  bodyMatch?: {
    mode: 'none' | 'schema' | 'contains' | 'exact';
    schema?: any;
    contains?: string | null;
  };
}

export interface Example {
  id: string;
  routeId: string;
  name: string;
  status: number;
  headers: Record<string, string>;
  body: string;
}

export interface EnvironmentVariable {
  key: string;
  value: string;
  secret?: boolean;
}

export interface Environment {
  id: string;
  name: string;
  variables: Array<EnvironmentVariable>;
}