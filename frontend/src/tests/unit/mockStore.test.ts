import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

// Mock collection store to provide a simple collection with one request
vi.mock('../../stores/collection', () => {
  return {
    useCollectionStore: () => ({
      collections: [
        {
          id: 'c1',
          name: 'Products',
          requests: [
            { id: 'req1', name: 'List Products', method: 'GET', url: '/products', headers: [], params: [], body: null, bodyType: 'raw', authType: '', authConfig: {}, preScript: '', postScript: '' },
          ],
          folders: [],
        },
      ],
      fetchCollections: vi.fn(),
    }),
  };
});

import { useMockStore } from '../../stores/mock';

describe('Mock Store - createMockFromCollection', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('adds a new mock and attaches routes/examples from the collection', () => {
    const store = useMockStore();

    const mockId = store.createMockFromCollection({
      name: 'Products Mock',
      visibility: 'public',
      collectionId: 'c1',
      environmentId: null,
      versionTag: null,
      matching: { strictHeaders: false, bodyValidationMode: 'none' },
      defaultExampleStrategy: 'first',
      defaultExampleName: 'Default',
      defaultStatusPreferred: 200,
      latency: { mode: 'none' },
    });

    // Mock created
    const mock = store.mocks.find((m) => m.id === mockId);
    expect(mock).toBeTruthy();
    expect(mock?.name).toBe('Products Mock');

    // Route created for the request
    const rs = store.routes.filter((r) => r.mockId === mockId);
    expect(rs.length).toBeGreaterThan(0);

    // Example created and attached as default
    const firstRoute = rs[0];
    expect(firstRoute.defaultExampleId).toBeTruthy();
    const ex = store.examples.find((e) => e.id === firstRoute.defaultExampleId);
    expect(ex).toBeTruthy();
    expect(ex?.routeId).toBe(firstRoute.id);
  });
});