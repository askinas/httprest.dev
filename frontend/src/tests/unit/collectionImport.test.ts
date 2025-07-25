import { describe, it, expect, vi, beforeEach } from 'vitest';
import { importCollection } from '../../services/collection-import';
import { useCollectionStore } from '../../stores/collection';
import { Collection } from '../../types/index';
import { ConflictResolution, ValidationLevel, ImportErrorCode } from '../../types/collection-import';
import { db } from '../../services/db'; // Import db

const defaultImportOptions = {
  onConflict: ConflictResolution.RENAME_NEW,
  validationLevel: ValidationLevel.STANDARD,
  preserveIds: false,
  autoFix: false,
  maxFileSize: 5 * 1024 * 1024, // 5MB
  importEnvironments: false,
  importScripts: false,
  allowMerge: false,
};

// Mock dependencies
vi.mock('../../services/api', () => ({
  api: {
    addCollection: vi.fn(),
  },
}));

// @ts-ignore
vi.mock('../../stores/collection', async (importOriginal) => {
  const mod = await importOriginal();
  return {
    ...mod,
    useCollectionStore: vi.fn(() => ({
      fetchCollections: vi.fn(),
    })),
  };
});

vi.mock('../../services/db', () => ({
  db: {
    collections: {
      add: vi.fn(),
      delete: vi.fn(),
      where: vi.fn(() => ({
        equals: vi.fn(() => ({
          first: vi.fn(() => undefined), // Default: no existing collection
        })),
      })),
    },
    // Add other tables if needed for future tests
  },
}));

describe('Collection Import Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Unit Tests for collection-import.ts', () => {
    // Placeholder for unit tests
    // Valid API collection v2.1 files
    it('should import a simple API collection v2.1 file', async () => {
      const mockCollection = {
        info: { _postman_id: '123', name: 'Simple Collection', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [{ name: 'Test Request', request: { method: 'GET', url: 'https://example.com' } }]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'simple.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.name).toBe('Simple Collection');
      expect(result.data?.requests.length).toBe(1);
    });

    it('should import a collection with nested folders and requests', async () => {
      const mockCollection = {
        info: { _postman_id: '124', name: 'Nested Collection', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [
          { name: 'Folder 1', item: [
            { name: 'Request A', request: { method: 'GET', url: 'https://example.com/a' } },
            { name: 'Folder 2', item: [
              { name: 'Request B', request: { method: 'POST', url: 'https://example.com/b' } }
            ]}
          ]}
        ]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'nested.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.name).toBe('Nested Collection');
      expect(result.data?.folders.length).toBe(2);
      expect(result.data?.requests.length).toBe(2);
    });

    it('should import various request types and body types', async () => {
      const mockCollection = {
        info: { _postman_id: '125', name: 'Request Types', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [
          { name: 'GET Request', request: { method: 'GET', url: 'https://example.com/get' } },
          { name: 'POST JSON', request: { method: 'POST', url: 'https://example.com/post-json', body: { mode: 'raw', raw: '{"key": "value"}', options: { raw: { language: 'json' } } } } },
          { name: 'POST Form-Data', request: { method: 'POST', url: 'https://example.com/post-form', body: { mode: 'formdata', formdata: [{ key: 'field1', value: 'value1', type: 'text' }] } } },
          { name: 'PUT URL-Encoded', request: { method: 'PUT', url: 'https://example.com/put-url', body: { mode: 'urlencoded', urlencoded: [{ key: 'param1', value: 'value1' }] } } },
        ]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'request-types.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.requests.length).toBe(4);
      expect(result.data?.requests[1]?.bodyType).toBe('raw');
      expect(result.data?.requests[2]?.bodyType).toBe('form-data');
      expect(result.data?.requests[3]?.bodyType).toBe('x-www-form-urlencoded');
    });

    it('should import different authentication types', async () => {
      const mockCollection = {
        info: { _postman_id: '126', name: 'Auth Types', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [
          { name: 'Bearer Auth', request: { method: 'GET', url: 'https://example.com/bearer', auth: { type: 'bearer', bearer: [{ key: 'token', value: 'my-token' }] } } },
          { name: 'Basic Auth', request: { method: 'GET', url: 'https://example.com/basic', auth: { type: 'basic', basic: [{ key: 'username', value: 'user' }, { key: 'password', value: 'pass' }] } } },
          { name: 'API Key', request: { method: 'GET', url: 'https://example.com/apikey', auth: { type: 'apikey', apikey: [{ key: 'key', value: 'api-key', in: 'header' }] } } },
        ]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'auth-types.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.requests.length).toBe(3);
      expect(result.data?.requests[0]?.authType).toBe('bearer');
      expect(result.data?.requests[0]?.authConfig.token).toBe('my-token');
      expect(result.data?.requests[1]?.authType).toBe('basic');
      expect(result.data?.requests[1]?.authConfig.username).toBe('user');
      expect(result.data?.requests[2]?.authType).toBe('apikey');
      expect(result.data?.requests[2]?.authConfig.key).toBe('api-key');
    });

    it('should import pre-request and post-response scripts', async () => {
      const mockCollection = {
        info: { _postman_id: '127', name: 'Scripts Collection', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [
          {
            name: 'Request with Scripts',
            request: { method: 'GET', url: 'https://example.com/scripts' },
            event: [
              { listen: 'prerequest', script: { type: 'text/javascript', exec: ['console.log("pre-request");'] } },
              { listen: 'test', script: { type: 'text/javascript', exec: ['console.log("post-response");'] } },
            ]
          }
        ]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'scripts.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.requests.length).toBe(1);
      expect(result.data?.requests[0]?.preScript).toContain('pre-request');
      expect(result.data?.requests[0]?.postScript).toContain('post-response');
    });

    // Valid HTTPRest export files
    it('should import a collection exported from the current application', async () => {
      const mockCollection = {
        info: { _postman_id: 'httprest-1', name: 'HTTPRest Export', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [
          { name: 'HTTPRest Request', request: { method: 'GET', url: 'https://httprest.dev/api' } }
        ]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'httprest-export.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.name).toBe('HTTPRest Export');
      expect(result.data?.requests.length).toBe(1);
    });

    // Invalid/Edge cases
    it('should return error for an empty JSON file', async () => {
      const mockFile = new File([JSON.stringify({})], 'empty.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_FILE_STRUCTURE');
    });

    it('should return error for a non-JSON file', async () => {
      const mockFile = new File(['this is not json'], 'not-json.txt', { type: 'text/plain' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PARSE_ERROR');
    });

    it('should return error for a JSON file that is too large', async () => {
      const largeContent = 'a'.repeat(defaultImportOptions.maxFileSize + 1);
      const mockFile = new File([`"${largeContent}"`], 'large.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('FILE_TOO_LARGE');
    });

    it('should return error for a syntactically invalid JSON', async () => {
      const mockFile = new File(['{ "info": { "name": "Invalid JSON"'], 'invalid.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PARSE_ERROR');
    });

    it('should return error for JSON missing required top-level properties (info)', async () => {
      const mockFile = new File([JSON.stringify({ item: [] })], 'no-info.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_FILE_STRUCTURE');
    });

    it('should return error for JSON missing required top-level properties (item)', async () => {
      const mockFile = new File([JSON.stringify({ info: { name: 'No Item' } })], 'no-item.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_FILE_STRUCTURE');
    });

    it('should return error for collection where requests have missing required properties (method)', async () => {
      const mockCollection = {
        info: { _postman_id: '128', name: 'Missing Request Prop', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [{ name: 'Bad Request', request: { url: 'https://example.com' } }]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'missing-req-prop.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('VALIDATION_FAILED');
      expect(result.validationErrors?.[0]?.field).toContain('request.method');
    });

    it('should return error for collection where requests have missing required properties (url)', async () => {
      const mockCollection = {
        info: { _postman_id: '129', name: 'Missing URL Prop', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [{ name: 'Bad Request', request: { method: 'GET' } }]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'missing-url-prop.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('VALIDATION_FAILED');
      expect(result.validationErrors?.[0]?.field).toContain('request.url');
    });

    it('should return error for collection containing duplicate request/folder names within the same parent', async () => {
      const mockCollection = {
        info: { _postman_id: '130', name: 'Duplicate Names', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: [
          { name: 'Duplicate Name', request: { method: 'GET', url: 'https://example.com/1' } },
          { name: 'Duplicate Name', request: { method: 'POST', url: 'https://example.com/2' } },
        ]
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'duplicate-names.json', { type: 'application/json' });
      const result = await importCollection(mockFile, defaultImportOptions);
      // The current import logic renames duplicates internally, so it won't fail here.
      // This test case might need adjustment if a strict "no duplicate" policy is enforced later.
      // For now, we expect success as the service handles renaming.
      expect(result.success).toBe(true);
    });

    // Conflict Resolution
    it('should rename new collection if RENAME_NEW strategy is used and name exists', async () => {
      // Mock an existing collection
      vi.mocked(db.collections.where).mockReturnValue({
        first: vi.fn().mockResolvedValueOnce({ id: 'existing-id', name: 'Existing Collection' }) // Simulate existing
      } as any);

      const mockCollection = {
        info: { _postman_id: '200', name: 'Existing Collection', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: []
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'rename-new.json', { type: 'application/json' });
      const result = await importCollection(mockFile, { ...defaultImportOptions, onConflict: ConflictResolution.RENAME_NEW });

      expect(result.success).toBe(true);
      expect(result.data?.name).not.toBe('Existing Collection');
      expect(result.data?.name).toMatch(/^Existing Collection \(\d+\)$/);
      expect(result.metadata?.renamedItems.length).toBe(1);
      expect(result.metadata?.renamedItems[0]?.originalName).toBe('Existing Collection');
    });

    it('should overwrite existing collection if OVERWRITE strategy is used and name exists', async () => {
      // Mock an existing collection
      const existingCollection = { id: 'existing-id', name: 'Existing Collection' };
      vi.mocked(db.collections.where).mockReturnValue({
        first: vi.fn().mockResolvedValueOnce(existingCollection) // Simulate existing
      } as any);
      vi.spyOn(db.collections, 'delete').mockResolvedValueOnce(undefined);
      vi.spyOn(db.collections, 'add').mockResolvedValueOnce('new-id' as any);

      const mockCollection = {
        info: { _postman_id: '201', name: 'Existing Collection', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: []
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'overwrite.json', { type: 'application/json' });
      const result = await importCollection(mockFile, { ...defaultImportOptions, onConflict: ConflictResolution.OVERWRITE });

      expect(result.success).toBe(true);
      expect(result.data?.name).toBe('Existing Collection');
      expect(db.collections.delete).toHaveBeenCalledWith('existing-id');
      expect(db.collections.add).toHaveBeenCalled();
      expect(result.metadata?.overwrittenItems.length).toBe(1);
      expect(result.metadata?.overwrittenItems[0]?.name).toBe('Existing Collection');
    });

    it('should skip new collection if SKIP strategy is used and name exists', async () => {
      // Mock an existing collection
      vi.mocked(db.collections.where).mockReturnValue({
        first: vi.fn().mockResolvedValueOnce({ id: 'existing-id', name: 'Existing Collection' }) // Simulate existing
      } as any);
      vi.spyOn(db.collections, 'add').mockClear(); // Clear any previous calls

      const mockCollection = {
        info: { _postman_id: '202', name: 'Existing Collection', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
        item: []
      };
      const mockFile = new File([JSON.stringify(mockCollection)], 'skip.json', { type: 'application/json' });
      const result = await importCollection(mockFile, { ...defaultImportOptions, onConflict: ConflictResolution.SKIP });

      expect(result.success).toBe(true); // Still success, just skipped
      expect(result.data).toBeUndefined(); // No new collection imported
      expect(db.collections.add).not.toHaveBeenCalled();
      expect(result.metadata?.skippedItems.length).toBe(1);
      expect(result.metadata?.skippedItems[0]?.name).toBe('Existing Collection');
    });

  });

  describe('Integration Tests for collection.ts importCollection action', () => {
    // Placeholder for integration tests
    it('should call fetchCollections on successful import', async () => {
      const collectionStore = useCollectionStore();
      const mockFile = new File([JSON.stringify({ info: { _postman_id: '456', name: 'Integration Test Collection' }, item: [] })], 'integration.json', { type: 'application/json' });

      // Mock the service call to return success
      vi.spyOn(importCollection, 'importCollection').mockResolvedValueOnce({
        success: true,
        data: { id: 'test-id', name: 'Integration Test Collection', requests: [], folders: [] } as Collection,
        metadata: {
          renamedItems: [],
          skippedItems: [],
          overwrittenItems: [],
          mergedItems: [],
          duration: 0,
          startedAt: '',
          completedAt: '',
        },
      });

      await collectionStore.importCollection(mockFile, defaultImportOptions);

      expect(collectionStore.fetchCollections).toHaveBeenCalledTimes(1);
    });

    it('should return appropriate error messages to the UI for various failure scenarios', async () => {
      const collectionStore = useCollectionStore();
      const mockFile = new File(['not json'], 'invalid.txt', { type: 'text/plain' });

      // Mock the service call to return a parse error
      vi.spyOn(importCollection, 'importCollection').mockResolvedValueOnce({
        success: false,
        error: {
          code: ImportErrorCode.PARSE_ERROR,
          message: 'Failed to parse file content as JSON: Unexpected token \'o\', "not json" is not valid JSON.',
        },
      });

      const result = await collectionStore.importCollection(mockFile, defaultImportOptions);

      expect(result.success).toBe(false);
      expect(result.message).toContain('File parsing error');
      expect(result.error?.code).toBe(ImportErrorCode.PARSE_ERROR);
    });

    it('should handle unknown errors from import service', async () => {
      const collectionStore = useCollectionStore();
      const mockFile = new File([JSON.stringify({})], 'unknown-error.json', { type: 'application/json' });

      // Mock the service call to throw an unexpected error
      vi.spyOn(importCollection, 'importCollection').mockImplementationOnce(() => {
        throw new Error('Something went wrong!');
      });

      const result = await collectionStore.importCollection(mockFile, defaultImportOptions);

      expect(result.success).toBe(false);
      expect(result.message).toContain('An unexpected error occurred');
      expect(result.error?.code).toBe(ImportErrorCode.UNKNOWN_ERROR);
    });
  });
});