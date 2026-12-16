import Dexie, { type Table } from 'dexie';

export type EntidadLocal = 'planta' | 'atencion' | 'planCuidado' | 'config';

export interface PlantaLocal {
  id: string;
  nombre: string;
  especie: string | null;
  descripcion: string | null;
  fotoPortada: string | null;
  creadoEn: string;
  actualizadoEn: string;
  deletedAt: string | null;
}

export interface AtencionLocal {
  id: string;
  plantaId: string;
  tipoAtencion: string;
  fecha: string;
  foto: string | null;
  notas: string | null;
  creadoEn: string;
  actualizadoEn: string;
  deletedAt: string | null;
}

export interface PlanCuidadoLocal {
  id: string;
  plantaId: string;
  tipoAtencion: string;
  frecuenciaDias: number;
  diasAntelacionAviso: number;
  actualizadoEn: string;
  deletedAt: string | null;
}

export interface ConfigLocal {
  id: string;
  nombre: string;
  logo: string | null;
  actualizadoEn: string;
  deletedAt: string | null;
}

/** Fixed id for the single app-config row. */
export const CONFIG_ID = 'app';

export interface CambioLocal {
  key: string;
  entidad: EntidadLocal;
  entidadId: string;
  op: 'put' | 'delete';
  payload?: Record<string, unknown>;
  actualizadoEn: string;
}

export interface FotoLocal {
  ref: string;
  bytes: ArrayBuffer;
  tipo: string;
  /** Server route once uploaded; '' while pending. */
  remota: string;
}

export class MisPlantasDB extends Dexie {
  plantas!: Table<PlantaLocal, string>;
  atenciones!: Table<AtencionLocal, string>;
  cuidados!: Table<PlanCuidadoLocal, string>;
  config!: Table<ConfigLocal, string>;
  outbox!: Table<CambioLocal, string>;
  fotos!: Table<FotoLocal, string>;

  constructor(name = 'MisPlantasDB') {
    super(name);
    this.version(1).stores({
      plantas: 'id',
      atenciones: 'id, plantaId',
      cuidados: 'id, plantaId',
      outbox: 'key',
    });
    this.version(2).stores({
      plantas: 'id',
      atenciones: 'id, plantaId',
      cuidados: 'id, plantaId',
      config: 'id',
      outbox: 'key',
    });
    this.version(3).stores({ fotos: 'ref, remota' });
  }
}

export async function guardarPlanta(db: MisPlantasDB, planta: PlantaLocal): Promise<void> {
  await db.plantas.put(planta);
  await db.outbox.put({
    key: `planta:${planta.id}`,
    entidad: 'planta',
    entidadId: planta.id,
    op: 'put',
    payload: planta as unknown as Record<string, unknown>,
    actualizadoEn: planta.actualizadoEn,
  });
}

export async function eliminarPlanta(db: MisPlantasDB, id: string, actualizadoEn: string): Promise<void> {
  await db.plantas.update(id, { deletedAt: actualizadoEn, actualizadoEn });
  await db.outbox.put({
    key: `planta:${id}`,
    entidad: 'planta',
    entidadId: id,
    op: 'delete',
    actualizadoEn,
  });
}

export async function listarPlantas(db: MisPlantasDB): Promise<PlantaLocal[]> {
  return (await db.plantas.toArray()).filter((p) => !p.deletedAt);
}

export interface CambioRemoto {
  id: string;
  entidad: EntidadLocal;
  op: 'put' | 'delete';
  payload?: Record<string, unknown>;
  actualizadoEn: string;
}

export async function aplicarCambioLocal(db: MisPlantasDB, c: CambioRemoto): Promise<void> {
  if (c.entidad === 'planta') {
    if (c.op === 'delete') {
      await db.plantas.update(c.id, { deletedAt: c.actualizadoEn, actualizadoEn: c.actualizadoEn });
    } else {
      const p = (c.payload ?? {}) as Record<string, unknown>;
      await db.plantas.put({
        id: c.id,
        nombre: (p.nombre as string) ?? '',
        especie: (p.especie as string) ?? null,
        descripcion: (p.descripcion as string) ?? null,
        fotoPortada: (p.fotoPortada as string) ?? null,
        creadoEn: (p.creadoEn as string) ?? c.actualizadoEn,
        actualizadoEn: c.actualizadoEn,
        deletedAt: null,
      });
    }
    return;
  }

  if (c.entidad === 'atencion') {
    if (c.op === 'delete') {
      await db.atenciones.update(c.id, { deletedAt: c.actualizadoEn, actualizadoEn: c.actualizadoEn });
    } else {
      const p = (c.payload ?? {}) as Record<string, unknown>;
      await db.atenciones.put({
        id: c.id,
        plantaId: (p.plantaId as string) ?? '',
        tipoAtencion: (p.tipoAtencion as string) ?? '',
        fecha: (p.fecha as string) ?? '',
        foto: (p.foto as string) ?? null,
        notas: (p.notas as string) ?? null,
        creadoEn: (p.creadoEn as string) ?? c.actualizadoEn,
        actualizadoEn: c.actualizadoEn,
        deletedAt: null,
      });
    }
    return;
  }

  if (c.entidad === 'planCuidado') {
    if (c.op === 'delete') {
      await db.cuidados.update(c.id, { deletedAt: c.actualizadoEn, actualizadoEn: c.actualizadoEn });
    } else {
      const p = (c.payload ?? {}) as Record<string, unknown>;
      await db.cuidados.put({
        id: c.id,
        plantaId: (p.plantaId as string) ?? '',
        tipoAtencion: (p.tipoAtencion as string) ?? '',
        frecuenciaDias: (p.frecuenciaDias as number) ?? 1,
        diasAntelacionAviso: (p.diasAntelacionAviso as number) ?? 3,
        actualizadoEn: c.actualizadoEn,
        deletedAt: null,
      });
    }
    return;
  }

  if (c.entidad === 'config') {
    if (c.op === 'delete') {
      await db.config.update(c.id, { deletedAt: c.actualizadoEn, actualizadoEn: c.actualizadoEn });
    } else {
      const p = (c.payload ?? {}) as Record<string, unknown>;
      await db.config.put({
        id: c.id,
        nombre: (p.nombre as string) ?? 'MisPlantas',
        logo: (p.logo as string) ?? null,
        actualizadoEn: c.actualizadoEn,
        deletedAt: null,
      });
    }
    return;
  }
}

export async function guardarAtencion(db: MisPlantasDB, atencion: AtencionLocal): Promise<void> {
  await db.atenciones.put(atencion);
  await db.outbox.put({
    key: `atencion:${atencion.id}`,
    entidad: 'atencion',
    entidadId: atencion.id,
    op: 'put',
    payload: atencion as unknown as Record<string, unknown>,
    actualizadoEn: atencion.actualizadoEn,
  });
}

export async function eliminarAtencion(db: MisPlantasDB, id: string, actualizadoEn: string): Promise<void> {
  await db.atenciones.update(id, { deletedAt: actualizadoEn, actualizadoEn });
  await db.outbox.put({ key: `atencion:${id}`, entidad: 'atencion', entidadId: id, op: 'delete', actualizadoEn });
}

export async function listarAtenciones(db: MisPlantasDB, plantaId: string): Promise<AtencionLocal[]> {
  return (await db.atenciones.where('plantaId').equals(plantaId).toArray())
    .filter((a) => !a.deletedAt)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export interface PlanCuidadoInput {
  tipoAtencion: string;
  frecuenciaDias: number;
  diasAntelacionAviso: number;
}

function nuevoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function reemplazarCuidados(
  db: MisPlantasDB,
  plantaId: string,
  nuevos: PlanCuidadoInput[],
  actualizadoEn: string,
): Promise<PlanCuidadoLocal[]> {
  const anteriores = (await db.cuidados.where('plantaId').equals(plantaId).toArray()).filter((c) => !c.deletedAt);

  for (const e of anteriores) {
    await db.cuidados.update(e.id, { deletedAt: actualizadoEn, actualizadoEn });
    await db.outbox.put({
      key: `planCuidado:${e.id}`,
      entidad: 'planCuidado',
      entidadId: e.id,
      op: 'delete',
      actualizadoEn,
    });
  }

  const creados: PlanCuidadoLocal[] = [];
  for (const n of nuevos) {
    const plan: PlanCuidadoLocal = {
      id: nuevoId(),
      plantaId,
      tipoAtencion: n.tipoAtencion,
      frecuenciaDias: n.frecuenciaDias,
      diasAntelacionAviso: n.diasAntelacionAviso,
      actualizadoEn,
      deletedAt: null,
    };
    await db.cuidados.put(plan);
    await db.outbox.put({
      key: `planCuidado:${plan.id}`,
      entidad: 'planCuidado',
      entidadId: plan.id,
      op: 'put',
      payload: plan as unknown as Record<string, unknown>,
      actualizadoEn,
    });
    creados.push(plan);
  }

  return creados;
}

export async function listarCuidados(db: MisPlantasDB, plantaId: string): Promise<PlanCuidadoLocal[]> {
  return (await db.cuidados.where('plantaId').equals(plantaId).toArray()).filter((c) => !c.deletedAt);
}

export async function obtenerConfig(db: MisPlantasDB): Promise<ConfigLocal | null> {
  const row = await db.config.get(CONFIG_ID);
  if (!row || row.deletedAt) return null;
  return row;
}

export async function guardarConfig(db: MisPlantasDB, config: ConfigLocal): Promise<void> {
  await db.config.put(config);
  await db.outbox.put({
    key: `config:${config.id}`,
    entidad: 'config',
    entidadId: config.id,
    op: 'put',
    payload: config as unknown as Record<string, unknown>,
    actualizadoEn: config.actualizadoEn,
  });
}
