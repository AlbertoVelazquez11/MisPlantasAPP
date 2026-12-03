import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../../src/server/app';

let app: any;

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe('POST /api/sync', () => {
  it('devuelve serverTime y changes (vacio)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: { dispositivoId: 'dev1', lastSync: null, changes: [] },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.serverTime).toBeTruthy();
    expect(Array.isArray(body.changes)).toBe(true);
  });

  it('acepta cambios y los replica a otro dispositivo', async () => {
    const planta = {
      id: 'p1',
      entidad: 'planta',
      op: 'put',
      payload: { id: 'p1', nombre: 'Ficus' },
      actualizadoEn: '2026-12-02T10:00:00.000Z',
    };
    await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: { dispositivoId: 'dev1', lastSync: null, changes: [planta] },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: { dispositivoId: 'dev2', lastSync: null, changes: [] },
    });
    const body = res.json();
    expect(body.changes.some((c: any) => c.id === 'p1')).toBe(true);
  });

  it('el borrado se propaga como tombstone', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: {
        dispositivoId: 'dev1',
        lastSync: null,
        changes: [
          { id: 'p2', entidad: 'planta', op: 'put', payload: { id: 'p2', nombre: 'Aloe' }, actualizadoEn: '2026-12-01T10:00:00.000Z' },
        ],
      },
    });
    await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: {
        dispositivoId: 'dev1',
        lastSync: null,
        changes: [
          { id: 'p2', entidad: 'planta', op: 'delete', actualizadoEn: '2026-12-02T10:00:00.000Z' },
        ],
      },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: { dispositivoId: 'dev2', lastSync: null, changes: [] },
    });
    const body = res.json();
    const p2 = body.changes.find((c: any) => c.id === 'p2');
    expect(p2.op).toBe('delete');
  });

  it('replica la config entre dispositivos', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: {
        dispositivoId: 'dev1',
        lastSync: null,
        changes: [
          {
            id: 'app',
            entidad: 'config',
            op: 'put',
            payload: { id: 'app', nombre: 'Mi Jardín', logo: '/media/logo.png' },
            actualizadoEn: '2026-12-02T10:00:00.000Z',
          },
        ],
      },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/sync',
      payload: { dispositivoId: 'dev2', lastSync: null, changes: [] },
    });
    const body = res.json();
    const cfg = body.changes.find((c: any) => c.entidad === 'config');
    expect(cfg).toBeDefined();
    expect(cfg.payload.nombre).toBe('Mi Jardín');
    expect(cfg.payload.logo).toBe('/media/logo.png');
  });
});
