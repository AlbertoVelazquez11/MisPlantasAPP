import { describe, it, expect, vi } from 'vitest';
import { suscribirPush, urlBase64ToUint8Array } from '../../src/client/push';

describe('urlBase64ToUint8Array', () => {
  it('decodifica una clave VAPID en base64 url-safe', () => {
    const decoded = urlBase64ToUint8Array('aGVsbG8'); // 'hello'
    expect(Buffer.from(decoded).toString('utf8')).toBe('hello');
  });
});

describe('suscribirPush', () => {
  it('suscribe el service worker y registra endpoint + claves en el API', async () => {
    const apiSub = vi.fn().mockResolvedValue({ id: 's1' });
    const subscribe = vi.fn().mockResolvedValue({
      endpoint: 'https://push.example/abc',
      getKey: (name: 'p256dh' | 'auth') =>
        new TextEncoder().encode(name === 'p256dh' ? 'p256dh-key' : 'auth-key').buffer,
    });

    const res = await suscribirPush(
      { subscribe: apiSub },
      { pushManager: { subscribe } },
      'VAPID_PUBLIC_KEY',
      'Dispositivo A',
    );

    expect(subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: expect.any(Uint8Array),
    });
    expect(apiSub).toHaveBeenCalledWith({
      endpoint: 'https://push.example/abc',
      keys: { p256dh: expect.any(String), auth: expect.any(String) },
      dispositivo: 'Dispositivo A',
    });
    expect(res).toEqual({ endpoint: 'https://push.example/abc' });
  });

  it('recorta espacios en blanco de la clave VAPID antes de decodificarla', async () => {
    const apiSub = vi.fn().mockResolvedValue({ id: 's1' });
    const subscribe = vi.fn().mockResolvedValue({
      endpoint: 'https://push.example/abc',
      getKey: (name: 'p256dh' | 'auth') =>
        new TextEncoder().encode(name === 'p256dh' ? 'p256dh-key' : 'auth-key').buffer,
    });

    await suscribirPush(
      { subscribe: apiSub },
      { pushManager: { subscribe } },
      '  aGVsbG8\n',
      'Dispositivo A',
    );

    const applicationServerKey = subscribe.mock.calls[0][0].applicationServerKey as Uint8Array;
    expect(Buffer.from(applicationServerKey).toString('utf8')).toBe('hello');
  });
});
