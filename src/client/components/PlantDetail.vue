<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { PlantaLocal, PlanCuidadoLocal, AtencionLocal } from '../store';
import type { CuidadoFormValue, TipoAtencion } from '../model';
import { TIPOS_ATENCION } from '../model';
import { estadoCuidado, type ColorSemaforo } from '../../domain/semaforo';
import { ICONOS, LABELS, estados, textoPlazo } from '../cuidado';
import FotoImg from './FotoImg.vue';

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
  (e: 'edit'): void;
  (e: 'care', tipo: TipoAtencion): void;
}>();

const DEFAULTS: Record<TipoAtencion, { frecuenciaDias: number; diasAntelacionAviso: number }> = {
  riego: { frecuenciaDias: 7, diasAntelacionAviso: 3 },
  cambio_tierra: { frecuenciaDias: 30, diasAntelacionAviso: 3 },
  fertilizante: { frecuenciaDias: 14, diasAntelacionAviso: 3 },
  poda: { frecuenciaDias: 90, diasAntelacionAviso: 3 },
};

const ESTADO_EMOJI: Record<ColorSemaforo, string> = {
  verde: '✓',
  amarillo: '⚠️',
  rojo: '🚨',
};

const ESTADO_LABEL: Record<ColorSemaforo, string> = {
  verde: 'Al día',
  amarillo: 'En aviso',
  rojo: 'Sin atención',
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

const expandidos = ref<TipoAtencion[]>([]);

function estaExpandido(tipo: TipoAtencion): boolean {
  return expandidos.value.includes(tipo);
}

function alternarExpansion(tipo: TipoAtencion) {
  expandidos.value = estaExpandido(tipo)
    ? expandidos.value.filter((t) => t !== tipo)
    : [...expandidos.value, tipo];
}

function ultimaAtencionDe(tipo: TipoAtencion): Date {
  const fechas = props.atenciones
    .filter((a) => !a.deletedAt && a.tipoAtencion === tipo)
    .map((a) => new Date(a.fecha).getTime())
    .sort((a, b) => b - a);
  return fechas.length > 0 ? new Date(fechas[0]) : new Date(props.planta.creadoEn);
}

function estadoDe(c: CuidadoItem): ColorSemaforo {
  return estadoCuidado(ultimaAtencionDe(c.tipo), c.frecuenciaDias, c.diasAntelacionAviso, new Date());
}

const plazos = computed(() => {
  const item = { planta: props.planta, cuidados: props.cuidados, atenciones: props.atenciones };
  return new Map(estados(item).map((e) => [e.tipo, textoPlazo(e.dias)]));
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
  <section class="plant-detail view-enter">
    <div class="plant-detail__bar">
      <button class="btn btn-ghost back" type="button" @click="emit('back')">← Volver</button>
      <button class="btn btn-ghost plant-detail__edit" type="button" @click="emit('edit')">✏️ Editar</button>
    </div>

    <header class="plant-detail__header">
      <FotoImg v-if="planta.fotoPortada" :src="planta.fotoPortada" class="plant-detail__cover" />
      <h1>{{ planta.nombre }}</h1>
      <p v-if="planta.especie" class="plant-detail__especie">{{ planta.especie }}</p>
      <p v-if="planta.descripcion" class="plant-detail__descripcion">{{ planta.descripcion }}</p>
    </header>

    <h2>Cuidados</h2>
    <ul v-if="cuidadosLocales.length" class="cuidados">
      <li v-for="c in cuidadosLocales" :key="c.tipo" class="cuidado-item" :data-tipo="c.tipo">
        <button
          class="cuidado-item__header"
          type="button"
          :aria-expanded="estaExpandido(c.tipo) ? 'true' : 'false'"
          @click="alternarExpansion(c.tipo)"
        >
          <span class="cuidado-item__tipo">
            {{ ICONOS[c.tipo] }} {{ LABELS[c.tipo] }}
            <span class="cuidado-item__plazo">{{ plazos.get(c.tipo) }}</span>
          </span>
          <span
            class="cuidado-item__estado"
            :data-estado="estadoDe(c)"
            :aria-label="ESTADO_LABEL[estadoDe(c)]"
            role="img"
          >{{ ESTADO_EMOJI[estadoDe(c)] }}</span>
          <span class="cuidado-item__flecha" aria-hidden="true">{{ estaExpandido(c.tipo) ? '▼' : '▶' }}</span>
        </button>

        <button
          class="btn btn-secondary cuidado-item__hecho"
          type="button"
          :aria-label="`Marcar ${LABELS[c.tipo]} como hecho hoy`"
          @click="emit('care', c.tipo)"
        >
          ✓ Hecho hoy
        </button>

        <div v-if="estaExpandido(c.tipo)" class="cuidado-item__body">
          <label class="form-label">
            Cada
            <input
              type="number"
              min="1"
              inputmode="numeric"
              v-model.number="c.frecuenciaDias"
              class="form-input cuidado-frecuencia"
              @change="guardarCuidados"
              @blur="guardarCuidados"
            />
            días
          </label>
          <label class="form-label">
            Avisar
            <input
              type="number"
              min="0"
              inputmode="numeric"
              v-model.number="c.diasAntelacionAviso"
              class="form-input cuidado-antelacion"
              @change="guardarCuidados"
              @blur="guardarCuidados"
            />
            días antes
          </label>
        </div>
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
        <input type="number" min="1" inputmode="numeric" v-model.number="picker.frecuenciaDias" class="form-input cuidado-picker__frecuencia" />
        días
      </label>
      <label class="form-label">
        Avisar
        <input type="number" min="0" inputmode="numeric" v-model.number="picker.diasAntelacionAviso" class="form-input cuidado-picker__antelacion" />
        días antes
      </label>
      <button class="btn btn-primary cuidado-picker__save" type="button" @click="agregarCuidado">Agregar</button>
    </div>

    <button class="btn btn-primary cariñito-add" type="button" @click="emit('add-cariñito')">+ Cariñito con foto o nota</button>

    <h2>Historial</h2>
    <ol class="cariñitos">
      <li v-for="a in cariñitos" :key="a.id" class="cariñito-item">
        <button class="cariñito-item__main" type="button" @click="emit('edit-cariñito', a.id)">
          <span class="cariñito-item__tipo">{{ LABELS[a.tipoAtencion as TipoAtencion] ?? a.tipoAtencion }}</span>
          <time :datetime="a.fecha">{{ formatearFecha(a.fecha) }}</time>
          <FotoImg v-if="a.foto" :src="a.foto" />
          <p v-if="a.notas">{{ a.notas }}</p>
        </button>
      </li>
      <li v-if="cariñitos.length === 0" class="cariñitos-empty">Sin cariñitos registrados.</li>
    </ol>
  </section>
</template>
