import { semaforoPlanta, type Atencion, type ColorSemaforo, type PlanCuidado } from './semaforo';

export interface PlantaEvaluada {
  id: string;
  nombre: string;
  creadoEn: Date;
  planes: PlanCuidado[];
  atenciones: Atencion[];
}

export interface Recordatorio {
  plantaId: string;
  nombre: string;
  color: Extract<ColorSemaforo, 'amarillo' | 'rojo'>;
}

export function evaluarRecordatorios(plantas: PlantaEvaluada[], hoy: Date): Recordatorio[] {
  const resultado: Recordatorio[] = [];

  for (const p of plantas) {
    const color = semaforoPlanta(p.creadoEn, p.planes, p.atenciones, hoy);
    if (color === 'amarillo' || color === 'rojo') {
      resultado.push({ plantaId: p.id, nombre: p.nombre, color });
    }
  }

  return resultado;
}

export function peorColor(recordatorios: Recordatorio[]): ColorSemaforo {
  let peor: ColorSemaforo = 'verde';

  for (const r of recordatorios) {
    if (r.color === 'rojo') return 'rojo';
    if (r.color === 'amarillo') peor = 'amarillo';
  }

  return peor;
}
