// The words painted inside the 3D juice scene (the can's label, the chalkboard, the names on the jars) in the current language.
// The scene is built inside a separate React renderer that does not see the page's language context, so Juicer hands the language
// over with setSceneLang() before the scene is mounted, and the texture builders read it from here.

import type { Lang } from '@/i18n';
import type { FruitId } from '@/theme/fruits';

let lang: Lang = 'en';
export const setSceneLang = (next: Lang) => {
  lang = next;
};

const pick = <T>(en: T, fr: T, ru: T): T => (lang === 'fr' ? fr : lang === 'ru' ? ru : en);

const LOCALE: Record<Lang, string> = { en: 'en-US', fr: 'fr-FR', ru: 'ru-RU' };

export const chalk = {
  title: () => pick('WISH OF THE DAY', 'SOUHAIT DU JOUR', 'ЖЕЛАНИЕ ДНЯ'),
  sub: () => pick('cold-pressed  ·  fresh  ·  today', 'pressé à froid  ·  frais  ·  du jour', 'холодный отжим  ·  свежее  ·  сегодня'),
  /** The juice name and a line about the person who picks it, per fruit. */
  rows: (): Record<FruitId, [string, string]> => ({
    orange: [
      pick('ORANGE', 'ORANGE', 'АПЕЛЬСИН'),
      pick('you are warm, sunny and a natural optimist', 'tu as de la chaleur, du soleil et un optimisme naturel', 'в тебе тепло, солнце и природный оптимизм'),
    ],
    watermelon: [
      pick('WATERMELON', 'PASTÈQUE', 'АРБУЗ'),
      pick('you are calm, generous and easy to love', 'tu as du calme, de la générosité et on t’aime facilement', 'в тебе спокойствие, щедрость, и тебя легко любить'),
    ],
    kiwi: [
      pick('KIWI', 'KIWI', 'КИВИ'),
      pick('you are curious, bold and a step ahead', 'tu as de la curiosité, de l’audace et un pas d’avance', 'в тебе любопытство, смелость и шаг вперёд'),
    ],
  }),
};

const JUICE: Record<FruitId, [string, string, string]> = {
  orange: ['Orange juice', 'jus d’orange', 'апельсиновый сок'],
  watermelon: ['Watermelon juice', 'jus de pastèque', 'арбузный сок'],
  kiwi: ['Kiwi juice', 'jus de kiwi', 'сок из киви'],
};

export const can = {
  title: () => pick('Wish of the day', 'Souhait du jour', 'Желание дня'),
  /** The small print under the wish: batch number, fruit and date. */
  print: (fruit: FruitId, day: number, now: Date) => {
    const [en, fr, ru] = JUICE[fruit];
    const date = now.toLocaleDateString(LOCALE[lang], { month: 'short', day: 'numeric' });
    const juice = pick(en, fr, ru);
    return pick(`batch no. ${day}  ·  ${juice}  ·  ${date}`, `lot n° ${day}  ·  ${juice}  ·  ${date}`, `партия № ${day}  ·  ${juice}  ·  ${date}`);
  },
  stamp: (): [string, string] => pick<[string, string]>(['COLD', 'PRESSED'], ['PRESSÉ', 'À FROID'], ['ХОЛОД', 'ОТЖИМ']),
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
