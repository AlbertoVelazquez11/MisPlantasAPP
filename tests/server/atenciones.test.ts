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

describe('API de atenciones (histórico)', () => {
  it('POST registra una atención con foto', async () => {
    const planta = await app.inject({
      method: 'POST',
      url: '/api/plantas',
      payload: { nombre: 'Monstera' },
    });
    const plantaId = planta.json().id;

    const res = await app.inject({
      method: 'POST',
      url: '/api/atenciones',
      payload: {
        plantaId,
        tipoAtencion: 'riego',
        fecha: '2026-12-02T10:00:00.000Z',
        foto: '/media/plantas/x/foto.jpg',
        notas: 'Riego completo',
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.id).toBeTruthy();
    expect(body.tipoAtencion).toBe('riego');
    expect(body.foto).toBe('/media/plantas/x/foto.jpg');
  });

  it('POST rechaza un tipo de atención inválido', async () => {
    const planta = await app.inject({
      method: 'POST',
      url: '/api/plantas',
      payload: { nombre: 'Aloe' },
    });
    const res = await app.inject({
      method: 'POST',
      url: '/api/atenciones',
      payload: { plantaId: planta.json().id, tipoAtencion: 'poda_mala', fecha: '2026-12-02T10:00:00.000Z' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /plantas/:id/atenciones devuelve el histórico en orden cronológico', async () => {
    const planta = await app.inject({
      method: 'POST',
      url: '/api/plantas',
      payload: { nombre: 'Ficus' },
    });
    const plantaId = planta.json().id;
    await app.inject({
      method: 'POST',
      url: '/api/atenciones',
      payload: { plantaId, tipoAtencion: 'riego', fecha: '2026-12-01T10:00:00.000Z' },
    });
    await app.inject({
      method: 'POST',
      url: '/api/atenciones',
      payload: { plantaId, tipoAtencion: 'poda', fecha: '2026-12-02T10:00:00.000Z' },
    });

    const res = await app.inject({ method: 'GET', url: `/api/plantas/${plantaId}/atenciones` });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toHaveLength(2);
    expect(body[0].tipoAtencion).toBe('riego');
    expect(body[1].tipoAtencion).toBe('poda');
  });

  it('DELETE /atenciones/:id hace borrado lógico', async () => {
    const planta = await app.inject({
      method: 'POST',
      url: '/api/plantas',
      payload: { nombre: 'Pothos' },
    });
    const atencion = await app.inject({
      method: 'POST',
      url: '/api/atenciones',
      payload: { plantaId: planta.json().id, tipoAtencion: 'riego', fecha: '2026-12-02T10:00:00.000Z' },
    });
    const id = atencion.json().id;
    const del = await app.inject({ method: 'DELETE', url: `/api/atenciones/${id}` });
    expect(del.statusCode).toBe(204);

    const res = await app.inject({ method: 'GET', url: `/api/plantas/${planta.json().id}/atenciones` });
    expect(res.json()).toHaveLength(0);
  });
});
