import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useUIStore } from '../../stores/ui';

describe('UI Store - mock main-panel state', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('initial state defaults', () => {
    const ui = useUIStore();
    expect(ui.activeNav).toBe('collections');
    expect(ui.mockView).toBe('detail');
    expect(ui.createMockMode).toBe('fromCollection');
    expect(ui.selectedMockId).toBeNull();
  });

  it('openCreateMock() opens main-panel create view with default mode "fromCollection"', () => {
    const ui = useUIStore();
    ui.openCreateMock();
    expect(ui.activeNav).toBe('mockserver');
    expect(ui.mockView).toBe('create');
    expect(ui.createMockMode).toBe('fromCollection');
  });

  it('openCreateMock("newCollection") sets mode and opens create view', () => {
    const ui = useUIStore();
    ui.openCreateMock('newCollection');
    expect(ui.activeNav).toBe('mockserver');
    expect(ui.mockView).toBe('create');
    expect(ui.createMockMode).toBe('newCollection');
  });

  it('openMockDetailPage(mockId) selects id and switches to detail view', () => {
    const ui = useUIStore();
    ui.openMockDetailPage('mock_123');
    expect(ui.activeNav).toBe('mockserver');
    expect(ui.mockView).toBe('detail');
    expect(ui.selectedMockId).toBe('mock_123');
  });

  it('deprecated shims still route to main-panel: openCreateMockFromCollectionModal()', () => {
    const ui = useUIStore();
    ui.openCreateMockFromCollectionModal();
    expect(ui.activeNav).toBe('mockserver');
    expect(ui.mockView).toBe('create');
    expect(ui.createMockMode).toBe('fromCollection');
  });

  it('deprecated shims still route to main-panel: openCreateMockWithNewCollectionModal()', () => {
    const ui = useUIStore();
    ui.openCreateMockWithNewCollectionModal();
    expect(ui.activeNav).toBe('mockserver');
    expect(ui.mockView).toBe('create');
    expect(ui.createMockMode).toBe('newCollection');
  });

  it('drawer shims map to main-panel: openMockDetailDrawer/closeMockDetailDrawer', () => {
    const ui = useUIStore();
    expect(ui.selectedMockId).toBeNull();
    ui.openMockDetailDrawer('mock_abc');
    expect(ui.activeNav).toBe('mockserver');
    expect(ui.mockView).toBe('detail');
    expect(ui.selectedMockId).toBe('mock_abc');
    ui.closeMockDetailDrawer();
    expect(ui.selectedMockId).toBeNull();
  });

  it('setSelectedMockId updates selected id explicitly', () => {
    const ui = useUIStore();
    ui.setSelectedMockId('abc');
    expect(ui.selectedMockId).toBe('abc');
    ui.setSelectedMockId(null);
    expect(ui.selectedMockId).toBeNull();
  });
});