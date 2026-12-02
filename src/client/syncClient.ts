import type { MisPlantasDB } from './store';
import { aplicarCambioLocal } from './store';
import type { Change } from '../domain/sync';

export interface ApiSync {
  sync(req: {
    dispositivoId: string;
    lastSync: string | null;
    changes: Change[];
  }): Promise<{ serverTime: string; changes: Change[]; imagenes?: unknown[] }>;
}

export async function sincronizar(
  db: MisPlantasDB,
  api: ApiSync,
  dispositivoId: string,
): Promise<{ pushed: number; pulled: number }> {
  const outbox = await db.outbox.toArray();
  const changes: Change[] = outbox.map((o) => ({
    id: o.entidadId,
    entidad: o.entidad,
    op: o.op,
    payload: o.payload,
    actualizadoEn: o.actualizadoEn,
  }));

  const resp = await api.sync({ dispositivoId, lastSync: null, changes });

  for (const c of resp.changes) {
    await aplicarCambioLocal(db, c);
  }

  await db.outbox.clear();

  return { pushed: changes.length, pulled: resp.changes.length };
}
