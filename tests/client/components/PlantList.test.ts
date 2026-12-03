// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import PlantList from '../../../src/client/components/PlantList.vue';
import type { PlantListItem } from '../../../src/client/model';
import type { PlantaLocal, PlanCuidadoLocal, AtencionLocal } from '../../../src/client/store';

function planta(id: string, nombre: string, creadoEn: string): PlantaLocal {
  return {
    id,
    nombre,
    especie: null,
    descripcion: null,
    fotoPortada: null,
    creadoEn,
    actualizadoEn: creadoEn,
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

describe('PlantList', () => {
  it('lista plantas con su badge de semáforo calculado desde el dominio', () => {
    const hoy = Date.now();
    const roja = new Date(hoy - 10 * 86_400_000).toISOString();
    const verde = new Date(hoy - 1 * 86_400_000).toISOString();

    const items: PlantListItem[] = [
      { planta: planta('p1', 'Monstera', roja), cuidados: [cuidado('riego', 7, 3)], atenciones: [] },
      { planta: planta('p2', 'Ficus', verde), cuidados: [cuidado('riego', 7, 3)], atenciones: [] },
    ];

    const wrapper = mount(PlantList, { props: { plants: items } });

    const badges = wrapper.findAll('.plant-list__badge');
    expect(badges).toHaveLength(2);
    expect(badges[0].attributes('data-color')).toBe('rojo');
    expect(badges[1].attributes('data-color')).toBe('verde');
    expect(wrapper.text()).toContain('Monstera');
    expect(wrapper.text()).toContain('Ficus');
  });

  it('muestra el estado vacío con el CTA "+ Plantita" cuando no hay plantas', () => {
    const wrapper = mount(PlantList, { props: { plants: [] } });
    expect(wrapper.find('.plant-list__empty').exists()).toBe(true);
    expect(wrapper.find('.plant-list__create').exists()).toBe(false);
    expect(wrapper.find('.plant-list__empty .btn').text()).toContain('+ Plantita');
  });

  it('muestra el FAB "+ Plantita" solo cuando hay plantas', () => {
    const items: PlantListItem[] = [
      {
        planta: planta('p1', 'Monstera', new Date().toISOString()),
        cuidados: [],
        atenciones: [] as AtencionLocal[],
      },
    ];
    const wrapper = mount(PlantList, { props: { plants: items } });

    const fab = wrapper.find('.plant-list__create');
    expect(fab.exists()).toBe(true);
    expect(fab.text()).toContain('+ Plantita');
  });

  it('emite select al pulsar una planta y create al pulsar "+ Plantita"', async () => {
    const items: PlantListItem[] = [
      {
        planta: planta('p1', 'Monstera', new Date().toISOString()),
        cuidados: [],
        atenciones: [] as AtencionLocal[],
      },
    ];
    const wrapper = mount(PlantList, { props: { plants: items } });

    await wrapper.find('.plant-list__item').trigger('click');
    expect(wrapper.emitted('select')?.[0]).toEqual(['p1']);

    await wrapper.find('.plant-list__create').trigger('click');
    expect(wrapper.emitted('create')).toHaveLength(1);
  });

  it('revela "Editar" al deslizar a la izquierda y emite edit al pulsarlo', async () => {
    const items: PlantListItem[] = [
      {
        planta: planta('p1', 'Monstera', new Date().toISOString()),
        cuidados: [],
        atenciones: [] as AtencionLocal[],
      },
    ];
    const wrapper = mount(PlantList, { props: { plants: items } });

    const row = wrapper.find('.plant-list__item');
    await row.trigger('touchstart', { clientX: 100, clientY: 0 });
    await row.trigger('touchmove', { clientX: 80, clientY: 0 });
    await row.trigger('touchend', { clientX: 80 });

    expect(wrapper.find('.plant-list__row').classes()).toContain('is-open');

    await wrapper.find('.plant-list__action').trigger('click');
    expect(wrapper.emitted('edit')?.[0]).toEqual(['p1']);
  });

  it('cierra la acción al tocar otra fila', async () => {
    const items: PlantListItem[] = [
      { planta: planta('p1', 'Monstera', new Date().toISOString()), cuidados: [], atenciones: [] },
      { planta: planta('p2', 'Ficus', new Date().toISOString()), cuidados: [], atenciones: [] },
    ];
    const wrapper = mount(PlantList, { props: { plants: items } });

    const primera = wrapper.findAll('.plant-list__item')[0];
    await primera.trigger('touchstart', { clientX: 100, clientY: 0 });
    await primera.trigger('touchmove', { clientX: 80, clientY: 0 });
    await primera.trigger('touchend', { clientX: 80 });
    expect(wrapper.find('.plant-list__row').classes()).toContain('is-open');

    await wrapper.findAll('.plant-list__item')[1].trigger('click');
    expect(wrapper.find('.plant-list__row').classes()).not.toContain('is-open');
    expect(wrapper.emitted('select')?.[0]).toEqual(['p2']);
  });
});
