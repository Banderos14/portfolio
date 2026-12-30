import { asset } from './projects';

// How the sites look on a phone and on a tablet, for whoever visits on one: slow films and pictures of their first moment, both made
// by fruit-reel/capture/cards.mjs. BearlyCopy is a Mac app and keeps its wide picture.
const FILMS = new Set(['tete_a_tete', 'soloway', 'nice_gadgets', 'nice_cafe', 'coffee_shop', 'mibike']);
/** The colour of each site along its top edge: the strip with the clock goes on in it. */
const BARS: Record<string, string> = {
  tete_a_tete: '#080806',
  soloway: '#f5f2ea',
  nice_gadgets: '#fdffff',
  nice_cafe: '#f2e8d5',
  coffee_shop: '#fdeab6',
  mibike: '#212322',
  portfolio: '#113046',
  game_2048: '#fbf8ef',
};

/** Where a tablet's page begins in another colour. */
const PAD_BARS: Record<string, string> = { mibike: '#252827' };

export interface Tall {
  image: string;
  srcSet: string;
  bar: string;
  /** The name of the film, without the ending (see components/Film). */
  film?: string;
}

export function tallOf(slug: string, held: 'phone' | 'pad' = 'phone'): Tall | null {
  const bar = held === 'pad' ? (PAD_BARS[slug] ?? BARS[slug]) : BARS[slug];
  if (!bar) return null;
  const at = held === 'pad' ? `tall/pad/${slug}` : `tall/${slug}`;
  const [small, large] = held === 'pad' ? [834, 1250] : [780, 1206];
  const image = asset(`/img/${at}.webp`);
  return { image, srcSet: `${asset(`/img/${at}-sm.webp`)} ${small}w, ${image} ${large}w`, bar, film: FILMS.has(slug) ? `/video/${at}` : undefined };
}
