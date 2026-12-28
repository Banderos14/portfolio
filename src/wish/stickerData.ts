// The stickers: worn fruit labels, each standing for one thing a site can do. Two pictures of each: `src` lies on the page, with its
// own light, shadow and lifted corner; `print` is the flat label, for the fruit and the can, where the scene's light falls on it.

import { asset } from '@/data/projects';

export type StickerId = 'speed' | 'payment' | 'languages' | 'security' | 'motion' | 'care';

export interface Sticker {
  id: StickerId;
  label: string;
  rotate: number;
  /** Its width against the others, so that wide and tall ones look the same size. */
  scale: number;
  src: string;
  print: string;
}

const sticker = (id: StickerId, label: string, rotate: number, scale: number): Sticker => ({
  id,
  label,
  rotate,
  scale,
  src: asset(`stickers/${id}.webp`),
  print: asset(`stickers/${id}-print.webp`),
});

export const stickers: Sticker[] = [
  sticker('speed', 'Cold Chain', -5, 1.3),
  sticker('payment', 'Farm Gate', 6, 0.98),
  sticker('languages', 'Ripe', -4, 0.94),
  sticker('security', 'Night Watch', 5, 1.0),
  sticker('motion', 'Sunward', -6, 0.94),
  sticker('care', 'Late Keeper', 4, 1.22),
];

export const stickerOf = (id: StickerId): Sticker => stickers.find((s) => s.id === id) ?? stickers[0];
