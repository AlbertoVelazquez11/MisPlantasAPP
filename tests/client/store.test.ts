import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  MisPlantasDB,
  guardarPlanta,
  eliminarPlanta,
  listarPlantas,
  aplicarCambioLocal,
  type PlantaLocal,
} from '../../src/client/store';

let db: MisPlantasDB;

beforeEach(() => {
  db = new MisPlantasDB();
});

afterEach(async () => {
  await db.delete();
});

function planta(id = 'p1', nombre = 'Monstera'): PlantaLocal {
  return {
    id,
    nombre,
    especie: null,
    descripcion: null,
    fotoPortada: null,
    creadoEn: '2026-12-01T00:00:00.000Z',
    actualizadoEn: '2026-12-01T00:00:00.000Z',
    deletedAt: null,
  };
}

describe('store local (IndexedDB)', () => {
  it('guardarPlanta persiste y encola el cambio en el outbox', async () => {
    await guardarPlanta(db, planta());
    expect(await listarPlantas(db)).toHaveLength(1);
    expect(await db.outbox.count()).toBe(1);
  });

  it('eliminarPlanta hace borrado lógico y encola el tombstone', async () => {
    await guardarPlanta(db, planta());
    await eliminarPlanta(db, 'p1', '2026-12-02T00:00:00.000Z');
    expect(await listarPlantas(db)).toHaveLength(0);
    const outbox = await db.outbox.toArray();
    expect(outbox[0].op).toBe('delete');
  });

  it('aplicarCambioLocal aplica un put remoto', async () => {
    await aplicarCambioLocal(db, {
      id: 'p1',
      entidad: 'planta',
      op: 'put',
      payload: { id: 'p1', nombre: 'Ficus' },
      actualizadoEn: '2026-12-02T00:00:00.000Z',
    });
    const plantas = await listarPlantas(db);
    expect(plantas).toHaveLength(1);
    expect(plantas[0].nombre).toBe('Ficus');
  });

  it('aplicarCambioLocal aplica un delete remoto', async () => {
    await aplicarCambioLocal(db, {
      id: 'p1',
      entidad: 'planta',
      op: 'put',
      payload: { id: 'p1', nombre: 'Ficus' },
      actualizadoEn: '2026-12-01T00:00:00.000Z',
    });
    await aplicarCambioLocal(db, {
      id: 'p1',
      entidad: 'planta',
      op: 'delete',
      actualizadoEn: '2026-12-02T00:00:00.000Z',
    });
    expect(await listarPlantas(db)).toHaveLength(0);
  });
});
