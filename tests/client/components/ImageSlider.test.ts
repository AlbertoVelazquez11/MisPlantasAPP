// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ImageSlider from '../../../src/client/components/ImageSlider.vue';
import type { SlideImage } from '../../../src/client/model';

const images: SlideImage[] = [
  { ruta: '/media/full-a.jpg', rutaThumb: '/media/thumb-a.jpg', fecha: '2026-12-01T00:00:00.000Z', label: 'Portada' },
  { ruta: '/media/full-b.jpg', rutaThumb: '/media/thumb-b.jpg', fecha: '2026-12-03T00:00:00.000Z', label: 'Riego' },
  { ruta: '/media/full-c.jpg', rutaThumb: '/media/thumb-c.jpg', fecha: '2026-12-02T00:00:00.000Z', label: 'Poda' },
];

describe('ImageSlider', () => {
  it('ordena cronológicamente y muestra la miniatura primero y la completa bajo demanda', () => {
    const wrapper = mount(ImageSlider, { props: { images } });

    const thumbs = wrapper.findAll('.image-slider__thumb img');
    expect(thumbs).toHaveLength(3);
    // Thumbnails always use rutaThumb.
    expect(thumbs[0].attributes('src')).toBe('/media/thumb-a.jpg');
    expect(thumbs[1].attributes('src')).toBe('/media/thumb-c.jpg');
    expect(thumbs[2].attributes('src')).toBe('/media/thumb-b.jpg');

    // Only the selected full image is loaded (on demand).
    const fulls = wrapper.findAll('.image-slider__full');
    expect(fulls).toHaveLength(1);
    expect(fulls[0].attributes('src')).toBe('/media/full-a.jpg');
  });

  it('cambia la imagen completa al pulsar una miniatura', async () => {
    const wrapper = mount(ImageSlider, { props: { images } });

    await wrapper.findAll('.image-slider__thumb')[2].trigger('click');

    expect(wrapper.find('.image-slider__full').attributes('src')).toBe('/media/full-b.jpg');
  });
});
