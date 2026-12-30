import { stickerOf, type StickerId } from '@/wish/stickerData';

/** A picture on the desk of the first screen, on a phone: its middle in percent of the screen, its width in percent of the screen's. */
export interface PhoneCard {
  src: string;
  srcSet?: string;
  alt: string;
  x: number;
  y: number;
  w: number;
  /** Its form, width to height. The sites as a phone shows them stand upright, the others lie. */
  ratio?: string;
  rotate: number;
  /** How near it lies: the nearer, the further it goes when the desk is pulled. */
  depth: number;
  bare?: boolean;
}

const UP = '3 / 4';
const tall = (slug: string) => `/img/desk/tall/${slug}.webp`;
const sticker = (id: StickerId) => {
  const { src, srcSet, label } = stickerOf(id);
  return { src, srcSet, alt: label, bare: true };
};

// Scattered over the whole screen as on a desk, with no rows: beside the words two of them only look in from the edges. The desk goes on past the
// screen on every side, and what lies there is found by pulling it.
export const PHONE_DESK: PhoneCard[] = [
  { ...sticker('speed'), x: 43, y: 28.5, w: 15, rotate: -10, depth: 0.5 },
  { ...sticker('payment'), x: 61, y: 83, w: 14, rotate: 8, depth: 0.55 },
  { ...sticker('motion'), x: 118, y: 27, w: 16, rotate: -6, depth: 0.6 },
  { ...sticker('care'), x: -20, y: 58, w: 16, rotate: 9, depth: 0.6 },
  // on the screen
  { src: '/img/desk/tete.webp', alt: 'Tête-à-Tête Theatre', x: 25, y: 16, w: 38, rotate: -3, depth: 1 },
  { src: tall('nice_cafe'), alt: 'SAVVA on a phone', x: 86, y: 18.5, w: 24, ratio: UP, rotate: 4, depth: 1.15 },
  { src: tall('nice_gadgets'), alt: 'Nice Gadgets on a phone', x: 62, y: 28, w: 18, ratio: UP, rotate: -4, depth: 0.85 },
  { src: '/img/desk/portrait.webp', alt: 'Portrait of Anton', x: 5, y: 29.5, w: 25, ratio: '1 / 1', rotate: -5, depth: 0.75 },
  { src: tall('soloway'), alt: 'Soloway on a phone', x: -3.5, y: 45.5, w: 22, ratio: UP, rotate: 3, depth: 1.05 },
  { src: tall('mibike'), alt: 'MiBike on a phone', x: 103.5, y: 50, w: 22, ratio: UP, rotate: -4, depth: 1.1 },
  { src: tall('coffee_shop'), alt: 'Brewhaus on a phone', x: 9, y: 70.5, w: 24, ratio: UP, rotate: -3, depth: 1.1 },
  { src: '/img/desk/bearlycopy.webp', alt: 'BearlyCopy at the notch of a MacBook', x: 91, y: 67.5, w: 34, rotate: 3, depth: 1 },
  { src: '/img/desk/portfolio.webp', alt: 'Portfolio v1', x: 83, y: 81, w: 31, rotate: -3, depth: 0.9 },
  { src: '/img/desk/game_2048.webp', alt: '2048 game', x: 36, y: 85, w: 23, rotate: 4, depth: 0.95 },
  // past its edges
  { src: '/img/desk/soloway.webp', alt: 'Soloway', x: -33, y: 14, w: 38, rotate: 4, depth: 1 },
  { src: tall('tete_a_tete'), alt: 'Tête-à-Tête Theatre on a phone', x: -36, y: 36, w: 25, ratio: UP, rotate: -3, depth: 1.1 },
  { src: '/img/desk/nice_gadgets.webp', alt: 'Nice Gadgets', x: -33, y: 71, w: 40, rotate: 3, depth: 1.05 },
  { src: '/img/desk/mibike.webp', alt: 'MiBike', x: -24, y: 91, w: 38, rotate: -4, depth: 1 },
  { src: '/img/desk/savva.webp', alt: 'SAVVA', x: 137, y: 12, w: 40, rotate: -3, depth: 1.1 },
  { src: '/img/desk/brewhaus.webp', alt: 'Brewhaus', x: 138, y: 40, w: 36, rotate: 4, depth: 1 },
  { src: tall('portfolio'), alt: 'Portfolio v1 on a phone', x: 134, y: 72, w: 24, ratio: UP, rotate: 3, depth: 1.05 },
  { src: tall('game_2048'), alt: '2048 on a phone', x: 104, y: 97, w: 22, ratio: UP, rotate: -5, depth: 1.1 },
  { src: '/img/desk/tall/autumn.webp', alt: 'Anton as a small boy among autumn leaves', x: 50, y: -9, w: 30, ratio: '4 / 3', rotate: 3, depth: 1 },
  { src: '/img/desk/tall/sky.webp', alt: 'Blue sky with white clouds', x: 56, y: 109, w: 30, ratio: '4 / 3', rotate: -3, depth: 1 },
];
