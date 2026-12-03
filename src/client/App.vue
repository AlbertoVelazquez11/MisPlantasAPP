<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PlantList from './components/PlantList.vue';
import PlantForm from './components/PlantForm.vue';
import PlantDetail from './components/PlantDetail.vue';
import AtencionRegister from './components/AtencionRegister.vue';
import ImageSlider from './components/ImageSlider.vue';
import HomeView from './components/HomeView.vue';
import ConfigView from './components/ConfigView.vue';
import ToastHost from './components/ToastHost.vue';
import { useToast } from './composables/useToast';
import { ApiClient } from './api';
import { suscribirPush } from './push';
import { usePlantasStore } from './stores/plantas';
import type { AtencionLocal } from './store';
import type { AtencionFormValue, CuidadoFormValue, PlantFormValues, PlantListItem, SlideImage } from './model';

type Vista =
  | { nombre: 'inicio' }
  | { nombre: 'plantas' }
  | { nombre: 'form'; plantaId: string | null }
  | { nombre: 'detalle'; plantaId: string }
  | { nombre: 'cariñito'; plantaId: string; atencionId: string | null }
  | { nombre: 'config' };

const store = usePlantasStore();
const api = new ApiClient();
const { success, error } = useToast();

const vista = ref<Vista>({ nombre: 'inicio' });
const items = ref<PlantListItem[]>([]);
const itemActual = ref<PlantListItem | null>(null);
const sincronizando = ref(false);

const nombreApp = computed(() => store.config?.nombre ?? 'MisPlantas');
const logoApp = computed(() => store.config?.logo ?? null);

const dispositivoId = (() => {
  let id = localStorage.getItem('misplantas:dispositivoId');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('misplantas:dispositivoId', id);
  }
  return id;
})();

async function cargarItems() {
  items.value = await Promise.all(store.plantas.map((p) => store.itemDe(p.id)));
}

async function refrescarDetalle() {
  if (vista.value.nombre === 'detalle') {
    itemActual.value = await store.itemDe(vista.value.plantaId);
  }
}

async function subirMedia(file: File) {
  return api.subirImagen(file);
}

function irInicio() {
  vista.value = { nombre: 'inicio' };
}

function irPlantas() {
  vista.value = { nombre: 'plantas' };
  void cargarItems();
}

function irConfig() {
  vista.value = { nombre: 'config' };
}

function crear() {
  vista.value = { nombre: 'form', plantaId: null };
}

async function editar(plantaId: string) {
  const item = await store.itemDe(plantaId);
  if (!item) return;
  itemActual.value = item;
  vista.value = { nombre: 'form', plantaId };
}

async function seleccionar(plantaId: string) {
  itemActual.value = await store.itemDe(plantaId);
  vista.value = { nombre: 'detalle', plantaId };
}

async function guardarPlanta(values: PlantFormValues) {
  if (vista.value.nombre !== 'form') return;
  if (vista.value.plantaId) {
    await store.editarPlanta(vista.value.plantaId, values);
  } else {
    await store.crearPlanta(values);
  }
  success('Planta guardada.');
  vista.value = { nombre: 'plantas' };
  await cargarItems();
}

async function eliminarPlanta() {
  if (vista.value.nombre !== 'form' || !vista.value.plantaId) return;
  await store.eliminarPlanta(vista.value.plantaId);
  success('Planta eliminada.');
  vista.value = { nombre: 'plantas' };
  await cargarItems();
}

async function guardarCuidados(cuidados: CuidadoFormValue[]) {
  if (vista.value.nombre !== 'detalle') return;
  await store.guardarCuidados(vista.value.plantaId, cuidados);
  await refrescarDetalle();
}

async function guardarAtencion(atencion: AtencionFormValue) {
  if (vista.value.nombre !== 'cariñito') return;
  const plantaId = vista.value.plantaId;
  const atencionId = vista.value.atencionId;
  if (atencionId) {
    await store.editarAtencion(plantaId, atencionId, atencion);
    success('Cariñito actualizado.');
  } else {
    await store.registrarAtencion(plantaId, atencion);
    success('Cariñito registrado.');
  }
  itemActual.value = await store.itemDe(plantaId);
  vista.value = { nombre: 'detalle', plantaId };
}

async function guardarConfig(payload: { nombre: string; logo: string | null }) {
  try {
    await store.guardarConfig(payload.nombre, payload.logo);
    success('Configuración guardada.');
  } catch {
    error('No se pudo guardar la configuración.');
  }
}

async function sincronizar() {
  sincronizando.value = true;
  try {
    const res = await store.sincronizar(api, dispositivoId);
    await cargarItems();
    success(`Sincronizado: ${res.pushed} subidos, ${res.pulled} recibidos.`);
  } catch {
    error('Sin conexión. Conectate a internet e intenta de nuevo.');
  } finally {
    sincronizando.value = false;
  }
}

async function suscribir() {
  const registration = await navigator.serviceWorker.ready;
  const { publicKey } = await api.obtenerVapidPublicKey();
  if (!publicKey) throw new Error('Clave VAPID no configurada en el servidor.');
  return suscribirPush(api, registration, publicKey, dispositivoId);
}

const slideImages = computed<SlideImage[]>(() => {
  const item = itemActual.value;
  if (!item) return [];
  const imgs: SlideImage[] = [];
  if (item.planta.fotoPortada) {
    imgs.push({ ruta: item.planta.fotoPortada, rutaThumb: item.planta.fotoPortada, fecha: item.planta.creadoEn, label: 'Portada' });
  }
  for (const a of item.atenciones) {
    if (a.foto) imgs.push({ ruta: a.foto, rutaThumb: a.foto, fecha: a.fecha, label: a.tipoAtencion });
  }
  return imgs;
});

const formInicial = computed<PlantFormValues | null>(() => {
  if (vista.value.nombre === 'form' && vista.value.plantaId && itemActual.value) {
    const p = itemActual.value.planta;
    return { nombre: p.nombre, especie: p.especie ?? '', descripcion: p.descripcion ?? '', fotoPortada: p.fotoPortada };
  }
  return null;
});

const atencionInicial = computed<AtencionLocal | null>(() => {
  if (vista.value.nombre !== 'cariñito' || !vista.value.atencionId || !itemActual.value) return null;
  return itemActual.value.atenciones.find((a) => a.id === vista.value.atencionId) ?? null;
});

onMounted(cargarItems);
</script>

<template>
  <main class="app">
    <header v-if="vista.nombre === 'plantas'" class="app__header">
      <button class="btn btn-icon" type="button" aria-label="Volver al inicio" @click="irInicio">←</button>
      <span class="app__header-title">{{ nombreApp }}</span>
      <span class="app__header-spacer" aria-hidden="true" />
    </header>

    <HomeView
      v-if="vista.nombre === 'inicio'"
      :nombre="nombreApp"
      :logo="logoApp"
      @go-plantas="irPlantas"
      @go-config="irConfig"
    />

    <PlantList
      v-else-if="vista.nombre === 'plantas'"
      :plants="items"
      @select="seleccionar"
      @create="crear"
      @edit="editar"
    />

    <PlantForm
      v-else-if="vista.nombre === 'form'"
      :initial="formInicial"
      :editing="vista.plantaId !== null"
      :upload-media="subirMedia"
      @submit="guardarPlanta"
      @cancel="vista = { nombre: 'plantas' }"
      @delete="eliminarPlanta"
    />

    <template v-else-if="vista.nombre === 'detalle' && itemActual">
      <PlantDetail
        :planta="itemActual.planta"
        :cuidados="itemActual.cuidados"
        :atenciones="itemActual.atenciones"
        @save-cuidados="guardarCuidados"
        @add-cariñito="vista = { nombre: 'cariñito', plantaId: itemActual.planta.id, atencionId: null }"
        @edit-cariñito="(atencionId) => (vista = { nombre: 'cariñito', plantaId: itemActual.planta.id, atencionId })"
        @back="vista = { nombre: 'plantas' }"
      />

      <section class="app__evolucion">
        <h2>Evolución</h2>
        <ImageSlider :images="slideImages" />
      </section>
    </template>

    <AtencionRegister
      v-else-if="vista.nombre === 'cariñito'"
      :initial="atencionInicial"
      :upload-media="subirMedia"
      @submit="guardarAtencion"
      @cancel="vista = { nombre: 'detalle', plantaId: vista.plantaId }"
    />

    <ConfigView
      v-else-if="vista.nombre === 'config'"
      :nombre="nombreApp"
      :logo="logoApp"
      :upload-media="subirMedia"
      :subscribe="suscribir"
      :syncing="sincronizando"
      @save-config="guardarConfig"
      @sync="sincronizar"
      @back="irInicio"
    />

    <ToastHost />
  </main>
</template>
