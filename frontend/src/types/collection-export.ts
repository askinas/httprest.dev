/**
 * HTTPRest Collection Export (v0.9) - Postman v2.1 Schema Compatible
 *
 * This file defines TypeScript interfaces for exporting HTTPRest collections
 * in a format that is compatible with Postman Collection v2.1,
 * while using HTTPRest branding for type names.
 */

/**
 * @interface HTTPRestCollection
 * @description Represents the root structure of an HTTPRest collection, compatible with Postman Collection v2.1.
 */
export interface HTTPRestCollection {
  info: CollectionInfo;
  item: CollectionItem[];
  auth?: CollectionAuth;
  event?: CollectionEvent[];
  variable?: CollectionVariable[];
}

/**
 * @interface CollectionInfo
 * @description Metadata for the HTTPRest collection.
 */
export interface CollectionInfo {
  _postman_id?: string;
  name: string;
  description?: string;
  schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json";
}

/**
 * @interface CollectionItem
 * @description Represents a single item in a collection, which can be either a request or a folder.
 */
export interface CollectionItem {
  name: string;
  description?: string;
  item?: CollectionItem[]; // For nested folders
  request?: ExportRequest;
  event?: CollectionEvent[];
  variable?: CollectionVariable[];
  protocolProfileBehavior?: any; // To maintain compatibility with Postman's schema
}

/**
 * @interface ExportRequest
 * @description Represents an individual HTTP request within the collection.
 */
export interface ExportRequest {
  method: string;
  header: RequestHeader[];
  body?: RequestBody;
  url: string | {
    raw: string;
    protocol?: string;
    host?: string[];
    port?: string;
    path?: string[];
    query?: QueryParam[];
    hash?: string;
    variable?: CollectionVariable[];
  };
  description?: string;
}

/**
 * @interface ExportFolder
 * @description Represents a folder (group) structure within the collection.
 */
export interface ExportFolder {
  name: string;
  description?: string;
  item: CollectionItem[];
  event?: CollectionEvent[];
  variable?: CollectionVariable[];
  protocolProfileBehavior?: any;
}

/**
 * @interface CollectionAuth
 * @description Authentication configurations for the collection or request.
 */
export interface CollectionAuth {
  type: "noauth" | "bearer" | "basic" | "apikey";
  bearer?: { key: string; value: string; }[];
  basic?: { key: string; value: string; }[];
  apikey?: { key: string; value: string; in: "header" | "query"; }[];
  // Other auth types can be added here if needed, mirroring Postman's structure
}

/**
 * @interface CollectionEvent
 * @description Represents a script event (e.g., pre-request script, test script).
 */
export interface CollectionEvent {
  listen: "prerequest" | "test";
  script: {
    id?: string;
    type: "text/javascript";
    exec: string[]; // Array of script lines
    src?: string; // For external script files (not used in this context)
  };
}

/**
 * @interface CollectionVariable
 * @description Represents a collection-level variable.
 */
export interface CollectionVariable {
  id?: string;
  key: string;
  value: string;
  type?: "string" | "boolean" | "any";
  name?: string;
  system?: boolean;
  disabled?: boolean;
}

/**
 * @interface RequestBody
 * @description Represents the body of an HTTP request.
 */
export interface RequestBody {
  mode: "raw" | "urlencoded" | "formdata" | "file" | "graphql";
  raw?: string;
  urlencoded?: { key: string; value: string; enabled?: boolean; }[];
  formdata?: { key: string; value: string; type: "text" | "file"; src?: string; enabled?: boolean; }[];
  file?: { src: string; content?: string; };
  graphql?: { query: string; variables: string; };
  options?: { raw: { language: string; }; };
  // Postman also has "file" and "graphql" modes, added for compatibility
}

/**
 * @interface RequestHeader
 * @description Represents an HTTP header key-value pair.
 */
export interface RequestHeader {
  key: string;
  value: string;
  description?: string;
  disabled?: boolean;
}

/**
 * @interface QueryParam
 * @description Represents a URL query parameter.
 */
export interface QueryParam {
  key: string;
  value: string;
  description?: string;
  disabled?: boolean;
}