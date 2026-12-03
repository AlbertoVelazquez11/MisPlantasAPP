<script setup lang="ts">
import { computed, ref } from 'vue';
import { semaforoPlanta, type Atencion, type ColorSemaforo, type PlanCuidado, type TipoAtencion } from '../../domain/semaforo';
import type { PlantListItem } from '../model';

const props = defineProps<{ plants: PlantListItem[] }>();
const emit = defineEmits<{
  (e: 'select', id: string): void;
  (e: 'create'): void;
  (e: 'edit', id: string): void;
}>();

const SEMAFORO_LABELS: Record<ColorSemaforo, string> = {
  verde: 'Verde',
  amarillo: 'Amarillo',
  rojo: 'Rojo',
};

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

function colorFor(item: PlantListItem): ColorSemaforo {
  const planes: PlanCuidado[] = item.cuidados
    .filter((c) => !c.deletedAt)
    .map((c) => ({
      tipoAtencion: c.tipoAtencion as TipoAtencion,
      frecuenciaDias: c.frecuenciaDias,
      diasAntelacionAviso: c.diasAntelacionAviso,
    }));

  const atenciones: Atencion[] = item.atenciones
    .filter((a) => !a.deletedAt)
    .map((a) => ({ tipoAtencion: a.tipoAtencion as TipoAtencion, fecha: new Date(a.fecha) }));

  return semaforoPlanta(new Date(item.planta.creadoEn), planes, atenciones, new Date());
}

const items = computed(() => props.plants.map((item) => ({ ...item, semaforo: colorFor(item) })));
</script>

<template>
  <div class="plant-list" @click.self="cerrar">
    <ul v-if="items.length" class="plant-list__items">
      <li
        v-for="item in items"
        :key="item.planta.id"
        class="plant-list__row"
        :class="{ 'is-open': abiertoId === item.planta.id }"
      >
        <button class="plant-list__action" type="button" @click="emit('edit', item.planta.id)">Editar</button>
        <button
          class="list-item plant-list__item"
          type="button"
          @click="onItemClick(item.planta.id)"
          @touchstart="onTouchStart($event, item.planta.id)"
          @touchmove="onTouchMove"
          @touchend="onTouchEnd(item.planta.id)"
        >
          <span
            class="plant-list__badge badge-dot"
            :data-color="item.semaforo"
            :aria-label="SEMAFORO_LABELS[item.semaforo]"
            :title="SEMAFORO_LABELS[item.semaforo]"
          />
          <span class="list-item__content">
            <span class="list-item__title">{{ item.planta.nombre }}</span>
            <span v-if="item.planta.especie" class="list-item__subtitle">{{ item.planta.especie }}</span>
          </span>
          <img
            v-if="item.planta.fotoPortada"
            :src="item.planta.fotoPortada"
            class="plant-list__thumb"
            alt=""
          />
        </button>
      </li>
    </ul>

    <div v-else class="empty-state plant-list__empty">
      <span class="empty-state__icon" aria-hidden="true">🌱</span>
      <h2 class="empty-state__title">No hay plantas todavía.</h2>
      <p class="empty-state__desc">Agregá tu primera planta para empezar a cuidarla.</p>
      <button class="btn btn-primary" type="button" @click="emit('create')">+ Plantita</button>
    </div>

    <button v-if="items.length" class="fab plant-list__create" type="button" @click="emit('create')">
      + Plantita
    </button>
  </div>
</template>
