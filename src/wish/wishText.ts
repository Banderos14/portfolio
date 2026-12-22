// The wish is built from the stickers on the fruit: each sticker brings one idea, the first and the last stuck ones are
// joined by a template. Every idea has six ways to say it, and the set in use changes every five days by the calendar:
// inside one period the same stickers always give the same wish, and a few days later a new one.

import type { Lang } from '@/i18n';
import { wishFr, wishRu, type WishLang } from '@/i18n/wish';

interface Idea {
  /** Reads after "Today:" */
  now: string[];
  /** Reads after "Then" or "and" */
  later: string[];
}

const ideas: Record<string, Idea> = {
  base: {
    now: ['stand on your own base', 'find your footing before you move', 'keep one thing steady, whatever shakes', 'set your feet and look around', 'be the calm part of the room', 'put your weight on what is already solid'],
    later: ['keep your calm like it is a skill', 'let the rush pass you by', 'hold your ground without a fight', 'breathe out before you answer', 'stay level when others tilt', 'move only when you are ready'],
  },
  cocoa: {
    now: ['make something warm and sit with it', 'give yourself ten slow minutes', 'pour a warm cup and do nothing else', 'let the day be soft for an hour', 'be your own cosy corner', 'choose the comfortable option, on purpose'],
    later: ['wrap up and enjoy the quiet', 'let the warm thing last', 'leave the noise outside', 'save a little warmth for later', 'sip, do not rush', 'enjoy the pause, you earned it'],
  },
  honey: {
    now: ['ask for what your work is worth', 'name your price out loud', 'say thank you and mean the number', 'value your hours like someone else would', 'raise one quote, just a little', 'stop giving the sweet things away'],
    later: ['let the sweet things cost something', 'be generous where it counts', 'take the fair deal, not the quick one', 'keep a little for yourself', 'trade fairly and sleep well', 'make your best work worth the wait'],
  },
  rich: {
    now: ['aim a little higher than yesterday', 'ask for the bigger thing', 'plan the next step, not only today', 'invest an hour in yourself', 'raise the bar by one notch', 'dream in numbers you like'],
    later: ['try, and stay kind while trying', 'enjoy the climb as well as the view', 'share a little of the good luck', 'keep your feet on the ground', 'count what you have, too', 'be rich in time first'],
  },
  easy: {
    now: ['do it the easy way, on purpose', 'pick the simple version first', 'skip the clever trick', 'let the first draft be rough', 'make it work before you make it pretty', 'choose boring and finish early'],
    later: ['trust that real talk is enough', 'keep it plain and clear', 'leave the hard way for another day', 'enjoy the time you saved', 'say it with fewer words', 'let simple be the finished thing'],
  },
  shame: {
    now: ['say no to the thing that feels wrong', 'trust the small itch in your gut', 'refuse the shortcut that bothers you', 'speak up about the thing everyone skips', 'protect your standards, kindly', 'turn down one bad idea politely'],
    later: ['stand up for the small details', 'be proud of the careful work', 'let your name mean something', 'fix the thing nobody asked about', 'hold the line, gently', 'keep what you are proud of'],
  },
  machine: {
    now: ['show your work to someone else', 'let a friend try your thing', 'send the demo before it feels ready', 'ask for one honest review', 'put it online, even small', 'let your project meet a stranger'],
    later: ['let it run on a machine that is not yours', 'let it live without you for a day', 'watch it work and say nothing', 'trust it to survive a real user', 'leave it running and go outside', 'let the machine do the boring part'],
  },
  friday: {
    now: ['leave the risky thing for Monday', 'do not touch what works', 'save the big change for a calm day', 'close the risky ticket', 'let the weekend start on time', 'pick the safe release'],
    later: ['close the laptop before the weekend starts', 'go home when it is time', 'rest like a release depends on it', 'forget the pager for two days', 'let it be good enough until Monday', 'enjoy a quiet inbox'],
  },
  shipit: {
    now: ['ship the small thing', 'press publish on the finished part', 'stop polishing and share it', 'send it before lunch', 'release the ugly first version', 'let the work leave the building'],
    later: ['press the button you have been staring at', 'learn from what comes back', 'celebrate for one minute, then continue', 'keep shipping, one step at a time', 'let it be seen', 'ship it again, a little better'],
  },
  notfound: {
    now: ['look for the thing you thought was lost', 'check the place you already looked', 'forgive yourself for losing one thing', 'retrace your steps slowly', 'ask for the missing piece', 'accept that some links are broken'],
    later: ['make peace with one missing piece', 'build around the gap, not into it', 'let the lost thing find you', 'redirect your energy to what exists', 'leave a polite message for later', 'find something better on the way'],
  },
  bug: {
    now: ['call that bug a feature and write it down', 'poke the weird thing for ten minutes', 'forgive one small mistake', 'laugh at the strange error', 'find the root, not the symptom', 'note the odd behaviour and move on'],
    later: ['find the bug you have been avoiding', 'fix the one that bugs you most', 'thank the bug for teaching you', 'leave the tests a little greener', 'let the small bugs stay small', 'sleep on the hard one'],
  },
  coffee: {
    now: ['drink something warm slowly', 'make the first cup a quiet one', 'taste your drink for once', 'sit down for the break', 'give your hands something warm', 'step away from the screen with a cup'],
    later: ['take a real break, not a scroll', 'look out of a window for a minute', 'finish the cup before you reply', 'let the break be a break', 'come back with fresh eyes', 'walk once around the block'],
  },
  tabs: {
    now: ['close forty-six tabs and keep the one that matters', 'keep only the tab you need', 'bookmark the rest and breathe', 'clear the screen, clear the head', 'close what you will never read', 'give one task the whole window'],
    later: ['finish one thing before opening the next', 'open fewer doors and walk through one', 'let one thing be done today', 'give the next task a clean start', 'stay with one idea till it ends', 'keep your attention in one place'],
  },
  undo: {
    now: ['undo one worry', 'take back a sharp word', 'press undo on a heavy thought', 'forgive yesterday, it is done', 'rewind to the good part', 'let an old plan go'],
    later: ['let yourself take one thing back', 'start the page again, lighter', 'redo something you love', 'accept that nothing is final', 'save a new version of yourself', 'try again with softer hands'],
  },
};

const fallback: Idea = { now: ['do one small kind thing'], later: ['let it be enough'] };

const templates: Array<(a: string, b: string) => string> = [
  (a, b) => `Today: ${a}. Then ${b}.`,
  (a, b) => `First ${a}, and ${b}.`,
  (a, b) => `Make it count: ${a}. After that, ${b}.`,
  (a, b) => `Start by trying to ${a}. End by trying to ${b}.`,
];

const single: Array<(a: string) => string> = [(a) => `Today: ${a}. Just that.`, (a) => `Just for today: ${a}.`];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A new set of wishes every five days. */
const PERIOD_DAYS = 5;
const periodOf = (now: number) => Math.floor(now / (PERIOD_DAYS * 86400000));

/** A small stable hash: the same text and period always give the same number. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Build the wish from the sticker ids in the order they were stuck on; it holds for five days, then changes.
 * The seed does not depend on the language, so the same stickers give the same line (the same idea, the same template) in all three.
 */
export function makeWish(ids: string[], lang: Lang = 'en', now: number = Date.now()): string {
  const set: WishLang = lang === 'fr' ? wishFr : lang === 'ru' ? wishRu : { ideas, fallback, templates, single };
  const period = periodOf(now);
  const seed = hash(`${period}:${ids.join(',')}`);
  const first = set.ideas[ids[0]] ?? set.fallback;
  const a = first.now[seed % first.now.length];
  if (ids.length < 2 || ids[0] === ids[ids.length - 1]) {
    return cap(set.single[(seed >>> 3) % set.single.length](a));
  }
  const last = set.ideas[ids[ids.length - 1]] ?? set.fallback;
  const b = last.later[(seed >>> 5) % last.later.length];
  return cap(set.templates[(seed >>> 7) % set.templates.length](a, b));
}
