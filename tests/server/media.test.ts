import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../../src/server/app';

let app: any;

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

// PNG 1x1 real (transparente), para ejercitar la generación de miniatura.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

function multipartBody(boundary: string, filename: string, contentType: string, bytes: Buffer): Buffer {
  const pre = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`;
  const post = `\r\n--${boundary}--\r\n`;
  return Buffer.concat([Buffer.from(pre), bytes, Buffer.from(post)]);
}

describe('POST /api/media (repositorio de imágenes)', () => {
  it('sube una imagen y devuelve la ruta (no base64)', async () => {
    const boundary = '----misplantas-boundary';
    const body = multipartBody(boundary, 'planta.png', 'image/png', PNG_1X1);
    const res = await app.inject({
      method: 'POST',
      url: '/api/media',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: body,
    });
    expect(res.statusCode).toBe(201);
    const json = res.json();
    expect(json.ruta).toMatch(/^\/media\//);
    expect(json.rutaThumb).toMatch(/^\/media\//);
  });

  it('acepta archivos mayores a 10MB (límite elevado a 25MB)', async () => {
    const boundary = '----misplantas-boundary';
    const over10mb = Buffer.alloc(11 * 1024 * 1024, 0x20);
    const body = multipartBody(boundary, 'grande.png', 'image/png', over10mb);
    const res = await app.inject({
      method: 'POST',
      url: '/api/media',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: body,
    });
    expect(res.statusCode).toBe(201);
  });

  it('rechaza un tipo de archivo no permitido', async () => {
    const boundary = '----misplantas-boundary';
    const body = multipartBody(boundary, 'nota.txt', 'text/plain', Buffer.from('texto'));
    const res = await app.inject({
      method: 'POST',
      url: '/api/media',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: body,
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('MEDIA_UNSUPPORTED');
  });

  it('acepta HEIC y HEIF y devuelve rutas con miniatura de respaldo', async () => {
    for (const mime of ['image/heic', 'image/heif']) {
      const boundary = '----misplantas-boundary';
      const body = multipartBody(boundary, 'foto.heic', mime, Buffer.from('bytes-que-sharp-no-puede-decodificar'));
      const res = await app.inject({
        method: 'POST',
        url: '/api/media',
        headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
        payload: body,
      });
      expect(res.statusCode).toBe(201);
      const json = res.json();
      expect(json.ruta).toMatch(/^\/media\//);
      expect(json.rutaThumb).toMatch(/^\/media\//);
    }
  });
});
