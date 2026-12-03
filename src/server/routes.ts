import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { registrarCambio, listarCambios, type DB } from './db';

const TIPOS = ['riego', 'cambio_tierra', 'fertilizante', 'poda'];

export function registerRoutes(app: FastifyInstance, db: DB, mediaDir: string): void {
  const rid = (req: any): string | undefined => (req as any).requestId;

  app.get('/api/health', async () => ({ status: 'ok', version: '0.1.0' }));

  // ---- plantas ----
  const plantaBody = {
    type: 'object',
    required: ['nombre'],
    additionalProperties: false,
    properties: {
      nombre: { type: 'string', minLength: 1, maxLength: 100 },
      especie: { type: 'string', maxLength: 100 },
      descripcion: { type: 'string', maxLength: 2000 },
      fotoPortada: { type: 'string' },
    },
  };

  app.post('/api/plantas', { schema: { body: plantaBody } }, async (req, reply) => {
    const b = req.body as any;
    const now = new Date().toISOString();
    const planta = {
      id: randomUUID(),
      nombre: b.nombre,
      especie: b.especie ?? null,
      descripcion: b.descripcion ?? null,
      fotoPortada: b.fotoPortada ?? null,
      creadoEn: now,
      actualizadoEn: now,
    };
    registrarCambio(db, { entidad: 'planta', id: planta.id, op: 'put', payload: planta, actualizadoEn: now });
    return reply.code(201).send(planta);
  });

  app.get('/api/plantas', async () => {
    return db.prepare(`SELECT id, nombre, especie, descripcion, fotoPortada, creadoEn, actualizadoEn FROM planta WHERE deletedAt IS NULL ORDER BY creadoEn ASC`).all();
  });

  app.get('/api/plantas/:id', async (req, reply) => {
    const { id } = req.params as any;
    const p = db.prepare(`SELECT id, nombre, especie, descripcion, fotoPortada, creadoEn, actualizadoEn FROM planta WHERE id = ? AND deletedAt IS NULL`).get(id);
    if (!p) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: `Planta no encontrada: ${id}`, requestId: rid(req) } });
    return p;
  });

  app.put('/api/plantas/:id', { schema: { body: plantaBody } }, async (req, reply) => {
    const { id } = req.params as any;
    const existing = db.prepare(`SELECT * FROM planta WHERE id = ? AND deletedAt IS NULL`).get(id) as any;
    if (!existing) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: `Planta no encontrada: ${id}`, requestId: rid(req) } });

    const b = req.body as any;
    const now = new Date().toISOString();
    const planta = {
      id,
      nombre: b.nombre,
      especie: b.especie ?? null,
      descripcion: b.descripcion ?? null,
      fotoPortada: b.fotoPortada ?? null,
      creadoEn: existing.creadoEn,
      actualizadoEn: now,
    };
    registrarCambio(db, { entidad: 'planta', id, op: 'put', payload: planta, actualizadoEn: now });
    return planta;
  });

  app.delete('/api/plantas/:id', async (req, reply) => {
    const { id } = req.params as any;
    const existing = db.prepare(`SELECT id FROM planta WHERE id = ? AND deletedAt IS NULL`).get(id);
    if (!existing) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: `Planta no encontrada: ${id}`, requestId: rid(req) } });

    const now = new Date().toISOString();
    registrarCambio(db, { entidad: 'planta', id, op: 'delete', actualizadoEn: now });
    return reply.code(204).send();
  });

  // ---- atenciones ----
  const atencionBody = {
    type: 'object',
    required: ['plantaId', 'tipoAtencion', 'fecha'],
    additionalProperties: false,
    properties: {
      plantaId: { type: 'string' },
      tipoAtencion: { type: 'string', enum: TIPOS },
      fecha: { type: 'string' },
      foto: { type: 'string' },
      notas: { type: 'string', maxLength: 2000 },
    },
  };

  app.post('/api/atenciones', { schema: { body: atencionBody } }, async (req, reply) => {
    const b = req.body as any;
    const now = new Date().toISOString();
    const at = {
      id: randomUUID(),
      plantaId: b.plantaId,
      tipoAtencion: b.tipoAtencion,
      fecha: b.fecha,
      foto: b.foto ?? null,
      notas: b.notas ?? null,
      creadoEn: now,
      actualizadoEn: now,
    };
    registrarCambio(db, { entidad: 'atencion', id: at.id, op: 'put', payload: at, actualizadoEn: now });
    return reply.code(201).send(at);
  });

  app.get('/api/plantas/:id/atenciones', async (req) => {
    const { id } = req.params as any;
    return db.prepare(`SELECT id, plantaId, tipoAtencion, fecha, foto, notas, creadoEn, actualizadoEn FROM atencion WHERE plantaId = ? AND deletedAt IS NULL ORDER BY fecha ASC`).all(id);
  });

  app.delete('/api/atenciones/:id', async (req, reply) => {
    const { id } = req.params as any;
    const existing = db.prepare(`SELECT id FROM atencion WHERE id = ? AND deletedAt IS NULL`).get(id);
    if (!existing) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: `Atención no encontrada: ${id}`, requestId: rid(req) } });

    const now = new Date().toISOString();
    registrarCambio(db, { entidad: 'atencion', id, op: 'delete', actualizadoEn: now });
    return reply.code(204).send();
  });

  // ---- cuidados ----
  const planSchema = {
    type: 'object',
    required: ['tipoAtencion', 'frecuenciaDias'],
    additionalProperties: false,
    properties: {
      tipoAtencion: { type: 'string', enum: TIPOS },
      frecuenciaDias: { type: 'integer', minimum: 1 },
      diasAntelacionAviso: { type: 'integer', minimum: 0 },
    },
  };
  const cuidadosBody = {
    type: 'object',
    required: ['cuidados'],
    additionalProperties: false,
    properties: { cuidados: { type: 'array', items: planSchema } },
  };

  app.get('/api/plantas/:id/cuidados', async (req) => {
    const { id } = req.params as any;
    return db.prepare(`SELECT id, plantaId, tipoAtencion, frecuenciaDias, diasAntelacionAviso, actualizadoEn FROM planCuidado WHERE plantaId = ? AND deletedAt IS NULL ORDER BY tipoAtencion ASC`).all(id);
  });

  app.put('/api/plantas/:id/cuidados', { schema: { body: cuidadosBody } }, async (req) => {
    const { id } = req.params as any;
    const b = req.body as any;
    const now = new Date().toISOString();

    const existing = db.prepare(`SELECT id FROM planCuidado WHERE plantaId = ? AND deletedAt IS NULL`).all(id) as Array<{ id: string }>;
    for (const e of existing) {
      registrarCambio(db, { entidad: 'planCuidado', id: e.id, op: 'delete', actualizadoEn: now });
    }

    const nuevos: any[] = [];
    for (const c of b.cuidados) {
      const planId = randomUUID();
      const plan = {
        id: planId,
        plantaId: id,
        tipoAtencion: c.tipoAtencion,
        frecuenciaDias: c.frecuenciaDias,
        diasAntelacionAviso: c.diasAntelacionAviso ?? 3,
        actualizadoEn: now,
      };
      registrarCambio(db, { entidad: 'planCuidado', id: planId, op: 'put', payload: plan, actualizadoEn: now });
      nuevos.push(plan);
    }
    return nuevos;
  });

  // ---- sync ----
  const changeSchema = {
    type: 'object',
    required: ['id', 'entidad', 'op', 'actualizadoEn'],
    additionalProperties: false,
    properties: {
      id: { type: 'string' },
      entidad: { type: 'string', enum: ['planta', 'planCuidado', 'atencion', 'config'] },
      op: { type: 'string', enum: ['put', 'delete'] },
      payload: { type: 'object' },
      actualizadoEn: { type: 'string' },
    },
  };
  const syncBody = {
    type: 'object',
    required: ['dispositivoId', 'lastSync', 'changes'],
    additionalProperties: false,
    properties: {
      dispositivoId: { type: 'string' },
      lastSync: { type: ['string', 'null'] },
      changes: { type: 'array', items: changeSchema },
    },
  };

  app.post('/api/sync', { schema: { body: syncBody } }, async (req) => {
    const b = req.body as any;
    for (const c of b.changes) {
      registrarCambio(db, c);
    }
    return { serverTime: new Date().toISOString(), changes: listarCambios(db), imagenes: [] };
  });

  // ---- media ----
  const ALLOWED: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/heic': 'heic',
    'image/heif': 'heif',
  };

  app.post('/api/media', async (req, reply) => {
    const file = await (req as any).file();
    if (!file) return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Se requiere un archivo', requestId: rid(req) } });

    const ext = ALLOWED[file.mimetype];
    if (!ext) return reply.code(400).send({ error: { code: 'MEDIA_UNSUPPORTED', message: `Tipo no permitido: ${file.mimetype}`, requestId: rid(req) } });

    const buf = await file.toBuffer();
    const id = randomUUID();
    const nombre = `${id}.${ext}`;
    const thumb = `${id}_thumb.jpg`;

    await writeFile(join(mediaDir, nombre), buf);
    try {
      await sharp(buf).resize({ width: 400 }).jpeg().toFile(join(mediaDir, thumb));
    } catch {
      // sharp may not be able to decode HEIC/HEIF; keep the original bytes as
      // the thumbnail so the client still has something to render.
      await writeFile(join(mediaDir, thumb), buf);
    }

    return reply.code(201).send({ ruta: `/media/${nombre}`, rutaThumb: `/media/${thumb}`, sizeBytes: buf.length });
  });

  // ---- push ----
  const pushBody = {
    type: 'object',
    required: ['endpoint'],
    additionalProperties: false,
    properties: {
      endpoint: { type: 'string' },
      keys: { type: 'object' },
      dispositivo: { type: 'string' },
    },
  };

  app.get('/api/push/vapid-public-key', async () => ({ publicKey: process.env.VAPID_PUBLIC_KEY ?? '' }));

  app.post('/api/push/subscribe', { schema: { body: pushBody } }, async (req, reply) => {
    const b = req.body as any;
    const now = new Date().toISOString();
    const sub = {
      id: randomUUID(),
      endpoint: b.endpoint,
      keys: b.keys ?? {},
      dispositivo: b.dispositivo ?? null,
      creadoEn: now,
    };
    db.prepare(`INSERT INTO suscripcionPush (id, endpoint, keys, dispositivo, creadoEn) VALUES (?, ?, ?, ?, ?)`).run(sub.id, sub.endpoint, JSON.stringify(sub.keys), sub.dispositivo, now);
    return reply.code(201).send(sub);
  });

  app.delete('/api/push/subscribe/:id', async (req, reply) => {
    const { id } = req.params as any;
    const r = db.prepare(`DELETE FROM suscripcionPush WHERE id = ?`).run(id);
    if (r.changes === 0) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: `Suscripción no encontrada: ${id}`, requestId: rid(req) } });
    return reply.code(204).send();
  });
}
