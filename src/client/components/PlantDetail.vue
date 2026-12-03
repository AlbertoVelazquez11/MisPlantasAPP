<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { PlantaLocal, PlanCuidadoLocal, AtencionLocal } from '../store';
import type { CuidadoFormValue, TipoAtencion } from '../model';
import { TIPOS_ATENCION } from '../model';

const props = defineProps<{
  planta: PlantaLocal;
  cuidados: PlanCuidadoLocal[];
  atenciones: AtencionLocal[];
}>();

const emit = defineEmits<{
  (e: 'save-cuidados', cuidados: CuidadoFormValue[]): void;
  (e: 'add-cariñito'): void;
  (e: 'edit-cariñito', atencionId: string): void;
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

interface CuidadoItem {
  tipo: TipoAtencion;
  frecuenciaDias: number;
  diasAntelacionAviso: number;
}

const cuidadosLocales = reactive<CuidadoItem[]>([]);

function sincronizarCuidados() {
  cuidadosLocales.splice(0, cuidadosLocales.length);
  for (const c of props.cuidados.filter((c) => !c.deletedAt)) {
    const tipo = c.tipoAtencion as TipoAtencion;
    if (TIPOS_ATENCION.includes(tipo)) {
      cuidadosLocales.push({
        tipo,
        frecuenciaDias: c.frecuenciaDias,
        diasAntelacionAviso: c.diasAntelacionAviso,
      });
    }
  }
}
sincronizarCuidados();
watch(() => props.cuidados, sincronizarCuidados);

const tiposRestantes = computed(() =>
  TIPOS_ATENCION.filter((tipo) => !cuidadosLocales.some((c) => c.tipo === tipo)),
);

const pickerAbierto = ref(false);
const picker = reactive({
  tipo: 'riego' as TipoAtencion,
  frecuenciaDias: 7,
  diasAntelacionAviso: 3,
});

function abrirPicker() {
  const siguiente = tiposRestantes.value[0];
  if (!siguiente) return;
  picker.tipo = siguiente;
  picker.frecuenciaDias = DEFAULTS[siguiente].frecuenciaDias;
  picker.diasAntelacionAviso = DEFAULTS[siguiente].diasAntelacionAviso;
  pickerAbierto.value = true;
}

function listaCuidados(): CuidadoFormValue[] {
  return cuidadosLocales.map((c) => ({
    tipoAtencion: c.tipo,
    frecuenciaDias: c.frecuenciaDias,
    diasAntelacionAviso: c.diasAntelacionAviso,
  }));
}

function agregarCuidado() {
  if (!picker.tipo) return;
  cuidadosLocales.push({
    tipo: picker.tipo,
    frecuenciaDias: picker.frecuenciaDias,
    diasAntelacionAviso: picker.diasAntelacionAviso,
  });
  pickerAbierto.value = false;
  emit('save-cuidados', listaCuidados());
}

function guardarCuidados() {
  emit('save-cuidados', listaCuidados());
}

const cariñitos = computed(() =>
  [...props.atenciones.filter((a) => !a.deletedAt)].sort((a, b) => a.fecha.localeCompare(b.fecha)),
);

function formatearFecha(iso: string): string {
  const d = new Date(iso);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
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

    <h2>Cuidados</h2>
    <ul v-if="cuidadosLocales.length" class="cuidados">
      <li v-for="c in cuidadosLocales" :key="c.tipo" class="cuidado-item" :data-tipo="c.tipo">
        <span class="cuidado-item__tipo">{{ LABELS[c.tipo] }}</span>
        <label class="form-label">
          Cada
          <input type="number" min="1" v-model.number="c.frecuenciaDias" class="form-input cuidado-frecuencia" />
          días
        </label>
        <label class="form-label">
          Avisar
          <input type="number" min="0" v-model.number="c.diasAntelacionAviso" class="form-input cuidado-antelacion" />
          días antes
        </label>
      </li>
    </ul>
    <p v-else class="cuidados-empty">Sin cuidados configurados.</p>

    <button
      v-if="!pickerAbierto && tiposRestantes.length"
      class="btn btn-secondary agregar-cuidado"
      type="button"
      @click="abrirPicker"
    >
      Agregar cuidado
    </button>

    <div v-if="pickerAbierto" class="cuidado-picker">
      <select v-model="picker.tipo" class="form-select cuidado-picker__tipo">
        <option v-for="tipo in tiposRestantes" :key="tipo" :value="tipo">{{ LABELS[tipo] }}</option>
      </select>
      <label class="form-label">
        Cada
        <input type="number" min="1" v-model.number="picker.frecuenciaDias" class="form-input cuidado-picker__frecuencia" />
        días
      </label>
      <label class="form-label">
        Avisar
        <input type="number" min="0" v-model.number="picker.diasAntelacionAviso" class="form-input cuidado-picker__antelacion" />
        días antes
      </label>
      <button class="btn btn-primary cuidado-picker__save" type="button" @click="agregarCuidado">Agregar</button>
    </div>

    <button class="btn btn-primary save-cuidados" type="button" @click="guardarCuidados">Guardar cuidados</button>

    <button class="btn btn-primary cariñito-add" type="button" @click="emit('add-cariñito')">+ Cariñito del día</button>

    <h2>Cariñitos</h2>
    <ol class="cariñitos">
      <li v-for="a in cariñitos" :key="a.id" class="cariñito-item">
        <button class="cariñito-item__main" type="button" @click="emit('edit-cariñito', a.id)">
          <span class="cariñito-item__tipo">{{ LABELS[a.tipoAtencion as TipoAtencion] ?? a.tipoAtencion }}</span>
          <time :datetime="a.fecha">{{ formatearFecha(a.fecha) }}</time>
          <img v-if="a.foto" :src="a.foto" alt="" />
          <p v-if="a.notas">{{ a.notas }}</p>
        </button>
      </li>
      <li v-if="cariñitos.length === 0" class="cariñitos-empty">Sin cariñitos registrados.</li>
    </ol>
  </section>
</template>
