<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { esLocal, urlEnCache } from '../fotos';

const props = defineProps<{ src: string }>();

const url = ref('');
const fallo = ref(false);
let creada: string | null = null;

function liberar() {
  if (creada) URL.revokeObjectURL(creada);
  creada = null;
}

watch(
  () => props.src,
  async (src) => {
    liberar();
    fallo.value = false;
    url.value = esLocal(src) ? '' : src;
    const cache = await urlEnCache(src).catch(() => null);
    if (!cache) return;
    if (src !== props.src) return URL.revokeObjectURL(cache);
    creada = cache;
    fallo.value = false;
    url.value = cache;
  },
  { immediate: true },
);

onBeforeUnmount(liberar);
</script>

<template>
  <span v-if="fallo" class="foto-faltante" role="img" aria-label="Foto no disponible sin conexión">🌿</span>
  <img v-else :src="url || undefined" alt="" @error="url && (fallo = true)" />
</template>
