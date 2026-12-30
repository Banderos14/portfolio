// The words of the Wish page. The can carries a wish for the visitor's day: the sticker gives its subject, the fruit its mood (the orange
// is warm, the watermelon bold, the kiwi fresh). What the stickers stand for, as plain requirements, goes to Anton with the contact form.

import type { Lang } from '@/i18n';
import type { FruitId } from '@/theme/fruits';
import type { StickerId } from './stickerData';

/** What each sticker asks of a site. */
export const features: Record<Lang, Record<StickerId, string>> = {
  en: {
    speed: 'fast loading',
    payment: 'online payments',
    languages: 'three languages',
    security: 'data protection',
    motion: '3D and animation',
    care: 'support after launch',
  },
  fr: {
    speed: 'chargement rapide',
    payment: 'paiement en ligne',
    languages: 'trois langues',
    security: 'protection des données',
    motion: '3D et animation',
    care: 'suivi après la mise en ligne',
  },
  ru: {
    speed: 'быстрая загрузка',
    payment: 'онлайн-оплата',
    languages: 'три языка',
    security: 'защита данных',
    motion: '3D и анимация',
    care: 'поддержка после запуска',
  },
};

const wishes: Record<Lang, Record<FruitId, Record<StickerId, string>>> = {
  en: {
    orange: {
      speed: 'May decisions come quickly today, and energy last until evening.',
      payment: 'May good work be valued today, and the day bring good news.',
      languages: 'May every conversation today lead to understanding.',
      security: 'May the day be calm, and the important things certain.',
      motion: 'May inspiration arrive on time, and work come easily.',
      care: 'May there be time today for work that matters and people who matter.',
    },
    watermelon: {
      speed: 'May one bold step today bring a big goal closer.',
      payment: 'May a bold decision pay off, and every agreement be a fair one.',
      languages: 'May a bold idea meet the people ready to support it.',
      security: 'May confidence prove stronger than any doubt today.',
      motion: 'May the most ambitious plan begin to move today.',
      care: 'May big goals leave room to notice what has already been achieved.',
    },
    kiwi: {
      speed: 'May a fresh look reveal a simple solution today.',
      payment: 'May the new day bring good opportunities and a worthy result.',
      languages: 'May a new acquaintance open new prospects today.',
      security: 'May a clear head and a good plan make the day a calm one.',
      motion: 'May today bring an idea worth returning to tomorrow.',
      care: 'May a full schedule leave room for rest and new strength.',
    },
  },
  fr: {
    orange: {
      speed: 'Que les décisions viennent vite et que l’énergie dure jusqu’au soir.',
      payment: 'Que le travail bien fait soit reconnu et que la journée apporte de bonnes nouvelles.',
      languages: 'Que chaque échange mène aujourd’hui à une vraie compréhension.',
      security: 'Que la journée soit sereine et l’essentiel assuré.',
      motion: 'Que l’inspiration arrive à temps et que le travail avance avec aisance.',
      care: 'Qu’il y ait du temps aujourd’hui pour l’essentiel et pour les proches.',
    },
    watermelon: {
      speed: 'Qu’un pas audacieux rapproche aujourd’hui un grand objectif.',
      payment: 'Qu’une décision audacieuse porte ses fruits et que chaque accord soit juste.',
      languages: 'Qu’une idée audacieuse trouve ceux qui sauront la soutenir.',
      security: 'Que la confiance l’emporte aujourd’hui sur tous les doutes.',
      motion: 'Que le projet le plus ambitieux se mette en mouvement aujourd’hui.',
      care: 'Que les grands objectifs laissent voir ce qui est déjà accompli.',
    },
    kiwi: {
      speed: 'Qu’un regard neuf révèle aujourd’hui une solution simple.',
      payment: 'Que ce nouveau jour apporte de belles occasions et un résultat à la hauteur.',
      languages: 'Qu’une nouvelle rencontre ouvre aujourd’hui de nouvelles perspectives.',
      security: 'Qu’un esprit clair et un bon plan rendent la journée sereine.',
      motion: 'Que naisse aujourd’hui une idée à retrouver demain avec plaisir.',
      care: 'Qu’un agenda bien rempli laisse une place au repos.',
    },
  },
  ru: {
    orange: {
      speed: 'Пусть решения приходят быстро, а энергии хватит на весь день.',
      payment: 'Пусть труд оценят по достоинству, а день принесёт хорошие новости.',
      languages: 'Пусть каждый разговор сегодня ведёт к взаимопониманию.',
      security: 'Пусть день пройдёт спокойно, а в главном будет уверенность.',
      motion: 'Пусть вдохновение придёт вовремя, а работа пойдёт легко.',
      care: 'Пусть сегодня найдётся время и для важных дел, и для близких.',
    },
    watermelon: {
      speed: 'Пусть смелый шаг сегодня приблизит большую цель.',
      payment: 'Пусть смелое решение окупится, а договорённости будут честными.',
      languages: 'Пусть смелая идея найдёт тех, кто готов её поддержать.',
      security: 'Пусть уверенность сегодня окажется сильнее любых сомнений.',
      motion: 'Пусть самый амбициозный замысел сегодня сдвинется с места.',
      care: 'Пусть большие цели не мешают ценить уже достигнутое.',
    },
    kiwi: {
      speed: 'Пусть свежий взгляд подскажет сегодня простое решение.',
      payment: 'Пусть новый день принесёт хорошие возможности и достойный результат.',
      languages: 'Пусть новое знакомство откроет сегодня новые перспективы.',
      security: 'Пусть ясная голова и точный план сделают день спокойным.',
      motion: 'Пусть сегодня появится идея, к которой захочется вернуться завтра.',
      care: 'Пусть в плотном графике останется место для отдыха и новых сил.',
    },
  },
};

const AND: Record<Lang, string> = { en: ' and ', fr: ' et ', ru: ' и ' };

/** What these stickers ask for, as one list; one stuck twice is said once. */
export function listFeatures(ids: StickerId[], lang: Lang): string {
  const parts = [...new Set(ids)].map((id) => features[lang][id]);
  const last = parts.pop() ?? '';
  // "3D and animation" has an "and" of its own: beside it a comma reads better
  const joint = parts.length && ![...parts, last].includes(features[lang].motion) ? AND[lang] : ', ';
  return parts.length ? parts.join(', ') + joint + last : last;
}

/** The wish of the day for this can: about one of its stickers, whichever comes up. */
export function wishOf(ids: StickerId[], fruit: FruitId, lang: Lang): string {
  return wishes[lang][fruit][ids[Math.floor(Math.random() * ids.length)] ?? 'speed'];
}
