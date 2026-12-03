// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import ConfigView from '../../../src/client/components/ConfigView.vue';

function subscribe() {
  return vi.fn().mockResolvedValue({ endpoint: 'https://push.example/abc' });
}

function uploadMedia() {
  return vi.fn().mockResolvedValue({ ruta: '/media/logo.png', rutaThumb: '/media/logo_thumb.jpg' });
}

describe('ConfigView', () => {
  it('muestra nombre, logo, notificaciones y sincronización', () => {
    const wrapper = mount(ConfigView, { props: { nombre: 'MisPlantas', logo: null, subscribe: subscribe() } });

    expect((wrapper.find('input[name="nombre"]').element as HTMLInputElement).value).toBe('MisPlantas');
    expect(wrapper.find('.config__logo-preview').text()).toContain('🪴');
    expect(wrapper.find('.push-subscribe').exists()).toBe(true);
    expect(wrapper.find('.config__sync').text()).toContain('Sincronizar ahora');
  });

  it('emite save-config con el nombre recortado y el logo al guardar', async () => {
    const wrapper = mount(ConfigView, { props: { nombre: 'MisPlantas', logo: null, subscribe: subscribe() } });

    await wrapper.find('input[name="nombre"]').setValue('  Mi Jardín  ');
    await wrapper.find('.config__save').trigger('click');

    expect(wrapper.emitted('save-config')?.[0][0]).toEqual({ nombre: 'Mi Jardín', logo: null });
  });

  it('no emite save-config si el nombre queda vacío y muestra el error', async () => {
    const wrapper = mount(ConfigView, { props: { nombre: 'MisPlantas', logo: null, subscribe: subscribe() } });

    await wrapper.find('input[name="nombre"]').setValue('   ');
    await wrapper.find('.config__save').trigger('click');

    expect(wrapper.emitted('save-config')).toBeUndefined();
    expect(wrapper.text()).toContain('El nombre es obligatorio');
  });

  it('sube el logo y lo incluye en save-config', async () => {
    const upload = uploadMedia();
    const wrapper = mount(ConfigView, {
      props: { nombre: 'MisPlantas', logo: null, uploadMedia: upload, subscribe: subscribe() },
    });

    const input = wrapper.find('.config__logo-input');
    const file = new File(['bytes'], 'logo.png', { type: 'image/png' });
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
    await input.trigger('change');
    await flushPromises();

    await wrapper.find('.config__save').trigger('click');
    expect(wrapper.emitted('save-config')?.[0][0]).toEqual({ nombre: 'MisPlantas', logo: '/media/logo.png' });
  });

  it('emite sync y back', async () => {
    const wrapper = mount(ConfigView, { props: { nombre: 'MisPlantas', logo: null, subscribe: subscribe() } });

    await wrapper.find('.config__sync').trigger('click');
    expect(wrapper.emitted('sync')).toHaveLength(1);

    await wrapper.find('.config__back').trigger('click');
    expect(wrapper.emitted('back')).toHaveLength(1);
  });
});
