<script setup lang="ts">
import { reactive, ref } from 'vue';
import type { AtencionLocal } from '../store';
import type { AtencionFormValue, TipoAtencion } from '../model';
import { TIPOS_ATENCION } from '../model';

const props = defineProps<{
  initial: AtencionLocal | null;
  uploadMedia?: (file: File) => Promise<{ ruta: string; rutaThumb: string }>;
}>();

const emit = defineEmits<{
  (e: 'submit', atencion: AtencionFormValue): void;
  (e: 'cancel'): void;
}>();

const LABELS: Record<TipoAtencion, string> = {
  riego: 'Riego',
  cambio_tierra: 'Cambio de tierra',
  fertilizante: 'Fertilizante',
  poda: 'Poda',
};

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
    error.value = 'No hay conexión para subir la foto.';
    return;
  }

  subiendo.value = true;
  try {
    const res = await props.uploadMedia(file);
    form.foto = res.ruta;
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo subir la foto.';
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
  <section class="atencion-register view">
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
        <label class="form-label" for="cariñito-foto">Foto</label>
        <input
          id="cariñito-foto"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          class="form-input"
          @change="onFoto"
        />
        <p v-if="subiendo" aria-live="polite">
          <span class="loading-spinner" aria-hidden="true" /> Subiendo foto…
        </p>
        <img v-if="form.foto" :src="form.foto" class="atencion-register__thumb" alt="Foto del cariñito" />
      </div>

      <p v-if="error" class="form-error">{{ error }}</p>

      <div class="atencion-register__actions">
        <button class="btn btn-primary atencion-register__submit" type="submit" :disabled="subiendo">Guardar</button>
        <button class="btn btn-secondary atencion-register__cancel" type="button" @click="emit('cancel')">Cancelar</button>
      </div>
    </form>
  </section>
</template>
