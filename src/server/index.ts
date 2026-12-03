import { buildApp } from './app';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';

const app = await buildApp({
  dbPath: process.env.DB_PATH ?? '/data/misplantas.db',
  mediaDir: process.env.MEDIA_DIR ?? '/data/media',
  logger: true,
});

await app.listen({ port, host });
