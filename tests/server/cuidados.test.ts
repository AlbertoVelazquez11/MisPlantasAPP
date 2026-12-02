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

describe('API de cuidados (planes)', () => {
  async function crearPlanta(): Promise<string> {
    const res = await app.inject({ method: 'POST', url: '/api/plantas', payload: { nombre: 'Monstera' } });
    return res.json().id;
  }

  it('GET devuelve los planes (vacío por defecto)', async () => {
    const id = await crearPlanta();
    const res = await app.inject({ method: 'GET', url: `/api/plantas/${id}/cuidados` });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });

  it('PUT reemplaza los planes de cuidado', async () => {
    const id = await crearPlanta();
    const res = await app.inject({
      method: 'PUT',
      url: `/api/plantas/${id}/cuidados`,
      payload: {
        cuidados: [
          { tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 },
          { tipoAtencion: 'fertilizante', frecuenciaDias: 30, diasAntelacionAviso: 5 },
        ],
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toHaveLength(2);

    const read = await app.inject({ method: 'GET', url: `/api/plantas/${id}/cuidados` });
    expect(read.json()).toHaveLength(2);
  });

  it('PUT rechaza una frecuencia inválida (0 días)', async () => {
    const id = await crearPlanta();
    const res = await app.inject({
      method: 'PUT',
      url: `/api/plantas/${id}/cuidados`,
      payload: { cuidados: [{ tipoAtencion: 'riego', frecuenciaDias: 0 }] },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('PUT rechaza un tipo de atención inválido', async () => {
    const id = await crearPlanta();
    const res = await app.inject({
      method: 'PUT',
      url: `/api/plantas/${id}/cuidados`,
      payload: { cuidados: [{ tipoAtencion: 'regar', frecuenciaDias: 7 }] },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });
});
