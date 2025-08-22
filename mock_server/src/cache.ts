/**
 * Simple in-memory TTL cache for mocks, routes, examples, environment, and api keys
 * Default TTL = 10 seconds unless provided.
 */

type CacheValue<T> = {
  value: T;
  expiresAt: number; // epoch ms
};

const DEFAULT_TTL_MS = 10_000;

class TTLCache {
  private store = new Map<string, CacheValue<unknown>>();

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number = DEFAULT_TTL_MS): void {
    const expiresAt = Date.now() + Math.max(1, ttlMs);
    this.store.set(key, { value, expiresAt });
  }

  del(key: string): void {
    this.store.delete(key);
  }

  /**
   * Invalidate all keys matching a predicate; used for mockId fanout.
   */
  invalidateWhere(predicate: (key: string) => boolean): void {
    for (const key of this.store.keys()) {
      if (predicate(key)) {
        this.store.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }
}

const cache = new TTLCache();

// Key helpers
export const cacheKeys = {
  mock: (mockId: string) => `mock:${mockId}`,
  routes: (mockId: string) => `routes:${mockId}`,
  examples: (routeId: string) => `examples:${routeId}`,
  environment: (envId: string) => `env:${envId}`,
  apiKeys: (mockId: string) => `apiKeys:${mockId}`
};

export function getCached<T>(key: string): T | undefined {
  return cache.get<T>(key);
}

export function setCached<T>(key: string, value: T, ttlMs?: number): void {
  cache.set<T>(key, value, ttlMs);
}

export function invalidateForMock(mockId: string): void {
  const prefixes = [`mock:${mockId}`, `routes:${mockId}`, `apiKeys:${mockId}`];
  cache.invalidateWhere((k) => prefixes.some((p) => k.startsWith(p)));
}

export function invalidateExamples(routeId: string): void {
  cache.del(cacheKeys.examples(routeId));
}

export function invalidateEnv(envId: string): void {
  cache.del(cacheKeys.environment(envId));
}

export function clearAll(): void {
  cache.clear();
}