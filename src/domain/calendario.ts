export function proximaAtencion(
  ultimaAtencion: Date | null,
  creadoEn: Date,
  frecuenciaDias: number,
): Date {
  const base = ultimaAtencion ?? creadoEn;
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + frecuenciaDias);
  return d;
}
