// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import AtencionRegister from '../../../src/client/components/AtencionRegister.vue';
import type { AtencionLocal } from '../../../src/client/store';

function uploadMedia() {
  return vi.fn().mockResolvedValue({ ruta: '/media/plantas/p1/nueva.jpg', rutaThumb: '/media/plantas/p1/nueva_thumb.jpg' });
}

function inicial(): AtencionLocal {
  return {
    id: 'a1',
    plantaId: 'p1',
    tipoAtencion: 'riego',
    fecha: '2026-12-05T00:00:00.000Z',
    foto: null,
    notas: 'Nota previa',
    creadoEn: '2026-12-05T00:00:00.000Z',
    actualizadoEn: '2026-12-05T00:00:00.000Z',
    deletedAt: null,
  };
}

describe('AtencionRegister', () => {
  it('precarga los datos iniciales al editar', () => {
    const wrapper = mount(AtencionRegister, {
      props: { initial: inicial(), uploadMedia: uploadMedia() },
    });

    expect((wrapper.find('#cariñito-tipo').element as HTMLSelectElement).value).toBe('riego');
    expect((wrapper.find('#cariñito-fecha').element as HTMLInputElement).value).toBe('2026-12-05');
    expect((wrapper.find('#cariñito-nota').element as HTMLTextAreaElement).value).toBe('Nota previa');
    expect(wrapper.find('h1').text()).toContain('Editar cariñito');
  });

  it('emite submit con los datos (fecha ISO y nota recortada) al guardar', async () => {
    const wrapper = mount(AtencionRegister, {
      props: { initial: null, uploadMedia: uploadMedia() },
    });

    await wrapper.find('#cariñito-tipo').setValue('fertilizante');
    await wrapper.find('#cariñito-fecha').setValue('2026-12-05');
    await wrapper.find('#cariñito-nota').setValue('  Abono orgánico  ');
    await wrapper.find('form').trigger('submit');

    const emitido = wrapper.emitted('submit')?.[0][0] as {
      tipoAtencion: string;
      fecha: string;
      foto: string | null;
      notas: string;
    };
    expect(emitido.tipoAtencion).toBe('fertilizante');
    expect(emitido.fecha).toBe('2026-12-05T00:00:00.000Z');
    expect(emitido.notas).toBe('Abono orgánico');
  });

  it('sube la foto y persiste la ruta devuelta en submit', async () => {
    const upload = uploadMedia();
    const wrapper = mount(AtencionRegister, {
      props: { initial: null, uploadMedia: upload },
    });

    const input = wrapper.find('#cariñito-foto');
    const file = new File(['bytes-de-imagen'], 'foto.heic', { type: 'image/heic' });
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
    await input.trigger('change');
    await flushPromises();

    await wrapper.find('form').trigger('submit');
    const emitido = wrapper.emitted('submit')?.[0][0] as { foto: string | null };
    expect(emitido.foto).toBe('/media/plantas/p1/nueva.jpg');
    expect(emitido.foto).not.toMatch(/^data:/);
  });

  it('muestra el error real del servidor si falla la subida de la foto', async () => {
    const upload = vi.fn().mockRejectedValue(new Error('Tipo no permitido: image/heic'));
    const wrapper = mount(AtencionRegister, {
      props: { initial: null, uploadMedia: upload },
    });

    const input = wrapper.find('#cariñito-foto');
    const file = new File(['bytes'], 'foto.heic', { type: 'image/heic' });
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
    await input.trigger('change');
    await flushPromises();

    expect(wrapper.text()).toContain('Tipo no permitido: image/heic');
  });

  it('usa un input date con ancho acotado (max-width:100%; min-width:0)', () => {
    const wrapper = mount(AtencionRegister, {
      props: { initial: null, uploadMedia: uploadMedia() },
    });

    const fecha = wrapper.find('#cariñito-fecha');
    expect(fecha.exists()).toBe(true);
    expect(fecha.attributes('type')).toBe('date');
    expect(fecha.classes()).toContain('atencion-register__fecha');
  });
});
