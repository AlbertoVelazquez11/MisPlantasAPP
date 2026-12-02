import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MisPlantasDB, guardarPlanta, listarPlantas, type PlantaLocal } from '../../src/client/store';
import { sincronizar } from '../../src/client/syncClient';

let db: MisPlantasDB;

beforeEach(() => {
  db = new MisPlantasDB();
});

afterEach(async () => {
  await db.delete();
});

describe('sincronizar', () => {
  it('envía el outbox y aplica los cambios remotos, dejando el outbox vacío', async () => {
    const p: PlantaLocal = {
      id: 'p1',
      nombre: 'Monstera',
      especie: null,
      descripcion: null,
      fotoPortada: null,
      creadoEn: '2026-12-01T00:00:00.000Z',
      actualizadoEn: '2026-12-01T00:00:00.000Z',
      deletedAt: null,
    };
    await guardarPlanta(db, p);

    const requests: any[] = [];
    const api = {
      async sync(req: any) {
        requests.push(req);
        return {
          serverTime: '2026-12-02T10:00:00.000Z',
          changes: [
            {
              id: 'p2',
              entidad: 'planta',
              op: 'put',
              payload: { id: 'p2', nombre: 'Aloe' },
              actualizadoEn: '2026-12-02T09:00:00.000Z',
            },
          ],
        };
      },
    };

    const res = await sincronizar(db, api, 'dev1');

    expect(res).toEqual({ pushed: 1, pulled: 1 });
    expect(requests[0].dispositivoId).toBe('dev1');
    expect(requests[0].changes).toHaveLength(1);
    expect(requests[0].changes[0].id).toBe('p1');

    const plantas = await listarPlantas(db);
    expect(plantas.map((x) => x.id).sort()).toEqual(['p1', 'p2']);
    expect(await db.outbox.count()).toBe(0);
  });

  it('trae y aplica cambios remotos aunque no haya cambios locales', async () => {
    const api = {
      async sync() {
        return {
          serverTime: '2026-12-02T10:00:00.000Z',
          changes: [
            {
              id: 'p9',
              entidad: 'planta',
              op: 'put',
              payload: { id: 'p9', nombre: 'Helecho' },
              actualizadoEn: '2026-12-02T09:00:00.000Z',
            },
          ],
        };
      },
    };

    const res = await sincronizar(db, api, 'dev1');

    expect(res).toEqual({ pushed: 0, pulled: 1 });
    expect((await listarPlantas(db)).map((x) => x.nombre)).toEqual(['Helecho']);
  });
});
