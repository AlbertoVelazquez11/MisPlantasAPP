<script setup lang="ts">
import { reactive, ref } from 'vue';
import type { PlantFormValues } from '../model';

const props = defineProps<{
  initial?: PlantFormValues | null;
  uploadMedia?: (file: File) => Promise<{ ruta: string; rutaThumb: string }>;
}>();

const emit = defineEmits<{
  (e: 'submit', values: PlantFormValues): void;
  (e: 'cancel'): void;
}>();

const form = reactive<PlantFormValues>({
  nombre: props.initial?.nombre ?? '',
  especie: props.initial?.especie ?? '',
  descripcion: props.initial?.descripcion ?? '',
  fotoPortada: props.initial?.fotoPortada ?? null,
});

const error = ref<string | null>(null);
const subiendo = ref(false);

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
  } catch {
    error.value = 'No se pudo subir la foto.';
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
    <label>
      Nombre
      <input v-model="form.nombre" name="nombre" type="text" maxlength="100" />
    </label>

    <label>
      Especie
      <input v-model="form.especie" name="especie" type="text" maxlength="100" />
    </label>

    <label>
      Descripción
      <textarea v-model="form.descripcion" name="descripcion" maxlength="2000" />
    </label>

    <label>
      Foto de portada
      <input type="file" accept="image/jpeg,image/png,image/webp" @change="onFileChange" />
    </label>
    <p v-if="subiendo" class="plant-form__uploading">Subiendo foto…</p>
    <img v-if="form.fotoPortada" :src="form.fotoPortada" class="plant-form__thumb" alt="Foto de portada" />

    <p v-if="error" class="plant-form__error">{{ error }}</p>

    <div class="plant-form__actions">
      <button type="submit" class="submit">Guardar</button>
      <button type="button" class="cancel" @click="emit('cancel')">Cancelar</button>
    </div>
  </form>
</template>
