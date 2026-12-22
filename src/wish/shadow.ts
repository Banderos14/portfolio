import { CanvasTexture, SRGBColorSpace } from 'three';

/** Soft round contact shadow, drawn once: dark in the middle, fading to nothing. */
export function makeShadowTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    // close to a real contact shadow: dense in the middle, a soft penumbra, and no hard rim
    g.addColorStop(0, 'rgba(12,10,8,0.92)');
    g.addColorStop(0.2, 'rgba(12,10,8,0.74)');
    g.addColorStop(0.46, 'rgba(12,10,8,0.3)');
    g.addColorStop(0.74, 'rgba(12,10,8,0.07)');
    g.addColorStop(1, 'rgba(14,12,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
