<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import ConfirmDialog from './ConfirmDialog.vue';
import type { PlantFormValues } from '../model';

const props = defineProps<{
  initial?: PlantFormValues | null;
  editing?: boolean;
  uploadMedia?: (file: File) => Promise<{ ruta: string; rutaThumb: string }>;
}>();

const emit = defineEmits<{
  (e: 'submit', values: PlantFormValues): void;
  (e: 'cancel'): void;
  (e: 'delete'): void;
}>();

const form = reactive<PlantFormValues>({
  nombre: props.initial?.nombre ?? '',
  especie: props.initial?.especie ?? '',
  descripcion: props.initial?.descripcion ?? '',
  fotoPortada: props.initial?.fotoPortada ?? null,
});

const error = ref<string | null>(null);
const subiendo = ref(false);
const confirmarBorrar = ref(false);

const descripcionBorrar = computed(() => `¿Eliminar "${form.nombre}"? Esta acción no se puede deshacer.`);

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  error.value = null;

  if (!props.uploadMedia) {
    error.value = 'No hay conexión para subir la foto.';
    return;
  }

  subiendo.value = true;
  try {
    const res = await props.uploadMedia(file);
    form.fotoPortada = res.ruta;
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo subir la foto.';
  } finally {
    subiendo.value = false;
  }
}

function submit() {
  if (!form.nombre.trim()) {
    error.value = 'El nombre es obligatorio.';
    return;
  }
  emit('submit', { ...form, nombre: form.nombre.trim() });
}
</script>

<template>
  <form class="plant-form" @submit.prevent="submit">
    <div class="form-group">
      <label class="form-label" for="planta-nombre">Nombre</label>
      <input
        id="planta-nombre"
        v-model="form.nombre"
        class="form-input"
        name="nombre"
        type="text"
        maxlength="100"
        autocomplete="off"
        inputmode="text"
      />
    </div>

    <div class="form-group">
      <label class="form-label" for="planta-especie">Especie</label>
      <input
        id="planta-especie"
        v-model="form.especie"
        class="form-input"
        name="especie"
        type="text"
        maxlength="100"
        autocomplete="off"
        inputmode="text"
      />
    </div>

    <div class="form-group">
      <label class="form-label" for="planta-descripcion">Descripción</label>
      <textarea
        id="planta-descripcion"
        v-model="form.descripcion"
        class="form-textarea"
        name="descripcion"
        maxlength="2000"
      />
    </div>

    <div class="form-group">
      <label class="form-label" for="planta-foto">Foto de portada</label>
      <input
        id="planta-foto"
        class="form-input"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        @change="onFileChange"
      />
    </div>

    <p v-if="subiendo" class="plant-form__uploading" aria-live="polite">
      <span class="loading-spinner" aria-hidden="true" /> Subiendo foto…
    </p>
    <img v-if="form.fotoPortada" :src="form.fotoPortada" class="plant-form__thumb" alt="Foto de portada" />

    <p v-if="error" class="form-error">{{ error }}</p>

    <div class="plant-form__actions">
      <button class="btn btn-primary" type="submit" :disabled="subiendo">Guardar</button>
      <button class="btn btn-secondary cancel" type="button" @click="emit('cancel')">Cancelar</button>
    </div>

    <div v-if="editing" class="plant-form__danger">
      <button class="btn btn-danger" type="button" @click="confirmarBorrar = true">Eliminar</button>
    </div>
  </form>

  <ConfirmDialog
    v-if="confirmarBorrar"
    titulo="Eliminar planta"
    :descripcion="descripcionBorrar"
    texto-boton="Eliminar"
    clase-boton="danger"
    @confirm="emit('delete')"
    @cancel="confirmarBorrar = false"
  />
</template>
