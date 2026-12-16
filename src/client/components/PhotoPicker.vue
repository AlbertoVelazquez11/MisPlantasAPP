<script setup lang="ts">
import FotoImg from './FotoImg.vue';

defineProps<{ id: string; src: string | null; busy?: boolean; inputClass?: string }>();
const emit = defineEmits<{ (e: 'change', event: Event): void }>();
</script>

<template>
  <label class="photo-picker" :for="id">
    <FotoImg v-if="src" :src="src" class="photo-picker__preview" />
    <span class="photo-picker__hint">
      <span v-if="busy" class="loading-spinner" aria-hidden="true" />
      <span v-else aria-hidden="true">📷</span>
      {{ busy ? 'Guardando foto…' : src ? 'Cambiar foto' : 'Tomar o elegir foto' }}
    </span>
    <input
      :id="id"
      class="visually-hidden"
      :class="inputClass"
      type="file"
      accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
      @change="emit('change', $event)"
    />
  </label>
</template>
