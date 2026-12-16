<script setup lang="ts">
import { reactive, ref } from 'vue';
import type { AtencionLocal } from '../store';
import type { AtencionFormValue, TipoAtencion } from '../model';
import { TIPOS_ATENCION } from '../model';
import { LABELS } from '../cuidado';
import PhotoPicker from './PhotoPicker.vue';

const props = defineProps<{
  initial: AtencionLocal | null;
  uploadMedia?: (file: File) => Promise<{ ruta: string; rutaThumb: string }>;
}>();

const emit = defineEmits<{
  (e: 'submit', atencion: AtencionFormValue): void;
  (e: 'cancel'): void;
}>();

function toYmd(iso: string): string {
  const d = new Date(iso);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${d.getUTCFullYear()}-${mm}-${dd}`;
}

const hoy = new Date();
const hoyYmd = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

const form = reactive({
  tipoAtencion: (props.initial?.tipoAtencion as TipoAtencion) ?? 'riego',
  fecha: props.initial ? toYmd(props.initial.fecha) : hoyYmd,
  foto: (props.initial?.foto ?? null) as string | null,
  notas: props.initial?.notas ?? '',
});

const error = ref<string | null>(null);
const subiendo = ref(false);

async function onFoto(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  error.value = null;

  if (!props.uploadMedia) {
    error.value = 'No se puede guardar la foto.';
    return;
  }

  subiendo.value = true;
  try {
    const res = await props.uploadMedia(file);
    form.foto = res.ruta;
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo guardar la foto.';
  } finally {
    subiendo.value = false;
  }
}

function submit() {
  error.value = null;
  if (!form.fecha) {
    error.value = 'La fecha es obligatoria.';
    return;
  }
  emit('submit', {
    tipoAtencion: form.tipoAtencion,
    fecha: new Date(`${form.fecha}T00:00:00.000Z`).toISOString(),
    foto: form.foto,
    notas: form.notas.trim(),
  });
}
</script>

<template>
  <section class="atencion-register view view-enter">
    <button class="btn btn-icon atencion-register__back" type="button" aria-label="Volver" @click="emit('cancel')">←</button>
    <h1>{{ initial ? 'Editar cariñito' : 'Cariñito del día' }}</h1>

    <form class="atencion-register__form" @submit.prevent="submit">
      <div class="form-group">
        <label class="form-label" for="cariñito-tipo">Tipo</label>
        <select id="cariñito-tipo" v-model="form.tipoAtencion" class="form-select atencion-register__tipo">
          <option v-for="tipo in TIPOS_ATENCION" :key="tipo" :value="tipo">{{ LABELS[tipo] }}</option>
        </select>
      </div>

      <div class="form-group">
        <label class="form-label" for="cariñito-fecha">Fecha</label>
        <input
          id="cariñito-fecha"
          v-model="form.fecha"
          type="date"
          class="form-input atencion-register__fecha"
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="cariñito-nota">Nota</label>
        <textarea
          id="cariñito-nota"
          v-model="form.notas"
          class="form-textarea"
          maxlength="2000"
          placeholder="Notas"
        />
      </div>

      <div class="form-group">
        <span class="form-label">Foto (opcional)</span>
        <PhotoPicker id="cariñito-foto" :src="form.foto" :busy="subiendo" @change="onFoto" />
      </div>

      <p v-if="error" class="form-error">{{ error }}</p>

      <div class="atencion-register__actions">
        <button class="btn btn-primary atencion-register__submit" type="submit" :disabled="subiendo">Guardar</button>
        <button class="btn btn-secondary atencion-register__cancel" type="button" @click="emit('cancel')">Cancelar</button>
      </div>
    </form>
  </section>
</template>
