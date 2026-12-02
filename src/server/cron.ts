import { createDb } from './db';
import { evaluarYNotificar } from './push';
import { crearSenderWebPush } from './webpush';

const UN_DIA_MS = 24 * 60 * 60 * 1000;

export function startCron(dbPath: string): void {
  const db = createDb(dbPath);
  const sender = crearSenderWebPush();

  const ejecutar = async (): Promise<void> => {
    const inicio = Date.now();
    try {
      const res = await evaluarYNotificar(db, new Date(), sender);
      console.log(
        JSON.stringify({
          event: 'semaforo.evaluated',
          plantasEvaluadas: res.recordatorios.length,
          enviadosOk: res.enviadosOk,
          fallidos: res.fallidos,
          durationMs: Date.now() - inicio,
          timestamp: new Date().toISOString(),
        }),
      );
    } catch (err) {
      console.error(
        JSON.stringify({ event: 'push.failed', message: (err as Error).message, timestamp: new Date().toISOString() }),
      );
    }
  };

  void ejecutar();
  setInterval(() => void ejecutar(), UN_DIA_MS);
}
