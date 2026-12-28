// What the can says. The fruit gives the site its character, every sticker one thing the site can do; together they read as one
// plain sentence, in the order the stickers were put on.

import type { Lang } from '@/i18n';
import type { FruitId } from '@/theme/fruits';
import type { StickerId } from './stickerData';

const character: Record<Lang, Record<FruitId, string>> = {
  en: { orange: 'A warm site that', watermelon: 'A bold site that', kiwi: 'A fresh site that' },
  fr: { orange: 'Un site chaleureux qui', watermelon: 'Un site audacieux qui', kiwi: 'Un site frais qui' },
  ru: { orange: 'Тёплый сайт, который', watermelon: 'Смелый сайт, который', kiwi: 'Свежий сайт, который' },
};

export const abilities: Record<Lang, Record<StickerId, string>> = {
  en: {
    speed: 'opens in a blink',
    payment: 'takes payments',
    languages: 'speaks three languages',
    security: 'keeps data safe',
    motion: 'moves in 3D',
    care: 'is looked after once live',
  },
  fr: {
    speed: 's’ouvre en un clin d’œil',
    payment: 'encaisse les paiements',
    languages: 'parle trois langues',
    security: 'protège les données',
    motion: 's’anime en 3D',
    care: 'reste suivi après sa mise en ligne',
  },
  ru: {
    speed: 'открывается мгновенно',
    payment: 'принимает оплату',
    languages: 'говорит на трёх языках',
    security: 'бережёт данные',
    motion: 'оживает в 3D',
    care: 'не остаётся без присмотра после запуска',
  },
};

const AND: Record<Lang, string> = { en: ' and ', fr: ' et ', ru: ' и ' };

/** The sentence for these stickers; one stuck twice is said once. */
export function describeSite(ids: StickerId[], fruit: FruitId, lang: Lang): string {
  const parts = [...new Set(ids)].map((id) => abilities[lang][id]);
  const last = parts.pop() ?? '';
  return `${character[lang][fruit]} ${parts.length ? parts.join(', ') + AND[lang] : ''}${last}.`;
}
