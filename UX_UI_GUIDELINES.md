# UX/UI Guidelines — MisPlantas (PWA)

> **Única fuente de verdad** para el diseño y la experiencia de usuario de la PWA MisPlantas. Cualquier agente que toque la UI debe leer y cumplir este documento antes de escribir.
>
> **Origen**: estándar replicado de **PWA AdminNegocio (TamalitosAPP)** — design system extraído por Morsita de `Codigo/css/*`, `index.html`, `manifest.json`, `sw.js`, `js/router.js` y `js/gestures.js`.
> Regla transversal: **prohibido valores mágicos** — todo color, tamaño, radio, espaciado y sombra sale de una variable CSS.
> 🌿 **Identidad propia**: MisPlantas adopta una **paleta verde** (misma estructura de tokens que AdminNegocio).

---

## 1. Identidad Visual y Tokens Extraídos

### 1.1 Paleta — Modo claro (default, verde MisPlantas)

| Rol | Variable | Valor |
|---|---|---|
| Fondo principal | `--color-bg` | `#F2F7F2` |
| Superficie (tarjetas/paneles) | `--color-surface` | `#FFFFFF` |
| Superficie alterna | `--color-surface-alt` | `#E2F0E4` |
| Superficie elevada (modales/toasts) | `--color-surface-raised` | `#FFFFFF` |
| Gradiente de fondo | `--gradient-bg` | `linear-gradient(180deg, #F2F7F2 0%, #E2F0E4 100%)` |
| Borde | `--color-border` | `rgba(47, 111, 63, 0.22)` |
| Borde fuerte | `--color-border-strong` | `rgba(47, 111, 63, 0.45)` |
| Texto principal | `--color-text` | `#1E2B20` |
| Texto atenuado | `--color-text-muted` | `#55665A` |
| Texto inverso | `--color-text-inverse` | `#FFFFFF` |
| Primario (CTA) | `--color-primary` | `#2F6F3F` |
| Primario activo/hover | `--color-primary-dark` | `#255A33` |
| Primario suave | `--color-primary-light` | `#D5EADB` |
| Texto sobre primario | `--color-primary-text` | `#FFFFFF` |
| Acento | `--color-accent` | `#8FD3B6` |
| Acento oscuro | `--color-accent-dark` | `#63BD97` |
| Acento suave | `--color-accent-light` | `rgba(143, 211, 182, 0.30)` |
| Éxito | `--color-success` / `-bg` | `#2E7D32` / `rgba(46, 125, 50, 0.12)` |
| Peligro | `--color-danger` / `-bg` | `#C62828` / `rgba(198, 40, 40, 0.12)` |
| Advertencia | `--color-warning` / `-bg` | `#F9A825` / `rgba(249, 168, 37, 0.12)` |
| Info | `--color-info` / `-bg` | `#1A6FB8` / `rgba(26, 111, 184, 0.12)` |
| Pendiente | `--color-pending` / `-bg` | `#8A5AC9` / `rgba(138, 90, 201, 0.14)` |
| Overlay modal | `--color-overlay` | `rgba(16, 38, 22, 0.50)` |
| Divisor | `--color-divider` | `rgba(47, 111, 63, 0.16)` |
| Ícono atenuado | `--color-icon-muted` | `#7A9B83` |

### 1.2 Paleta — Modo oscuro

| Rol | Variable | Valor |
|---|---|---|
| Fondo | `--color-bg` | `#0E1A12` |
| Superficie | `--color-surface` | `#16251B` |
| Superficie alterna | `--color-surface-alt` | `#1E3324` |
| Borde | `--color-border` | `rgba(143, 211, 182, 0.18)` |
| Borde fuerte | `--color-border-strong` | `rgba(143, 211, 182, 0.32)` |
| Texto | `--color-text` | `#EAF3EC` |
| Texto atenuado | `--color-text-muted` | `#A5B8AB` |
| Primario | `--color-primary` | `#4CAF50` |
| Primario oscuro | `--color-primary-dark` | `#3E9B4F` |
| Primario suave | `--color-primary-light` | `rgba(76, 175, 80, 0.20)` |
| Texto sobre primario | `--color-primary-text` | `#0E1A12` |
| Acento | `--color-accent` | `#8FD3B6` |
| Acento oscuro | `--color-accent-dark` | `#63BD97` |
| Éxito | `--color-success` / `-bg` | `#6FBF8F` / `rgba(111, 191, 143, 0.15)` |
| Peligro | `--color-danger` / `-bg` | `#E57373` / `rgba(229, 115, 115, 0.15)` |
| Advertencia | `--color-warning` / `-bg` | `#FFB74D` / `rgba(255, 183, 77, 0.15)` |
| Info | `--color-info` / `-bg` | `#60B8FF` / `rgba(96, 184, 255, 0.15)` |
| Pendiente | `--color-pending` / `-bg` | `#C4A0E8` / `rgba(196, 160, 232, 0.15)` |
| Overlay | `--color-overlay` | `rgba(0, 0, 0, 0.70)` |
| Divisor | `--color-divider` | `rgba(143, 211, 182, 0.14)` |
| Ícono atenuado | `--color-icon-muted` | `#6E8B7A` |

> El **semáforo** de cuidados mapea a los tokens semánticos: verde `var(--color-success)`, amarillo `var(--color-warning)`, rojo `var(--color-danger)`. Nunca valores crudos en componentes.

### 1.3 Sombras (tono cálido en claro, negro en oscuro)

- `--shadow-sm`: `0 1px 2px rgba(176,118,44,.10), 0 2px 6px rgba(176,118,44,.08)`
- `--shadow-md`: `0 1px 2px rgba(176,118,44,.12), 0 8px 24px rgba(176,118,44,.14)`
- `--shadow-lg`: `0 2px 4px rgba(176,118,44,.12), 0 12px 40px rgba(176,118,44,.20)`

(En oscuro usan `rgba(0,0,0,…)` con opacidades .35/.45/.50/.65.)

### 1.4 Tipografía

- Familia: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif` (`--font-family`)
- Mono: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` (`--font-mono`)
- Escala: `xs 0.75rem` (12) · `sm 0.875rem` (14) · `base 1rem` (16, mínimo en inputs para evitar zoom iOS) · `lg 1.125rem` (18) · `xl 1.375rem` (22) · `2xl 1.75rem` (28) · `3xl 2.25rem` (36)
- Pesos: `normal 400` · `medium 500` · `semibold 600` · `bold 700`
- Headings: `h1=2xl`, `h2=xl`, `h3=lg`, `h4=base`, `line-height: 1.2`, `letter-spacing: -0.015em`

### 1.5 Espaciado (escala 4px)

`--space-1: 4px` · `--space-2: 8px` · `--space-3: 12px` · `--space-4: 16px` · `--space-5: 20px` · `--space-6: 24px` · `--space-8: 32px` · `--space-10: 40px` · `--space-12: 48px`

### 1.6 Bordes / Radios

- `--radius-sm: 6px` · `--radius-md: 12px` · `--radius-lg: 18px` · `--radius-xl: 24px` · `--radius-full: 9999px`
- Inputs: borde `1.5px solid var(--color-border)`, radio `--radius-md`.
- Cards: borde `1px solid var(--color-border)`, radio `--radius-lg`.
- Badges/pills: radio `--radius-full`.

### 1.7 Elevación (z-index)

`--z-base: 0` · `--z-raised: 10` · `--z-sticky: 100` · `--z-overlay: 200` · `--z-modal: 300` · `--z-toast: 400`

### 1.8 Toques y safe-areas (tokens invariantes)

- `--touch-min: 48px` · `--touch-lg: 56px` (mínimo Apple HIG)
- `--safe-top/bottom/left/right: env(safe-area-inset-*, 0px)`
- `--transition-fast: 100ms ease` · `--transition-normal: 200ms ease` · `--transition-slow: 350ms ease`

### 1.9 Identidad PWA

- MisPlantas hoy: `name/short_name "MisPlantas"`, `lang "es"`, `display "standalone"`, `theme_color #2f6f3f`, `background_color #ffffff` (`vite.config.ts` + `index.html`).
- **Ajustado**: `theme_color #2f6f3f` ya coincide con `--color-primary` de la identidad verde. El `background_color #ffffff` queda alineado al modo claro (`--color-bg`); en oscuro el navegador usa el `theme-color` del meta y `prefers-color-scheme`.
- Íconos: `icon-192.png`, `icon-512.png`, `icon.svg` (+ `apple-touch-icon.png` 180×180 cuando se añada iOS).

---

## 2. Arquitectura de Componentes y Navegación PWA

### 2.1 Shell SPA único

- `#app` es el único contenedor que cambia de contenido (`role="main"`, `aria-live="polite"`).
- `body { position: fixed; inset: 0; height: 100dvh; overflow: hidden; }` — el scroll real ocurre **dentro** de `#app` (`overflow-y: auto; -webkit-overflow-scrolling: touch`), para evitar bounce/pull-to-refresh de iOS.
- `html { overscroll-behavior-y: contain; }`.
- `body::after` pinta la franja del home indicator con `var(--color-bg)`.

### 2.2 Navegación

- MisPlantas navega por **estado de vista** en `App.vue` (`vista: plantas | form | detalle | cariñito | config`), sin router.
- La app abre en la lista de plantas (sin pantalla de inicio). Ajustes se abre con un engranaje discreto en la esquina superior derecha; "+ Plantita" va en el flujo de la lista (no flota).
- **Registro en un toque**: "Marcar … hecho" (lista) y "Hecho hoy" (detalle) registran el cuidado con toast **Deshacer** (6s), sin formulario.
- Sincronización automática al abrir, tras cada cambio, al volver a primer plano y al recuperar la red. Las fotos se guardan primero en IndexedDB (máx. 1600px, JPEG).
- Referencia (a evaluar si crece): AdminNegocio usa hash router con lazy-loading y ciclo de montaje con `cleanup()`; es el patrón a adoptar si MisPlantas suma muchas vistas.

### 2.3 Safe-areas

- `#app` con `padding: max(var(--space-N), var(--safe-*))` en los 4 lados.
- `.view { max-width: 600px; margin: 0 auto; }` (legible en iPad).
- Prevención iOS: `-webkit-tap-highlight-color: transparent`, `-webkit-touch-callout: none`, `user-select: none` en controles táctiles, `touch-action: manipulation` en `.btn`.

### 2.4 Componentes

**Base (clases a replicar de AdminNegocio):**

| Clase | Uso |
|---|---|
| `.btn` + `.btn-primary` `.btn-secondary` `.btn-danger` `.btn-ghost` `.btn-icon` + `.btn-sm` `.btn-lg` `.btn-block` | CTA, alternativas, destructivo, fantasma, solo-icono; `:active scale(0.96)`; `:disabled`. |
| `.card` + `.card-header` + `.card-title` | Superficie elevada. |
| `.form-group` `.form-label` `.form-input` `.form-select` `.form-textarea` `.form-error` | Formulario con label visible + error junto al campo. |
| `.badge` + `.badge-success` `.badge-danger` `.badge-warning` `.badge-pending` `.badge-dot` | Estados / chips. |
| `.list-item` + `.list-item__icon` `.list-item__content` `.list-item__title` `.list-item__subtitle` `.list-item__trailing` | Filas táctiles (BEM). |
| `.empty-state` + `__icon` `__title` `__desc` | Estado vacío. |
| `.loading-spinner` | Carga. |
| `.toast-container` (`.toast.success/error/info`) | Notificaciones efímeras. |
| `modal.confirmar(...)` | Bottom sheet de confirmación. |

**De MisPlantas (mapeo a las clases base):**

| Vue component | Props/Eventos | Clases base |
|---|---|---|
| `App` | shell + estado de vista | `.app`, `.view`, `.app__header` (sin footer global) |
| `PhotoPicker` | `id`, `src`, `busy` → `change` | `.photo-picker` |
| `FotoImg` | `src` (ruta o `local:`) | `.foto-faltante` si no está disponible |
| `ConfigView` | `nombre`, `logo`, `uploadMedia`, `subscribe` → `save-config`/`sync`/`back` | `.card`, `.form-*`, `.btn-*`, embebe `PushSubscribe` |
| `PlantList` | `plants` → `select`/`create` | `.list-item` + `.badge` (semáforo) + `.empty-state` + `.fab` ("Agregar nueva") |
| `PlantForm` | `initial`, `uploadMedia` → `submit`/`cancel` | `.form-group`/`.form-input`/`.form-error` + `.btn-primary`/`.btn-secondary` |
| `PlantDetail` | `planta`, `cuidados`, `atenciones`, `uploadMedia` → eventos | `.card` + `.form-*` + `.list-item` (historial) + `.btn` |
| `ImageSlider` | `images` | `.btn-icon` (prev/next) + miniaturas |
| `PushSubscribe` | `subscribe` → `subscribed` | `.btn-secondary` + `.toast` |
| `ConfirmDialog` | `titulo`/`descripcion`/`textoBoton` → `confirm`/`cancel` | `.modal-overlay` + `.modal-sheet` (bottom sheet) |
| `ToastHost` | — | `.toast-container` + `.toast` |

### 2.5 Gestos (a adoptar)

- AdminNegocio implementa swipe-to-delete (`js/gestures.js`): umbral 10px, auto-revela >40% del botón (default 80px), cierra >20px a la derecha o tap fuera; `touchmove` con `passive: false`; `touch-action: pan-y`.
- MisPlantas tiene swipe para "Editar" en la lista y swipe entre fotos en `ImageSlider`; si se agrega swipe (ej. eliminar planta), seguir este patrón.

---

## 3. Restricciones Verificables de Usabilidad

1. **Una acción primaria por pantalla**: CTA = `.btn-primary`. Alternativas `.btn-secondary`/`.btn-ghost`; destructivo `.btn-danger`.
2. **Touch target mínimo 48px**: `.btn { min-height: var(--touch-min) }`; `.btn-lg` 56px; `.btn-sm` 36px (excepción puntual).
3. **WCAG AA — contraste**: texto `#1E2B20` sobre `#F2F7F2`; estados usan color + fondo con opacidad baja (`*-bg` ~12–15%) para legibilidad.
4. **Formularios**:
   - `.form-label` visible o `aria-label`.
   - `inputmode` según dato (`decimal` montos, `numeric` cantidades, `tel` teléfonos); `autocomplete="off"`; `min`/`step`/`maxlength` explícitos.
   - `font-size: 16px` en inputs/select/textarea (evita zoom iOS).
   - Validación `onBlur`/`onSubmit` con `.form-error`.
   - Focus visible: `border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-light)`.
   - Placeholder: `color: var(--color-text-muted); opacity: 0.7`.
5. **Accesibilidad semántica**: `aria-label` en íconos, `role="button"` + `tabindex="0"` en ítems interactivos, `aria-live` en toasts/app, `role="dialog"` + `aria-modal` en modales.
6. **Movimiento reducido**: `prefers-reduced-motion: reduce` neutraliza animaciones.

---

## 4. Los 5 Estados Obligatorios

1. **Loading** — `.loading-spinner` (24px, borde 3px, `border-top-color: var(--color-primary)`, `spin 0.7s`). Hoy MisPlantas solo muestra texto "Subiendo foto…" → **reemplazar por spinner + skeletons**.
2. **Empty** — `.empty-state` (icono 3rem + título lg/semibold + desc sm `max-width: 240px`) + CTA. Hoy "No hay plantas todavía." sin CTA → **mejorar**.
3. **Error** — tres niveles: `.form-error` (campo), vista de error (`⚠️` + mensaje + "Volver al inicio"), `toast.error` (operación). Hoy solo texto inline sin retry → **completar**.
4. **Offline** — offline-first (IndexedDB + SW). Sin banner persistente; el error de red se refleja como `toast.error("Sin conexión. Conectate a internet e intenta de nuevo.")` + re-sync automático en `online`. El botón "Sincronizar ahora" vive en **Config** (no en un footer global).
5. **Success** — `toast.success(...)` (ícono `✓`, fondo `--color-success`). Hoy sin toast → **adoptar**.

### 4.1 Service Worker

- MisPlantas usa `vite-plugin-pwa` (generateSW) con precache automático del shell y runtime caching de `/media` (CacheFirst, 200 entradas, 1 año).
- Referencia AdminNegocio: SW manual cache-first + SWR (stale-while-revalidate), network-first para no cacheados, fallback a `index.html`. Si se necesita más control, evaluar migrar a `injectManifest`.

---

## 5. Microinteracciones y Feedback

1. **< 100ms**: transiciones con `--transition-fast: 100ms ease`.
2. **Feedback táctil**: `.btn:active { transform: scale(0.96); }`.
3. **Anti doble envío**: botón deshabilitado durante la promesa (`disabled` + texto de progreso). PushSubscribe ya lo hace; aplicarlo a "Guardar", "Registrar", "Sincronizar ahora".
4. **Confirmación de destructivas**: `modal.confirmar(titulo, descripcion, textoBtn, clase)` → bottom sheet (`Cancelar` + `.btn-danger`). ✔ "Eliminar" en `App.vue` ya pide confirmación vía `ConfirmDialog`.
5. **Toasts efímeros**: `toast.success/error/info(msg, 3000ms)` con fade-out 300ms, contenedor fijo abajo centrado (`bottom: max(var(--space-6), var(--safe-bottom))`).
6. **Transición de vistas**: `.view-enter { animation: fadeInUp 200ms ease both; }`.
7. **Modal/bottom sheet**: overlay `fadeIn` + sheet `slideUp` 200ms, radio superior `--radius-xl`, `max-height: 90vh`.
8. **Movimiento reducido**: todo se desactiva con `prefers-reduced-motion: reduce`.

---

## 6. Criterios de Aceptación (Definition of Done)

1. **Cero valores mágicos**: todo color/espaciado/radio/sombra/tipografía/z-index/transición usa tokens (verificable por grep — sin `#hex`/`px` sueltos).
2. **Una sola acción primaria** por pantalla (`.btn-primary`); las demás `secondary`/`ghost`/`danger`.
3. **Touch targets ≥ 48px** (excepto `btn-sm` justificado); inputs a 16px (sin zoom iOS).
4. **Formularios**: `label`/`aria-label`, `inputmode`, `autocomplete`/`min`/`step`/`maxlength`, focus visible, error vía `.form-error`.
5. **Los 5 estados** implementados (loading, empty, error, offline, success).
6. **Accesibilidad**: `aria-label`, `role`/`tabindex`, `aria-live`, `role="dialog"`, `prefers-reduced-motion`.
7. **Sin desborde horizontal**: `max-width: 100%; min-width: 0`; `.view > * { min-width: 0 }`.
8. **Safe-areas respetadas**: `max(var(--space-N), var(--safe-*))`; franja del home indicator con `--color-bg`.
9. **Microinteracciones**: feedback táctil, anti doble envío, confirmación de destructivas.
10. **PWA**: assets precacheados por `vite-plugin-pwa` (`globPatterns`) para funcionar offline.

---

## Nota final — identidad de MisPlantas

Este documento replica el estándar de AdminNegocio **tal cual** (tokens, reglas, estados, microinteracciones, DoD), con la **paleta verde** propia de MisPlantas (§1.1–1.2) como único cambio de identidad. Se mantienen la misma estructura de tokens, targets de 48px, escala de 4px, radios, transiciones y sistema de componentes/estados. Los colores del **semáforo** se mapean a los tokens semánticos (`success`/`warning`/`danger`).
