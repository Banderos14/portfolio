import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

// Small helpers for the textures that are painted in the browser.

// A picture for the graphics card is painted by the processor on a phone: painted by the card itself, it would have to be fetched back from there first,
// which holds Safari up for a quarter of a second.
const PHONE = window.matchMedia('(hover: none)').matches;

export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: PHONE }) as CanvasRenderingContext2D];
}

export function tex(c: HTMLCanvasElement, repeat = false): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
