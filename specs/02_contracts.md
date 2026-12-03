# 02 — Contratos

Modelos de datos, esquemas de entrada/salida y endpoints. Todo el intercambio es JSON salvo las imágenes (multipart / archivos).

## Catálogo de tipos de atención (MVP)

`riego` · `cambio_tierra` · `fertilizante` · `poda`

## Modelo de datos (SQLite)

Convenciones: `id` es UUID string; timestamps ISO-8601 (`2026-12-02T14:30:00.000Z`); borrado lógico con `deletedAt` (tombstone) para soportar sync.

### `planta`

| Campo | Tipo | Notas |
|---|---|---|
| id | TEXT | PK |
| nombre | TEXT | obligatorio |
| especie | TEXT | opcional |
| descripcion | TEXT | opcional |
| fotoPortada | TEXT | ruta relativa `/media/…`, opcional |
| creadoEn | TEXT ISO | |
| actualizadoEn | TEXT ISO | last-write-wins |
| deletedAt | TEXT ISO \| NULL | tombstone |

### `planCuidado` (uno por planta × tipo de atención)

| Campo | Tipo | Notas |
|---|---|---|
| id | TEXT | PK |
| plantaId | TEXT | FK → planta |
| tipoAtencion | TEXT | enum |
| frecuenciaDias | INTEGER | >= 1 |
| diasAntelacionAviso | INTEGER | default 3, >= 0 |
| actualizadoEn | TEXT ISO | |
| deletedAt | TEXT ISO \| NULL | |

### `atencion` (histórico)

| Campo | Tipo | Notas |
|---|---|---|
| id | TEXT | PK |
| plantaId | TEXT | FK → planta |
| tipoAtencion | TEXT | enum |
| fecha | TEXT ISO | fecha de la atención |
| foto | TEXT | ruta `/media/…`, opcional |
| notas | TEXT | opcional |
| creadoEn | TEXT ISO | |
| actualizadoEn | TEXT ISO | |
| deletedAt | TEXT ISO \| NULL | |

### `suscripcionPush`

| Campo | Tipo | Notas |
|---|---|---|
| id | TEXT | PK |
| endpoint | TEXT | endpoint web push |
| keys | TEXT (JSON) | `p256dh` + `auth` |
| dispositivo | TEXT | nombre/etiqueta |
| creadoEn | TEXT ISO | |

### `config` (ajustes de la app, sincronizados entre dispositivos)

| Campo | Tipo | Notas |
|---|---|---|
| id | TEXT | PK (fijo `app`) |
| nombre | TEXT | nombre visible de la app (solo UI, no toca el manifest) |
| logo | TEXT | ruta `/media/…` o `NULL` (emoji por defecto 🪴) |
| actualizadoEn | TEXT ISO | |
| deletedAt | TEXT ISO \| NULL | |

### `syncCursor`

| Campo | Tipo | Notas |
|---|---|---|
| dispositivoId | TEXT | PK |
| lastSync | TEXT ISO | |

## Regla de semáforo (determinista)

Para cada `planCuidado`:

```
fechaVencimiento = ultimaAtencion(tipo, planta) + frecuenciaDias
  donde ultimaAtencion = fecha de la última atencion de ese tipo para esa planta,
  o creadoEn de la planta si aún no hay ninguna.

estado(cuidado) = rojo      si hoy >= fechaVencimiento
                 = amarillo si fechaVencimiento - diasAntelacionAviso <= hoy < fechaVencimiento
                 = verde    en otro caso

estado(planta)  = rojo      si algún cuidado está rojo
                 = amarillo si algún cuidado está amarillo (y ninguno rojo)
                 = verde    en otro caso
```

## Regla de imágenes

- **Nunca** base64 ni BLOB en la BD.
- Se almacenan en el volumen `/data/media` con ruta `plantas/{plantaId}/{uuid}.jpg` y miniatura `plantas/{plantaId}/{uuid}_thumb.jpg`.
- La BD guarda solo la ruta relativa (ej. `/media/plantas/abc/uuid.jpg`).
- `POST /api/media` (multipart) devuelve las rutas; el cliente las persiste y, al sincronizar, el otro dispositivo descarga por `GET /media/…`.

## Endpoints REST

Base: `/api`

| Método | Ruta | Descripción |
|---|---|---|
| GET | /health | estado + versión |
| GET | /plantas | lista |
| POST | /plantas | crear |
| GET | /plantas/:id | detalle |
| PUT | /plantas/:id | editar |
| DELETE | /plantas/:id | soft delete |
| GET | /plantas/:id/atenciones | histórico (orden cronológico) |
| POST | /atenciones | registrar atención (con foto) |
| PUT | /atenciones/:id | editar |
| DELETE | /atenciones/:id | soft delete |
| GET | /plantas/:id/cuidados | planes de cuidado |
| PUT | /plantas/:id/cuidados | reemplazar planes (frecuencias/antelación) |
| POST | /media | subir imagen |
| POST | /sync | push/pull de cambios |
| POST | /push/subscribe | registrar suscripción |
| DELETE | /push/subscribe | quitar suscripción |

## Esquemas (JSON Schema / Fastify)

### PlantaInput

```json
{
  "type": "object",
  "required": ["nombre"],
  "properties": {
    "nombre": { "type": "string", "minLength": 1, "maxLength": 100 },
    "especie": { "type": "string", "maxLength": 100 },
    "descripcion": { "type": "string", "maxLength": 2000 },
    "fotoPortada": { "type": "string" }
  }
}
```

### PlanCuidadoInput

```json
{
  "type": "object",
  "required": ["tipoAtencion", "frecuenciaDias"],
  "properties": {
    "tipoAtencion": { "enum": ["riego", "cambio_tierra", "fertilizante", "poda"] },
    "frecuenciaDias": { "type": "integer", "minimum": 1 },
    "diasAntelacionAviso": { "type": "integer", "minimum": 0, "default": 3 }
  }
}
```

### AtencionInput

```json
{
  "type": "object",
  "required": ["plantaId", "tipoAtencion", "fecha"],
  "properties": {
    "plantaId": { "type": "string", "format": "uuid" },
    "tipoAtencion": { "enum": ["riego", "cambio_tierra", "fertilizante", "poda"] },
    "fecha": { "type": "string", "format": "date-time" },
    "foto": { "type": "string" },
    "notas": { "type": "string", "maxLength": 2000 }
  }
}
```

### SyncRequest

```json
{
  "type": "object",
  "required": ["dispositivoId", "lastSync", "changes"],
  "properties": {
    "dispositivoId": { "type": "string" },
    "lastSync": { "type": ["string", "null"] },
    "changes": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "entidad", "op", "actualizadoEn"],
        "properties": {
          "id": { "type": "string" },
          "entidad": { "enum": ["planta", "planCuidado", "atencion", "config"] },
          "op": { "enum": ["put", "delete"] },
          "payload": { "type": "object" },
          "actualizadoEn": { "type": "string", "format": "date-time" }
        }
      }
    }
  }
}
```

### SyncResponse

```json
{
  "type": "object",
  "required": ["serverTime", "changes"],
  "properties": {
    "serverTime": { "type": "string", "format": "date-time" },
    "changes": { "type": "array", "items": { "$ref": "#/Change" } },
    "imagenes": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["ruta", "rutaThumb"],
        "properties": {
          "ruta": { "type": "string" },
          "rutaThumb": { "type": "string" },
          "sizeBytes": { "type": "integer" },
          "sha256": { "type": "string" }
        }
      }
    }
  }
}
```

### MediaResponse

```json
{
  "type": "object",
  "required": ["ruta", "rutaThumb"],
  "properties": {
    "ruta": { "type": "string" },
    "rutaThumb": { "type": "string" },
    "sizeBytes": { "type": "integer" },
    "sha256": { "type": "string" }
  }
}
```

## Envoltura de error

Toda respuesta de error usa la misma forma:

```json
{
  "error": {
    "code": "string",
    "message": "string",
    "requestId": "string"
  }
}
```

Códigos: `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `MEDIA_TOO_LARGE`, `MEDIA_UNSUPPORTED`, `SYNC_ERROR`, `INTERNAL`.
