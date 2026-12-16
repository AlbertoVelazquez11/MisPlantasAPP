<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ColorSemaforo } from '../../domain/semaforo';
import type { PlantListItem, TipoAtencion } from '../model';
import { ICONOS, LABELS, estados, textoPlazo } from '../cuidado';
import FotoImg from './FotoImg.vue';

const props = defineProps<{ plants: PlantListItem[] }>();
const emit = defineEmits<{
  (e: 'select', id: string): void;
  (e: 'create'): void;
  (e: 'edit', id: string): void;
  (e: 'care', id: string, tipo: TipoAtencion): void;
}>();

const SEMAFORO_LABELS: Record<ColorSemaforo, string> = {
  verde: 'Al día',
  amarillo: 'Pronto',
  rojo: 'Necesita atención',
};

const PESO: Record<ColorSemaforo, number> = { rojo: 0, amarillo: 1, verde: 2 };

const abiertoId = ref<string | null>(null);

let startX = 0;
let startY = 0;
let deltaX = 0;
let tracking = false;
let horizontal: boolean | null = null;
let swipeSuppressId: string | null = null;

function getX(e: TouchEvent | MouseEvent): number {
  const touch = (e as TouchEvent).touches?.[0] ?? (e as TouchEvent).changedTouches?.[0];
  if (touch) return touch.clientX;
  return (e as MouseEvent).clientX ?? 0;
}

function getY(e: TouchEvent | MouseEvent): number {
  const touch = (e as TouchEvent).touches?.[0] ?? (e as TouchEvent).changedTouches?.[0];
  if (touch) return touch.clientY;
  return (e as MouseEvent).clientY ?? 0;
}

function onTouchStart(e: TouchEvent, id: string) {
  startX = getX(e);
  startY = getY(e);
  deltaX = 0;
  tracking = true;
  horizontal = null;
  swipeSuppressId = null;
}

function onTouchMove(e: TouchEvent) {
  if (!tracking) return;
  const x = getX(e);
  const y = getY(e);
  const dx = x - startX;
  const dy = y - startY;

  if (horizontal === null && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
    horizontal = Math.abs(dx) > Math.abs(dy);
  }
  if (!horizontal) return;

  deltaX = dx;
  if (e.cancelable) e.preventDefault();
}

function onTouchEnd(id: string) {
  if (!tracking) return;
  tracking = false;
  if (!horizontal) return;

  if (deltaX <= -10) {
    abiertoId.value = id;
    swipeSuppressId = id;
  } else if (deltaX >= 20) {
    abiertoId.value = null;
    swipeSuppressId = id;
  }
}

function onItemClick(id: string) {
  if (swipeSuppressId === id) {
    swipeSuppressId = null;
    return;
  }
  swipeSuppressId = null;
  if (abiertoId.value === id) {
    abiertoId.value = null;
    return;
  }
  abiertoId.value = null;
  emit('select', id);
}

function cerrar() {
  abiertoId.value = null;
}

const items = computed(() =>
  props.plants
    .map((item) => {
      const [urgente] = estados(item);
      return { ...item, urgente, semaforo: urgente?.color ?? ('verde' as ColorSemaforo) };
    })
    .sort((a, b) => PESO[a.semaforo] - PESO[b.semaforo]),
);

const resumen = computed(() => {
  const n = items.value.filter((i) => i.semaforo !== 'verde').length;
  if (n === 0) return 'Todo al día 🌿';
  return n === 1 ? '1 planta necesita atención' : `${n} plantas necesitan atención`;
});
</script>

<template>
  <div class="plant-list view-enter" @click.self="cerrar">
    <template v-if="items.length">
      <p class="plant-list__summary">{{ resumen }}</p>
      <ul class="plant-list__items">
        <li v-for="item in items" :key="item.planta.id" class="plant-card" :data-color="item.semaforo">
          <div class="plant-list__row" :class="{ 'is-open': abiertoId === item.planta.id }">
            <button class="plant-list__action" type="button" @click="emit('edit', item.planta.id)">Editar</button>
            <button
              class="list-item plant-list__item"
              type="button"
              @click="onItemClick(item.planta.id)"
              @touchstart="onTouchStart($event, item.planta.id)"
              @touchmove="onTouchMove"
              @touchend="onTouchEnd(item.planta.id)"
            >
              <FotoImg v-if="item.planta.fotoPortada" :src="item.planta.fotoPortada" class="plant-list__thumb" />
              <span v-else class="plant-list__thumb plant-list__thumb--vacio" aria-hidden="true">🌱</span>
              <span class="list-item__content">
                <span class="list-item__title">{{ item.planta.nombre }}</span>
                <span v-if="item.planta.especie" class="list-item__subtitle">{{ item.planta.especie }}</span>
                <span class="plant-list__status">
                  <span
                    class="plant-list__badge badge-dot"
                    :data-color="item.semaforo"
                    :aria-label="SEMAFORO_LABELS[item.semaforo]"
                    :title="SEMAFORO_LABELS[item.semaforo]"
                  />
                  {{ item.urgente ? `${LABELS[item.urgente.tipo]}: ${textoPlazo(item.urgente.dias)}` : 'Sin cuidados configurados' }}
                </span>
              </span>
            </button>
          </div>
          <button
            v-if="item.urgente && item.semaforo !== 'verde'"
            class="btn btn-secondary plant-list__care"
            type="button"
            @click="emit('care', item.planta.id, item.urgente.tipo)"
          >
            {{ ICONOS[item.urgente.tipo] }} Marcar {{ LABELS[item.urgente.tipo].toLowerCase() }} hecho
          </button>
        </li>
      </ul>
    </template>

    <div v-else class="empty-state plant-list__empty">
      <span class="empty-state__icon" aria-hidden="true">🌱</span>
      <h2 class="empty-state__title">No hay plantas todavía.</h2>
      <p class="empty-state__desc">Agrega tu primera planta para empezar a cuidarla.</p>
      <button class="btn btn-primary" type="button" @click="emit('create')">+ Plantita</button>
    </div>

    <button v-if="items.length" class="btn btn-primary btn-block plant-list__create" type="button" @click="emit('create')">
      + Plantita
    </button>
  </div>
</template>
