<script setup lang="ts">
import { computed } from 'vue';
import { semaforoPlanta, type Atencion, type ColorSemaforo, type PlanCuidado, type TipoAtencion } from '../../domain/semaforo';
import type { PlantListItem } from '../model';

const props = defineProps<{ plants: PlantListItem[] }>();
const emit = defineEmits<{
  (e: 'select', id: string): void;
  (e: 'create'): void;
}>();

const COLORS: Record<ColorSemaforo, string> = {
  verde: '#2e7d32',
  amarillo: '#f9a825',
  rojo: '#c62828',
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
    <button class="plant-list__create" type="button" @click="emit('create')">Nueva planta</button>

    <ul v-if="items.length" class="plant-list__items">
      <li
        v-for="item in items"
        :key="item.planta.id"
        class="plant-list__item"
        @click="emit('select', item.planta.id)"
      >
        <span
          class="plant-list__badge"
          :data-color="item.semaforo"
          :style="{ backgroundColor: COLORS[item.semaforo] }"
          :title="item.semaforo"
        />
        <div class="plant-list__info">
          <strong>{{ item.planta.nombre }}</strong>
          <span v-if="item.planta.especie">{{ item.planta.especie }}</span>
        </div>
        <img
          v-if="item.planta.fotoPortada"
          :src="item.planta.fotoPortada"
          class="plant-list__thumb"
          alt=""
        />
      </li>
    </ul>

    <p v-else class="plant-list__empty">No hay plantas todavía.</p>
  </div>
</template>
