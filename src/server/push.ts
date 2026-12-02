import type { DB } from './db';
import { evaluarRecordatorios, peorColor, type PlantaEvaluada, type Recordatorio } from '../domain/recordatorios';
import type { Atencion, PlanCuidado } from '../domain/semaforo';

export interface SuscripcionPush {
  id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  dispositivo: string | null;
}

export type Sender = (sub: SuscripcionPush, payload: Record<string, unknown>) => Promise<void>;

export function recogerPlantas(db: DB): PlantaEvaluada[] {
  const plantas = db.prepare(`SELECT id, nombre, creadoEn FROM planta WHERE deletedAt IS NULL`).all() as Array<{
    id: string;
    nombre: string;
    creadoEn: string;
  }>;

  return plantas.map((p) => {
    const planes = db
      .prepare(`SELECT tipoAtencion, frecuenciaDias, diasAntelacionAviso FROM planCuidado WHERE plantaId = ? AND deletedAt IS NULL`)
      .all(p.id) as Array<PlanCuidado>;

    const atenciones = db
      .prepare(`SELECT tipoAtencion, fecha FROM atencion WHERE plantaId = ? AND deletedAt IS NULL`)
      .all(p.id) as Array<{ tipoAtencion: Atencion['tipoAtencion']; fecha: string }>;

    return {
      id: p.id,
      nombre: p.nombre,
      creadoEn: new Date(p.creadoEn),
      planes,
      atenciones: atenciones.map((a) => ({ tipoAtencion: a.tipoAtencion, fecha: new Date(a.fecha) })),
    };
  });
}

export async function evaluarYNotificar(
  db: DB,
  hoy: Date,
  sender: Sender,
): Promise<{ recordatorios: Recordatorio[]; enviadosOk: number; fallidos: number }> {
  const recordatorios = evaluarRecordatorios(recogerPlantas(db), hoy);

  if (recordatorios.length === 0) {
    return { recordatorios, enviadosOk: 0, fallidos: 0 };
  }

  const color = peorColor(recordatorios);
  const subs = db
    .prepare(`SELECT id, endpoint, keys, dispositivo FROM suscripcionPush`)
    .all() as Array<{ id: string; endpoint: string; keys: string; dispositivo: string | null }>;

  let enviadosOk = 0;
  let fallidos = 0;

  for (const sub of subs) {
    const payload = {
      title: 'Plantas necesitan atención',
      body: recordatorios.map((r) => r.nombre).join(', '),
      color,
      plantas: recordatorios,
    };

    try {
      await sender(
        { id: sub.id, endpoint: sub.endpoint, keys: JSON.parse(sub.keys), dispositivo: sub.dispositivo },
        payload,
      );
      enviadosOk++;
    } catch {
      fallidos++;
    }
  }

  return { recordatorios, enviadosOk, fallidos };
}
