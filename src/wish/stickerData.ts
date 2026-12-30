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
  /** `src` beside a copy for where it is shown small, sharp there on any screen. */
  srcSet: string;
  print: string;
}

const sticker = (id: StickerId, label: string, rotate: number, scale: number, width: number): Sticker => ({
  id,
  label,
  rotate,
  scale,
  src: asset(`stickers/${id}.webp`),
  srcSet: `${asset(`stickers/${id}-sm.webp`)} 300w, ${asset(`stickers/${id}.webp`)} ${width}w`,
  print: asset(`stickers/${id}-print.webp`),
});

export const stickers: Sticker[] = [
  sticker('speed', 'Cold Chain', -5, 1.3, 760),
  sticker('payment', 'Farm Gate', 6, 0.98, 581),
  sticker('languages', 'Ripe', -4, 0.94, 558),
  sticker('security', 'Night Watch', 5, 1.0, 599),
  sticker('motion', 'Sunward', -6, 0.94, 545),
  sticker('care', 'Late Keeper', 4, 1.22, 760),
];

export const stickerOf = (id: StickerId): Sticker => stickers.find((s) => s.id === id) ?? stickers[0];
