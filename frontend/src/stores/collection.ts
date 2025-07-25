import { defineStore } from 'pinia';
import { ref } from 'vue';
import { Collection, Request, Folder } from '../types';
import { db, getCollections, createCollection as dbCreateCollection, updateCollection as dbUpdateCollection, deleteCollection as dbDeleteCollection, addRequest as dbAddRequest, updateRequest as dbUpdateRequest, deleteRequest as dbDeleteRequest, addFolder as dbAddFolder, updateFolder as dbUpdateFolder, deleteFolder as dbDeleteFolder, } from '../services/db';
import { exportCollectionToHTTPRestFormat } from '../services/collection-export';
import { importCollection as serviceImportCollection } from '../services/collection-import';
import { HTTPRestCollection } from '../types/collection-export';
import { ImportResult, ImportErrorCode, ImportOptions } from '../types/collection-import';

export const useCollectionStore = defineStore('collections', () => {
  const collections = ref<Collection[]>([]);
  const lastImportedCollectionId = ref<string | null>(null); // Add this line

  const fetchCollections = async () => {
    collections.value = await getCollections();
  };

  const createCollection = async (name: string) => {
    const newCollection = { name, requests: [], folders: [] };
    const created = await dbCreateCollection(newCollection);
    await fetchCollections();
    return created;
  };

  const renameCollection = async (id: string, name: string) => {
    await dbUpdateCollection(id, { name });
    await fetchCollections();
  };

  const deleteCollection = async (id: string) => {
    await dbDeleteCollection(id);
    await fetchCollections();
  };

  const addRequestToCollection = async (collectionId: string, request: Omit<Request, 'id'>) => {
    const newRequest = await dbAddRequest(collectionId, request);
    await fetchCollections();
    return newRequest;
  };

  const updateRequestInCollection = async (collectionId: string, requestId: string, updates: Partial<Request>) => {
    await dbUpdateRequest(collectionId, requestId, updates);
    await fetchCollections();
  };

  const deleteRequestFromCollection = async (collectionId: string, requestId: string) => {
    await dbDeleteRequest(collectionId, requestId);
    await fetchCollections();
  };

  const addFolderToCollection = async (collectionId: string, folder: Omit<Folder, 'id' | 'collectionId'>) => {
    const newFolder = await dbAddFolder(collectionId, folder);
    await fetchCollections();
    return newFolder;
  };

  const updateFolderInCollection = async (collectionId: string, folderId: string, updates: Partial<Folder>) => {
    await dbUpdateFolder(collectionId, folderId, updates);
    await fetchCollections();
  };

  const deleteFolderFromCollection = async (collectionId: string, folderId: string) => {
    await dbDeleteFolder(collectionId, folderId);
    await fetchCollections();
  };

  const renameFolder = async (collectionId: string, folderId: string, name: string) => {
    await dbUpdateFolder(collectionId, folderId, { name });
    await fetchCollections();
  };

  const exportCollection = async (collectionId: string): Promise<HTTPRestCollection | undefined> => {
    const collection = collections.value.find((col) => col.id === collectionId);
    if (collection) {
      return await exportCollectionToHTTPRestFormat(collection);
    }
    return undefined;
  };

  const importCollection = async (fileContent: string | object, options: ImportOptions): Promise<{ success: boolean; message: string; error?: ImportResult['error']; validationErrors?: ImportResult['validationErrors'], metadata?: ImportResult['metadata'] }> => {
    try {
      const result = await serviceImportCollection(fileContent, options);

      if (result.success) {
        await fetchCollections();
        if (result.collectionId) { // Check if collectionId is present
          lastImportedCollectionId.value = result.collectionId; // Set the last imported collection ID
          console.log('Last imported collection ID set:', result.collectionId); // For debugging
        }
        
        const collectionName = result.metadata?.importedCollectionName || 'the collection';
        let message = `Collection '${collectionName}' imported successfully!`;

        let summaryPoints: string[] = [];
        if (result.metadata) {
            if (result.metadata.renamedItems.length > 0) {
                const renamedStr = result.metadata.renamedItems.map(item => `'${item.originalName}' to '${item.newName}'`).join(', ');
                summaryPoints.push(`Renamed: ${renamedStr}`);
            }
            if (result.metadata.overwrittenItems.length > 0) {
                const overwrittenStr = result.metadata.overwrittenItems.map(item => `'${item.name}'`).join(', ');
                summaryPoints.push(`Overwritten: ${overwrittenStr}`);
            }
            if (result.metadata.skippedItems.length > 0) {
                const skippedStr = result.metadata.skippedItems.map(item => `'${item.name}'`).join(', ');
                summaryPoints.push(`Skipped: ${skippedStr}`);
            }
        }

        if(summaryPoints.length > 0) {
          message += `\n- ${summaryPoints.join('\n- ')}`;
        }

        return { success: true, message: message, metadata: result.metadata };
      } else {
        // Handle specific error types and return structured feedback
        let message = 'Failed to import collection.';
        if (result.error) {
          switch (result.error.code) {
            case ImportErrorCode.PARSE_ERROR:
              message = `Invalid File: The file could not be read. Please ensure it is a valid JSON file.`;
              break;
            case ImportErrorCode.INVALID_FORMAT:
              message = `Invalid Collection Format: ${result.error.message}. Please check the file structure.`;
              break;
            case ImportErrorCode.VALIDATION_FAILED:
              message = `Validation Failed: Some items in the collection have invalid data. Please see the errors below for details.`;
              break;
            case ImportErrorCode.NAME_CONFLICT:
              // This case is handled by the conflict resolution UI, but we can set a fallback.
              message = `A collection with this name already exists. Please choose a conflict resolution option.`;
              break;
            case ImportErrorCode.FILE_TOO_LARGE:
              message = `File Too Large: The file size exceeds the limit of ${options.maxFileSize ? (options.maxFileSize / (1024*1024)) + 'MB' : '5MB'}.`;
              break;
            default:
              message = `An unknown import error occurred: ${result.error.message}`;
              break;
          }
        }

        return {
          success: false,
          message: message,
          error: result.error,
          validationErrors: result.validationErrors,
          metadata: result.metadata,
        };
      }
    } catch (error: any) {
      console.error('Unexpected error during collection import:', error);
      return {
        success: false,
        message: `An unexpected error occurred: ${error.message || 'Unknown error'}`,
        error: {
          code: ImportErrorCode.UNKNOWN_ERROR,
          message: error.message || 'An unknown error occurred during import.',
        },
      };
    }
  };

  return {
    collections,
    fetchCollections,
    createCollection,
    renameCollection,
    renameFolder,
    deleteCollection,
    addRequestToCollection,
    updateRequestInCollection,
    deleteRequestFromCollection,
    addFolderToCollection,
    updateFolderInCollection,
    deleteFolderFromCollection,
    renameRequest: updateRequestInCollection,
    exportCollection,
    importCollection,
    lastImportedCollectionId, // Expose it
  };
});