<script setup lang="ts">
import { computed, ref } from 'vue';
import type { SlideImage } from '../model';
import FotoImg from './FotoImg.vue';

const props = defineProps<{ images: SlideImage[] }>();

const sorted = computed<SlideImage[]>(() =>
  [...props.images].sort((a, b) => a.fecha.localeCompare(b.fecha)),
);

const index = ref(0);
const current = computed<SlideImage | null>(() => sorted.value[index.value] ?? null);

function select(i: number) {
  index.value = Math.max(0, Math.min(sorted.value.length - 1, i));
}

function prev() {
  select(index.value - 1);
}

function next() {
  select(index.value + 1);
}

const UMBRAL_SWIPE = 40;
let inicioX = 0;

function onTouchStart(e: TouchEvent) {
  inicioX = e.touches[0]?.clientX ?? 0;
}

function onTouchEnd(e: TouchEvent) {
  const dx = (e.changedTouches[0]?.clientX ?? inicioX) - inicioX;
  if (dx <= -UMBRAL_SWIPE) next();
  else if (dx >= UMBRAL_SWIPE) prev();
}
</script>

<template>
  <div class="image-slider">
    <div class="image-slider__main" @touchstart.passive="onTouchStart" @touchend="onTouchEnd">
      <FotoImg
        v-if="current"
        :src="current.ruta"
        :alt="current.label ?? ''"
        class="image-slider__full"
        loading="lazy"
      />
      <p v-if="current?.label" class="image-slider__caption">{{ current.label }}</p>
    </div>

    <div class="image-slider__controls">
      <button
        type="button"
        class="btn btn-icon image-slider__prev"
        aria-label="Anterior"
        :disabled="index === 0"
        @click="prev"
      >
        ‹
      </button>
      <div class="image-slider__thumbs">
        <button
          v-for="(img, i) in sorted"
          :key="img.ruta"
          type="button"
          class="image-slider__thumb"
          :class="{ 'is-active': i === index }"
          :data-index="i"
          :aria-label="img.label ?? `Imagen ${i + 1}`"
          @click="select(i)"
        >
          <FotoImg :src="img.rutaThumb" :alt="img.label ?? ''" />
        </button>
      </div>
      <button
        type="button"
        class="btn btn-icon image-slider__next"
        aria-label="Siguiente"
        :disabled="index === sorted.length - 1"
        @click="next"
      >
        ›
      </button>
    </div>
  </div>
</template>
