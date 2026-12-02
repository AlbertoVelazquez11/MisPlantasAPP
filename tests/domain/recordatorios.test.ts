import { describe, it, expect } from 'vitest';
import { evaluarRecordatorios, peorColor, type PlantaEvaluada } from '../../src/domain/recordatorios';

const hoy = new Date('2026-12-02T00:00:00.000Z');

function planta(overrides: Partial<PlantaEvaluada>): PlantaEvaluada {
  return {
    id: 'p1',
    nombre: 'Monstera',
    creadoEn: new Date('2026-11-29T00:00:00.000Z'),
    planes: [],
    atenciones: [],
    ...overrides,
  };
}

describe('evaluarRecordatorios', () => {
  it('no genera recordatorio cuando la planta está en verde', () => {
    const p = planta({
      creadoEn: new Date('2026-11-29T00:00:00.000Z'),
      planes: [{ tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 }],
    });
    expect(evaluarRecordatorios([p], hoy)).toEqual([]);
  });

  it('genera recordatorio amarillo dentro de la ventana de antelación', () => {
    const p = planta({
      creadoEn: new Date('2026-11-28T00:00:00.000Z'),
      planes: [{ tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 }],
    });
    const res = evaluarRecordatorios([p], hoy);
    expect(res).toHaveLength(1);
    expect(res[0].color).toBe('amarillo');
    expect(res[0].nombre).toBe('Monstera');
  });

  it('genera recordatorio rojo cuando está vencido', () => {
    const p = planta({
      creadoEn: new Date('2026-11-22T00:00:00.000Z'),
      planes: [{ tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 }],
    });
    const res = evaluarRecordatorios([p], hoy);
    expect(res[0].color).toBe('rojo');
  });

  it('solo incluye plantas que necesitan atención', () => {
    const verde = planta({
      id: 'p1',
      creadoEn: new Date('2026-11-29T00:00:00.000Z'),
      planes: [{ tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 }],
    });
    const roja = planta({
      id: 'p2',
      nombre: 'Aloe',
      creadoEn: new Date('2026-11-22T00:00:00.000Z'),
      planes: [{ tipoAtencion: 'riego', frecuenciaDias: 7, diasAntelacionAviso: 3 }],
    });
    const res = evaluarRecordatorios([verde, roja], hoy);
    expect(res).toHaveLength(1);
    expect(res[0].plantaId).toBe('p2');
  });
});

describe('peorColor', () => {
  it('es verde sin recordatorios', () => {
    expect(peorColor([])).toBe('verde');
  });

  it('es amarillo si solo hay amarillos', () => {
    expect(peorColor([{ plantaId: 'p1', nombre: 'A', color: 'amarillo' }])).toBe('amarillo');
  });

  it('es rojo si hay al menos un rojo', () => {
    expect(
      peorColor([
        { plantaId: 'p1', nombre: 'A', color: 'amarillo' },
        { plantaId: 'p2', nombre: 'B', color: 'rojo' },
      ]),
    ).toBe('rojo');
  });
});
