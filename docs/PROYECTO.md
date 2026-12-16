# PROYECTO — PWA MisPlantas

<!-- registro-agenda v1: encabezados fijos, no alterarlos -->

- estatus: activo
- actualizado: 2026-12-15

## Resumen
PWA offline-first (Vue 3) para el cuidado de plantas de casa: registro de plantas con foto portada, calendarización de cuidados (riego, tierra, fertilizante, poda), semáforo de estado e histórico de atenciones con slider cronológico de fotos. Es de uso personal y sincroniza entre dispositivos mediante un servidor propio en el homelab (Martillito).

## Implementado
- Frontend PWA Vue 3 offline-first con almacenamiento local IndexedDB (Dexie) y sincronización con outbox
- Backend Fastify + SQLite con endpoint de sincronización (last-write-wins) y entidad `config` (nombre y logo de la app)
- Notificaciones web push con claves VAPID (clave pública obtenida en runtime) y suscripción desde la app
- Contenedor cron que evalúa a diario el semáforo de cuidados y envía recordatorios push
- Fotos: aceptación HEIC/HEIF y límite de subida elevado a 25MB (nginx multipart)
- Rediseño UI con identidad verde: home con logo y CTA, lista con FAB "Agregar nueva", navegación home/plantas/config
- Detalle de planta con acordeón de cuidados plegable y auto-guardado
- Suite de pruebas: 116 tests en 25 archivos pasando; cobertura 86.6% de statements
- Despliegue Docker Compose de 3 contenedores (api, cron, web nginx) con proxy /api y volumen de datos, expuesto vía Tailscale Serve
- Respaldos documentados de SQLite y carpeta de media

## Pendiente
- Confirmar el despliegue en producción en el homelab (DEPLOY.md documenta los pasos; en curso de verificación con la última versión) — en curso
- Diagnóstico de fotos por IA (reservado en /evals para el futuro según specs/03_acceptance_criteria.md)

## Historial de decisiones
- 2026-12-15: documento de arquitectura (specs/01_architecture.md) aprobado; diagrama corregido para mostrar el cron como contenedor separado.
- 2026-12-15: REPORT.md integrado al repositorio (commit 4bc755a).
