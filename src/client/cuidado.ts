import { estadoCuidado, fechaVencimiento, type ColorSemaforo } from '../domain/semaforo';
import { TIPOS_ATENCION, type PlantListItem, type TipoAtencion } from './model';

export const LABELS: Record<TipoAtencion, string> = {
  riego: 'Riego',
  cambio_tierra: 'Cambio de tierra',
  fertilizante: 'Fertilizante',
  poda: 'Poda',
};

export const ICONOS: Record<TipoAtencion, string> = {
  riego: '💧',
  cambio_tierra: '🪴',
  fertilizante: '🌿',
  poda: '✂️',
};

export interface EstadoCuidado {
  tipo: TipoAtencion;
  color: ColorSemaforo;
  /** Calendar days until due; negative when overdue. */
  dias: number;
}

const DIA_MS = 86_400_000;
const PESO: Record<ColorSemaforo, number> = { rojo: 0, amarillo: 1, verde: 2 };

/** Today's local calendar date as `yyyy-MM-ddT00:00:00.000Z`, the format of `fecha`. */
export function hoyIso(ahora = new Date()): string {
  return new Date(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())).toISOString();
}

/** Care plans of a plant, most urgent first. */
export function estados(item: PlantListItem, ahora = new Date()): EstadoCuidado[] {
  const hoy = Date.parse(hoyIso(ahora));
  return item.cuidados
    .filter((c) => !c.deletedAt && TIPOS_ATENCION.includes(c.tipoAtencion as TipoAtencion))
    .map((c) => {
      const fechas = item.atenciones
        .filter((a) => !a.deletedAt && a.tipoAtencion === c.tipoAtencion)
        .map((a) => Date.parse(a.fecha));
      const ultima = new Date(fechas.length ? Math.max(...fechas) : item.planta.creadoEn);
      const color = estadoCuidado(ultima, c.frecuenciaDias, c.diasAntelacionAviso, ahora);
      const vence = fechaVencimiento(ultima, c.frecuenciaDias);
      vence.setUTCHours(0, 0, 0, 0);
      const dias = Math.round((vence.getTime() - hoy) / DIA_MS);
      return { tipo: c.tipoAtencion as TipoAtencion, color, dias: color === 'rojo' ? Math.min(dias, 0) : dias };
    })
    .sort((a, b) => PESO[a.color] - PESO[b.color] || a.dias - b.dias);
}

export function textoPlazo(dias: number): string {
  if (dias < -1) return `atrasado ${-dias} días`;
  if (dias === -1) return 'atrasado 1 día';
  if (dias === 0) return 'toca hoy';
  if (dias === 1) return 'toca mañana';
  return `en ${dias} días`;
}
