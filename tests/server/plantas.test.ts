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

describe('GET /api/health', () => {
  it('responde 200 con estado y versión', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe('ok');
    expect(body.version).toBeTruthy();
  });
});

describe('API /api/plantas', () => {
  it('POST crea una planta', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/plantas',
      payload: { nombre: 'Monstera' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.id).toBeTruthy();
    expect(body.nombre).toBe('Monstera');
    expect(body.creadoEn).toBeTruthy();
    expect(body.actualizadoEn).toBeTruthy();
  });

  it('POST rechaza una planta sin nombre', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/plantas', payload: {} });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('GET lista las plantas', async () => {
    await app.inject({ method: 'POST', url: '/api/plantas', payload: { nombre: 'Aloe' } });
    const res = await app.inject({ method: 'GET', url: '/api/plantas' });
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.json())).toBe(true);
  });

  it('GET /:id devuelve 404 si no existe', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/plantas/no-existe' });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('NOT_FOUND');
  });

  it('PUT /:id edita los datos descriptivos', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/api/plantas',
      payload: { nombre: 'Ficus' },
    });
    const id = created.json().id;
    const res = await app.inject({
      method: 'PUT',
      url: `/api/plantas/${id}`,
      payload: { nombre: 'Ficus Lyrata', especie: 'Ficus lyrata' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().nombre).toBe('Ficus Lyrata');
    expect(res.json().especie).toBe('Ficus lyrata');
  });

  it('DELETE /:id hace borrado lógico', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/api/plantas',
      payload: { nombre: 'Orquídea' },
    });
    const id = created.json().id;
    const del = await app.inject({ method: 'DELETE', url: `/api/plantas/${id}` });
    expect(del.statusCode).toBe(204);

    const res = await app.inject({ method: 'GET', url: `/api/plantas/${id}` });
    expect(res.statusCode).toBe(404);
  });
});
