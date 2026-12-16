# 01 — Arquitectura

> App: **PWA MisPlantas** — administración y cuidados de plantas de casa.
> Fase 1 (SDD). Documento de arquitectura — **aprobado** (2026-12-15).

## Resumen

PWA **offline-first** para registrar plantas (foto portada + datos descriptivos), calendarizar cuidados (riego, cambio de tierra, fertilizante, poda), registrar cada atención con foto en un histórico, comparar la evolución con un slider cronológico de imágenes, y sincronizar todo entre dispositivos a través de un servidor propio en el homelab.

- **Sin login**: uso personal, un solo dueño, varios dispositivos.
- **Semáforo** por planta: verde (al día), amarillo (próximo, default 3 días antes), rojo (el día o vencido).
- **Recordatorio push** con el color del semáforo en la notificación.

## Decisiones de stack

| Capa | Tecnología | Por qué |
|---|---|---|
| Frontend | Vue 3 + Vite + TypeScript | Reactividad para el semáforo/estado, componentes para slider de fotos, tipado alineado a contratos. |
| Estado local | Pinia + Dexie (IndexedDB) | Estado reactivo + capa tipada sobre IndexedDB. |
| PWA | vite-plugin-pwa | Service worker, manifest y web push. |
| Backend | Node 20 + Fastify + TypeScript | Mismo lenguaje que el front; validación por JSON Schema (contratos). |
| Base de datos | SQLite (`better-sqlite3`, WAL) | Monousuario + homelab: un archivo, backup trivial, sin contenedor extra. |
| Imágenes | Filesystem + `sharp` (thumbnails) | Repositorio de archivos en disco; la BD solo guarda la ruta. **Nunca base64.** |
| Push | `web-push` (VAPID) + cron diario | El contenedor `cron` calcula el semáforo y notifica. |
| Hosting | Docker Compose en homelab (Debian 12) + Tailscale Serve | Acceso privado con HTTPS, sin port-forwarding. |

## Componentes

```mermaid
flowchart LR
  subgraph Dispositivo["Dispositivo (PWA offline-first)"]
    UI["Vue 3 — vistas + slider cronológico"]
    Pinia["Pinia — estado"]
    Dexie["Dexie/IndexedDB — datos + blobs + outbox"]
    SW["Service Worker — cache + push"]
  end
  subgraph Homelab["Homelab (Docker + Tailscale)"]
    NGINX["nginx — estáticos PWA + /media + proxy /api"]
    API["Fastify API — REST + sync + push"]
    CRON["cron — semáforo diario + push"]
    SQLITE["SQLite (WAL)"]
    MEDIA["Volumen /data/media — imágenes + thumbs"]
  end
  UI --> Pinia --> Dexie
  Dexie --> SW
  Dexie -- "sync (REST)" --> NGINX --> API
  API --> SQLITE
  API --> MEDIA
  CRON --> SQLITE
  CRON -- "web push" --> SW
```

## Flujo de datos

1. **Offline**: toda lectura/escritura va a IndexedDB; cada escritura genera una entrada en el outbox.
2. **Sync**: al detectar la API alcanzable (Tailscale), el cliente hace `POST /api/sync` con sus cambios pendientes y recibe los cambios del server desde su último `lastSync`. Conflicto: *last-write-wins* por `actualizadoEn`.
3. **Imágenes**: suben/bajan como archivos (`POST /api/media`, `GET /media/…`). La BD persiste solo la ruta relativa. Se genera miniatura para previsualización rápida del slider.
4. **Push**: un cron diario en el server evalúa el semáforo de cada planta y envía web push a los dispositivos suscritos, con el color resultante.

## Consideraciones

- **Sin auth**: un solo tenant; el acceso queda protegido por la red privada Tailscale.
- **iOS**: web push requiere la PWA instalada en la pantalla de inicio (Home Screen).
- **No-LLM (MVP)**: sin componente probabilístico; la comparativa de evolución es un slider visual cronológico. EDD queda reservado para un futuro diagnóstico por IA de fotos.
