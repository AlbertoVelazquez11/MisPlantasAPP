// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import App from '../../src/client/App.vue';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('App', () => {
  it('arranca en la pantalla de inicio con logo y nombre', () => {
    const wrapper = mount(App);

    expect(wrapper.find('.home__name').text()).toBe('MisPlantas');
    expect(wrapper.find('.home__logo').text()).toContain('🪴');
    expect(wrapper.find('.home__cta').text()).toContain('Mis Plantas');
  });

  it('navega de inicio a plantas y muestra el estado vacío', async () => {
    const wrapper = mount(App);

    await wrapper.find('.home__cta').trigger('click');

    expect(wrapper.find('.plant-list').exists()).toBe(true);
    expect(wrapper.find('.plant-list__empty').exists()).toBe(true);
  });

  it('navega de inicio a config y vuelve al inicio', async () => {
    const wrapper = mount(App);

    await wrapper.find('.home__gear').trigger('click');
    expect(wrapper.find('.config').exists()).toBe(true);
    expect(wrapper.find('.config__sync').text()).toContain('Sincronizar ahora');

    await wrapper.find('.config__back').trigger('click');
    expect(wrapper.find('.home__name').exists()).toBe(true);
  });

  it('no muestra el engranaje de configuración en la cabecera de plantas', async () => {
    const wrapper = mount(App);
    await wrapper.find('.home__cta').trigger('click');

    const headerGear = wrapper.findAll('.app__header .btn-icon').find((b) => b.text() === '⚙️');
    expect(headerGear).toBeUndefined();
    expect(wrapper.find('.app__header-spacer').exists()).toBe(true);
  });
});
