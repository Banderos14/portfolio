import type { Recipe } from './recipes';

// What a can turns into when its stickers are a secret recipe: bronze for two of them, silver for three, gold for four.
// Everything that changes colour with it, on the can and in the rack, is taken from here.

export interface Metal {
  /** The sleeve, from its shoulder to its foot; the rays on it, by turns; the bands at both ends and the thin rims beside them. */
  top: string;
  bottom: string;
  rays: string[];
  band: string;
  rim: string;
  /** The frame and the stamp on the paper label, and the paper itself. */
  line: string;
  paper: string;
  /** The bare parts. */
  body: string;
  lid: string;
  tab: string;
  bore: string;
  straw: [string, string];
  /** The light on it, as it changes and afterwards. */
  light: string;
  /** How much of that light it takes. */
  glow: number;
}

const bronze: Metal = {
  top: '#cf8148',
  bottom: '#8f4f24',
  rays: ['rgba(255,214,186,0.3)'],
  band: '#6f2f16',
  rim: '#ffd9bf',
  line: '#8a3f1f',
  paper: '#efd3bb',
  body: '#cd8a58',
  lid: '#c28050',
  tab: '#ecb98c',
  bore: '#8a4a2e',
  straw: ['#b45a30', '#ffd9c0'],
  light: '#ffab78',
  glow: 0.85,
};

const gold: Metal = {
  top: '#ffb92e',
  bottom: '#f28f0c',
  rays: ['rgba(255,244,205,0.34)'],
  band: '#a9690a',
  rim: '#fff0c0',
  line: '#a86a08',
  paper: '#f3dfa6',
  body: '#f2c045',
  lid: '#eebf55',
  tab: '#ffe09a',
  bore: '#b98a2c',
  straw: ['#d98a10', '#ffdf8a'],
  light: '#ffcc6b',
  glow: 1,
};

const silver: Metal = {
  top: '#f4f8fc',
  bottom: '#c3d3e2',
  rays: ['rgba(255,255,255,0.7)', 'rgba(150,180,206,0.3)'],
  band: '#8fa6bb',
  rim: '#ffffff',
  line: '#6f8aa3',
  paper: '#f3f5f7',
  body: '#eef4f9',
  lid: '#e6eef6',
  tab: '#ffffff',
  bore: '#9fb0c0',
  straw: ['#9db9d2', '#ffffff'],
  light: '#dcefff',
  glow: 0.75,
};

const METALS = [bronze, silver, gold];
export const metalOf = (recipe: Recipe): Metal => METALS[recipe.no - 1] ?? gold;
