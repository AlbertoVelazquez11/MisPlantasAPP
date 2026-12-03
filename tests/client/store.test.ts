import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  MisPlantasDB,
  guardarPlanta,
  eliminarPlanta,
  listarPlantas,
  aplicarCambioLocal,
  guardarAtencion,
  listarAtenciones,
  reemplazarCuidados,
  listarCuidados,
  guardarConfig,
  obtenerConfig,
  CONFIG_ID,
  type PlantaLocal,
  type AtencionLocal,
  type ConfigLocal,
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

describe('store local (atenciones y cuidados)', () => {
  function atencion(id = 'a1', fecha = '2026-12-01T00:00:00.000Z'): AtencionLocal {
    return {
      id,
      plantaId: 'p1',
      tipoAtencion: 'riego',
      fecha,
      foto: null,
      notas: null,
      creadoEn: fecha,
      actualizadoEn: fecha,
      deletedAt: null,
    };
  }

  it('guardarAtencion persiste y encola un cambio en el outbox', async () => {
    await guardarAtencion(db, atencion());
    expect(await listarAtenciones(db, 'p1')).toHaveLength(1);
    const outbox = await db.outbox.toArray();
    expect(outbox).toHaveLength(1);
    expect(outbox[0].entidad).toBe('atencion');
    expect(outbox[0].op).toBe('put');
  });

  it('listarAtenciones filtra por planta y ordena cronológicamente', async () => {
    await guardarAtencion(db, atencion('a1', '2026-12-03T00:00:00.000Z'));
    await guardarAtencion(db, atencion('a2', '2026-12-01T00:00:00.000Z'));
    await guardarAtencion(db, { ...atencion('a3', '2026-12-02T00:00:00.000Z'), plantaId: 'p2' });

    const lista = await listarAtenciones(db, 'p1');
    expect(lista.map((a) => a.id)).toEqual(['a2', 'a1']);
  });

  it('reemplazarCuidados borra los anteriores y crea los nuevos', async () => {
    await db.cuidados.put({
      id: 'c1',
      plantaId: 'p1',
      tipoAtencion: 'riego',
      frecuenciaDias: 7,
      diasAntelacionAviso: 3,
      actualizadoEn: '2026-12-01T00:00:00.000Z',
      deletedAt: null,
    });

    const creados = await reemplazarCuidados(
      db,
      'p1',
      [
        { tipoAtencion: 'riego', frecuenciaDias: 5, diasAntelacionAviso: 2 },
        { tipoAtencion: 'poda', frecuenciaDias: 90, diasAntelacionAviso: 3 },
      ],
      '2026-12-02T00:00:00.000Z',
    );

    expect(creados).toHaveLength(2);
    const vivos = await listarCuidados(db, 'p1');
    expect(vivos.map((c) => c.tipoAtencion).sort()).toEqual(['poda', 'riego']);
    expect(vivos.every((c) => c.deletedAt === null)).toBe(true);

    const outbox = await db.outbox.toArray();
    const deletes = outbox.filter((o) => o.op === 'delete');
    const puts = outbox.filter((o) => o.op === 'put');
    expect(deletes.map((o) => o.entidadId)).toEqual(['c1']);
    expect(puts).toHaveLength(2);
  });
});

describe('aplicarCambioLocal (atencion y planCuidado)', () => {
  it('aplica un put remoto de atencion', async () => {
    await aplicarCambioLocal(db, {
      id: 'a1',
      entidad: 'atencion',
      op: 'put',
      payload: {
        id: 'a1',
        plantaId: 'p1',
        tipoAtencion: 'riego',
        fecha: '2026-12-01T00:00:00.000Z',
        foto: '/media/a.jpg',
        notas: 'Riego abundante',
      },
      actualizadoEn: '2026-12-01T00:00:00.000Z',
    });

    const a = await db.atenciones.get('a1');
    expect(a).toMatchObject({
      id: 'a1',
      plantaId: 'p1',
      tipoAtencion: 'riego',
      foto: '/media/a.jpg',
      notas: 'Riego abundante',
      deletedAt: null,
    });
  });

  it('aplica un delete remoto de atencion', async () => {
    await db.atenciones.put({
      id: 'a1',
      plantaId: 'p1',
      tipoAtencion: 'riego',
      fecha: '2026-12-01T00:00:00.000Z',
      foto: null,
      notas: null,
      creadoEn: '2026-12-01T00:00:00.000Z',
      actualizadoEn: '2026-12-01T00:00:00.000Z',
      deletedAt: null,
    });

    await aplicarCambioLocal(db, {
      id: 'a1',
      entidad: 'atencion',
      op: 'delete',
      actualizadoEn: '2026-12-02T00:00:00.000Z',
    });

    const a = await db.atenciones.get('a1');
    expect(a?.deletedAt).toBe('2026-12-02T00:00:00.000Z');
  });

  it('aplica un put remoto de planCuidado', async () => {
    await aplicarCambioLocal(db, {
      id: 'c1',
      entidad: 'planCuidado',
      op: 'put',
      payload: {
        id: 'c1',
        plantaId: 'p1',
        tipoAtencion: 'riego',
        frecuenciaDias: 5,
        diasAntelacionAviso: 2,
      },
      actualizadoEn: '2026-12-01T00:00:00.000Z',
    });

    const c = await db.cuidados.get('c1');
    expect(c).toMatchObject({
      id: 'c1',
      plantaId: 'p1',
      tipoAtencion: 'riego',
      frecuenciaDias: 5,
      diasAntelacionAviso: 2,
      deletedAt: null,
    });
  });

  it('aplica un delete remoto de planCuidado', async () => {
    await db.cuidados.put({
      id: 'c1',
      plantaId: 'p1',
      tipoAtencion: 'riego',
      frecuenciaDias: 5,
      diasAntelacionAviso: 2,
      actualizadoEn: '2026-12-01T00:00:00.000Z',
      deletedAt: null,
    });

    await aplicarCambioLocal(db, {
      id: 'c1',
      entidad: 'planCuidado',
      op: 'delete',
      actualizadoEn: '2026-12-02T00:00:00.000Z',
    });

    const c = await db.cuidados.get('c1');
    expect(c?.deletedAt).toBe('2026-12-02T00:00:00.000Z');
  });
});

describe('nuevoId fallback', () => {
  it('genera un id sin crypto.randomUUID', async () => {
    const original = crypto.randomUUID;
    // @ts-expect-error force the fallback branch of nuevoId()
    crypto.randomUUID = undefined;
    try {
      const creados = await reemplazarCuidados(
        db,
        'p1',
        [{ tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 }],
        '2026-12-02T00:00:00.000Z',
      );
      expect(creados).toHaveLength(1);
      expect(creados[0].id).toBeTruthy();
    } finally {
      crypto.randomUUID = original;
    }
  });
});

describe('config local', () => {
  function config(): ConfigLocal {
    return {
      id: CONFIG_ID,
      nombre: 'Mi Jardín',
      logo: null,
      actualizadoEn: '2026-12-02T00:00:00.000Z',
      deletedAt: null,
    };
  }

  it('guardarConfig persiste y encola el cambio en el outbox', async () => {
    await guardarConfig(db, config());

    expect((await obtenerConfig(db))?.nombre).toBe('Mi Jardín');
    const outbox = await db.outbox.toArray();
    expect(outbox).toHaveLength(1);
    expect(outbox[0].entidad).toBe('config');
    expect(outbox[0].op).toBe('put');
  });

  it('aplicarCambioLocal aplica un put remoto de config', async () => {
    await aplicarCambioLocal(db, {
      id: CONFIG_ID,
      entidad: 'config',
      op: 'put',
      payload: { id: CONFIG_ID, nombre: 'Mi Jardín', logo: '/media/logo.png' },
      actualizadoEn: '2026-12-02T00:00:00.000Z',
    });

    const c = await obtenerConfig(db);
    expect(c?.nombre).toBe('Mi Jardín');
    expect(c?.logo).toBe('/media/logo.png');
  });
});
