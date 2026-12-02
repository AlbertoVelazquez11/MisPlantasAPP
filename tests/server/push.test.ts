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

describe('API de suscripciones push', () => {
  it('POST registra una suscripción', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/push/subscribe',
      payload: {
        endpoint: 'https://fcm.example/push/1',
        keys: { p256dh: 'abc', auth: 'def' },
        dispositivo: 'iPhone',
      },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().id).toBeTruthy();
  });

  it('POST rechaza sin endpoint', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/push/subscribe',
      payload: { keys: { p256dh: 'abc', auth: 'def' } },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('DELETE quita una suscripción', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/api/push/subscribe',
      payload: {
        endpoint: 'https://fcm.example/push/2',
        keys: { p256dh: 'abc', auth: 'def' },
        dispositivo: 'iPad',
      },
    });
    const id = created.json().id;
    const res = await app.inject({ method: 'DELETE', url: `/api/push/subscribe/${id}` });
    expect(res.statusCode).toBe(204);
  });
});
