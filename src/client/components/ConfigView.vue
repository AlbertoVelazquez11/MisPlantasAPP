<script setup lang="ts">
import { computed, ref } from 'vue';
import PushSubscribe from './PushSubscribe.vue';
import FotoImg from './FotoImg.vue';
import { esFoto } from '../fotos';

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
const editandoNombre = ref(false);
const subiendo = ref(false);
const error = ref<string | null>(null);

const esImagen = computed(() => esFoto(logo.value));

async function onLogoFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  error.value = null;

  if (!props.uploadMedia) {
    error.value = 'No se puede guardar el logo.';
    return;
  }

  subiendo.value = true;
  try {
    const res = await props.uploadMedia(file);
    logo.value = res.ruta;
    emit('save-config', { nombre: nombre.value.trim() || 'MisPlantas', logo: res.ruta });
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo guardar el logo.';
  } finally {
    subiendo.value = false;
  }
}

function comenzarEditarNombre() {
  error.value = null;
  editandoNombre.value = true;
}

function guardarNombre() {
  const value = nombre.value.trim();
  if (!value) {
    error.value = 'El nombre es obligatorio.';
    return;
  }
  emit('save-config', { nombre: value, logo: logo.value });
  editandoNombre.value = false;
}
</script>

<template>
  <section class="config view view-enter">
    <header class="config__header">
      <button class="btn btn-icon config__back" type="button" aria-label="Volver" @click="emit('back')">←</button>
      <h1>Ajustes</h1>
    </header>

    <div class="card">
      <div class="config__logo">
        <div class="config__logo-preview" aria-hidden="true">
          <FotoImg v-if="esImagen" :src="logo ?? ''" />
          <span v-else>{{ logo || '🪴' }}</span>
        </div>
        <div class="form-group config__logo-field">
          <label class="btn btn-secondary" for="config-logo">📷 Cambiar logo</label>
          <input
            id="config-logo"
            class="visually-hidden config__logo-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            @change="onLogoFile"
          />
        </div>
        <p v-if="subiendo" class="config__uploading">Guardando logo…</p>
      </div>

      <div class="form-group">
        <span class="form-label" id="config-nombre-label">Nombre de la app</span>
        <div v-if="!editandoNombre" class="config__nombre-row">
          <span class="config__nombre-value">{{ nombre }}</span>
          <button class="btn btn-icon config__nombre-edit" type="button" aria-label="Editar nombre" @click="comenzarEditarNombre">
            ✏️
          </button>
        </div>
        <template v-else>
          <input
            id="config-nombre"
            v-model="nombre"
            class="form-input"
            type="text"
            name="nombre"
            maxlength="100"
            autocomplete="off"
            inputmode="text"
            aria-labelledby="config-nombre-label"
          />
          <button class="btn btn-primary config__save-name" type="button" @click="guardarNombre">Guardar nombre</button>
        </template>
      </div>

      <p v-if="error" class="form-error">{{ error }}</p>
    </div>

    <div class="card">
      <h2 class="card-title">Notificaciones</h2>
      <PushSubscribe :subscribe="subscribe" @subscribed="(endpoint) => emit('subscribed', endpoint)" />
    </div>

    <div class="card">
      <h2 class="card-title">Sincronización</h2>
      <p class="config__hint">Se sincroniza solo al abrir la app y al recuperar la conexión.</p>
      <button class="btn btn-secondary btn-block config__sync" type="button" :disabled="syncing" @click="emit('sync')">
        {{ syncing ? 'Sincronizando…' : 'Sincronizar ahora' }}
      </button>
    </div>
  </section>
</template>
