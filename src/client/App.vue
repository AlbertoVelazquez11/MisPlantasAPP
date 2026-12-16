<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import PlantList from './components/PlantList.vue';
import PlantForm from './components/PlantForm.vue';
import PlantDetail from './components/PlantDetail.vue';
import AtencionRegister from './components/AtencionRegister.vue';
import ImageSlider from './components/ImageSlider.vue';
import TabBar from './components/TabBar.vue';
import FotoImg from './components/FotoImg.vue';
import ConfigView from './components/ConfigView.vue';
import ToastHost from './components/ToastHost.vue';
import { useToast } from './composables/useToast';
import { ApiClient } from './api';
import { suscribirPush } from './push';
import { cachearRemotas, esFoto, guardarFoto } from './fotos';
import { LABELS, hoyIso } from './cuidado';
import { usePlantasStore } from './stores/plantas';
import type { AtencionLocal } from './store';
import type { AtencionFormValue, CuidadoFormValue, PlantFormValues, PlantListItem, SlideImage, TipoAtencion } from './model';

type Vista =
  | { nombre: 'plantas' }
  | { nombre: 'form'; plantaId: string | null }
  | { nombre: 'detalle'; plantaId: string }
  | { nombre: 'cariñito'; plantaId: string; atencionId: string | null }
  | { nombre: 'config' };

const store = usePlantasStore();
const api = new ApiClient();
const { success, error, info, undoable } = useToast();

const vista = ref<Vista>({ nombre: 'plantas' });
const items = ref<PlantListItem[]>([]);
const itemActual = ref<PlantListItem | null>(null);
const sincronizando = ref(false);
const sinConexion = ref(false);
let otraPasada = false;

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

// Photos are saved on the device first; sync uploads them.
async function subirMedia(file: File) {
  const ruta = await guardarFoto(file);
  return { ruta, rutaThumb: ruta };
}

async function refrescar() {
  await cargarItems();
  await refrescarDetalle();
}

/** Runs one sync at a time; a request made meanwhile triggers one more pass. */
async function sincronizarEnSegundoPlano(manual = false) {
  if (!store.db) return;
  if (sincronizando.value) {
    otraPasada = true;
    return;
  }
  sincronizando.value = true;
  try {
    do {
      otraPasada = false;
      const res = await store.sincronizar(api, dispositivoId);
      sinConexion.value = false;
      await refrescar();
      if (res.retenidos) error('El servidor rechazó una foto. Cámbiala y vuelve a guardar.');
      else if (manual) success('Todo sincronizado.');
    } while (otraPasada);
    await cachearRemotas(store.db);
  } catch (e) {
    sinConexion.value = true;
    if (manual) {
      error(
        e instanceof TypeError
          ? 'Sin conexión con el servidor. Tus cambios están guardados y se enviarán después.'
          : 'El servidor devolvió un error. Tus cambios siguen guardados en este dispositivo.',
      );
    }
  } finally {
    sincronizando.value = false;
  }
}

async function cambioLocal() {
  await refrescar();
  void sincronizarEnSegundoPlano();
}

function irPlantas() {
  vista.value = { nombre: 'plantas' };
  void cargarItems();
}

function irConfig() {
  vista.value = { nombre: 'config' };
}

function irA(destino: 'plantas' | 'config') {
  if (destino === 'plantas') irPlantas();
  else irConfig();
}

async function cuidadoRapido(plantaId: string, tipoAtencion: TipoAtencion) {
  const id = await store.registrarAtencion(plantaId, { tipoAtencion, fecha: hoyIso(), foto: null, notas: '' });
  undoable(`${LABELS[tipoAtencion]} registrado.`, async () => {
    await store.eliminarAtencion(id);
    await cambioLocal();
    info('Registro deshecho.');
  });
  await cambioLocal();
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
  await cambioLocal();
}

async function eliminarPlanta() {
  if (vista.value.nombre !== 'form' || !vista.value.plantaId) return;
  await store.eliminarPlanta(vista.value.plantaId);
  success('Planta eliminada.');
  vista.value = { nombre: 'plantas' };
  await cambioLocal();
}

async function guardarCuidados(cuidados: CuidadoFormValue[]) {
  if (vista.value.nombre !== 'detalle') return;
  await store.guardarCuidados(vista.value.plantaId, cuidados);
  await cambioLocal();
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
  await cambioLocal();
}

async function guardarConfig(payload: { nombre: string; logo: string | null }) {
  try {
    await store.guardarConfig(payload.nombre, payload.logo);
    success('Configuración guardada.');
    void sincronizarEnSegundoPlano();
  } catch {
    error('No se pudo guardar la configuración.');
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

// The store loads from IndexedDB asynchronously, after the first render.
watch(
  () => store.listo,
  () => {
    void cargarItems();
    void sincronizarEnSegundoPlano();
  },
);

function alVolver() {
  if (document.visibilityState === 'visible') void sincronizarEnSegundoPlano();
}

onMounted(() => {
  void cargarItems();
  window.addEventListener('online', alVolver);
  document.addEventListener('visibilitychange', alVolver);
});

onUnmounted(() => {
  window.removeEventListener('online', alVolver);
  document.removeEventListener('visibilitychange', alVolver);
});
</script>

<template>
  <main class="app">
    <header v-if="vista.nombre === 'plantas'" class="app__header">
      <span class="app__logo" aria-hidden="true">
        <FotoImg v-if="esFoto(logoApp)" :src="logoApp ?? ''" />
        <template v-else>{{ logoApp || '🪴' }}</template>
      </span>
      <h1 class="app__header-title">{{ nombreApp }}</h1>
    </header>

    <p v-if="sinConexion && vista.nombre === 'plantas'" class="app__offline" role="status">
      Sin conexión con el servidor. Tus cambios se guardan aquí y se enviarán después.
    </p>

    <PlantList
      v-if="vista.nombre === 'plantas'"
      :plants="items"
      @select="seleccionar"
      @create="crear"
      @edit="editar"
      @care="cuidadoRapido"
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
        @back="irPlantas"
        @edit="editar(itemActual.planta.id)"
        @care="(tipo) => cuidadoRapido(itemActual!.planta.id, tipo)"
      />

      <section v-if="slideImages.length" class="app__evolucion">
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
      @sync="sincronizarEnSegundoPlano(true)"
      @back="irPlantas"
    />

    <TabBar v-if="vista.nombre === 'plantas' || vista.nombre === 'config'" :activa="vista.nombre" @go="irA" />

    <ToastHost />
  </main>
</template>
