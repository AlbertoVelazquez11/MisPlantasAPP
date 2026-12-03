import Database from 'better-sqlite3';
import type { Change, Entidad } from '../domain/sync';

export type DB = Database.Database;

export function createDb(dbPath: string): DB {
  const db = new Database(dbPath);
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('busy_timeout = 5000');

  db.exec(`
    CREATE TABLE IF NOT EXISTS planta (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      especie TEXT,
      descripcion TEXT,
      fotoPortada TEXT,
      creadoEn TEXT NOT NULL,
      actualizadoEn TEXT NOT NULL,
      deletedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS atencion (
      id TEXT PRIMARY KEY,
      plantaId TEXT NOT NULL,
      tipoAtencion TEXT NOT NULL,
      fecha TEXT NOT NULL,
      foto TEXT,
      notas TEXT,
      creadoEn TEXT NOT NULL,
      actualizadoEn TEXT NOT NULL,
      deletedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS planCuidado (
      id TEXT PRIMARY KEY,
      plantaId TEXT NOT NULL,
      tipoAtencion TEXT NOT NULL,
      frecuenciaDias INTEGER NOT NULL,
      diasAntelacionAviso INTEGER NOT NULL DEFAULT 3,
      actualizadoEn TEXT NOT NULL,
      deletedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS suscripcionPush (
      id TEXT PRIMARY KEY,
      endpoint TEXT NOT NULL,
      keys TEXT NOT NULL,
      dispositivo TEXT,
      creadoEn TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS config (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      logo TEXT,
      actualizadoEn TEXT NOT NULL,
      deletedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS cambios (
      entidad TEXT NOT NULL,
      id TEXT NOT NULL,
      op TEXT NOT NULL,
      payload TEXT,
      actualizadoEn TEXT NOT NULL,
      version INTEGER NOT NULL,
      PRIMARY KEY (entidad, id)
    );
    CREATE TABLE IF NOT EXISTS meta (
      k TEXT PRIMARY KEY,
      v TEXT NOT NULL
    );
  `);

  return db;
}

function nextVersion(db: DB): number {
  const row = db.prepare(`SELECT v FROM meta WHERE k = 'seq'`).get() as { v: string } | undefined;
  const next = (row ? Number(row.v) : 0) + 1;
  db.prepare(`INSERT INTO meta (k, v) VALUES ('seq', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`).run(String(next));
  return next;
}

function aplicarAEntidad(db: DB, c: Change): void {
  if (c.entidad === 'planta') {
    if (c.op === 'delete') {
      db.prepare(`UPDATE planta SET deletedAt = ?, actualizadoEn = ? WHERE id = ?`).run(c.actualizadoEn, c.actualizadoEn, c.id);
      return;
    }
    const p = (c.payload ?? {}) as Record<string, unknown>;
    db.prepare(`
      INSERT INTO planta (id, nombre, especie, descripcion, fotoPortada, creadoEn, actualizadoEn, deletedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
      ON CONFLICT(id) DO UPDATE SET
        nombre = excluded.nombre,
        especie = excluded.especie,
        descripcion = excluded.descripcion,
        fotoPortada = excluded.fotoPortada,
        actualizadoEn = excluded.actualizadoEn,
        deletedAt = NULL
    `).run(
      c.id,
      p.nombre,
      p.especie ?? null,
      p.descripcion ?? null,
      p.fotoPortada ?? null,
      p.creadoEn ?? c.actualizadoEn,
      c.actualizadoEn,
    );
    return;
  }

  if (c.entidad === 'atencion') {
    if (c.op === 'delete') {
      db.prepare(`UPDATE atencion SET deletedAt = ?, actualizadoEn = ? WHERE id = ?`).run(c.actualizadoEn, c.actualizadoEn, c.id);
      return;
    }
    const p = (c.payload ?? {}) as Record<string, unknown>;
    db.prepare(`
      INSERT INTO atencion (id, plantaId, tipoAtencion, fecha, foto, notas, creadoEn, actualizadoEn, deletedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
      ON CONFLICT(id) DO UPDATE SET
        plantaId = excluded.plantaId,
        tipoAtencion = excluded.tipoAtencion,
        fecha = excluded.fecha,
        foto = excluded.foto,
        notas = excluded.notas,
        actualizadoEn = excluded.actualizadoEn,
        deletedAt = NULL
    `).run(
      c.id,
      p.plantaId,
      p.tipoAtencion,
      p.fecha,
      p.foto ?? null,
      p.notas ?? null,
      p.creadoEn ?? c.actualizadoEn,
      c.actualizadoEn,
    );
    return;
  }

  if (c.entidad === 'planCuidado') {
    if (c.op === 'delete') {
      db.prepare(`UPDATE planCuidado SET deletedAt = ?, actualizadoEn = ? WHERE id = ?`).run(c.actualizadoEn, c.actualizadoEn, c.id);
      return;
    }
    const p = (c.payload ?? {}) as Record<string, unknown>;
    db.prepare(`
      INSERT INTO planCuidado (id, plantaId, tipoAtencion, frecuenciaDias, diasAntelacionAviso, actualizadoEn, deletedAt)
      VALUES (?, ?, ?, ?, ?, ?, NULL)
      ON CONFLICT(id) DO UPDATE SET
        plantaId = excluded.plantaId,
        tipoAtencion = excluded.tipoAtencion,
        frecuenciaDias = excluded.frecuenciaDias,
        diasAntelacionAviso = excluded.diasAntelacionAviso,
        actualizadoEn = excluded.actualizadoEn,
        deletedAt = NULL
    `).run(
      c.id,
      p.plantaId,
      p.tipoAtencion,
      p.frecuenciaDias,
      p.diasAntelacionAviso ?? 3,
      c.actualizadoEn,
    );
    return;
  }

  if (c.entidad === 'config') {
    if (c.op === 'delete') {
      db.prepare(`UPDATE config SET deletedAt = ?, actualizadoEn = ? WHERE id = ?`).run(c.actualizadoEn, c.actualizadoEn, c.id);
      return;
    }
    const p = (c.payload ?? {}) as Record<string, unknown>;
    db.prepare(`
      INSERT INTO config (id, nombre, logo, actualizadoEn, deletedAt)
      VALUES (?, ?, ?, ?, NULL)
      ON CONFLICT(id) DO UPDATE SET
        nombre = excluded.nombre,
        logo = excluded.logo,
        actualizadoEn = excluded.actualizadoEn,
        deletedAt = NULL
    `).run(
      c.id,
      p.nombre ?? 'MisPlantas',
      p.logo ?? null,
      c.actualizadoEn,
    );
  }
}

export function registrarCambio(db: DB, c: Change): void {
  const existing = db.prepare(`SELECT actualizadoEn FROM cambios WHERE entidad = ? AND id = ?`).get(c.entidad, c.id) as { actualizadoEn: string } | undefined;
  if (existing && existing.actualizadoEn > c.actualizadoEn) return;

  const version = nextVersion(db);
  db.prepare(`
    INSERT INTO cambios (entidad, id, op, payload, actualizadoEn, version)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(entidad, id) DO UPDATE SET
      op = excluded.op,
      payload = excluded.payload,
      actualizadoEn = excluded.actualizadoEn,
      version = excluded.version
  `).run(c.entidad, c.id, c.op, JSON.stringify(c.payload ?? null), c.actualizadoEn, version);

  aplicarAEntidad(db, c);
}

export function listarCambios(db: DB): Change[] {
  const rows = db.prepare(`SELECT entidad, id, op, payload, actualizadoEn FROM cambios ORDER BY version ASC`).all() as Array<{
    entidad: Entidad;
    id: string;
    op: 'put' | 'delete';
    payload: string | null;
    actualizadoEn: string;
  }>;

  return rows.map((r) => ({
    entidad: r.entidad,
    id: r.id,
    op: r.op,
    payload: r.payload ? (JSON.parse(r.payload) as Record<string, unknown>) : undefined,
    actualizadoEn: r.actualizadoEn,
  }));
}
