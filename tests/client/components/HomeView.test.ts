// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import HomeView from '../../../src/client/components/HomeView.vue';

describe('HomeView', () => {
  it('muestra logo (emoji), nombre y botón principal', () => {
    const wrapper = mount(HomeView, { props: { nombre: 'MisPlantas', logo: null } });

    expect(wrapper.find('.home__name').text()).toBe('MisPlantas');
    expect(wrapper.find('.home__logo').text()).toContain('🪴');
    expect(wrapper.find('.home__cta').text()).toContain('Mis Plantas');
  });

  it('renderiza un logo de imagen cuando el logo es una ruta', () => {
    const wrapper = mount(HomeView, { props: { nombre: 'Mi Jardín', logo: '/media/logo.png' } });

    const img = wrapper.find('.home__logo img');
    expect(img.exists()).toBe(true);
    expect(img.attributes('src')).toBe('/media/logo.png');
  });

  it('emite go-plantas al pulsar el CTA principal', async () => {
    const wrapper = mount(HomeView, { props: { nombre: 'MisPlantas', logo: null } });

    await wrapper.find('.home__cta').trigger('click');
    expect(wrapper.emitted('go-plantas')).toHaveLength(1);
  });

  it('emite go-config al pulsar el engranaje', async () => {
    const wrapper = mount(HomeView, { props: { nombre: 'MisPlantas', logo: null } });

    await wrapper.find('.home__gear').trigger('click');
    expect(wrapper.emitted('go-config')).toHaveLength(1);
  });
});
