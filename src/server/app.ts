import fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import multipart from '@fastify/multipart';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDb } from './db';
import { registerObservability } from './observability';
import { registerRoutes } from './routes';

export interface AppOptions {
  dbPath?: string;
  mediaDir?: string;
  logger?: boolean;
}

export async function buildApp(opts: AppOptions = {}): Promise<FastifyInstance> {
  const app = fastify({ logger: opts.logger ?? false });
  const db = createDb(opts.dbPath ?? ':memory:');
  const mediaDir = opts.mediaDir ?? mkdtempSync(join(tmpdir(), 'misplantas-media-'));
  mkdirSync(mediaDir, { recursive: true });

  await app.register(multipart, { limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

  registerObservability(app);
  registerRoutes(app, db, mediaDir);

  app.addHook('onClose', async () => {
    db.close();
  });

  return app;
}
