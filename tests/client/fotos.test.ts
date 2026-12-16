import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MisPlantasDB, guardarPlanta, eliminarPlanta, type PlantaLocal } from '../../src/client/store';
import { sincronizar, type ApiSync } from '../../src/client/syncClient';
import { cachearRemotas, guardarFoto, urlEnCache, usarFotosDB } from '../../src/client/fotos';

let db: MisPlantasDB;

beforeEach(() => {
  db = new MisPlantasDB();
  usarFotosDB(db);
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await db.delete();
});

const foto = () => new File(['bytes'], 'a.jpg', { type: 'image/jpeg' });

function planta(fotoPortada: string | null, actualizadoEn = '2026-12-01T00:00:00.000Z'): PlantaLocal {
  return { id: 'p1', nombre: 'Monstera', especie: null, descripcion: null, fotoPortada, creadoEn: actualizadoEn, actualizadoEn, deletedAt: null };
}

const respuesta = { serverTime: '', changes: [] };

describe('fotos offline-first', () => {
  it('sin red conserva la foto y el cambio pendiente, y la muestra localmente', async () => {
    const ref = await guardarFoto(foto());
    await guardarPlanta(db, planta(ref));
    const api: ApiSync = {
      subirImagen: async () => {
        throw new TypeError('Load failed');
      },
      sync: async () => respuesta,
    };

    await expect(sincronizar(db, api, 'd')).rejects.toThrow(TypeError);

    expect(await db.outbox.count()).toBe(1);
    expect(await urlEnCache(ref)).toMatch(/^blob:/);
  });

  it('al volver la red sube la foto una vez y persiste la ruta', async () => {
    const ref = await guardarFoto(foto());
    await guardarPlanta(db, planta(ref));
    const subir = vi.fn(async () => ({ ruta: '/media/x.jpg' }));
    const sync = vi.fn(async (_req: Parameters<ApiSync['sync']>[0]) => respuesta);

    await sincronizar(db, { subirImagen: subir, sync }, 'd');

    expect(sync.mock.calls[0][0].changes[0].payload?.fotoPortada).toBe('/media/x.jpg');
    expect((await db.plantas.get('p1'))?.fotoPortada).toBe('/media/x.jpg');
    expect(await urlEnCache('/media/x.jpg')).toMatch(/^blob:/);

    // A form that still holds the local ref must not upload the photo again.
    await guardarPlanta(db, planta(ref, '2026-12-02T00:00:00.000Z'));
    await sincronizar(db, { subirImagen: subir, sync }, 'd');
    expect(subir).toHaveBeenCalledTimes(1);
  });

  it('retiene el cambio si el servidor rechaza la foto', async () => {
    await guardarPlanta(db, planta(await guardarFoto(foto())));
    const api: ApiSync = {
      subirImagen: async () => {
        throw new Error('Tipo no permitido');
      },
      sync: async () => respuesta,
    };

    expect(await sincronizar(db, api, 'd')).toEqual({ pushed: 0, pulled: 0, retenidos: 1 });
    expect(await db.outbox.count()).toBe(1);
  });

  it('no pierde un borrado hecho mientras la sincronización estaba en curso', async () => {
    await guardarPlanta(db, planta(null));
    const api: ApiSync = {
      sync: async (req) => {
        await eliminarPlanta(db, 'p1', '2026-12-03T00:00:00.000Z');
        return { serverTime: '', changes: req.changes };
      },
    };

    await sincronizar(db, api, 'd');

    expect((await db.outbox.get('planta:p1'))?.op).toBe('delete');
    expect((await db.plantas.get('p1'))?.deletedAt).toBeTruthy();
  });

  it('guarda una copia de las fotos de otros dispositivos para verlas offline', async () => {
    await db.plantas.put(planta('/media/remota.jpg'));
    vi.stubGlobal('fetch', vi.fn(async () => new Response('bytes', { headers: { 'content-type': 'image/jpeg' } })));

    await cachearRemotas(db);

    expect(await urlEnCache('/media/remota.jpg')).toMatch(/^blob:/);
  });
});
