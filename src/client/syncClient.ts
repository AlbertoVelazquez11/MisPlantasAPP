import type { CambioLocal, MisPlantasDB } from './store';
import { aplicarCambioLocal } from './store';
import { esLocal } from './fotos';
import type { Change } from '../domain/sync';

export interface ApiSync {
  sync(req: {
    dispositivoId: string;
    lastSync: string | null;
    changes: Change[];
  }): Promise<{ serverTime: string; changes: Change[]; imagenes?: unknown[] }>;
  subirImagen?(file: File): Promise<{ ruta: string }>;
}

export interface ResultadoSync {
  pushed: number;
  pulled: number;
  /** Changes held back because the server rejected their photo. */
  retenidos?: number;
}

const CAMPOS_FOTO = ['fotoPortada', 'foto', 'logo'] as const;
const TABLAS = { planta: 'plantas', atencion: 'atenciones', planCuidado: 'cuidados', config: 'config' } as const;

/**
 * Uploads the local photos a pending change points to and rewrites the change
 * (and its row) with the server route. A network failure propagates.
 */
async function resolverFotos(db: MisPlantasDB, api: ApiSync, cambio: CambioLocal): Promise<CambioLocal | null> {
  const payload = { ...cambio.payload };
  let cambiado = false;

  for (const campo of CAMPOS_FOTO) {
    const ref = payload[campo];
    if (typeof ref !== 'string' || !esLocal(ref)) continue;

    const foto = await db.fotos.get(ref);
    if (!foto || !api.subirImagen) return null;

    let remota = foto.remota;
    if (!remota) {
      const ext = foto.tipo.split('/')[1] ?? 'jpg';
      try {
        remota = (await api.subirImagen(new File([foto.bytes], `foto.${ext}`, { type: foto.tipo }))).ruta;
      } catch (e) {
        if (e instanceof TypeError) throw e;
        return null;
      }
      await db.fotos.update(ref, { remota });
    }

    payload[campo] = remota;
    cambiado = true;
    await db.table(TABLAS[cambio.entidad]).where('id').equals(cambio.entidadId).modify((fila) => {
      if (fila[campo] === ref) fila[campo] = remota;
    });
  }

  if (!cambiado) return cambio;
  const resuelto = { ...cambio, payload };
  await db.outbox.put(resuelto);
  return resuelto;
}

export async function sincronizar(db: MisPlantasDB, api: ApiSync, dispositivoId: string): Promise<ResultadoSync> {
  const enviados: CambioLocal[] = [];
  let retenidos = 0;
  for (const cambio of await db.outbox.toArray()) {
    const listo = await resolverFotos(db, api, cambio);
    if (listo) enviados.push(listo);
    else retenidos++;
  }

  const changes: Change[] = enviados.map((o) => ({
    id: o.entidadId,
    entidad: o.entidad,
    op: o.op,
    payload: o.payload,
    actualizadoEn: o.actualizadoEn,
  }));

  const resp = await api.sync({ dispositivoId, lastSync: null, changes });

  // Drop only what was sent: anything edited while the request was in flight
  // stays queued, and the server's older copy must not overwrite it.
  for (const o of enviados) {
    const actual = await db.outbox.get(o.key);
    if (actual && actual.actualizadoEn === o.actualizadoEn && actual.op === o.op) await db.outbox.delete(o.key);
  }
  const pendientes = new Map((await db.outbox.toArray()).map((o) => [o.key, o.actualizadoEn]));

  for (const c of resp.changes) {
    const local = pendientes.get(`${c.entidad}:${c.id}`);
    if (local && local >= c.actualizadoEn) continue;
    await aplicarCambioLocal(db, c);
  }

  return { pushed: changes.length, pulled: resp.changes.length, ...(retenidos ? { retenidos } : {}) };
}
