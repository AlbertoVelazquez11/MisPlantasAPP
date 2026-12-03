<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  nombre: string;
  logo: string | null;
}>();

const emit = defineEmits<{
  (e: 'go-plantas'): void;
  (e: 'go-config'): void;
}>();

const esImagen = computed(() => !!props.logo && props.logo.startsWith('/'));
</script>

<template>
  <section class="home view">
    <button class="btn btn-icon home__gear" type="button" aria-label="Configuración" @click="emit('go-config')">
      ⚙️
    </button>

    <div class="home__logo" aria-hidden="true">
      <img v-if="esImagen" :src="logo" alt="" />
      <span v-else>{{ logo || '🪴' }}</span>
    </div>

    <h1 class="home__name">{{ nombre }}</h1>

    <button class="btn btn-primary btn-lg home__cta" type="button" @click="emit('go-plantas')">
      Mis Plantas
    </button>
  </section>
</template>
