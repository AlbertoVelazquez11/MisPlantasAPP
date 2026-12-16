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
- Diagnóstico de fotos por IA (reservado en /evals para el futuro según specs/03_acceptance_criteria.md)
- Corregir carga/guardado de fotos con error "Load failed" y media offline-first — especificado en odd/tasks/fotos-media-offline.md
- Mejorar look and feel general y comodidad de uso — resumen y dirección en docs/DESIGN.md

## Historial de decisiones
- 2026-12-16: causa de "Load failed": producción sigue en 84af7c7 (nginx limita a 1 MB), pese al registro anterior de despliegue. Fotos offline-first y rediseño de uso implementados en local; pendientes de desplegar.
- 2026-12-15: despliegue de la última versión (9b4797d) confirmado en producción por el dueño.
- 2026-12-15: comando de respaldo de DEPLOY.md corregido (la imagen api no incluye sqlite3; se usa better-sqlite3).
- 2026-12-15: bug de fotos "Load failed" investigado y documentado (odd/tasks/fotos-media-offline.md); resumen de diseño creado (docs/DESIGN.md).
- 2026-12-15: documento de arquitectura (specs/01_architecture.md) aprobado; diagrama corregido para mostrar el cron como contenedor separado.
- 2026-12-15: REPORT.md integrado al repositorio (commit 4bc755a).
