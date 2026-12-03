import { defineStore } from 'pinia';
import { markRaw } from 'vue';
import {
  MisPlantasDB,
  guardarPlanta,
  eliminarPlanta,
  listarPlantas,
  listarAtenciones,
  listarCuidados,
  guardarAtencion,
  reemplazarCuidados,
  type PlantaLocal,
  type AtencionLocal,
  type PlanCuidadoLocal,
} from '../store';
import { sincronizar } from '../syncClient';
import type { ApiSync } from '../syncClient';
import type { AtencionFormValue, CuidadoFormValue, PlantFormValues, PlantListItem } from '../model';

function nuevoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const usePlantasStore = defineStore('plantas', {
  state: () => ({
    db: null as MisPlantasDB | null,
    plantas: [] as PlantaLocal[],
    listo: false,
  }),

  actions: {
    async init(db: MisPlantasDB) {
      // markRaw keeps Pinia's reactivity from wrapping the Dexie instance,
      // which would break its transaction lifecycle (most visible under
      // fake-indexeddb, where a closed transaction throws InvalidStateError).
      this.db = markRaw(db);
      await this.cargar();
      this.listo = true;
    },

    async cargar() {
      if (!this.db) return;
      this.plantas = await listarPlantas(this.db);
    },

    async crearPlanta(input: PlantFormValues): Promise<PlantaLocal> {
      if (!this.db) throw new Error('Store no inicializado');
      const now = new Date().toISOString();
      const planta: PlantaLocal = {
        id: nuevoId(),
        nombre: input.nombre,
        especie: input.especie || null,
        descripcion: input.descripcion || null,
        fotoPortada: input.fotoPortada,
        creadoEn: now,
        actualizadoEn: now,
        deletedAt: null,
      };
      await guardarPlanta(this.db, planta);
      await this.cargar();
      return planta;
    },

    async editarPlanta(id: string, input: PlantFormValues): Promise<void> {
      if (!this.db) throw new Error('Store no inicializado');
      const existente = this.plantas.find((p) => p.id === id);
      if (!existente) throw new Error('Planta no encontrada');
      const now = new Date().toISOString();
      const planta: PlantaLocal = {
        ...existente,
        nombre: input.nombre,
        especie: input.especie || null,
        descripcion: input.descripcion || null,
        fotoPortada: input.fotoPortada,
        actualizadoEn: now,
      };
      await guardarPlanta(this.db, planta);
      await this.cargar();
    },

    async eliminarPlanta(id: string): Promise<void> {
      if (!this.db) throw new Error('Store no inicializado');
      await eliminarPlanta(this.db, id, new Date().toISOString());
      await this.cargar();
    },

    async registrarAtencion(plantaId: string, input: AtencionFormValue): Promise<void> {
      if (!this.db) throw new Error('Store no inicializado');
      const now = new Date().toISOString();
      const atencion: AtencionLocal = {
        id: nuevoId(),
        plantaId,
        tipoAtencion: input.tipoAtencion,
        fecha: input.fecha,
        foto: input.foto,
        notas: input.notas || null,
        creadoEn: now,
        actualizadoEn: now,
        deletedAt: null,
      };
      await guardarAtencion(this.db, atencion);
    },

    async guardarCuidados(plantaId: string, cuidados: CuidadoFormValue[]): Promise<void> {
      if (!this.db) throw new Error('Store no inicializado');
      await reemplazarCuidados(this.db, plantaId, cuidados, new Date().toISOString());
    },

    async atencionesDe(plantaId: string): Promise<AtencionLocal[]> {
      if (!this.db) return [];
      return listarAtenciones(this.db, plantaId);
    },

    async cuidadosDe(plantaId: string): Promise<PlanCuidadoLocal[]> {
      if (!this.db) return [];
      return listarCuidados(this.db, plantaId);
    },

    async itemDe(plantaId: string): Promise<PlantListItem | null> {
      const planta = this.plantas.find((p) => p.id === plantaId);
      if (!planta) return null;
      const [cuidados, atenciones] = await Promise.all([
        this.cuidadosDe(plantaId),
        this.atencionesDe(plantaId),
      ]);
      return { planta, cuidados, atenciones };
    },

    async sincronizar(api: ApiSync, dispositivoId: string): Promise<{ pushed: number; pulled: number }> {
      if (!this.db) throw new Error('Store no inicializado');
      const res = await sincronizar(this.db, api, dispositivoId);
      await this.cargar();
      return res;
    },
  },
});
