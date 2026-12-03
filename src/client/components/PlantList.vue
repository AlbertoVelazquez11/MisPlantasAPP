<script setup lang="ts">
import { computed } from 'vue';
import { semaforoPlanta, type Atencion, type ColorSemaforo, type PlanCuidado, type TipoAtencion } from '../../domain/semaforo';
import type { PlantListItem } from '../model';

const props = defineProps<{ plants: PlantListItem[] }>();
const emit = defineEmits<{
  (e: 'select', id: string): void;
  (e: 'create'): void;
}>();

const SEMAFORO_LABELS: Record<ColorSemaforo, string> = {
  verde: 'Verde',
  amarillo: 'Amarillo',
  rojo: 'Rojo',
};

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
  <div class="plant-list">
    <ul v-if="items.length" class="plant-list__items">
      <li v-for="item in items" :key="item.planta.id">
        <button class="list-item plant-list__item" type="button" @click="emit('select', item.planta.id)">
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
      <button class="btn btn-primary" type="button" @click="emit('create')">Agregar nueva</button>
    </div>

    <button v-if="items.length" class="fab plant-list__create" type="button" @click="emit('create')">
      Agregar nueva
    </button>
  </div>
</template>
