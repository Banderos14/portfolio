import { asset } from './projects';

// How the sites look on a phone, for whoever visits on one: slow films and pictures of their first moment, both made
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

export interface Tall {
  image: string;
  srcSet: string;
  bar: string;
  /** The name of the film, without the ending (see components/Film). */
  film?: string;
}

export function tallOf(slug: string): Tall | null {
  const bar = BARS[slug];
  if (!bar) return null;
  const image = asset(`/img/tall/${slug}.webp`);
  return { image, srcSet: `${asset(`/img/tall/${slug}-sm.webp`)} 780w, ${image} 1206w`, bar, film: FILMS.has(slug) ? `/video/tall/${slug}` : undefined };
}
