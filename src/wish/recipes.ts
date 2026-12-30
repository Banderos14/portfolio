// The secret of the Wish page: a few mixes of two, three and four stickers are recipes. A fruit carrying exactly those (in any order, each
// as many times as you like) gives a can of bronze, silver or gold (metals.ts) with words of its own. The recipes found are remembered in this browser.

import type { Lang } from '@/i18n';
import type { StickerId } from './stickerData';

type Words = Record<Lang, string>;

export interface Recipe {
  id: string;
  /** Its number on the can, from 1. */
  no: number;
  /** The stickers it takes, neither more nor fewer. */
  mix: StickerId[];
  name: Words;
  /** A riddle for those who have not found it. */
  hint: Words;
  wish: Words;
}

export const recipes: Recipe[] = [
  {
    id: 'reserve',
    no: 1,
    mix: ['payment', 'security'],
    name: { en: 'Solid reserve', fr: 'Réserve solide', ru: 'Надёжный запас' },
    hint: { en: 'Money comes in at the gate, and an owl keeps quiet about it.', fr: 'L’argent entre par le portail, et une chouette n’en dit rien.', ru: 'Деньги входят через ворота, а сова об этом молчит.' },
    wish: {
      en: 'May every effort bring profit, and all that is valuable stay well protected.',
      fr: 'Que chaque effort porte ses fruits et que tout ce qui a de la valeur reste protégé.',
      ru: 'Пусть труд приносит прибыль, а всё ценное остаётся под надёжной защитой.',
    },
  },
  {
    id: 'mercury',
    no: 2,
    mix: ['speed', 'motion', 'languages'],
    name: { en: 'Quicksilver', fr: 'Vif-argent', ru: 'Живое серебро' },
    hint: { en: 'Cold as a chain, turned to the light, ripe in three tongues.', fr: 'Froid comme une chaîne, tourné vers la lumière, mûr en trois langues.', ru: 'Холодный, как цепь, повёрнут к свету и спелый на трёх языках.' },
    wish: {
      en: 'May ideas quickly turn into results, and new opportunities open in any country.',
      fr: 'Que les idées deviennent vite des résultats et que chaque pays offre de nouvelles occasions.',
      ru: 'Пусть идеи быстро становятся результатом, а возможности открываются в любой стране.',
    },
  },
  {
    id: 'grandcru',
    no: 3,
    mix: ['payment', 'security', 'languages', 'care'],
    name: { en: 'Gold standard', fr: 'Étalon-or', ru: 'Золотой стандарт' },
    hint: { en: 'All of No. 1, said in three tongues and kept long after the harvest.', fr: 'Tout le n° 1, dit en trois langues et gardé longtemps après la récolte.', ru: 'Весь № 1, сказанный на трёх языках и сохранённый надолго после урожая.' },
    wish: {
      en: 'May today’s work become the foundation of success for many years.',
      fr: 'Que le travail d’aujourd’hui devienne la base d’une réussite durable.',
      ru: 'Пусть сегодняшняя работа станет основой успеха на долгие годы.',
    },
  },
];

/** The recipe these stickers make, if they make one. */
export function findRecipe(ids: StickerId[]): Recipe | null {
  const used = new Set(ids);
  return recipes.find((r) => r.mix.length === used.size && r.mix.every((id) => used.has(id))) ?? null;
}

const KEY = 'wish-recipes';

export function found(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? recipes.filter((r) => list.includes(r.id)).map((r) => r.id) : [];
  } catch {
    return [];
  }
}

/** How many recipes this visitor has found, counting the one just made. */
export function countFound(made: Recipe | null): number {
  const all = new Set(found());
  if (made) {
    all.add(made.id);
    try {
      localStorage.setItem(KEY, JSON.stringify([...all]));
    } catch {
      // storage is closed: the find still counts for this can
    }
  }
  return all.size;
}
