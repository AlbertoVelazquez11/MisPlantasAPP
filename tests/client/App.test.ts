// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import App from '../../src/client/App.vue';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('App', () => {
  it('arranca en la lista de plantas con logo, nombre y barra inferior', () => {
    const wrapper = mount(App);

    expect(wrapper.find('.app__header-title').text()).toBe('MisPlantas');
    expect(wrapper.find('.app__logo').text()).toContain('🪴');
    expect(wrapper.find('.plant-list__empty').exists()).toBe(true);
    expect(wrapper.find('.tabbar__plantas').attributes('aria-current')).toBe('page');
  });

  it('navega a ajustes y vuelve a las plantas', async () => {
    const wrapper = mount(App);

    await wrapper.find('.tabbar__config').trigger('click');
    expect(wrapper.find('.config__sync').text()).toContain('Sincronizar ahora');

    await wrapper.find('.tabbar__plantas').trigger('click');
    expect(wrapper.find('.plant-list').exists()).toBe(true);
  });
});
