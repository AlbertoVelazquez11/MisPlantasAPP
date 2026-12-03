// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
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

function cuidado(tipoAtencion: string, frecuenciaDias: number, diasAntelacionAviso: number): PlanCuidadoLocal {
  return {
    id: `c-${tipoAtencion}`,
    plantaId: 'p1',
    tipoAtencion,
    frecuenciaDias,
    diasAntelacionAviso,
    actualizadoEn: '2026-12-01T00:00:00.000Z',
    deletedAt: null,
  };
}

describe('PlantDetail', () => {
  it('muestra datos de la planta y solo los cuidados guardados (no los 4 tipos por defecto)', () => {
    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [cuidado('riego', 7, 3)], atenciones: [] },
    });

    expect(wrapper.text()).toContain('Monstera');
    expect(wrapper.text()).toContain('Deliciosa');
    expect(wrapper.text()).toContain('Planta grande');
    expect(wrapper.findAll('.cuidado-item')).toHaveLength(1);

    const riego = wrapper.find('.cuidado-item[data-tipo="riego"]');
    expect(riego.exists()).toBe(true);
    expect((riego.find('.cuidado-frecuencia').element as HTMLInputElement).value).toBe('7');
    expect((riego.find('.cuidado-antelacion').element as HTMLInputElement).value).toBe('3');
  });

  it('agrega un cuidado desde el picker y emite save-cuidados con la lista completa', async () => {
    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [], atenciones: [] },
    });

    await wrapper.find('.agregar-cuidado').trigger('click');
    const picker = wrapper.find('.cuidado-picker');
    expect(picker.exists()).toBe(true);

    await picker.find('.cuidado-picker__tipo').setValue('riego');
    await picker.find('.cuidado-picker__frecuencia').setValue(5);
    await picker.find('.cuidado-picker__antelacion').setValue(2);
    await picker.find('.cuidado-picker__save').trigger('click');

    const emitido = wrapper.emitted('save-cuidados')?.[0][0] as Array<{
      tipoAtencion: string;
      frecuenciaDias: number;
      diasAntelacionAviso: number;
    }>;
    expect(emitido).toHaveLength(1);
    expect(emitido[0]).toMatchObject({ tipoAtencion: 'riego', frecuenciaDias: 5, diasAntelacionAviso: 2 });
  });

  it('emite save-cuidados con las ediciones inline al guardar', async () => {
    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [cuidado('riego', 7, 3)], atenciones: [] },
    });

    const riego = wrapper.find('.cuidado-item[data-tipo="riego"]');
    await riego.find('.cuidado-frecuencia').setValue(10);
    await wrapper.find('.save-cuidados').trigger('click');

    const emitido = wrapper.emitted('save-cuidados')?.[0][0] as Array<{
      tipoAtencion: string;
      frecuenciaDias: number;
      diasAntelacionAviso: number;
    }>;
    expect(emitido).toHaveLength(1);
    expect(emitido[0]).toMatchObject({ tipoAtencion: 'riego', frecuenciaDias: 10, diasAntelacionAviso: 3 });
  });

  it('emite add-cariñito al pulsar el botón de cariñito del día', async () => {
    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [], atenciones: [] },
    });

    await wrapper.find('.cariñito-add').trigger('click');
    expect(wrapper.emitted('add-cariñito')).toHaveLength(1);
  });

  it('muestra los cariñitos en orden cronológico con fecha dd/MM/yyyy', () => {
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
      props: { planta: planta(), cuidados: [], atenciones },
    });

    const items = wrapper.findAll('.cariñito-item');
    expect(items).toHaveLength(2);
    expect(items[0].text()).toContain('Primera');
    expect(items[0].text()).toContain('02/12/2026');
    expect(items[1].text()).toContain('Segunda');
    expect(items[1].text()).toContain('05/12/2026');
  });

  it('emite edit-cariñito al seleccionar un cariñito', async () => {
    const atenciones: AtencionLocal[] = [
      {
        id: 'a1',
        plantaId: 'p1',
        tipoAtencion: 'riego',
        fecha: '2026-12-05T00:00:00.000Z',
        foto: null,
        notas: 'Nota',
        creadoEn: '2026-12-05T00:00:00.000Z',
        actualizadoEn: '2026-12-05T00:00:00.000Z',
        deletedAt: null,
      },
    ];

    const wrapper = mount(PlantDetail, {
      props: { planta: planta(), cuidados: [], atenciones },
    });

    await wrapper.find('.cariñito-item__main').trigger('click');
    expect(wrapper.emitted('edit-cariñito')?.[0]).toEqual(['a1']);
  });
});
