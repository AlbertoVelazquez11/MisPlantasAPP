# 04 — Observabilidad (ODD)

Telemetría, métricas de éxito y manejo de errores desde el diseño.

## Principios

- Todo log es **JSON estructurado** y lleva `requestId` (trazabilidad de extremo a extremo).
- Toda operación crítica (sync, subida/bajada de imagen, push) registra **latencia** y, cuando aplica, **costo** (bytes, cantidad de cambios).
- Ninguna llamada crítica se crea sin manejo explícito de fallos.

## Eventos clave a registrar

| Evento | Campos |
|---|---|
| `api.request` | method, route, status, durationMs, requestId |
| `sync.started` | dispositivoId, changesPushed, lastSync |
| `sync.completed` | dispositivoId, changesPushed, changesPulled, imagenesDescargadas, durationMs |
| `sync.failed` | dispositivoId, errorCode, message, retryable, durationMs |
| `media.uploaded` | plantaId, sizeBytes, mime, thumbGenerated, durationMs |
| `media.downloaded` | ruta, sizeBytes, durationMs |
| `media.rejected` | reason (tamaño/tipo), sizeBytes, mime |
| `semaforo.evaluated` | plantasEvaluadas, plantasAmarillas, plantasRojas, durationMs |
| `push.sent` | suscripciones, enviadosOk, fallidos |
| `push.failed` | endpointHash, errorCode, message |
| `error` | code, message, stack, requestId, context |

## Métricas de éxito

- Latencia p50/p95 por endpoint (`/plantas`, `/sync`, `/media`).
- Duración y volumen de cada ciclo de sync.
- Tasa de éxito de envío de push.
- Tasa de error por endpoint y por tipo (`MEDIA_TOO_LARGE`, `VALIDATION_ERROR`, …).
- Conteo diario de plantas en amarillo/rojo (para validar el cron).

## Manejo de errores

- **API**: toda respuesta de error usa la envoltura `{ error: { code, message, requestId } }`.
- **Sync**: reintentos con backoff exponencial para fallos retryable (`SYNC_ERROR`, red caída); sin reintento para fallos de validación.
- **Media**: límite de tamaño (configurable) y lista blanca de MIME (JPEG/PNG/WebP); rechazo explícito con `MEDIA_TOO_LARGE` / `MEDIA_UNSUPPORTED`.
- **Push**: ante fallo de un endpoint, se registra y se continúa con los demás (no bloquea el cron).
- **Trazabilidad**: `requestId` se genera en el cliente o en el borde (nginx/API) y viaja en todas las capas.

## Captura de fallos en producción → nuevos casos

1. Un fallo se registra con `error` + `context` + `requestId`.
2. Si es **determinista**, se convierte en un nuevo escenario Gherkin en `03_acceptance_criteria.md` y una prueba en `/tests` (RED → GREEN).
3. Si es **de IA** (futuro), el fallo se incorpora al `golden_dataset.json` de `/evals` como caso nuevo (borde o adversario).
4. El ticket/ítem referencia el `requestId` del incidente para trazabilidad.

## Notas de implementación

- `requestId` (UUID) se acepta vía header `x-request-id` o se genera en la API.
- En el cliente PWA, los logs locales se envían al server en el próximo sync (con reintento); no se pierden al reiniciar la app.
