export type TipoAtencion = 'riego' | 'cambio_tierra' | 'fertilizante' | 'poda';
export type ColorSemaforo = 'verde' | 'amarillo' | 'rojo';

export interface PlanCuidado {
  tipoAtencion: TipoAtencion;
  frecuenciaDias: number;
  diasAntelacionAviso: number;
}

export interface Atencion {
  tipoAtencion: TipoAtencion;
  fecha: Date;
}

const ORDEN: ColorSemaforo[] = ['verde', 'amarillo', 'rojo'];

export function fechaVencimiento(ultimaAtencion: Date, frecuenciaDias: number): Date {
  const d = new Date(ultimaAtencion.getTime());
  d.setUTCDate(d.getUTCDate() + frecuenciaDias);
  return d;
}

export function estadoCuidado(
  ultimaAtencion: Date,
  frecuenciaDias: number,
  diasAntelacionAviso: number,
  hoy: Date,
): ColorSemaforo {
  const vencimiento = fechaVencimiento(ultimaAtencion, frecuenciaDias);
  const inicioVentana = new Date(vencimiento.getTime());
  inicioVentana.setUTCDate(inicioVentana.getUTCDate() - diasAntelacionAviso);

  if (hoy.getTime() >= vencimiento.getTime()) return 'rojo';
  if (hoy.getTime() >= inicioVentana.getTime()) return 'amarillo';
  return 'verde';
}

export function semaforoPlanta(
  creadoEn: Date,
  planes: PlanCuidado[],
  atenciones: Atencion[],
  hoy: Date,
): ColorSemaforo {
  let peor: ColorSemaforo = 'verde';

  for (const plan of planes) {
    const ultimas = atenciones
      .filter((a) => a.tipoAtencion === plan.tipoAtencion)
      .map((a) => a.fecha.getTime())
      .sort((a, b) => b - a);

    const ultima = ultimas.length > 0 ? new Date(ultimas[0]) : creadoEn;
    const estado = estadoCuidado(ultima, plan.frecuenciaDias, plan.diasAntelacionAviso, hoy);

    if (ORDEN.indexOf(estado) > ORDEN.indexOf(peor)) peor = estado;
  }

  return peor;
}
