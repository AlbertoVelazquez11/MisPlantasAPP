// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import PlantDetail from '../../../src/client/components/PlantDetail.vue';
import type { PlantaLocal, PlanCuidadoLocal, AtencionLocal } from '../../../src/client/store';

function planta(): PlantaLocal {
  return {
    id: 'p1',
    nombre: 'Monstera',
    especie: 'Deliciosa',
    descripcion: 'Planta grande',
    fotoPortada: '/media/portada.jpg',
    creadoEn: '2026-12-01T00:00:00.000Z',
    actualizadoEn: '2026-12-01T00:00:00.000Z',
    deletedAt: null,
  };
}

function uploadMedia() {
  return vi.fn().mockResolvedValue({ ruta: '/media/plantas/p1/nueva.jpg', rutaThumb: '/media/plantas/p1/nueva_thumb.jpg' });
}

describe('PlantDetail', () => {
  it('muestra datos de la planta y la frecuencia de cada tipo de cuidado', () => {
    const cuidados: PlanCuidadoLocal[] = [
      {
        id: 'c1',
        plantaId: 'p1',
        tipoAtencion: 'riego',
        frecuenciaDias: 7,
        diasAntelacionAviso: 3,
        actualizadoEn: '2026-12-01T00:00:00.000Z',
        deletedAt: null,
      },
    ];

    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados, atenciones: [], uploadMedia: uploadMedia() },
    });

    expect(wrapper.text()).toContain('Monstera');
    expect(wrapper.text()).toContain('Deliciosa');
    expect(wrapper.text()).toContain('Planta grande');
    expect(wrapper.findAll('.cuidado-row')).toHaveLength(4);

    const riego = wrapper.find('.cuidado-row[data-tipo="riego"]');
    expect((riego.find('.cuidado-frecuencia').element as HTMLInputElement).value).toBe('7');
    expect((riego.find('.cuidado-antelacion').element as HTMLInputElement).value).toBe('3');
  });

  it('emite save-cuidados solo con los tipos activos', async () => {
    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [], atenciones: [], uploadMedia: uploadMedia() },
    });

    const riego = wrapper.find('.cuidado-row[data-tipo="riego"]');
    await riego.find('input[type="checkbox"]').setValue(true);
    await riego.find('.cuidado-frecuencia').setValue(5);
    await wrapper.find('.save-cuidados').trigger('click');

    const emitido = wrapper.emitted('save-cuidados')?.[0][0] as Array<{
      tipoAtencion: string;
      frecuenciaDias: number;
      diasAntelacionAviso: number;
    }>;
    expect(emitido).toHaveLength(1);
    expect(emitido[0]).toMatchObject({ tipoAtencion: 'riego', frecuenciaDias: 5, diasAntelacionAviso: 3 });
  });

  it('registra una atención con foto y notas', async () => {
    const upload = uploadMedia();
    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [], atenciones: [], uploadMedia: upload },
    });

    await wrapper.find('.atencion-tipo').setValue('fertilizante');
    await wrapper.find('.atencion-notas').setValue('Abono orgánico');
    await wrapper.find('.atencion-fecha').setValue('2026-12-05');

    const input = wrapper.find('.atencion-foto');
    const file = new File(['bytes'], 'abono.jpg', { type: 'image/jpeg' });
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
    await input.trigger('change');
    await flushPromises();

    await wrapper.find('.atencion-submit').trigger('click');

    const emitido = wrapper.emitted('add-atencion')?.[0][0] as {
      tipoAtencion: string;
      fecha: string;
      foto: string | null;
      notas: string;
    };
    expect(emitido.tipoAtencion).toBe('fertilizante');
    expect(emitido.notas).toBe('Abono orgánico');
    expect(emitido.fecha).toBe('2026-12-05T00:00:00.000Z');
    expect(emitido.foto).toBe('/media/plantas/p1/nueva.jpg');
  });

  it('muestra el histórico en orden cronológico', () => {
    const atenciones: AtencionLocal[] = [
      {
        id: 'a1',
        plantaId: 'p1',
        tipoAtencion: 'riego',
        fecha: '2026-12-05T00:00:00.000Z',
        foto: '/media/a1.jpg',
        notas: 'Segunda',
        creadoEn: '2026-12-05T00:00:00.000Z',
        actualizadoEn: '2026-12-05T00:00:00.000Z',
        deletedAt: null,
      },
      {
        id: 'a2',
        plantaId: 'p1',
        tipoAtencion: 'poda',
        fecha: '2026-12-02T00:00:00.000Z',
        foto: '/media/a2.jpg',
        notas: 'Primera',
        creadoEn: '2026-12-02T00:00:00.000Z',
        actualizadoEn: '2026-12-02T00:00:00.000Z',
        deletedAt: null,
      },
    ];

    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [], atenciones, uploadMedia: uploadMedia() },
    });

    const items = wrapper.findAll('.historial-item');
    expect(items).toHaveLength(2);
    expect(items[0].text()).toContain('Primera');
    expect(items[1].text()).toContain('Segunda');
  });
});
