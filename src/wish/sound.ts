import { asset } from '@/data/projects';

// The one sound of the site: a soft, neutral knock as a sticker lands on the fruit (made by media-originals/sounds/soft.cjs; the sounds
// that were taken out are kept there too). Ordinary audio elements play it: Web Audio would be the obvious tool, but starting it stops
// the whole page for a tenth of a second or more, just as the first sticker lands.

/** Four of them, a shade apart in pitch: none cuts the last one off. */
let knocks: HTMLAudioElement[] | null = null;
let turn = 0;

/** Fetch them ahead of time. */
export function prepareSounds(): HTMLAudioElement[] {
  knocks ??= [1, 2, 3, 4].map((n) => {
    const a = new Audio(asset(`sounds/stick-${n}.mp3`));
    a.preload = 'auto';
    return a;
  });
  return knocks;
}

export function playStick() {
  const all = prepareSounds();
  const a = all[turn++ % all.length];
  a.currentTime = 0;
  // sound is a flourish: a browser that refuses it changes nothing
  void a.play().catch(() => undefined);
}
