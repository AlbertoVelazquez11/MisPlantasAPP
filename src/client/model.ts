import type { PlantaLocal, PlanCuidadoLocal, AtencionLocal } from './store';

export type TipoAtencion = 'riego' | 'cambio_tierra' | 'fertilizante' | 'poda';

export const TIPOS_ATENCION: TipoAtencion[] = ['riego', 'cambio_tierra', 'fertilizante', 'poda'];

export interface PlantListItem {
  planta: PlantaLocal;
  cuidados: PlanCuidadoLocal[];
  atenciones: AtencionLocal[];
}

export interface PlantFormValues {
  nombre: string;
  especie: string;
  descripcion: string;
  fotoPortada: string | null;
}

export interface CuidadoFormValue {
  tipoAtencion: TipoAtencion;
  frecuenciaDias: number;
  diasAntelacionAviso: number;
}

export interface AtencionFormValue {
  tipoAtencion: TipoAtencion;
  fecha: string;
  foto: string | null;
  notas: string;
}

export interface SlideImage {
  ruta: string;
  rutaThumb: string;
  fecha: string;
  label?: string;
}
