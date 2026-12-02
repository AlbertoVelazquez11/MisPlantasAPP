import { describe, it, expect } from 'vitest';
import { mergeChanges, type Change } from '../../src/domain/sync';

function change(overrides: Partial<Change>): Change {
  return {
    id: 'p1',
    entidad: 'planta',
    op: 'put',
    payload: { nombre: 'Monstera' },
    actualizadoEn: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('mergeChanges (last-write-wins)', () => {
  it('gana el cambio más reciente para el mismo id', () => {
    const newer = change({ payload: { nombre: 'nuevo' }, actualizadoEn: '2026-12-02T10:00:00.000Z' });
    const older = change({ payload: { nombre: 'viejo' }, actualizadoEn: '2026-12-01T10:00:00.000Z' });
    const merged = mergeChanges([newer], [older]);
    const winner = merged.find((c) => c.id === 'p1');
    expect(winner).toBeDefined();
    expect((winner!.payload as { nombre: string }).nombre).toBe('nuevo');
  });

  it('el borrado (tombstone) gana si es más reciente', () => {
    const put = change({ op: 'put', actualizadoEn: '2026-12-01T10:00:00.000Z' });
    const del = change({ op: 'delete', payload: undefined, actualizadoEn: '2026-12-02T10:00:00.000Z' });
    const merged = mergeChanges([put], [del]);
    expect(merged.find((c) => c.id === 'p1')!.op).toBe('delete');
  });

  it('un put más reciente gana a un borrado anterior (re-creación)', () => {
    const del = change({ op: 'delete', payload: undefined, actualizadoEn: '2026-12-01T10:00:00.000Z' });
    const put = change({ op: 'put', actualizadoEn: '2026-12-02T10:00:00.000Z' });
    const merged = mergeChanges([del], [put]);
    expect(merged.find((c) => c.id === 'p1')!.op).toBe('put');
  });

  it('conserva los cambios de ids distintos', () => {
    const a = change({ id: 'p1' });
    const b = change({ id: 'p2' });
    const merged = mergeChanges([a], [b]);
    expect(merged).toHaveLength(2);
    expect(merged.map((c) => c.id).sort()).toEqual(['p1', 'p2']);
  });
});
