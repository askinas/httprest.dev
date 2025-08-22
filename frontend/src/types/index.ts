export interface Header {
  key: string;
  value: string;
  enabled: boolean;
}

export interface Param {
  key: string;
  value: string;
  enabled: boolean;
}

export interface FormDataEntry {
  key: string;
  value: string;
  type: 'text' | 'file';
  enabled: boolean;
}

export interface UrlEncodedFormEntry {
  key: string;
  value: string;
  enabled: boolean;
}

export interface Request {
  id: string;
  name: string;
  collectionId?: string;
  method: string;
  url: string;
  headers: Header[];
  params: Param[];
  body:
    | string
    | FormDataEntry[]
    | UrlEncodedFormEntry[]
    | null;
  bodyType: 'raw' | 'form-data' | 'x-www-form-urlencoded' | 'binary';
  authType: string;
  authConfig: Record<string, string>;
  preScript: string;
  postScript: string;
  parentId?: string;
}

export interface Folder {
  id: string;
  name: string;
  collectionId: string;
  parentId?: string;
  isExpanded: boolean;
}

export interface Collection {
  id: string;
  name: string;
  requests: Request[];
  folders: Folder[];
}

export interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: any;
  time: number;
  size: number;
}

export interface Tab {
  id: string;
  collectionId?: string;
  parentId?: string;
  requestId?: string;
  mockId?: string;
  name: string;
  method: string;
  url: string;
  headers: Header[];
  params: Param[];
  body:
    | string
    | FormDataEntry[]
    | UrlEncodedFormEntry[]
    | null;
  bodyType: 'raw' | 'form-data' | 'x-www-form-urlencoded' | 'binary';
  authType: string;
  authConfig: Record<string, string>;
  preScript: string;
  postScript: string;
  response: ResponseData | null;
  isLoading: boolean;
  isDirty: boolean;
}

export interface Environment {
  id: string;
  name: string;
  variables: Record<string, string>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface History extends Tab {
  timestamp: number;
  count: number;
}

// Mock server domain re-exports (aliased to avoid naming conflicts)
export type { MockServer } from './mock';
export type { Route as MockRoute, Example as MockExample, Environment as MockEnvironment, EnvironmentVariable as MockEnvironmentVariable } from './mock';