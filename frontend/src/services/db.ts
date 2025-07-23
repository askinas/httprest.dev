import Dexie, { Table } from 'dexie';
import { Environment, History, Collection, Request, Folder } from '../types';

export class DB extends Dexie {
  environments!: Table<Environment>;
  history!: Table<History>;
  collections!: Table<Collection>;

  constructor() {
    super('HTTPRestDev');
    this.version(2).stores({
      environments: '++id, name',
      history: 'id, timestamp, method, url, body, count',
      collections: '++id, name',
    });
  }
}

export const db = new DB();

// Environments
export const getEnvironments = () => db.environments.toArray();
export const getEnvironmentById = (id: string) => db.environments.get(id);
export const createEnvironment = (environment: Omit<Environment, 'id'>) => {
  const newId = crypto.randomUUID();
  const newEnvironment = { ...environment, id: newId };
  return db.environments.add(newEnvironment);
};
export const updateEnvironment = (id: string, updates: Partial<Environment>) => {
  return db.environments.update(id, updates);
};
export const deleteEnvironment = (id: string) => {
  return db.environments.delete(id);
};

// History
export const getHistory = () => db.history.orderBy('timestamp').reverse().toArray();

export const addHistory = async (history: Omit<History, 'id' | 'count'>) => {
  const existing = await db.history
    .where({
      method: history.method,
      url: history.url,
      body: history.body,
    })
    .first();

  if (existing) {
    return db.history.update(existing.id, {
      timestamp: Date.now(),
      count: (existing.count || 1) + 1,
    });
  } else {
    const newId = crypto.randomUUID();
    const newHistory = { ...history, id: newId, count: 1 };
    return db.history.add(newHistory);
  }
};

export const clearHistory = () => db.history.clear();

// Collections
export const getCollections = () => db.collections.toArray();

export const createCollection = (collection: Omit<Collection, 'id'>) => {
  const newId = crypto.randomUUID();
  const newCollection = { ...collection, id: newId };
  return db.collections.add(newCollection);
};

export const updateCollection = (id: string, updates: Partial<Collection>) => {
  return db.collections.update(id, updates);
};

export const deleteCollection = (id: string) => {
  return db.collections.delete(id);
};

// Requests within Collections
export const addRequest = async (collectionId: string, request: Omit<Request, 'id'>) => {
  const newRequestId = crypto.randomUUID();
  const newRequest = { ...request, id: newRequestId };
  await db.collections.where('id').equals(collectionId).modify(collection => {
    collection.requests.push(newRequest);
  });
  return newRequest;
};

export const updateRequest = (collectionId: string, requestId: string, updates: Partial<Request>) => {
  return db.collections.where('id').equals(collectionId).modify(collection => {
    const requestIndex = collection.requests.findIndex(req => req.id === requestId);
    if (requestIndex !== -1) {
      Object.assign(collection.requests[requestIndex], updates);
    }
  });
};

export const deleteRequest = (collectionId: string, requestId: string) => {
  return db.collections.where('id').equals(collectionId).modify(collection => {
    collection.requests = collection.requests.filter(req => req.id !== requestId);
  });
};

// Folders within Collections
export const addFolder = async (collectionId: string, folder: Omit<Folder, 'id' | 'collectionId'>) => {
  const newFolderId = crypto.randomUUID();
  const newFolder: Folder = { ...folder, id: newFolderId, collectionId, isExpanded: false };
  await db.collections.where('id').equals(collectionId).modify(collection => {
    collection.folders.push(newFolder);
  });
  return newFolder;
};

export const updateFolder = (collectionId: string, folderId: string, updates: Partial<Folder>) => {
  return db.collections.where('id').equals(collectionId).modify(collection => {
    const folderIndex = collection.folders.findIndex(fol => fol.id === folderId);
    if (folderIndex !== -1) {
      Object.assign(collection.folders[folderIndex], updates);
    }
  });
};

export const deleteFolder = (collectionId: string, folderId: string) => {
  return db.collections.where('id').equals(collectionId).modify(collection => {
    collection.folders = collection.folders.filter(fol => fol.id !== folderId);
  });
};