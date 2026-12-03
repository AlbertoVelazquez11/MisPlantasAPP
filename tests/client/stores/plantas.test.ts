import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import {
  MisPlantasDB,
  guardarPlanta,
  listarPlantas,
  listarAtenciones,
  listarCuidados,
  type PlantaLocal,
} from '../../../src/client/store';
import { usePlantasStore } from '../../../src/client/stores/plantas';

let db: MisPlantasDB;

beforeEach(() => {
  setActivePinia(createPinia());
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

describe('usePlantasStore', () => {
  it('init carga las plantas locales y marca listo', async () => {
    await guardarPlanta(db, planta('p1', 'Monstera'));
    const store = usePlantasStore();

    await store.init(db);

    expect(store.listo).toBe(true);
    expect(store.plantas.map((p) => p.nombre)).toEqual(['Monstera']);
  });

  it('crearPlanta guarda en IndexedDB y recarga la lista', async () => {
    const store = usePlantasStore();
    await store.init(db);

    const creada = await store.crearPlanta({
      nombre: 'Ficus',
      especie: 'Lyrata',
      descripcion: '',
      fotoPortada: null,
    });

    expect(creada.nombre).toBe('Ficus');
    expect(store.plantas.map((p) => p.id)).toContain(creada.id);
    expect(await listarPlantas(db)).toHaveLength(1);
  });

  it('editarPlanta actualiza los campos descriptivos', async () => {
    const store = usePlantasStore();
    await store.init(db);
    const creada = await store.crearPlanta({
      nombre: 'Monstera',
      especie: null,
      descripcion: null,
      fotoPortada: null,
    });

    await store.editarPlanta(creada.id, {
      nombre: 'Monstera',
      especie: 'Deliciosa',
      descripcion: 'Grande',
      fotoPortada: '/media/portada.jpg',
    });

    const guardadas = await listarPlantas(db);
    expect(guardadas[0]).toMatchObject({
      id: creada.id,
      especie: 'Deliciosa',
      descripcion: 'Grande',
      fotoPortada: '/media/portada.jpg',
    });
  });

  it('eliminarPlanta hace borrado lógico', async () => {
    const store = usePlantasStore();
    await store.init(db);
    const creada = await store.crearPlanta({ nombre: 'Monstera', especie: null, descripcion: null, fotoPortada: null });

    await store.eliminarPlanta(creada.id);

    expect(store.plantas).toHaveLength(0);
    expect(await listarPlantas(db)).toHaveLength(0);
  });

  it('registrarAtencion persiste la atención para la planta', async () => {
    const store = usePlantasStore();
    await store.init(db);
    const creada = await store.crearPlanta({ nombre: 'Monstera', especie: null, descripcion: null, fotoPortada: null });

    await store.registrarAtencion(creada.id, {
      tipoAtencion: 'riego',
      fecha: '2026-12-05T00:00:00.000Z',
      foto: null,
      notas: 'Riego abundante',
    });

    const atenciones = await listarAtenciones(db, creada.id);
    expect(atenciones).toHaveLength(1);
    expect(atenciones[0]).toMatchObject({ tipoAtencion: 'riego', notas: 'Riego abundante' });
  });

  it('guardarCuidados reemplaza los planes de cuidado', async () => {
    const store = usePlantasStore();
    await store.init(db);
    const creada = await store.crearPlanta({ nombre: 'Monstera', especie: null, descripcion: null, fotoPortada: null });

    await store.guardarCuidados(creada.id, [
      { tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 },
      { tipoAtencion: 'poda', frecuenciaDias: 90, diasAntelacionAviso: 3 },
    ]);

    const cuidados = await listarCuidados(db, creada.id);
    expect(cuidados).toHaveLength(2);
    expect(cuidados.map((c) => c.tipoAtencion).sort()).toEqual(['poda', 'riego']);
  });

  it('itemDe devuelve la planta con sus cuidados y atenciones', async () => {
    const store = usePlantasStore();
    await store.init(db);
    const creada = await store.crearPlanta({ nombre: 'Monstera', especie: null, descripcion: null, fotoPortada: null });
    await store.guardarCuidados(creada.id, [{ tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 }]);
    await store.registrarAtencion(creada.id, {
      tipoAtencion: 'riego',
      fecha: '2026-12-05T00:00:00.000Z',
      foto: null,
      notas: null,
    });

    const item = await store.itemDe(creada.id);

    expect(item).not.toBeNull();
    expect(item?.planta.id).toBe(creada.id);
    expect(item?.cuidados).toHaveLength(1);
    expect(item?.atenciones).toHaveLength(1);
  });

  it('sincronizar empuja el outbox, aplica cambios remotos y lo vacía', async () => {
    const store = usePlantasStore();
    await store.init(db);
    await store.crearPlanta({ nombre: 'Local', especie: null, descripcion: null, fotoPortada: null });

    const api = {
      async sync() {
        return {
          serverTime: '2026-12-02T10:00:00.000Z',
          changes: [
            {
              id: 'r1',
              entidad: 'planta',
              op: 'put',
              payload: { id: 'r1', nombre: 'Remota' },
              actualizadoEn: '2026-12-02T09:00:00.000Z',
            },
          ],
        };
      },
    };

    const res = await store.sincronizar(api, 'dev1');

    expect(res).toEqual({ pushed: 1, pulled: 1 });
    expect(store.plantas.map((p) => p.nombre).sort()).toEqual(['Local', 'Remota']);
    expect(await db.outbox.count()).toBe(0);
  });

  it('guardarConfig persiste nombre y logo y los recarga en el store', async () => {
    const store = usePlantasStore();
    await store.init(db);

    await store.guardarConfig('Mi Jardín', '/media/logo.png');

    expect(store.config?.nombre).toBe('Mi Jardín');
    expect(store.config?.logo).toBe('/media/logo.png');
  });
});
