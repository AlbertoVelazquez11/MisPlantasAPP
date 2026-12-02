import { describe, it, expect } from 'vitest';
import {
  fechaVencimiento,
  estadoCuidado,
  semaforoPlanta,
  type ColorSemaforo,
} from '../../src/domain/semaforo';

const hoy = new Date('2026-12-02T00:00:00.000Z');

describe('fechaVencimiento', () => {
  it('suma la frecuencia a la última atención', () => {
    const ultima = new Date('2026-11-25T00:00:00.000Z');
    expect(fechaVencimiento(ultima, 7).toISOString()).toBe('2026-12-02T00:00:00.000Z');
  });
});

describe('estadoCuidado', () => {
  it('es VERDE cuando falta más que la ventana de antelación', () => {
    // última hace 3 días -> vence en 4 días (> 3 de antelación)
    const ultima = new Date('2026-11-29T00:00:00.000Z');
    expect(estadoCuidado(ultima, 7, 3, hoy)).toBe<ColorSemaforo>('verde');
  });

  it('es AMARILLO exactamente al entrar en la ventana de antelación', () => {
    // última hace 4 días -> vence en 3 días (límite de la ventana)
    const ultima = new Date('2026-11-28T00:00:00.000Z');
    expect(estadoCuidado(ultima, 7, 3, hoy)).toBe<ColorSemaforo>('amarillo');
  });

  it('es AMARILLO dentro de la ventana de antelación', () => {
    // última hace 5 días -> vence en 2 días
    const ultima = new Date('2026-11-27T00:00:00.000Z');
    expect(estadoCuidado(ultima, 7, 3, hoy)).toBe<ColorSemaforo>('amarillo');
  });

  it('es ROJO el día del vencimiento', () => {
    const ultima = new Date('2026-11-25T00:00:00.000Z');
    expect(estadoCuidado(ultima, 7, 3, hoy)).toBe<ColorSemaforo>('rojo');
  });

  it('es ROJO cuando está vencido', () => {
    const ultima = new Date('2026-11-22T00:00:00.000Z');
    expect(estadoCuidado(ultima, 7, 3, hoy)).toBe<ColorSemaforo>('rojo');
  });
});

describe('semaforoPlanta', () => {
  it('es VERDE cuando todos los cuidados están al día', () => {
    const creadoEn = new Date('2026-11-29T00:00:00.000Z');
    const planes = [{ tipoAtencion: 'riego' as const, frecuenciaDias: 7, diasAntelacionAviso: 3 }];
    expect(semaforoPlanta(creadoEn, planes, [], hoy)).toBe<ColorSemaforo>('verde');
  });

  it('usa la fecha de registro cuando no hay atención previa', () => {
    const creadoEn = new Date('2026-11-28T00:00:00.000Z');
    const planes = [{ tipoAtencion: 'riego' as const, frecuenciaDias: 7, diasAntelacionAviso: 3 }];
    expect(semaforoPlanta(creadoEn, planes, [], hoy)).toBe<ColorSemaforo>('amarillo');
  });

  it('es ROJO si al menos un cuidado está rojo (aunque otro esté verde)', () => {
    const creadoEn = new Date('2026-11-29T00:00:00.000Z');
    const planes = [
      { tipoAtencion: 'riego' as const, frecuenciaDias: 7, diasAntelacionAviso: 3 },
      { tipoAtencion: 'fertilizante' as const, frecuenciaDias: 5, diasAntelacionAviso: 3 },
    ];
    // fertilizante: última hace 5 días = vencido
    const atenciones = [
      { tipoAtencion: 'fertilizante' as const, fecha: new Date('2026-11-27T00:00:00.000Z') },
    ];
    expect(semaforoPlanta(creadoEn, planes, atenciones, hoy)).toBe<ColorSemaforo>('rojo');
  });

  it('es AMARILLO si algún cuidado está amarillo y ninguno rojo', () => {
    const creadoEn = new Date('2026-11-29T00:00:00.000Z');
    const planes = [
      { tipoAtencion: 'riego' as const, frecuenciaDias: 7, diasAntelacionAviso: 3 },
      { tipoAtencion: 'poda' as const, frecuenciaDias: 10, diasAntelacionAviso: 3 },
    ];
    const atenciones = [
      { tipoAtencion: 'poda' as const, fecha: new Date('2026-11-24T00:00:00.000Z') },
    ];
    expect(semaforoPlanta(creadoEn, planes, atenciones, hoy)).toBe<ColorSemaforo>('amarillo');
  });

  it('ignora tipos de atención sin plan configurado', () => {
    const creadoEn = new Date('2026-11-29T00:00:00.000Z');
    const planes = [{ tipoAtencion: 'riego' as const, frecuenciaDias: 7, diasAntelacionAviso: 3 }];
    // atención de "poda" sin plan no debe influir
    const atenciones = [
      { tipoAtencion: 'poda' as const, fecha: new Date('2026-11-22T00:00:00.000Z') },
    ];
    expect(semaforoPlanta(creadoEn, planes, atenciones, hoy)).toBe<ColorSemaforo>('verde');
  });
});
