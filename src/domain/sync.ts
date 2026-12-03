export type Entidad = 'planta' | 'planCuidado' | 'atencion' | 'config';

export interface Change {
  id: string;
  entidad: Entidad;
  op: 'put' | 'delete';
  payload?: Record<string, unknown>;
  actualizadoEn: string;
}

export function mergeChanges(local: Change[], remote: Change[]): Change[] {
  const winners = new Map<string, Change>();

  for (const c of [...local, ...remote]) {
    const key = `${c.entidad}:${c.id}`;
    const existing = winners.get(key);

    if (!existing || c.actualizadoEn > existing.actualizadoEn) {
      winners.set(key, c);
    } else if (c.actualizadoEn === existing.actualizadoEn && c.op === 'delete') {
      winners.set(key, c);
    }
  }

  return [...winners.values()];
}
