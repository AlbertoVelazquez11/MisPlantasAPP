// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import PushSubscribe from '../../../src/client/components/PushSubscribe.vue';

describe('PushSubscribe', () => {
  it('suscribe al hacer clic y emite el endpoint', async () => {
    const subscribe = vi.fn().mockResolvedValue({ endpoint: 'https://push.example/abc' });
    const wrapper = mount(PushSubscribe, { props: { subscribe } });

    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Notificaciones activadas');
    expect(wrapper.emitted('subscribed')?.[0]).toEqual(['https://push.example/abc']);
  });

  it('muestra un error si la suscripción falla', async () => {
    const subscribe = vi.fn().mockRejectedValue(new Error('Permiso denegado'));
    const wrapper = mount(PushSubscribe, { props: { subscribe } });

    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('No se pudieron activar');
  });
});
