// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import PlantForm from '../../../src/client/components/PlantForm.vue';

function uploadMedia() {
  return vi.fn().mockResolvedValue({ ruta: '/media/plantas/p1/a.jpg', rutaThumb: '/media/plantas/p1/a_thumb.jpg' });
}

describe('PlantForm', () => {
  it('precarga los valores iniciales en modo edición', () => {
    const wrapper = mount(PlantForm, {
      props: {
        initial: {
          nombre: 'Monstera',
          especie: 'Deliciosa',
          descripcion: 'Planta grande',
          fotoPortada: '/media/portada.jpg',
        },
        uploadMedia: uploadMedia(),
      },
    });

    expect((wrapper.find('input[name="nombre"]').element as HTMLInputElement).value).toBe('Monstera');
    expect((wrapper.find('input[name="especie"]').element as HTMLInputElement).value).toBe('Deliciosa');
    expect((wrapper.find('textarea[name="descripcion"]').element as HTMLTextAreaElement).value).toBe('Planta grande');
  });

  it('no emite submit si falta el nombre y muestra el error', async () => {
    const wrapper = mount(PlantForm, { props: { initial: null, uploadMedia: uploadMedia() } });

    await wrapper.find('form').trigger('submit');
    expect(wrapper.emitted('submit')).toBeUndefined();
    expect(wrapper.text()).toContain('El nombre es obligatorio');
  });

  it('emite submit con los datos del formulario', async () => {
    const wrapper = mount(PlantForm, { props: { initial: null, uploadMedia: uploadMedia() } });

    await wrapper.find('input[name="nombre"]').setValue('Monstera');
    await wrapper.find('input[name="especie"]').setValue('Deliciosa');
    await wrapper.find('textarea[name="descripcion"]').setValue('Bonita');
    await wrapper.find('form').trigger('submit');

    const payload = wrapper.emitted('submit')?.[0][0] as {
      nombre: string;
      especie: string;
      descripcion: string;
      fotoPortada: string | null;
    };
    expect(payload).toMatchObject({ nombre: 'Monstera', especie: 'Deliciosa', descripcion: 'Bonita' });
    expect(payload.fotoPortada).toBeNull();
  });

  it('sube la foto como archivo y persiste la ruta devuelta (nunca base64)', async () => {
    const upload = uploadMedia();
    const wrapper = mount(PlantForm, { props: { initial: null, uploadMedia: upload } });

    const input = wrapper.find('input[type="file"]');
    const file = new File(['bytes-de-imagen'], 'foto.jpg', { type: 'image/jpeg' });
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
    await input.trigger('change');
    await flushPromises();

    expect(upload).toHaveBeenCalledWith(file);

    await wrapper.find('input[name="nombre"]').setValue('Monstera');
    await wrapper.find('form').trigger('submit');

    const payload = wrapper.emitted('submit')?.[0][0] as { fotoPortada: string | null };
    expect(payload.fotoPortada).toBe('/media/plantas/p1/a.jpg');
    expect(payload.fotoPortada).not.toMatch(/^data:/);
  });

  it('emite cancel al pulsar cancelar', async () => {
    const wrapper = mount(PlantForm, { props: { initial: null, uploadMedia: uploadMedia() } });
    await wrapper.find('button.cancel').trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  it('no muestra Eliminar en modo creación', () => {
    const wrapper = mount(PlantForm, { props: { initial: null, editing: false, uploadMedia: uploadMedia() } });
    expect(wrapper.find('.plant-form__danger').exists()).toBe(false);
  });

  it('muestra Eliminar en modo edición y emite delete tras confirmar', async () => {
    const wrapper = mount(PlantForm, {
      props: {
        initial: { nombre: 'Monstera', especie: '', descripcion: '', fotoPortada: null },
        editing: true,
        uploadMedia: uploadMedia(),
      },
    });

    const boton = wrapper.find('.plant-form__danger .btn-danger');
    expect(boton.exists()).toBe(true);

    await boton.trigger('click');
    expect(wrapper.find('.modal-sheet').exists()).toBe(true);

    await wrapper.find('.modal-sheet .btn-danger').trigger('click');
    expect(wrapper.emitted('delete')).toHaveLength(1);
  });
});
