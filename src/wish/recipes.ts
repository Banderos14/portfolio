// The secret of the Wish page: a few mixes of two, three and four stickers are recipes. A fruit carrying exactly those (in any order, each
// as many times as you like) gives a golden can with words of its own. The recipes found are remembered in this browser.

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
    name: { en: 'Gold reserve', fr: 'Réserve d’or', ru: 'Золотой запас' },
    hint: { en: 'Money comes in at the gate, and an owl keeps quiet about it.', fr: 'L’argent entre par le portail, et une chouette n’en dit rien.', ru: 'Деньги входят через ворота, а сова об этом молчит.' },
    wish: {
      en: 'A site that earns while you sleep and tells nobody how much.',
      fr: 'Un site qui gagne pendant que tu dors et ne dit à personne combien.',
      ru: 'Сайт, который зарабатывает, пока ты спишь, и никому не говорит сколько.',
    },
  },
  {
    id: 'mercury',
    no: 2,
    mix: ['speed', 'motion', 'languages'],
    name: { en: 'Quicksilver', fr: 'Vif-argent', ru: 'Ртуть' },
    hint: { en: 'Cold as a chain, turned to the light, ripe in three tongues.', fr: 'Froid comme une chaîne, tourné vers la lumière, mûr en trois langues.', ru: 'Холодный, как цепь, повёрнут к свету и спелый на трёх языках.' },
    wish: {
      en: 'A site that puts on a show in three languages and keeps nobody waiting.',
      fr: 'Un site qui fait le spectacle en trois langues sans faire attendre personne.',
      ru: 'Сайт, который устраивает представление на трёх языках и никого не заставляет ждать.',
    },
  },
  {
    id: 'grandcru',
    no: 3,
    mix: ['payment', 'security', 'languages', 'care'],
    name: { en: 'Grand cru', fr: 'Grand cru', ru: 'Гран-крю' },
    hint: { en: 'All of No. 1, said in three tongues and kept long after the harvest.', fr: 'Tout le n° 1, dit en trois langues et gardé longtemps après la récolte.', ru: 'Весь № 1, сказанный на трёх языках и сохранённый надолго после урожая.' },
    wish: {
      en: 'A shop the whole world trusts, still fresh in ten years.',
      fr: 'Une boutique en qui le monde entier a confiance, encore fraîche dans dix ans.',
      ru: 'Магазин, которому доверяет весь мир и который свеж даже через десять лет.',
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
