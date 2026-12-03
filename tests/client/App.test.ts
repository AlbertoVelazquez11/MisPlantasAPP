// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import App from '../../src/client/App.vue';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('App', () => {
  it('monta y renderiza el shell sin errores', () => {
    const wrapper = mount(App);

    expect(wrapper.find('.app__title').text()).toBe('MisPlantas');
    expect(wrapper.find('.plant-list__empty').exists()).toBe(true);
    expect(wrapper.find('.push-subscribe').exists()).toBe(true);
  });
});
