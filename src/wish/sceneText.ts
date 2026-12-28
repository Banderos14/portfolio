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
  /** The juice name and the character it gives a site, per fruit. */
  rows: (): Record<FruitId, [string, string]> => ({
    orange: [
      pick('ORANGE', 'ORANGE', 'АПЕЛЬСИН'),
      pick('for sites that greet you warmly', 'pour les sites qui accueillent avec chaleur', 'для сайтов, которые встречают тепло'),
    ],
    watermelon: [
      pick('WATERMELON', 'PASTÈQUE', 'АРБУЗ'),
      pick('for sites that are not afraid to stand out', 'pour les sites qui osent se démarquer', 'для сайтов, которые не боятся выделиться'),
    ],
    kiwi: [
      pick('KIWI', 'KIWI', 'КИВИ'),
      pick('for sites that feel fresh every time', 'pour les sites toujours aussi frais', 'для сайтов, которые всегда свежи'),
    ],
  }),
};

const JUICE: Record<FruitId, [string, string, string]> = {
  orange: ['Orange juice', 'jus d’orange', 'апельсиновый сок'],
  watermelon: ['Watermelon juice', 'jus de pastèque', 'арбузный сок'],
  kiwi: ['Kiwi juice', 'jus de kiwi', 'сок из киви'],
};

export const can = {
  title: (gold: boolean) => (gold ? pick('Golden recipe', 'Recette en or', 'Золотой рецепт') : pick('Recipe for a site', 'Recette d’un site', 'Рецепт сайта')),
  /** The small print under the wish: batch number, fruit and date. */
  print: (fruit: FruitId, day: number, now: Date) => {
    const [en, fr, ru] = JUICE[fruit];
    const date = now.toLocaleDateString(LOCALE[lang], { month: 'short', day: 'numeric' });
    const juice = pick(en, fr, ru);
    return pick(`batch no. ${day}  ·  ${juice}  ·  ${date}`, `lot n° ${day}  ·  ${juice}  ·  ${date}`, `партия № ${day}  ·  ${juice}  ·  ${date}`);
  },
  /** The same line on a golden can: which secret recipe this is. */
  goldPrint: (recipe: Recipe) => {
    const n = recipes.length;
    return `${pick(`secret recipe ${recipe.no} of ${n}`, `recette secrète ${recipe.no} sur ${n}`, `тайный рецепт ${recipe.no} из ${n}`)}  ·  ${recipe.name[lang]}`;
  },
  goldStamp: (): [string, string] => pick<[string, string]>(['SECRET', 'RECIPE'], ['RECETTE', 'SECRÈTE'], ['ТАЙНЫЙ', 'РЕЦЕПТ']),
  stamp: (): [string, string] => pick<[string, string]>(['COLD', 'PRESSED'], ['PRESSÉ', 'À FROID'], ['ХОЛОД', 'ОТЖИМ']),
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
