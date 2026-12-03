<script setup lang="ts">
defineProps<{
  titulo: string;
  descripcion: string;
  textoBoton: string;
  claseBoton?: 'danger' | 'primary' | 'secondary';
}>();

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();
</script>

<template>
  <div class="modal-overlay" role="dialog" aria-modal="true" :aria-label="titulo" @click.self="emit('cancel')">
    <div class="modal-sheet">
      <h2 class="modal-sheet__title">{{ titulo }}</h2>
      <p class="modal-sheet__desc">{{ descripcion }}</p>
      <div class="modal-sheet__actions">
        <button type="button" class="btn btn-secondary" @click="emit('cancel')">Cancelar</button>
        <button type="button" class="btn" :class="`btn-${claseBoton ?? 'danger'}`" @click="emit('confirm')">
          {{ textoBoton }}
        </button>
      </div>
    </div>
  </div>
</template>
