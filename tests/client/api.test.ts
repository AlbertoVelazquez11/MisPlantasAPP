import { describe, it, expect, vi, afterEach } from 'vitest';
import { ApiClient } from '../../src/client/api';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('ApiClient.subirImagen', () => {
  it('sube el archivo como multipart y devuelve la ruta del server (nunca base64)', async () => {
    const calls: Array<{ url: string; opts: RequestInit }> = [];
    globalThis.fetch = (async (url: string, opts: RequestInit) => {
      calls.push({ url, opts });
      return new Response(
        JSON.stringify({ ruta: '/media/plantas/p1/a.jpg', rutaThumb: '/media/plantas/p1/a_thumb.jpg' }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const api = new ApiClient();
    const file = new File(['contenido-de-imagen'], 'foto.jpg', { type: 'image/jpeg' });
    const res = await api.subirImagen(file);

    expect(calls[0].url).toBe('/api/media');
    expect(calls[0].opts.method).toBe('POST');
    expect(calls[0].opts.body).toBeInstanceOf(FormData);
    expect(res.ruta).toBe('/media/plantas/p1/a.jpg');
    expect(res.rutaThumb).toBe('/media/plantas/p1/a_thumb.jpg');
  });

  it('propaga el mensaje de error del server', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { code: 'MEDIA_TOO_LARGE', message: 'Muy grande' } }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch;

    const api = new ApiClient();
    const file = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });
    await expect(api.subirImagen(file)).rejects.toThrow('Muy grande');
  });
});

describe('ApiClient.sync', () => {
  it('hace POST /api/sync con el body JSON', async () => {
    const calls: Array<{ url: string; opts: RequestInit }> = [];
    globalThis.fetch = (async (url: string, opts: RequestInit) => {
      calls.push({ url, opts });
      return new Response(JSON.stringify({ serverTime: '2026-12-02T10:00:00.000Z', changes: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as unknown as typeof fetch;

    const api = new ApiClient();
    const res = await api.sync({ dispositivoId: 'dev1', lastSync: null, changes: [] });

    expect(calls[0].url).toBe('/api/sync');
    expect(calls[0].opts.method).toBe('POST');
    expect(JSON.parse(calls[0].opts.body as string).dispositivoId).toBe('dev1');
    expect(res.changes).toEqual([]);
  });
});

describe('ApiClient.obtenerVapidPublicKey', () => {
  it('hace GET /api/push/vapid-public-key y devuelve la clave', async () => {
    const calls: Array<{ url: string; opts?: RequestInit }> = [];
    globalThis.fetch = (async (url: string, opts?: RequestInit) => {
      calls.push({ url, opts });
      return new Response(JSON.stringify({ publicKey: 'BPclave-publica' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as unknown as typeof fetch;

    const api = new ApiClient();
    const res = await api.obtenerVapidPublicKey();

    expect(calls[0].url).toBe('/api/push/vapid-public-key');
    expect(calls[0].opts).toBeUndefined();
    expect(res).toEqual({ publicKey: 'BPclave-publica' });
  });

  it('propaga el error del server al fallar la petición', async () => {
    globalThis.fetch = (async () => new Response(null, { status: 500 })) as unknown as typeof fetch;

    const api = new ApiClient();
    await expect(api.obtenerVapidPublicKey()).rejects.toThrow(
      'No se pudo obtener la clave VAPID (500)',
    );
  });
});

describe('ApiClient.suscribirPush', () => {
  it('hace POST /api/push/subscribe con endpoint y claves', async () => {
    const calls: Array<{ url: string; opts: RequestInit }> = [];
    globalThis.fetch = (async (url: string, opts: RequestInit) => {
      calls.push({ url, opts });
      return new Response(JSON.stringify({ id: 's1' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      });
    }) as unknown as typeof fetch;

    const api = new ApiClient();
    const res = await api.suscribirPush({
      endpoint: 'https://push.example/abc',
      keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
      dispositivo: 'Dispositivo A',
    });

    expect(calls[0].url).toBe('/api/push/subscribe');
    expect(calls[0].opts.method).toBe('POST');
    const body = JSON.parse(calls[0].opts.body as string);
    expect(body).toEqual({
      endpoint: 'https://push.example/abc',
      keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
      dispositivo: 'Dispositivo A',
    });
    expect(res).toEqual({ id: 's1' });
  });

  it('propaga el error del server al fallar la suscripción', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'Suscripción rechazada' } }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch;

    const api = new ApiClient();
    await expect(
      api.suscribirPush({ endpoint: 'https://push.example/abc', keys: { p256dh: 'x', auth: 'y' } }),
    ).rejects.toThrow('Suscripción push falló (400)');
  });
});
