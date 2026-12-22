import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';
import { stickers, stickerUrl, type Sticker } from './stickerData';

export { stickers, stickerUrl, type Sticker } from './stickerData';

/** Rasterise a sticker SVG into a texture for the decal. */
export function loadStickerTexture(s: Sticker): Promise<Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('2d context unavailable'));
      // Keep the sticker's own proportions, centred on the square the decal is cut from.
      const k = Math.min(512 / img.width, 512 / img.height);
      const w = img.width * k;
      const h = img.height * k;
      ctx.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
      const tex = new CanvasTexture(canvas);
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = 4;
      resolve(tex);
    };
    img.onerror = () => reject(new Error(`sticker ${s.id} failed to load`));
    img.src = stickerUrl(s);
  });
}

let all: Promise<Record<string, Texture>> | null = null;

/** All sticker textures, built once and kept: the Wish page reuses them, so opening it does no decoding under the juice. */
export function loadAllStickerTextures(): Promise<Record<string, Texture>> {
  all ??= Promise.all(stickers.map(async (st) => [st.id, await loadStickerTexture(st)] as const)).then((entries) => Object.fromEntries(entries));
  all.catch(() => {
    all = null;
  });
  return all;
}
