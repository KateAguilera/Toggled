import { describe, it, expect } from 'vitest';
import { injectImageIntoSlot, injectImages } from './svgImageSlots';

describe('svgImageSlots', () => {
  it('injects a single image slot with expected attributes', () => {
    const baseSvg = `<svg width="200" height="200"><rect id="Image" x="0" y="0" width="200" height="200"/></svg>`;
    const result = injectImageIntoSlot({
      svg: baseSvg,
      slotName: 'image',
      box: { x: 10, y: 20, width: 100, height: 200 },
      href: 'https://example.com/img.png',
    });

    expect(result).toMatch(/<image[^>]*>/);
    expect(result).toContain('href="https://example.com/img.png"');
    expect(result).toContain('xlink:href="https://example.com/img.png"');
    expect(result).toContain('preserveAspectRatio="xMidYMid slice"');
    expect(result).toContain('crossorigin="anonymous"');
    expect(result).not.toContain('id="Image" x="0" y="0" width="200" height="200"');
  });

  it('injects two image slots (id + title fallback)', () => {
    const baseSvg = `
    <svg width="400" height="200">
      <rect id="image_1" x="0" y="0" width="200" height="200"/>
      <g>
        <title>image_2</title>
        <rect x="200" y="0" width="200" height="200"/>
      </g>
    </svg>`;

    const result = injectImages(baseSvg, [
      { slotName: 'image_1', box: { x: 0, y: 0, width: 200, height: 200 }, href: 'https://example.com/a.png' },
      { slotName: 'image_2', box: { x: 200, y: 0, width: 200, height: 200 }, href: 'https://example.com/b.png' },
    ]);

    expect(result).toMatch(/<image[^>]*image_1[^>]*>/);
    expect(result).toContain('href="https://example.com/a.png"');
    expect(result).toContain('xlink:href="https://example.com/b.png"');
    expect(result).toContain('preserveAspectRatio="xMidYMid slice"');
    expect(result).toContain('crossorigin="anonymous"');
  });
});

