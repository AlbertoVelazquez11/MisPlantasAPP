# Despliegue en el homelab (Martillito)

La app corre en 3 contenedores (`docker compose`):

- `api` — Fastify + SQLite + web push (puerto interno 3000).
- `cron` — evalúa el semáforo a diario y envía push (usa el mismo `src/server/cron-entry.ts`).
- `web` — nginx: sirve la PWA (`dist/`), proxya `/api` y sirve `/media` desde el volumen.

## Pasos

1. Generar claves VAPID (una sola vez):
   ```
   npx web-push generate-vapid-keys --json
   ```
2. Crear un archivo `.env` en la raíz del proyecto con las claves:
   ```
   VAPID_PUBLIC_KEY=<clave pública>
   VAPID_PRIVATE_KEY=<clave privada>
   VAPID_SUBJECT=mailto:owner@misplantas.local
   VITE_VAPID_PUBLIC_KEY=<clave pública>
   ```
   > `VITE_VAPID_PUBLIC_KEY` debe ser **la misma clave pública** que `VAPID_PUBLIC_KEY`; se inyecta en el build del cliente para que `pushManager.subscribe` funcione.
3. Levantar:
   ```
   docker compose up -d --build
   ```
4. Verificar salud:
   ```
   curl http://127.0.0.1:8080/api/health
   ```
5. Exponer vía **Tailscale Serve** (HTTPS) apuntando al puerto `8080` del host:
   ```
   tailscale serve --bg 8080
   ```
   - La PWA debe servirse por HTTPS (Tailscale Serve lo provee); si no, el service worker y el web push no funcionan.
   - En iOS, instalarla desde Safari: Compartir → "Añadir a pantalla de inicio", para habilitar las notificaciones web push.

## Datos y respaldos

- Volumen `data`: SQLite (`data/misplantas.db`) + fotos (`data/media`).
- Backup:
  ```
  docker compose exec api sqlite3 /data/misplantas.db ".backup /data/misplantas.backup.db"
  ```
  y copiar la carpeta `data/media` (rsync/rclone) a otro destino.

## Observabilidad

- API y cron loguean JSON estructurado. Ver con `docker compose logs -f api cron`.
