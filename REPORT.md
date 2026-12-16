# Report — MisPlantas green redesign + new navigation

Branch: `feat/green-redesign` (5 conventional commits, worktree clean).

## Files created
- `src/client/styles/tokens.css` — green palette + typography/spacing/radii/shadows/z-index/transitions/safe-areas.
- `src/client/styles/base.css` — reset + iOS shell (`body fixed`, `#app` scroll, safe-areas).
- `src/client/styles/components.css` — `.btn` variants, `.card`, `.form-*`, `.badge`, `.list-item`, `.empty-state`, `.loading-spinner`, `.toast`, `.modal` (confirm sheet), `.fab`, home/config classes.
- `src/client/components/HomeView.vue` — logo (emoji 🪴 or image) + app name + CTA "Mis Plantas" + gear ⚙️.
- `src/client/components/ConfigView.vue` — logo upload/emoji, app name, PushSubscribe, "Sincronizar ahora".
- `src/client/components/ConfirmDialog.vue` — bottom-sheet destructive confirmation.
- `src/client/components/ToastHost.vue` — app-wide ephemeral toasts.
- `src/client/composables/useToast.ts` — reactive toast singleton.
- `tests/client/components/HomeView.test.ts`, `ConfigView.test.ts`, `ConfirmDialog.test.ts`.

## Files changed
- `src/client/main.ts` — imports the three CSS layers.
- `src/client/App.vue` — view state `inicio|plantas|form|detalle|config`, removed `.app__footer`, delete confirm + toasts.
- `src/client/components/PlantList.vue` — FAB "Agregar nueva" (bottom-right), empty-state CTA, semáforo via tokens.
- `src/client/components/PlantForm.vue`, `PlantDetail.vue`, `ImageSlider.vue`, `PushSubscribe.vue` — base classes applied.
- `src/domain/sync.ts` — `Entidad` union + `'config'`.
- `src/server/db.ts` — `config` table + `aplicarAEntidad` for config.
- `src/server/routes.ts` — sync schema enum + `'config'`.
- `src/client/store.ts` — `ConfigLocal`, `CONFIG_ID`, Dexie v2, `guardarConfig`/`obtenerConfig`, `aplicarCambioLocal` config, outbox.
- `src/client/stores/plantas.ts` — `config` state + `cargarConfig`/`guardarConfig` + config refresh on sync.
- `UX_UI_GUIDELINES.md` — §1 palette green, §1.9, §2.2, §2.4, §3.3, §4.4, §5.4, Nota final.
- `specs/02_contracts.md` — `config` entity + sync enum.
- Tests: `App.test.ts`, `PlantList.test.ts`, `store.test.ts`, `plantas.test.ts`, `sync.test.ts`.

## Final checks
- `npm test` → **25 files / 116 tests passed** (was 97).
- `npm run build` → **succeeds** (vite build; PWA generateSW, 11 precache entries).

## Test → screen/behavior mapping
- Home: `tests/client/components/HomeView.test.ts` (logo/name/buttons + `go-plantas`/`go-config` emits); `App.test.ts` starts at home.
- Config: `tests/client/components/ConfigView.test.ts` (logo/name/notifications/sync/save/back).
- PlantList FAB: `tests/client/components/PlantList.test.ts` → "muestra el FAB 'Agregar nueva' solo cuando hay plantas".
- Navigation: `tests/client/App.test.ts` (home→plantas, home→config→back, header gear).
- Destructive confirm: `tests/client/components/ConfirmDialog.test.ts`.
- Config sync entity: `store.test.ts`, `stores/plantas.test.ts`, `server/sync.test.ts` (replication between devices).

## Final palette (UX_UI_GUIDELINES.md §1.1 — light)
`--color-bg #F2F7F2` · surface `#FFFFFF` · surface-alt `#E2F0E4` · gradient `linear-gradient(180deg,#F2F7F2 0%,#E2F0E4 100%)` · border `rgba(47,111,63,0.22)` · border-strong `rgba(47,111,63,0.45)` · text `#1E2B20` · text-muted `#55665A` · text-inverse `#FFFFFF` · primary `#2F6F3F` · primary-dark `#255A33` · primary-light `#D5EADB` · primary-text `#FFFFFF` · accent `#8FD3B6` · accent-dark `#63BD97` · accent-light `rgba(143,211,182,0.30)` · success `#2E7D32` (bg `rgba(46,125,50,0.12)`) · danger `#C62828` (bg `rgba(198,40,40,0.12)`) · warning `#F9A825` (bg `rgba(249,168,37,0.12)`) · info `#1A6FB8` (bg `rgba(26,111,184,0.12)`) · pending `#8A5AC9` (bg `rgba(138,90,201,0.14)`) · overlay `rgba(16,38,22,0.50)` · divider `rgba(47,111,63,0.16)` · icon-muted `#7A9B83`.

## Final palette (UX_UI_GUIDELINES.md §1.2 — dark)
bg `#0E1A12` · surface `#16251B` · surface-alt `#1E3324` · border `rgba(143,211,182,0.18)` · border-strong `rgba(143,211,182,0.32)` · text `#EAF3EC` · text-muted `#A5B8AB` · primary `#4CAF50` · primary-dark `#3E9B4F` · primary-light `rgba(76,175,80,0.20)` · primary-text `#0E1A12` · accent `#8FD3B6` · accent-dark `#63BD97` · success `#6FBF8F` · danger `#E57373` · warning `#FFB74D` · info `#60B8FF` · pending `#C4A0E8` · overlay `rgba(0,0,0,0.70)` · divider `rgba(143,211,182,0.14)` · icon-muted `#6E8B7A`.

Semáforo domain colors (`#2E7D32` / `#F9A825` / `#C62828`) are referenced via `--color-success`/`--color-warning`/`--color-danger` — no raw values in components.
