<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{
  subscribe: () => Promise<{ endpoint: string }>;
}>();

const emit = defineEmits<{ (e: 'subscribed', endpoint: string): void }>();

const status = ref<'idle' | 'subscribing' | 'subscribed' | 'error'>('idle');
const errorMessage = ref('');

async function activar() {
  status.value = 'subscribing';
  try {
    const res = await props.subscribe();
    status.value = 'subscribed';
    emit('subscribed', res.endpoint);
  } catch (err) {
    status.value = 'error';
    errorMessage.value = err instanceof Error && err.message ? err.message : '';
  }
}
</script>

<template>
  <div class="push-subscribe">
    <button
      class="btn btn-secondary"
      type="button"
      :disabled="status === 'subscribing'"
      @click="activar"
    >
      {{ status === 'subscribing' ? 'Activando…' : 'Activar notificaciones' }}
    </button>
    <p v-if="status === 'subscribed'" class="push-subscribe__ok" aria-live="polite">Notificaciones activadas</p>
    <p v-if="status === 'error'" class="push-subscribe__error" aria-live="polite">{{ errorMessage || 'No se pudieron activar las notificaciones. En iOS, instalá la app desde Safari (Añadir a pantalla de inicio) y permití las notificaciones.' }}</p>
  </div>
</template>
