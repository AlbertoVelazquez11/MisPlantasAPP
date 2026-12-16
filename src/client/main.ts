import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import { MisPlantasDB } from './store';
import { usePlantasStore } from './stores/plantas';

const app = createApp(App);
app.use(createPinia());

// Offline-first: every read/write goes through IndexedDB. The store bootstraps
// from local data so the app works without a network connection.
const store = usePlantasStore();
store.init(new MisPlantasDB());

// Ask the browser not to evict photos that are still waiting to be uploaded.
void navigator.storage?.persist?.();

app.mount('#app');
