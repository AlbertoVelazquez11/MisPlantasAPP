import { describe, it, expect } from 'vitest';
import { createDb } from '../../src/server/db';
import { evaluarYNotificar } from '../../src/server/push';

const HOY = new Date('2026-12-02T00:00:00.000Z');

function seed(db: any, creadoEnPlanta: string, suscripcion: boolean): void {
  db.prepare(`INSERT INTO planta (id, nombre, creadoEn, actualizadoEn) VALUES (?, ?, ?, ?)`).run('p1', 'Monstera', creadoEnPlanta, creadoEnPlanta);
  db.prepare(`INSERT INTO planCuidado (id, plantaId, tipoAtencion, frecuenciaDias, diasAntelacionAviso, actualizadoEn) VALUES (?, ?, ?, ?, ?, ?)`).run('c1', 'p1', 'riego', 7, 3, creadoEnPlanta);
  if (suscripcion) {
    db.prepare(`INSERT INTO suscripcionPush (id, endpoint, keys, creadoEn) VALUES (?, ?, ?, ?)`).run('s1', 'https://example/push', '{}', creadoEnPlanta);
  }
}

describe('evaluarYNotificar', () => {
  it('envía notificación con color rojo cuando una planta está vencida', async () => {
    const db = createDb(':memory:');
    seed(db, '2026-11-22T00:00:00.000Z', true);
    const enviados: any[] = [];
    const res = await evaluarYNotificar(db, HOY, async (_sub, payload) => {
      enviados.push(payload);
    });
    expect(res.recordatorios).toHaveLength(1);
    expect(res.recordatorios[0].color).toBe('rojo');
    expect(enviados).toHaveLength(1);
    expect(enviados[0].color).toBe('rojo');
  });

  it('envía amarillo cuando está dentro de la ventana de antelación', async () => {
    const db = createDb(':memory:');
    seed(db, '2026-11-28T00:00:00.000Z', true);
    const enviados: any[] = [];
    await evaluarYNotificar(db, HOY, async (_sub, payload) => {
      enviados.push(payload);
    });
    expect(enviados).toHaveLength(1);
    expect(enviados[0].color).toBe('amarillo');
  });

  it('no envía nada cuando todo está en verde', async () => {
    const db = createDb(':memory:');
    seed(db, '2026-11-29T00:00:00.000Z', true);
    const enviados: any[] = [];
    const res = await evaluarYNotificar(db, HOY, async (_sub, payload) => {
      enviados.push(payload);
    });
    expect(res.recordatorios).toHaveLength(0);
    expect(enviados).toHaveLength(0);
  });

  it('no envía si no hay suscripciones', async () => {
    const db = createDb(':memory:');
    seed(db, '2026-11-22T00:00:00.000Z', false);
    const enviados: any[] = [];
    const res = await evaluarYNotificar(db, HOY, async (_sub, payload) => {
      enviados.push(payload);
    });
    expect(res.recordatorios).toHaveLength(1);
    expect(enviados).toHaveLength(0);
  });
});
