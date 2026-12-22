export type FruitId = 'orange' | 'watermelon' | 'kiwi';

export interface Fruit {
  id: FruitId;
  name: string;
  line: string;
}

export const fruits: Fruit[] = [
  { id: 'orange', name: 'Orange', line: 'Juicy, sharp, round.' },
  { id: 'watermelon', name: 'Watermelon', line: 'Loud, cold, summer.' },
  { id: 'kiwi', name: 'Kiwi', line: 'Fuzzy outside, green inside.' },
];

export const DEFAULT_FRUIT: FruitId = 'orange';

// Mirrors --dark and --paper in styles/tokens.scss. Motion interpolates colour
// strings in JS, so these cannot be read from CSS variables at render time.
export const DARK = '#141414';
export const PAPER = '#ffffff';
export const INK = '#141414';
