import { describe, it, expect } from 'vitest';
import { proximaAtencion } from '../../src/domain/calendario';

describe('proximaAtencion', () => {
  it('calcula desde la última atención', () => {
    const ultima = new Date('2026-11-25T00:00:00.000Z');
    expect(proximaAtencion(ultima, new Date('2026-10-01T00:00:00.000Z'), 7).toISOString()).toBe(
      '2026-12-02T00:00:00.000Z',
    );
  });

  it('usa la fecha de registro cuando no hay atención previa', () => {
    const creadoEn = new Date('2026-11-25T00:00:00.000Z');
    expect(proximaAtencion(null, creadoEn, 7).toISOString()).toBe('2026-12-02T00:00:00.000Z');
  });
});
