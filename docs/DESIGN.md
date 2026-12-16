# Design summary — MisPlantas (for look & feel improvement work)

> Companion to `UX_UI_GUIDELINES.md` (the normative doc) and `REPORT.md`
> (redesign evidence). This file summarizes the current design system and
  lists improvement directions requested by the owner. It does not replace the
  guidelines: when they disagree, `UX_UI_GUIDELINES.md` wins.

## Current identity

- **Green personal-garden identity**: light bg `#F2F7F2` with gradient to
  `#E2F0E4`, primary `#2F6F3F`, accent `#8FD3B6`. Dark mode: bg `#0E1A12`,
  primary `#4CAF50`. Full token tables: `UX_UI_GUIDELINES.md` §1.1–§1.2.
- **Semáforo colors are domain semantics**, always referenced via tokens
  (`--color-success` `#2E7D32` / `--color-warning` `#F9A825` /
  `--color-danger` `#C62828`); no raw values in components.
- **PWA identity** (§1.9): emoji 🪴 fallback logo or uploaded image logo,
  configurable app name via the `config` entity.

## Token architecture (`src/client/styles/tokens.css`, 142 lines)

One file, layers consumed by `base.css` (reset + iOS shell) and
`components.css`:

| Group | Contents |
|---|---|
| Palette | light + dark, semantic tokens (bg, surface, border, text, primary, accent, success/warning/info/pending/danger, overlay, divider) |
| Typography | font stack and scale |
| Spacing | 4px-based scale (§1.5) |
| Radii | corners (§1.6) |
| Shadows | warm-tinted in light mode, black in dark (§1.3) |
| Z-index | elevation ladder (§1.7) |
| Transitions | durations/easings for microinteractions |
| Safe-areas | iOS notch/home-indicator insets (§1.8) |

## Shell and navigation

- **Single SPA shell** (`App.vue`): view state
  `plantas | form | detalle | cariñito | config`, no router library.
- **iOS-style fixed body**: `body` is fixed, `#app` scrolls (safe-area aware),
  so browser chrome doesn't bounce the layout.
- Opens on the plant list (logo + app name); settings via a subtle gear in the top-right corner.
- Plant list: cards sorted by urgency with a plain-language status, one-tap
  "mark done" (with undo), "+ Plantita" button in the page flow.
- Detail: collapsible care accordion with auto-save (commit `c6f1b5c`).
- Config: logo upload/emoji, app name, push subscribe, "Sincronizar ahora".
- Destructive actions confirm via bottom-sheet modal (`ConfirmDialog.vue`);
  ephemeral feedback via toasts (`ToastHost.vue` + `useToast.ts` singleton).

## Component vocabulary (`src/client/styles/components.css`)

`.btn` variants · `.card` · `.form-*` · `.badge` (semáforo) · `.list-item` ·
`.empty-state` · `.loading-spinner` · `.toast` · `.modal` (bottom sheet) ·
`.fab` · home/config classes.

## Normative usability rules already in the guidelines

- §2.5 **Gestos (a adoptar)** — gestures marked *to adopt*: not yet implemented.
- §3 **Restricciones verificables de usabilidad** — touch sizes, text sizes.
- §4 **Los 5 estados obligatorios** — every list/async surface must handle
  loading, empty, error, partial, success.
- §5 **Microinteracciones y feedback** — transitions, toasts, spinners.
- §6 **Definition of Done** — acceptance checklist per screen.

## Improvement directions (owner request, 2026-12-15)

Owner's verbatim intent: "quiero tener un resumen del estilo y diseño que se
usa, para mejorar el look and feel en general, para que la usabilidad sea mas
comoda". Candidate directions for the implementing agent to **propose and
user-approve before building** (none of these is an approved requirement yet):

1. **Comfort of navigation**: implement §2.5 gestures (swipe-back between
   views, swipe on the photo slider), larger tap targets where §3 margins are
   tight on iOS.
2. **Motion polish**: standardize the transition tokens into view changes
   (fade/slide between `inicio|plantas|form|detalle|config`) and accordion
   open/close.
3. **Feedback comfort**: skeletons instead of bare spinners for lists (§4
   loading state), richer empty states with illustrations/emoji.
4. **Dark-mode comfort**: verify/complete dark palette application across all
   components (tokens exist; audit for hardcoded remnants).
5. **Detail-first reading**: typography hierarchy review (plant name, dates,
   semáforo status) so the most-used info reads at a glance.
6. **Photo comfort** (pairs with `odd/tasks/fotos-media-offline.md`): nicer
   upload progress, friendly offline states for images.

## DoD for any look & feel change

- New/changed visual values go through `tokens.css`, never inline raw colors.
- Every touched surface keeps its 5 mandatory states (§4).
- Update `UX_UI_GUIDELINES.md` sections affected and mirror the change here.
- Vitest component tests stay green; add tests for new interactive behavior.
