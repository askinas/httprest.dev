import { defineStore } from 'pinia';
import { ref } from 'vue';
import { Collection, Request, Folder } from '../types';
import {
  getCollections,
  createCollection as dbCreateCollection,
  updateCollection as dbUpdateCollection,
  deleteCollection as dbDeleteCollection,
  addRequest as dbAddRequest,
  updateRequest as dbUpdateRequest,
  deleteRequest as dbDeleteRequest,
  addFolder as dbAddFolder,
  updateFolder as dbUpdateFolder,
  deleteFolder as dbDeleteFolder,
} from '../services/db';
import { exportCollectionToHTTPRestFormat } from '../services/collection-export';
import { HTTPRestCollection } from '../types/collection-export';

export const useCollectionStore = defineStore('collections', () => {
  const collections = ref<Collection[]>([]);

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
  };
});