// The words painted inside the 3D juice scene (the can's label, the chalkboard, the names on the jars) in the current language.
// The scene is built inside a separate React renderer that does not see the page's language context, so Juicer hands the language
// over with setSceneLang() before the scene is mounted, and the texture builders read it from here.

import type { Lang } from '@/i18n';
import type { FruitId } from '@/theme/fruits';
import { recipes, type Recipe } from './recipes';

let lang: Lang = 'en';
export const setSceneLang = (next: Lang) => {
  lang = next;
};

const pick = <T>(en: T, fr: T, ru: T): T => (lang === 'fr' ? fr : lang === 'ru' ? ru : en);

const LOCALE: Record<Lang, string> = { en: 'en-US', fr: 'fr-FR', ru: 'ru-RU' };

export const chalk = {
  title: () => pick('PRESSED TO ORDER', 'PRESSÉ POUR TOI', 'ОТЖИМ НА ЗАКАЗ'),
  sub: () => pick('cold-pressed  ·  fresh  ·  today', 'pressé à froid  ·  frais  ·  du jour', 'холодный отжим  ·  свежее  ·  сегодня'),
  /** The juice name and what it is good for, per fruit. */
  rows: (): Record<FruitId, [string, string]> => ({
    orange: [
      pick('ORANGE', 'ORANGE', 'АПЕЛЬСИН'),
      pick('for energy that lasts all day', 'pour l’énergie de toute la journée', 'для энергии на весь день'),
    ],
    watermelon: [
      pick('WATERMELON', 'PASTÈQUE', 'АРБУЗ'),
      pick('for bold decisions', 'pour les décisions audacieuses', 'для смелых решений'),
    ],
    kiwi: [
      pick('KIWI', 'KIWI', 'КИВИ'),
      pick('for a fresh look at things', 'pour un regard neuf', 'для свежего взгляда'),
    ],
  }),
};

const JUICE: Record<FruitId, [string, string, string]> = {
  orange: ['Orange juice', 'jus d’orange', 'апельсиновый сок'],
  watermelon: ['Watermelon juice', 'jus de pastèque', 'арбузный сок'],
  kiwi: ['Kiwi juice', 'jus de kiwi', 'сок из киви'],
};

export const can = {
  title: (gold: Recipe | null) => {
    if (!gold) return pick('Wish of the day', 'Vœu du jour', 'Пожелание дня');
    return [pick('Copper wish', 'Vœu de cuivre', 'Медное пожелание'), pick('Golden wish', 'Vœu d’or', 'Золотое пожелание'), pick('Diamond wish', 'Vœu de diamant', 'Бриллиантовое пожелание')][gold.no - 1];
  },
  /** The small print under the wish: batch number, fruit and date. */
  print: (fruit: FruitId, day: number, now: Date) => {
    const [en, fr, ru] = JUICE[fruit];
    const date = now.toLocaleDateString(LOCALE[lang], { month: 'short', day: 'numeric' });
    const juice = pick(en, fr, ru);
    return pick(`batch no. ${day}  ·  ${juice}  ·  ${date}`, `lot n° ${day}  ·  ${juice}  ·  ${date}`, `партия № ${day}  ·  ${juice}  ·  ${date}`);
  },
  /** The same line on a can of metal: which secret recipe this is. */
  goldPrint: (recipe: Recipe) => {
    const n = recipes.length;
    return `${pick(`secret recipe ${recipe.no} of ${n}`, `recette secrète ${recipe.no} sur ${n}`, `тайный рецепт ${recipe.no} из ${n}`)}  ·  ${recipe.name[lang]}`;
  },
  goldStamp: (): [string, string] => pick<[string, string]>(['SECRET', 'RECIPE'], ['RECETTE', 'SECRÈTE'], ['ТАЙНЫЙ', 'РЕЦЕПТ']),
  stamp: (): [string, string] => pick<[string, string]>(['COLD', 'PRESSED'], ['PRESSÉ', 'À FROID'], ['ХОЛОДНЫЙ', 'ОТЖИМ']),
};

/** The rack of secret recipes. */
export const rack = {
  title: () => pick('SECRET RECIPES', 'RECETTES SECRÈTES', 'ТАЙНЫЕ РЕЦЕПТЫ'),
  name: (recipe: Recipe) => recipe.name[lang],
  takes: (n: number) => pick(`${n} STICKERS`, `${n} AUTOCOLLANTS`, `${n} СТИКЕРА`),
  band: () => pick('SECRET RECIPE', 'RECETTE SECRÈTE', 'ТАЙНЫЙ РЕЦЕПТ'),
};

/** Names on the jars of the shelf, in the same order as the English ones. */
export const shelfNames = (): string[][] =>
  pick(
    [
      ['lemon curd', 'wild honey', 'pineapple'],
      ['apricot', 'mango', 'orange'],
      ['strawberry', 'cherry', 'raspberry'],
      ['rose petal', 'peach', 'watermelon'],
      ['pear', 'kiwi', 'green apple'],
      ['lime', 'fresh mint', 'pistachio'],
    ],
    [
      ['crème de citron', 'miel sauvage', 'ananas'],
      ['abricot', 'mangue', 'orange'],
      ['fraise', 'cerise', 'framboise'],
      ['pétale de rose', 'pêche', 'pastèque'],
      ['poire', 'kiwi', 'pomme verte'],
      ['citron vert', 'menthe fraîche', 'pistache'],
    ],
    [
      ['лимонный курд', 'дикий мёд', 'ананас'],
      ['абрикос', 'манго', 'апельсин'],
      ['клубника', 'вишня', 'малина'],
      ['лепестки розы', 'персик', 'арбуз'],
      ['груша', 'киви', 'зелёное яблоко'],
      ['лайм', 'свежая мята', 'фисташка'],
    ],
  );
