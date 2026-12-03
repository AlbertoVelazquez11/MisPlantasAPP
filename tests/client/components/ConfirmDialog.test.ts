// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ConfirmDialog from '../../../src/client/components/ConfirmDialog.vue';

describe('ConfirmDialog', () => {
  it('muestra título, descripción y botón destructivo', () => {
    const wrapper = mount(ConfirmDialog, {
      props: {
        titulo: 'Eliminar planta',
        descripcion: '¿Seguro?',
        textoBoton: 'Eliminar',
        claseBoton: 'danger',
      },
    });

    expect(wrapper.text()).toContain('Eliminar planta');
    expect(wrapper.text()).toContain('¿Seguro?');
    expect(wrapper.find('.btn-danger').text()).toBe('Eliminar');
  });

  it('emite confirm al confirmar y cancel al cancelar', async () => {
    const wrapper = mount(ConfirmDialog, {
      props: {
        titulo: 'Eliminar planta',
        descripcion: '¿Seguro?',
        textoBoton: 'Eliminar',
        claseBoton: 'danger',
      },
    });

    await wrapper.find('.btn-danger').trigger('click');
    expect(wrapper.emitted('confirm')).toHaveLength(1);

    await wrapper.find('.btn-secondary').trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });
});
