import { defineStore } from 'pinia';
import { markRaw } from 'vue';
import {
  MisPlantasDB,
  guardarPlanta,
  eliminarPlanta,
  eliminarAtencion,
  listarPlantas,
  listarAtenciones,
  listarCuidados,
  guardarAtencion,
  reemplazarCuidados,
  obtenerConfig,
  guardarConfig,
  CONFIG_ID,
  type PlantaLocal,
  type AtencionLocal,
  type PlanCuidadoLocal,
  type ConfigLocal,
} from '../store';
import { sincronizar } from '../syncClient';
import type { ApiSync, ResultadoSync } from '../syncClient';
import { usarFotosDB } from '../fotos';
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
    config: null as ConfigLocal | null,
    listo: false,
  }),

  actions: {
    async init(db: MisPlantasDB) {
      // markRaw keeps Pinia's reactivity from wrapping the Dexie instance,
      // which would break its transaction lifecycle (most visible under
      // fake-indexeddb, where a closed transaction throws InvalidStateError).
      this.db = markRaw(db);
      usarFotosDB(this.db);
      await this.cargar();
      await this.cargarConfig();
      this.listo = true;
    },

    async cargar() {
      if (!this.db) return;
      this.plantas = await listarPlantas(this.db);
    },

    async cargarConfig() {
      if (!this.db) return;
      this.config = await obtenerConfig(this.db);
    },

    async guardarConfig(nombre: string, logo: string | null): Promise<void> {
      if (!this.db) throw new Error('Store no inicializado');
      const config: ConfigLocal = {
        id: CONFIG_ID,
        nombre,
        logo,
        actualizadoEn: new Date().toISOString(),
        deletedAt: null,
      };
      await guardarConfig(this.db, config);
      await this.cargarConfig();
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

    async registrarAtencion(plantaId: string, input: AtencionFormValue): Promise<string> {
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
      return atencion.id;
    },

    async eliminarAtencion(atencionId: string): Promise<void> {
      if (!this.db) throw new Error('Store no inicializado');
      await eliminarAtencion(this.db, atencionId, new Date().toISOString());
    },

    async editarAtencion(plantaId: string, atencionId: string, input: AtencionFormValue): Promise<void> {
      if (!this.db) throw new Error('Store no inicializado');
      const existente = (await listarAtenciones(this.db, plantaId)).find((a) => a.id === atencionId);
      if (!existente) throw new Error('Atención no encontrada');
      const now = new Date().toISOString();
      const atencion: AtencionLocal = {
        ...existente,
        tipoAtencion: input.tipoAtencion,
        fecha: input.fecha,
        foto: input.foto,
        notas: input.notas || null,
        actualizadoEn: now,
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

    async sincronizar(api: ApiSync, dispositivoId: string): Promise<ResultadoSync> {
      if (!this.db) throw new Error('Store no inicializado');
      const res = await sincronizar(this.db, api, dispositivoId);
      await this.cargar();
      await this.cargarConfig();
      return res;
    },
  },
});
