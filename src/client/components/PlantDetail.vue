<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { PlantaLocal, PlanCuidadoLocal, AtencionLocal } from '../store';
import type { AtencionFormValue, CuidadoFormValue, TipoAtencion } from '../model';
import { TIPOS_ATENCION } from '../model';

const props = defineProps<{
  planta: PlantaLocal;
  cuidados: PlanCuidadoLocal[];
  atenciones: AtencionLocal[];
  uploadMedia?: (file: File) => Promise<{ ruta: string; rutaThumb: string }>;
}>();

const emit = defineEmits<{
  (e: 'save-cuidados', cuidados: CuidadoFormValue[]): void;
  (e: 'add-atencion', atencion: AtencionFormValue): void;
  (e: 'back'): void;
}>();

const LABELS: Record<TipoAtencion, string> = {
  riego: 'Riego',
  cambio_tierra: 'Cambio de tierra',
  fertilizante: 'Fertilizante',
  poda: 'Poda',
};

const DEFAULTS: Record<TipoAtencion, { frecuenciaDias: number; diasAntelacionAviso: number }> = {
  riego: { frecuenciaDias: 7, diasAntelacionAviso: 3 },
  cambio_tierra: { frecuenciaDias: 30, diasAntelacionAviso: 3 },
  fertilizante: { frecuenciaDias: 14, diasAntelacionAviso: 3 },
  poda: { frecuenciaDias: 90, diasAntelacionAviso: 3 },
};

const schedule = reactive<Record<TipoAtencion, { activo: boolean; frecuenciaDias: number; diasAntelacionAviso: number }>>(
  Object.fromEntries(
    TIPOS_ATENCION.map((t) => [
      t,
      { activo: false, frecuenciaDias: DEFAULTS[t].frecuenciaDias, diasAntelacionAviso: DEFAULTS[t].diasAntelacionAviso },
    ]),
  ) as Record<TipoAtencion, { activo: boolean; frecuenciaDias: number; diasAntelacionAviso: number }>,
);

for (const c of props.cuidados.filter((c) => !c.deletedAt)) {
  const tipo = c.tipoAtencion as TipoAtencion;
  if (schedule[tipo]) {
    schedule[tipo].activo = true;
    schedule[tipo].frecuenciaDias = c.frecuenciaDias;
    schedule[tipo].diasAntelacionAviso = c.diasAntelacionAviso;
  }
}

const hoy = new Date();
const hoyYmd = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

const atencion = reactive({
  tipoAtencion: 'riego' as TipoAtencion,
  fecha: hoyYmd,
  foto: null as string | null,
  notas: '',
});

const errorAtencion = reactive({ texto: '' });
const subiendoAtencion = reactive({ activo: false });

const historial = computed(() =>
  [...props.atenciones.filter((a) => !a.deletedAt)].sort((a, b) => a.fecha.localeCompare(b.fecha)),
);

function guardarCuidados() {
  const lista: CuidadoFormValue[] = TIPOS_ATENCION.filter((t) => schedule[t].activo).map((t) => ({
    tipoAtencion: t,
    frecuenciaDias: schedule[t].frecuenciaDias,
    diasAntelacionAviso: schedule[t].diasAntelacionAviso,
  }));
  emit('save-cuidados', lista);
}

async function onFotoAtencion(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (!props.uploadMedia) {
    errorAtencion.texto = 'No hay conexión para subir la foto.';
    return;
  }
  subiendoAtencion.activo = true;
  try {
    const res = await props.uploadMedia(file);
    atencion.foto = res.ruta;
  } catch {
    errorAtencion.texto = 'No se pudo subir la foto.';
  } finally {
    subiendoAtencion.activo = false;
  }
}

function registrarAtencion() {
  errorAtencion.texto = '';
  const fecha = new Date(`${atencion.fecha}T00:00:00.000Z`).toISOString();
  emit('add-atencion', {
    tipoAtencion: atencion.tipoAtencion,
    fecha,
    foto: atencion.foto,
    notas: atencion.notas.trim(),
  });
  atencion.notas = '';
  atencion.foto = null;
}
</script>

<template>
  <section class="plant-detail">
    <button class="btn btn-ghost back" type="button" @click="emit('back')">← Volver</button>

    <header class="plant-detail__header">
      <img v-if="planta.fotoPortada" :src="planta.fotoPortada" class="plant-detail__cover" alt="" />
      <h1>{{ planta.nombre }}</h1>
      <p v-if="planta.especie" class="plant-detail__especie">{{ planta.especie }}</p>
      <p v-if="planta.descripcion" class="plant-detail__descripcion">{{ planta.descripcion }}</p>
    </header>

    <h2>Calendario de cuidados</h2>
    <div class="cuidado-row" v-for="tipo in TIPOS_ATENCION" :key="tipo" :data-tipo="tipo">
      <label class="form-label">
        <input type="checkbox" v-model="schedule[tipo].activo" />
        {{ LABELS[tipo] }}
      </label>
      <label class="form-label">
        Cada
        <input type="number" min="1" v-model.number="schedule[tipo].frecuenciaDias" class="form-input cuidado-frecuencia" />
        días
      </label>
      <label class="form-label">
        Avisar
        <input type="number" min="0" v-model.number="schedule[tipo].diasAntelacionAviso" class="form-input cuidado-antelacion" />
        días antes
      </label>
    </div>
    <button class="btn btn-primary save-cuidados" type="button" @click="guardarCuidados">Guardar cuidados</button>

    <h2>Registrar atención</h2>
    <div class="atencion-form">
      <select v-model="atencion.tipoAtencion" class="form-select atencion-tipo">
        <option v-for="tipo in TIPOS_ATENCION" :key="tipo" :value="tipo">{{ LABELS[tipo] }}</option>
      </select>
      <input v-model="atencion.fecha" type="date" class="form-input atencion-fecha" />
      <textarea v-model="atencion.notas" class="form-textarea atencion-notas" placeholder="Notas" maxlength="2000" />
      <input type="file" accept="image/jpeg,image/png,image/webp" class="form-input atencion-foto" @change="onFotoAtencion" />
      <p v-if="subiendoAtencion.activo" aria-live="polite">
        <span class="loading-spinner" aria-hidden="true" /> Subiendo foto…
      </p>
      <p v-if="errorAtencion.texto" class="form-error atencion-error">{{ errorAtencion.texto }}</p>
      <button class="btn btn-primary atencion-submit" type="button" @click="registrarAtencion">Registrar</button>
    </div>

    <h2>Historial</h2>
    <ol class="historial">
      <li v-for="a in historial" :key="a.id" class="historial-item">
        <span class="historial-tipo">{{ LABELS[a.tipoAtencion as TipoAtencion] ?? a.tipoAtencion }}</span>
        <time :datetime="a.fecha">{{ a.fecha }}</time>
        <img v-if="a.foto" :src="a.foto" alt="" />
        <p v-if="a.notas">{{ a.notas }}</p>
      </li>
      <li v-if="historial.length === 0" class="historial-empty">Sin atenciones registradas.</li>
    </ol>
  </section>
</template>
