// The stickers: ready pictures (public/stickers/...). Each is used both as a draggable <img> and as a texture decal on the fruit.

import { asset } from '@/data/projects';

const sticker = (name: string) => asset(`stickers/${name}.webp`);

export interface Sticker {
  id: string;
  label: string;
  svg: string;
  rotate: number;
  /** A ready picture (public/stickers/...) instead of the drawn SVG. */
  src?: string;
}

export const stickers: Sticker[] = [
  { id: 'base', label: 'Це база', rotate: -5, svg: '', src: sticker('base') },
  { id: 'cocoa', label: 'Cocoa cat', rotate: 6, svg: '', src: sticker('cocoa') },
  { id: 'honey', label: 'No money, no honey', rotate: -4, svg: '', src: sticker('honey') },
  { id: 'rich', label: 'Get rich or die trying', rotate: 5, svg: '', src: sticker('rich') },
  { id: 'easy', label: 'Easy, easy', rotate: -6, svg: '', src: sticker('easy') },
  { id: 'shame', label: 'Це ганьба, панове', rotate: 4, svg: '', src: sticker('shame') },
];

export const stickerUrl = (s: Sticker) => s.src ?? `data:image/svg+xml;utf8,${encodeURIComponent(s.svg)}`;
