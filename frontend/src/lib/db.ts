import Dexie, { type EntityTable } from 'dexie';

// =============================================================================
// TYPE DEFINITIONS
// =============================================================================

export interface HistoryItem {
  id?: number;
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
  timestamp: number;
  response?: {
    status: number;
    headers: Record<string, string>;
    body: string;
    size: number;
    time: number;
  };
  success: boolean;
  error?: string;
}

export interface Collection {
  id?: number;
  name: string;
  description?: string;
  created_at: number;
  updated_at: number;
  color?: string;
  is_expanded?: boolean;
}

export interface SavedRequest {
  id?: number;
  collection_id: number;
  name: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
  description?: string;
  created_at: number;
  updated_at: number;
  order_index: number;
}

export interface Environment {
  id?: number;
  name: string;
  variables: Record<string, string>;
  is_active: boolean;
  created_at: number;
  updated_at: number;
  description?: string;
}

export interface DatabaseError {
  code: string;
  message: string;
  operation: string;
  table?: string;
  originalError?: Error;
}

// =============================================================================
// DATABASE SCHEMA
// =============================================================================

export class HttpRestDatabase extends Dexie {
  history!: EntityTable<HistoryItem, 'id'>;
  collections!: EntityTable<Collection, 'id'>;
  requests!: EntityTable<SavedRequest, 'id'>;
  environments!: EntityTable<Environment, 'id'>;

  constructor() {
    super('HttpRestDatabase');
    
    this.version(1).stores({
      history: '++id, method, url, timestamp, success',
      collections: '++id, name, created_at, updated_at',
      requests: '++id, collection_id, name, method, url, created_at, updated_at, order_index',
      environments: '++id, name, is_active, created_at, updated_at'
    });
  }
}

// Create singleton instance
export const db = new HttpRestDatabase();

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Custom error class for database operations
 */
export class DbError extends Error {
  constructor(
    public code: string,
    message: string,
    public operation: string,
    public table?: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'DbError';
  }
}

/**
 * Wrapper for database operations with error handling
 */
async function withErrorHandling<T>(
  operation: string,
  table: string,
  fn: () => Promise<T>
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    const dbError = new DbError(
      'DB_OPERATION_FAILED',
      `Database operation failed: ${operation} on table ${table}`,
      operation,
      table,
      error as Error
    );
    console.error('Database error:', dbError);
    throw dbError;
  }
}

// =============================================================================
// HISTORY OPERATIONS
// =============================================================================

export const historyOperations = {
  /**
   * Add a new history item
   */
  async add(item: Omit<HistoryItem, 'id'>): Promise<number> {
    return withErrorHandling('add', 'history', async () => {
      const id = await db.history.add(item);
      return id as number;
    });
  },

  /**
   * Get all history items, optionally filtered and paginated
   */
  async getAll(options: {
    limit?: number;
    offset?: number;
    method?: string;
    successOnly?: boolean;
    search?: string;
  } = {}): Promise<HistoryItem[]> {
    return withErrorHandling('getAll', 'history', async () => {
      let query = db.history.orderBy('timestamp').reverse();

      if (options.method) {
        query = query.filter(item => item.method === options.method);
      }

      if (options.successOnly) {
        query = query.filter(item => item.success);
      }

      if (options.search) {
        const searchTerm = options.search.toLowerCase();
        query = query.filter(item => 
          item.url.toLowerCase().includes(searchTerm) ||
          item.method.toLowerCase().includes(searchTerm)
        );
      }

      if (options.offset) {
        query = query.offset(options.offset);
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      return query.toArray();
    });
  },

  /**
   * Get a specific history item by ID
   */
  async getById(id: number): Promise<HistoryItem | undefined> {
    return withErrorHandling('getById', 'history', async () => {
      return db.history.get(id);
    });
  },

  /**
   * Delete a history item
   */
  async delete(id: number): Promise<void> {
    return withErrorHandling('delete', 'history', async () => {
      await db.history.delete(id);
    });
  },

  /**
   * Clear all history
   */
  async clear(): Promise<void> {
    return withErrorHandling('clear', 'history', async () => {
      await db.history.clear();
    });
  },

  /**
   * Get history statistics
   */
  async getStats(): Promise<{
    total: number;
    successful: number;
    failed: number;
    methods: Record<string, number>;
  }> {
    return withErrorHandling('getStats', 'history', async () => {
      const items = await db.history.toArray();
      const stats = {
        total: items.length,
        successful: items.filter(item => item.success).length,
        failed: items.filter(item => !item.success).length,
        methods: {} as Record<string, number>
      };

      items.forEach(item => {
        stats.methods[item.method] = (stats.methods[item.method] || 0) + 1;
      });

      return stats;
    });
  }
};

// =============================================================================
// COLLECTIONS OPERATIONS
// =============================================================================

export const collectionsOperations = {
  /**
   * Create a new collection
   */
  async create(data: Omit<Collection, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    return withErrorHandling('create', 'collections', async () => {
      const now = Date.now();
      const collection: Omit<Collection, 'id'> = {
        ...data,
        created_at: now,
        updated_at: now
      };
      return db.collections.add(collection) as Promise<number>;
    });
  },

  /**
   * Get all collections
   */
  async getAll(): Promise<Collection[]> {
    return withErrorHandling('getAll', 'collections', async () => {
      return db.collections.orderBy('name').toArray();
    });
  },

  /**
   * Get a collection by ID
   */
  async getById(id: number): Promise<Collection | undefined> {
    return withErrorHandling('getById', 'collections', async () => {
      return db.collections.get(id);
    });
  },

  /**
   * Update a collection
   */
  async update(id: number, updates: Partial<Omit<Collection, 'id' | 'created_at'>>): Promise<void> {
    return withErrorHandling('update', 'collections', async () => {
      await db.collections.update(id, {
        ...updates,
        updated_at: Date.now()
      });
    });
  },

  /**
   * Delete a collection and all its requests
   */
  async delete(id: number): Promise<void> {
    return withErrorHandling('delete', 'collections', async () => {
      await db.transaction('rw', db.collections, db.requests, async () => {
        await db.requests.where('collection_id').equals(id).delete();
        await db.collections.delete(id);
      });
    });
  },

  /**
   * Get collection with its requests count
   */
  async getWithRequestsCount(): Promise<Array<Collection & { requestsCount: number }>> {
    return withErrorHandling('getWithRequestsCount', 'collections', async () => {
      const collections = await db.collections.orderBy('name').toArray();
      const collectionsWithCount = await Promise.all(
        collections.map(async (collection) => {
          const requestsCount = await db.requests
            .where('collection_id')
            .equals(collection.id!)
            .count();
          return { ...collection, requestsCount };
        })
      );
      return collectionsWithCount;
    });
  }
};

// =============================================================================
// REQUESTS OPERATIONS
// =============================================================================

export const requestsOperations = {
  /**
   * Create a new saved request
   */
  async create(data: Omit<SavedRequest, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    return withErrorHandling('create', 'requests', async () => {
      const now = Date.now();
      const request: Omit<SavedRequest, 'id'> = {
        ...data,
        created_at: now,
        updated_at: now
      };
      return db.requests.add(request) as Promise<number>;
    });
  },

  /**
   * Get all requests for a collection
   */
  async getByCollection(collectionId: number): Promise<SavedRequest[]> {
    return withErrorHandling('getByCollection', 'requests', async () => {
      return db.requests
        .where('collection_id')
        .equals(collectionId)
        .sortBy('order_index');
    });
  },

  /**
   * Get a request by ID
   */
  async getById(id: number): Promise<SavedRequest | undefined> {
    return withErrorHandling('getById', 'requests', async () => {
      return db.requests.get(id);
    });
  },

  /**
   * Update a request
   */
  async update(id: number, updates: Partial<Omit<SavedRequest, 'id' | 'created_at'>>): Promise<void> {
    return withErrorHandling('update', 'requests', async () => {
      await db.requests.update(id, {
        ...updates,
        updated_at: Date.now()
      });
    });
  },

  /**
   * Delete a request
   */
  async delete(id: number): Promise<void> {
    return withErrorHandling('delete', 'requests', async () => {
      await db.requests.delete(id);
    });
  },

  /**
   * Reorder requests within a collection
   */
  async reorder(collectionId: number, requestIds: number[]): Promise<void> {
    return withErrorHandling('reorder', 'requests', async () => {
      await db.transaction('rw', db.requests, async () => {
        const updates = requestIds.map((id, index) => ({
          id,
          order_index: index,
          updated_at: Date.now()
        }));

        for (const update of updates) {
          await db.requests.update(update.id, {
            order_index: update.order_index,
            updated_at: update.updated_at
          });
        }
      });
    });
  },

  /**
   * Duplicate a request
   */
  async duplicate(id: number): Promise<number> {
    return withErrorHandling('duplicate', 'requests', async () => {
      const original = await db.requests.get(id);
      if (!original) {
        throw new Error('Request not found');
      }

      const maxOrder = await db.requests
        .where('collection_id')
        .equals(original.collection_id)
        .reverse()
        .first();

      const duplicate: Omit<SavedRequest, 'id'> = {
        ...original,
        name: `${original.name} (Copy)`,
        created_at: Date.now(),
        updated_at: Date.now(),
        order_index: (maxOrder?.order_index || 0) + 1
      };

      return db.requests.add(duplicate) as Promise<number>;
    });
  },

  /**
   * Search requests across all collections
   */
  async search(query: string): Promise<SavedRequest[]> {
    return withErrorHandling('search', 'requests', async () => {
      const searchTerm = query.toLowerCase();
      return db.requests
        .filter(request =>
          request.name.toLowerCase().includes(searchTerm) ||
          request.url.toLowerCase().includes(searchTerm) ||
          request.method.toLowerCase().includes(searchTerm) ||
          (request.description ? request.description.toLowerCase().includes(searchTerm) : false)
        )
        .sortBy('updated_at');
    });
  }
};

// =============================================================================
// ENVIRONMENTS OPERATIONS
// =============================================================================

export const environmentsOperations = {
  /**
   * Create a new environment
   */
  async create(data: Omit<Environment, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
    return withErrorHandling('create', 'environments', async () => {
      const now = Date.now();
      
      // If this is being set as active, deactivate others
      if (data.is_active) {
        await db.environments.where('is_active').equals(1).modify({ is_active: false });
      }

      const environment: Omit<Environment, 'id'> = {
        ...data,
        created_at: now,
        updated_at: now
      };
      return db.environments.add(environment) as Promise<number>;
    });
  },

  /**
   * Get all environments
   */
  async getAll(): Promise<Environment[]> {
    return withErrorHandling('getAll', 'environments', async () => {
      return db.environments.orderBy('name').toArray();
    });
  },

  /**
   * Get the active environment
   */
  async getActive(): Promise<Environment | undefined> {
    return withErrorHandling('getActive', 'environments', async () => {
      return db.environments.where('is_active').equals(1).first();
    });
  },

  /**
   * Get an environment by ID
   */
  async getById(id: number): Promise<Environment | undefined> {
    return withErrorHandling('getById', 'environments', async () => {
      return db.environments.get(id);
    });
  },

  /**
   * Update an environment
   */
  async update(id: number, updates: Partial<Omit<Environment, 'id' | 'created_at'>>): Promise<void> {
    return withErrorHandling('update', 'environments', async () => {
      // If setting as active, deactivate others
      if (updates.is_active) {
        await db.environments.where('is_active').equals(1).modify({ is_active: false });
      }

      await db.environments.update(id, {
        ...updates,
        updated_at: Date.now()
      });
    });
  },

  /**
   * Delete an environment
   */
  async delete(id: number): Promise<void> {
    return withErrorHandling('delete', 'environments', async () => {
      await db.environments.delete(id);
    });
  },

  /**
   * Set an environment as active
   */
  async setActive(id: number): Promise<void> {
    return withErrorHandling('setActive', 'environments', async () => {
      await db.transaction('rw', db.environments, async () => {
        await db.environments.where('is_active').equals(1).modify({ is_active: false });
        await db.environments.update(id, { is_active: true, updated_at: Date.now() });
      });
    });
  },

  /**
   * Get variable value from active environment
   */
  async getVariable(key: string): Promise<string | undefined> {
    return withErrorHandling('getVariable', 'environments', async () => {
      const activeEnv = await db.environments.where('is_active').equals(1).first();
      return activeEnv?.variables[key];
    });
  },

  /**
   * Set variable in active environment
   */
  async setVariable(key: string, value: string): Promise<void> {
    return withErrorHandling('setVariable', 'environments', async () => {
      const activeEnv = await db.environments.where('is_active').equals(1).first();
      if (activeEnv) {
        const updatedVariables = { ...activeEnv.variables, [key]: value };
        await db.environments.update(activeEnv.id!, {
          variables: updatedVariables,
          updated_at: Date.now()
        });
      }
    });
  },

  /**
   * Process variable substitution in text
   */
  processVariables(text: string, variables: Record<string, string>): string {
    return text.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
      const trimmedKey = key.trim();
      return variables[trimmedKey] || match;
    });
  },

  /**
   * Process variable substitution with active environment
   */
  async processWithActiveEnvironment(text: string): Promise<string> {
    const activeEnv = await this.getActive();
    if (!activeEnv) {
      return text;
    }
    return this.processVariables(text, activeEnv.variables);
  }
};

// =============================================================================
// DATABASE INITIALIZATION AND MIGRATION
// =============================================================================

export const databaseOperations = {
  /**
   * Initialize database with default data
   */
  async initialize(): Promise<void> {
    return withErrorHandling('initialize', 'database', async () => {
      // Check if database is already initialized
      const collectionsCount = await db.collections.count();
      const environmentsCount = await db.environments.count();

      if (collectionsCount === 0) {
        // Create default collection
        await collectionsOperations.create({
          name: 'Default Collection',
          description: 'Default collection for saved requests',
          color: '#3b82f6'
        });
      }

      if (environmentsCount === 0) {
        // Create default environment
        await environmentsOperations.create({
          name: 'Default Environment',
          variables: {
            'baseUrl': 'https://api.example.com',
            'version': 'v1'
          },
          is_active: true,
          description: 'Default environment variables'
        });
      }
    });
  },

  /**
   * Export database to JSON
   */
  async exportData(): Promise<string> {
    return withErrorHandling('exportData', 'database', async () => {
      const [history, collections, requests, environments] = await Promise.all([
        db.history.toArray(),
        db.collections.toArray(),
        db.requests.toArray(),
        db.environments.toArray()
      ]);

      const exportData = {
        version: 1,
        timestamp: Date.now(),
        data: {
          history,
          collections,
          requests,
          environments
        }
      };

      return JSON.stringify(exportData, null, 2);
    });
  },

  /**
   * Import database from JSON
   */
  async importData(jsonData: string, options: { clearExisting?: boolean } = {}): Promise<void> {
    return withErrorHandling('importData', 'database', async () => {
      const importData = JSON.parse(jsonData);

      if (options.clearExisting) {
        await db.transaction('rw', db.history, db.collections, db.requests, db.environments, async () => {
          await db.history.clear();
          await db.collections.clear();
          await db.requests.clear();
          await db.environments.clear();
        });
      }

      await db.transaction('rw', db.history, db.collections, db.requests, db.environments, async () => {
        if (importData.data.collections) {
          await db.collections.bulkAdd(importData.data.collections);
        }
        if (importData.data.environments) {
          await db.environments.bulkAdd(importData.data.environments);
        }
        if (importData.data.requests) {
          await db.requests.bulkAdd(importData.data.requests);
        }
        if (importData.data.history) {
          await db.history.bulkAdd(importData.data.history);
        }
      });
    });
  },

  /**
   * Get database statistics
   */
  async getStats(): Promise<{
    history: number;
    collections: number;
    requests: number;
    environments: number;
  }> {
    return withErrorHandling('getStats', 'database', async () => {
      const [history, collections, requests, environments] = await Promise.all([
        db.history.count(),
        db.collections.count(),
        db.requests.count(),
        db.environments.count()
      ]);

      return { history, collections, requests, environments };
    });
  },

  /**
   * Reset database (clear all data)
   */
  async reset(): Promise<void> {
    return withErrorHandling('reset', 'database', async () => {
      await db.transaction('rw', db.history, db.collections, db.requests, db.environments, async () => {
        await db.history.clear();
        await db.collections.clear();
        await db.requests.clear();
        await db.environments.clear();
      });

      // Reinitialize with default data
      await this.initialize();
    });
  }
};

// =============================================================================
// INITIALIZATION
// =============================================================================

// Initialize database when module is imported
db.on('ready', async () => {
  await databaseOperations.initialize();
});

// Handle database errors
db.on('blocked', () => {
  console.error('Database is blocked. Please close other tabs/windows.');
});

db.on('versionchange', () => {
  console.warn('Database version change detected. Reloading...');
  window.location.reload();
});

// Export everything for easy access
export default {
  db,
  historyOperations,
  collectionsOperations,
  requestsOperations,
  environmentsOperations,
  databaseOperations,
  DbError
};