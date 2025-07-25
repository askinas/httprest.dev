/**
 * HTTPRest Collection Import Types
 *
 * This file defines TypeScript interfaces for importing collections into HTTPRest.
 * Supports both HTTPRest export format and standard API collection v2.1 format.
 */

import type { Collection } from './index';
import type { HTTPRestCollection } from './collection-export';

/**
 * @enum ImportFormat
 * @description Enumeration of supported collection import formats.
 */
export enum ImportFormat {
  /** HTTPRest native export format */
  HTTPRest = 'httprest',
  /** Standard API Collection v2.1 format (Postman compatible) */
  StandardAPI = 'standard-api'
}

/**
 * @interface ImportResult
 * @description Result type for collection import operations.
 * @template T - The type of data returned on successful import
 */
export interface ImportResult<T = Collection> {
  /** Whether the import operation was successful */
  success: boolean;
  /** The imported collection data (only present on success) */
  data?: T;
  /** Error information (only present on failure) */
  error?: ImportError;
  /** Validation errors (only present on failure, directly accessible for UI) */
  validationErrors?: ImportValidationError[];
  /** Validation warnings that don't prevent import */
  warnings?: ImportValidationError[];
  /** Metadata about the import operation */
  metadata?: ImportResultMetadata;
  /** ID of the newly imported collection (only present on success) */
  collectionId?: string; // Add this line
}

/**
 * @enum ConflictResolution
 * @description Strategy for handling naming conflicts during import.
 */
export enum ConflictResolution {
  /** Overwrite existing items */
  OVERWRITE = 'overwrite',
  /** Automatically rename with suffix (e.g., "Collection (Copy)", "Collection (1)") */
  RENAME_NEW = 'rename_new',
  /** Skip conflicting items */
  SKIP = 'skip',
}

/**
 * @interface ImportError
 * @description Base error interface for import operations.
 */
export interface ImportError {
  /** Error code for programmatic handling */
  code: ImportErrorCode;
  /** Human-readable error message */
  message: string;
  /** Additional error details */
  details?: Record<string, any>;
  /** Nested validation errors */
  validationErrors?: ImportValidationError[];
}

/**
 * @enum ImportErrorCode
 * @description Enumeration of import error codes.
 */
export enum ImportErrorCode {
  /** Invalid file format or corrupted data */
  INVALID_FORMAT = 'INVALID_FORMAT',
  /** Unsupported format version */
  UNSUPPORTED_VERSION = 'UNSUPPORTED_VERSION',
  /** Schema validation failed */
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  /** File parsing error */
  PARSE_ERROR = 'PARSE_ERROR',
  /** Missing required fields */
  MISSING_REQUIRED_FIELDS = 'MISSING_REQUIRED_FIELDS',
  /** Collection name conflict */
  NAME_CONFLICT = 'NAME_CONFLICT',
  /** File size exceeded limits */
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  /** Invalid file structure (e.g., not an object, missing root properties) */
  INVALID_FILE_STRUCTURE = 'INVALID_FILE_STRUCTURE',
  /** Unknown or unexpected error */
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

/**
 * @interface ImportValidationError
 * @description Structure for field-level validation errors.
 */
export interface ImportValidationError {
  /** Field path where the error occurred (dot notation for nested fields) */
  field: string;
  /** Validation error code */
  code: ValidationErrorCode;
  /** Human-readable error message */
  message: string;
  /** The invalid value that caused the error */
  value?: any;
  /** Expected value or format */
  expected?: string;
  /** Array index for errors in array fields */
  index?: number;
  /** Nested validation errors for complex objects */
  children?: ImportValidationError[];
}

/**
 * @enum ValidationErrorCode
 * @description Enumeration of validation error codes.
 */
export enum ValidationErrorCode {
  /** Required field is missing */
  REQUIRED = 'REQUIRED',
  /** Invalid data type */
  INVALID_TYPE = 'INVALID_TYPE',
  /** Invalid format or pattern */
  INVALID_FORMAT = 'INVALID_FORMAT',
  /** Value exceeds maximum length */
  MAX_LENGTH_EXCEEDED = 'MAX_LENGTH_EXCEEDED',
  /** Value below minimum length */
  MIN_LENGTH_NOT_MET = 'MIN_LENGTH_NOT_MET',
  /** Invalid enumeration value */
  INVALID_ENUM = 'INVALID_ENUM',
  /** Duplicate value where uniqueness is required */
  DUPLICATE_VALUE = 'DUPLICATE_VALUE',
  /** Invalid URL format */
  INVALID_URL = 'INVALID_URL',
  /** Invalid HTTP method */
  INVALID_METHOD = 'INVALID_METHOD'
}

/**
 * @interface ImportOptions
 * @description Configuration options for import behavior.
 */
export interface ImportOptions {
  /** How to handle naming conflicts with existing collections */
  onConflict: ConflictResolution;
  /** Level of validation to perform during import */
  validationLevel: ValidationLevel;
  /** Whether to preserve original IDs from the import file */
  preserveIds: boolean;
  /** Whether to automatically fix minor validation issues */
  autoFix: boolean;
  /** Maximum file size allowed for import (in bytes) */
  maxFileSize: number;
  /** Whether to import environment variables */
  importEnvironments: boolean;
  /** Whether to import pre/post request scripts */
  importScripts: boolean;
  /** Custom name prefix for imported collections */
  namePrefix?: string;
  /** Custom name suffix for imported collections */
  nameSuffix?: string;
  /** Whether to merge with existing collection if names match */
  allowMerge: boolean;
  /** Optional callback for progress updates during import */
  onProgress?: (progress: ImportProgress) => void;
}


/**
 * @enum ValidationLevel
 * @description Level of validation to perform during import.
 */
export enum ValidationLevel {
  /** Basic validation - only check required fields */
  BASIC = 'basic',
  /** Standard validation - check format and types */
  STANDARD = 'standard',
  /** Strict validation - comprehensive checks including business rules */
  STRICT = 'strict'
}

/**
 * @interface ImportProgress
 * @description Progress tracking information for import operations.
 */
export interface ImportProgress {
  /** Current phase of the import process */
  phase: ImportPhase;
  /** A human-readable message describing the current progress */
  message: string;
  /** Overall progress percentage (0-100) */
  percentage: number;
  /** Number of items processed */
  processed: number;
  /** Total number of items to process */
  total: number;
  /** Current item being processed */
  currentItem?: string;
  /** Estimated time remaining in milliseconds */
  estimatedTimeRemaining?: number;
  /** Items successfully imported */
  successCount: number;
  /** Items that failed to import */
  errorCount: number;
  /** Items skipped during import */
  skippedCount: number;
  /** Detailed progress by item type */
  itemProgress?: ImportItemProgress;
}

/**
 * @enum ImportPhase
 * @description Phases of the import process.
 */
export enum ImportPhase {
  /** Initializing the import process */
  INITIALIZING = 'initializing',
  /** Reading the content of the import file */
  READING_FILE = 'reading_file',
  /** Detecting and validating the format of the import file */
  DETECTING_FORMAT = 'detecting_format',
  /** Parsing the file content into a structured format */
  PARSING_CONTENT = 'parsing_content',
  /** Validating the parsed content against a schema */
  VALIDATING_SCHEMA = 'validating_schema',
  /** Converting the data to the internal HTTPRest format */
  CONVERTING_DATA = 'converting_data',
  /** Resolving conflicts and applying options to collections/requests */
  PROCESSING_COLLECTIONS = 'processing_collections',
  /** Saving the imported data to the database */
  SAVING_TO_DATABASE = 'saving_to_database',
  /** Import completed successfully */
  COMPLETED = 'completed',
  /** Import failed due to an error */
  FAILED = 'failed'
}

/**
 * @interface ImportItemProgress
 * @description Detailed progress tracking by item type.
 */
export interface ImportItemProgress {
  /** Collections processed/total */
  collections: { processed: number; total: number; };
  /** Folders processed/total */
  folders: { processed: number; total: number; };
  /** Requests processed/total */
  requests: { processed: number; total: number; };
  /** Environments processed/total */
  environments: { processed: number; total: number; };
}

/**
 * @interface CollectionImportMetadata
 * @description Metadata extracted during format detection and import.
 */
export interface CollectionImportMetadata {
  /** Detected format of the import file */
  detectedFormat: ImportFormat;
  /** Version of the format schema */
  formatVersion?: string;
  /** Original file name */
  fileName?: string;
  /** File size in bytes */
  fileSize: number;
  /** Timestamp when the file was created (if available) */
  createdAt?: string;
  /** Application that exported the file (if available) */
  exportedBy?: string;
  /** Statistics about the import content */
  statistics: ImportStatistics;
  /** Schema validation results */
  schemaValidation: SchemaValidationResult;
  /** Format-specific metadata */
  formatSpecific?: Record<string, any>;
}

/**
 * @interface ImportStatistics
 * @description Statistics about the content being imported.
 */
export interface ImportStatistics {
  /** Total number of collections in the import */
  totalCollections: number;
  /** Total number of folders in the import */
  totalFolders: number;
  /** Total number of requests in the import */
  totalRequests: number;
  /** Total number of environments in the import */
  totalEnvironments: number;
  /** HTTP methods used in requests */
  methodDistribution: Record<string, number>;
  /** Request types by body format */
  bodyTypeDistribution: Record<string, number>;
  /** Authentication types used */
  authTypeDistribution: Record<string, number>;
  /** Maximum nesting depth of folders */
  maxNestingDepth: number;
}

/**
 * @interface SchemaValidationResult
 * @description Results of schema validation.
 */
export interface SchemaValidationResult {
  /** Whether the schema validation passed */
  isValid: boolean;
  /** Schema version used for validation */
  schemaVersion: string;
  /** Validation errors found */
  errors: ImportValidationError[];
  /** Validation warnings */
  warnings: ImportValidationError[];
  /** Fields that were automatically fixed */
  autoFixed: string[];
}

/**
 * @interface ImportResultMetadata
 * @description Metadata about the import operation result.
 */
export interface ImportResultMetadata {
  /** Duration of the import operation in milliseconds */
  duration: number;
  /** Timestamp when import started */
  startedAt: string;
  /** Timestamp when import completed */
  completedAt: string;
  /** Final name of the imported collection (after any renames) */
  importedCollectionName?: string;
  /** Items that were renamed due to conflicts */
  renamedItems: ImportRenamedItem[];
  /** Items that were skipped */
  skippedItems: ImportSkippedItem[];
  /** Items that were overwritten */
  overwrittenItems: ImportOverwrittenItem[];
  /** Items that were merged */
  mergedItems: ImportMergedItem[];
}

/**
 * @interface ImportOverwrittenItem
 * @description Information about items that were overwritten during import.
 */
export interface ImportOverwrittenItem {
  /** Type of item that was overwritten */
  type: 'collection' | 'folder' | 'request' | 'environment';
  /** Name of the overwritten item */
  name: string;
  /** Original item that was overwritten */
  originalItem: string;
  /** Path to the item in the collection structure */
  path: string;
}

/**
 * @interface ImportRenamedItem
 * @description Information about items that were renamed during import.
 */
export interface ImportRenamedItem {
  /** Type of item that was renamed */
  type: 'collection' | 'folder' | 'request';
  /** Original name from import file */
  originalName: string;
  /** New name assigned after conflict resolution */
  newName: string;
  /** Reason for renaming */
  reason: string;
}

/**
 * @interface ImportSkippedItem
 * @description Information about items that were skipped during import.
 */
export interface ImportSkippedItem {
  /** Type of item that was skipped */
  type: 'collection' | 'folder' | 'request' | 'environment';
  /** Name of the skipped item */
  name: string;
  /** Reason for skipping */
  reason: string;
  /** Path to the item in the import structure */
  path: string;
}

/**
 * @interface ImportMergedItem
 * @description Information about items that were merged during import.
 */
export interface ImportMergedItem {
  /** Type of item that was merged */
  type: 'collection' | 'folder' | 'request' | 'environment';
  /** Name of the merged item */
  name: string;
  /** Original item from import file */
  originalItem: string;
  /** Existing item that was merged with */
  existingItem: string;
  /** Strategy used for merging */
  mergeStrategy: 'replace' | 'append' | 'merge';
  /** Path to the item in the collection structure */
  path: string;
}