# Photos fail to load and save ("Load failed") — offline-first media

> Owner-reported bug, documented for an implementing agent.
> Read this file top to bottom, including `## Log`.

## Specs

- S1 (user, verbatim): "quiero resolver el problema de por que las fotos no se cargan y no se guardan, marca \"Load failed\""
- S2: Photos must load and save in the deployed PWA (iOS, Tailscale Serve HTTPS) and degrade gracefully when the server is unreachable.
- S3: Offline-first media must match the approved architecture (`specs/01_architecture.md`: "Dexie/IndexedDB — datos + blobs + outbox").

## Evidence gathered (2026-12-15, code inspection)

- `"Load failed"` appears **nowhere in the codebase**. It is the browser's own
  `TypeError: Load failed` message (iOS Safari / WebKit `fetch()` network-level
  failure). Whatever surfaces it, the failing call is a network `fetch`.
- The client **never stores image bytes offline**. `grep` for
  `createObjectURL|blob` in `src/client/**` returns nothing. What persists is
  the server route string (`/media/<file>`):
  - Upload: `src/client/api.ts` `subirImagen` → `POST /api/media` (multipart).
  - Display: `<img :src="img.ruta">` in `src/client/components/ImageSlider.vue:32`
    and `:src="img.rutaThumb"` at line 61; cover photo from `item.planta.fotoPortada`
    (`src/client/App.vue:163-169`). These resolve against the **live server**.
- So when the server/media host is unreachable, plant *data* still renders
  (IndexedDB/offline-first works) while every photo breaks — matching the
  reported symptom exactly: app usable, photos dead.
- Server side accepts `image/jpeg|png|webp|heic|heif`
  (`src/server/routes.ts:210-244`); HEIC/HEIF thumbnail falls back to original
  bytes when `sharp` cannot decode. Returns `{ ruta, rutaThumb, sizeBytes }`.
- nginx (`nginx.conf`): `client_max_body_size 25m`, `location /media/` alias to
  `/data/media/` volume, `location /api/` proxy to `api:3000`.

## Ranked hypotheses (diagnose in this order)

1. **H1 — Server unreachable from the device at the moment of use** (most
   likely). Tailscale down/disconnected on the phone, or app opened offline:
   `fetch` throws `TypeError: Load failed` on upload, `<img>` breaks on display.
   Everything else keeps working from IndexedDB, which masks the outage.
2. **H2 — Production `/media` serving broken after rebuild** (volume mount or
   alias mismatch): images 404 while uploads still succeed. Explains "no se
   cargan" but not the upload failure text.
3. **H3 — mimetype rejection**: iOS photo picker can report variants (e.g.
   `image/heif-sequence`) not in the allow-list → server 400
   `MEDIA_UNSUPPORTED` (shows "Tipo no permitido", not "Load failed" — only
   relevant if diagnostics above are clean).
4. **H4 — size limit**: >25MB → nginx 413 → client shows "Error subiendo imagen
   (413)" (again, not "Load failed").

The literal "Load failed" text points at network-level failure (H1), possibly
compounded by H2 for display.

## Diagnostic checklist (run on the homelab)

```
curl -s http://127.0.0.1:8080/api/health
docker compose logs --tail=100 api web
docker compose exec api ls -la /data/media | head    # files present?
# from the phone, with Tailscale ON, in Safari:
#   open the Tailscale Serve https URL + /api/health  -> must return ok
#   open any /media/<file> referenced by a plant       -> must render
tailscale status && tailscale serve status
```

## Work to implement (for the implementing agent)

1. **Offline-first media layer (closes S3, the real fix):**
   - On upload, store the picked `File`/bytes in Dexie (cover photos,
     attention photos, config logo) alongside the outbox change; render via
     `URL.createObjectURL` while offline.
   - Queue the multipart `POST /api/media` in the existing outbox flow; drain
     on reconnect; only then persist the returned `ruta`.
   - On sync, fetch and cache blobs for referenced `/media/...` routes so
     other devices' photos also render offline.
2. **Error surfacing (closes S1 symptom clarity):** catch network
   `TypeError` separately from server 4xx/5xx and show an actionable Spanish
   message (e.g. "Sin conexión al servidor; la foto se enviará cuando vuelvas
     a estar en línea") instead of the raw browser "Load failed".
3. Keep `ruta`/`rutaThumb` as the persisted contract (`specs/02_contracts.md`);
   never base64.
4. Tests: RED per rule — offline upload queued and rendered locally; online
   drain persists `ruta`; a plant created on another device renders its photo
   offline after one sync; network error shows the actionable message.

## Acceptance

- Airplane-mode PWA: pick a photo → it saves, renders, and syncs later.
- Online PWA: existing plants' photos all render; no "Load failed" anywhere.
- `npm test` green with the new cases; `npm run build` green.

## Log

- L1 (user, verbatim): "ya desplegue, hay ciertas mejoras que quiero hacer, ayudame a documentarlas para que otro agente lo implemente, quiero resolver el problema de por que las fotos no se cargan y no se guardan, marca \"Load failed\" y tambien quiero tener un resumen del estilo y diseño que se usa, para mejorar el look and feel en general, para que la usabilidad sea mas comoda"
- L2: investigation evidence above gathered by el Gentleman, 2026-12-15.

- L3 (2026-12-16): root cause confirmed. Production is stale (homelab at 84af7c7): nginx has the default 1 MB body limit (413 in `web` logs for iPhone uploads) and the API 10 MB; `364022f` was never deployed. Offline-first media layer implemented in `src/client/fotos.ts` + `syncClient.ts`. NOT yet deployed.
