<script setup lang="ts">
import { computed, ref } from 'vue';
import PushSubscribe from './PushSubscribe.vue';

const props = defineProps<{
  nombre: string;
  logo: string | null;
  uploadMedia?: (file: File) => Promise<{ ruta: string; rutaThumb: string }>;
  subscribe: () => Promise<{ endpoint: string }>;
  syncing?: boolean;
}>();

const emit = defineEmits<{
  (e: 'save-config', payload: { nombre: string; logo: string | null }): void;
  (e: 'sync'): void;
  (e: 'back'): void;
  (e: 'subscribed', endpoint: string): void;
}>();

const nombre = ref(props.nombre);
const logo = ref<string | null>(props.logo);
const subiendo = ref(false);
const error = ref<string | null>(null);

const esImagen = computed(() => !!logo.value && logo.value.startsWith('/'));

async function onLogoFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  error.value = null;

  if (!props.uploadMedia) {
    error.value = 'No hay conexión para subir el logo.';
    return;
  }

  subiendo.value = true;
  try {
    const res = await props.uploadMedia(file);
    logo.value = res.ruta;
  } catch {
    error.value = 'No se pudo subir el logo.';
  } finally {
    subiendo.value = false;
  }
}

function usarEmoji() {
  logo.value = null;
  error.value = null;
}

function guardar() {
  const value = nombre.value.trim();
  if (!value) {
    error.value = 'El nombre es obligatorio.';
    return;
  }
  emit('save-config', { nombre: value, logo: logo.value });
}
</script>

<template>
  <section class="config view">
    <div class="card">
      <div class="config__logo-preview" aria-hidden="true">
        <img v-if="esImagen" :src="logo ?? ''" alt="" />
        <span v-else>{{ logo || '🪴' }}</span>
      </div>

      <div class="form-group">
        <label class="form-label" for="config-logo">Logo</label>
        <input
          id="config-logo"
          class="form-input config__logo-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="onLogoFile"
        />
        <button class="btn btn-secondary config__emoji" type="button" @click="usarEmoji">Usar emoji 🪴</button>
        <p v-if="subiendo" class="config__uploading">Subiendo logo…</p>
      </div>

      <div class="form-group">
        <label class="form-label" for="config-nombre">Nombre de la app</label>
        <input
          id="config-nombre"
          v-model="nombre"
          class="form-input"
          type="text"
          name="nombre"
          maxlength="100"
          autocomplete="off"
          inputmode="text"
        />
      </div>

      <p v-if="error" class="form-error">{{ error }}</p>

      <button class="btn btn-primary btn-block config__save" type="button" @click="guardar">Guardar</button>
    </div>

    <div class="card">
      <h2 class="card-title">Notificaciones</h2>
      <PushSubscribe :subscribe="subscribe" @subscribed="(endpoint) => emit('subscribed', endpoint)" />
    </div>

    <div class="card">
      <h2 class="card-title">Sincronización</h2>
      <p class="config__hint">Tus cambios se sincronizan entre dispositivos.</p>
      <button class="btn btn-secondary btn-block config__sync" type="button" :disabled="syncing" @click="emit('sync')">
        {{ syncing ? 'Sincronizando…' : 'Sincronizar ahora' }}
      </button>
    </div>

    <button class="btn btn-ghost config__back" type="button" @click="emit('back')">Volver al inicio</button>
  </section>
</template>
