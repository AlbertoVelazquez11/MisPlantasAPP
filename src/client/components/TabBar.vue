<script setup lang="ts">
defineProps<{ activa: 'plantas' | 'config' }>();
const emit = defineEmits<{ (e: 'go', vista: 'plantas' | 'config'): void }>();
</script>

<template>
  <nav class="tabbar" aria-label="Principal">
    <button class="tabbar__item tabbar__plantas" type="button" :aria-current="activa === 'plantas' ? 'page' : undefined" @click="emit('go', 'plantas')">
      <span aria-hidden="true">🌱</span> Plantas
    </button>
    <button class="tabbar__item tabbar__config" type="button" :aria-current="activa === 'config' ? 'page' : undefined" @click="emit('go', 'config')">
      <span aria-hidden="true">⚙️</span> Ajustes
    </button>
  </nav>
</template>
