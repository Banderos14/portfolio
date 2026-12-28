import { asset } from '@/data/projects';

// The sounds of the Wish page: a sticker pressed on and peeled off, the can getting its sleeve and its label, and the bells of a golden
// can. They are modelled on what makes the real ones (paper slapping skin, glue letting go in tiny jerks, a thin tin wall ringing) and
// were worked out sample by sample, see media-originals/sounds. Ordinary audio elements play them: Web Audio would be the obvious
// tool, but starting it stops the whole page for a tenth of a second or more, just as the first sticker lands.

interface Sounds {
  /** Four of them: no two stickers in a row sound the same, and none cuts the last one off. */
  stick: HTMLAudioElement[];
  peel: HTMLAudioElement;
  sleeve: HTMLAudioElement;
  label: HTMLAudioElement;
  gold: HTMLAudioElement;
}
let sounds: Sounds | null = null;
let turn = 0;

const load = (name: string) => {
  const a = new Audio(asset(`sounds/${name}.mp3`));
  a.preload = 'auto';
  return a;
};

/** Fetch them all ahead of time. */
export function prepareSounds(): Sounds {
  sounds ??= {
    stick: [1, 2, 3, 4].map((n) => load(`stick-${n}`)),
    peel: load('peel'),
    sleeve: load('sleeve'),
    label: load('label'),
    gold: load('gold'),
  };
  return sounds;
}

// sound is a flourish: a browser that refuses it changes nothing
const play = (a: HTMLAudioElement) => {
  a.muted = false;
  a.currentTime = 0;
  void a.play().catch(() => undefined);
};

export function playStick() {
  const { stick } = prepareSounds();
  play(stick[turn++ % stick.length]);
}
export const playPeel = () => play(prepareSounds().peel);
export const playSleeve = () => play(prepareSounds().sleeve);
export const playLabel = () => play(prepareSounds().label);
export const playGold = () => play(prepareSounds().gold);

/** Called from the press of the button: some browsers only allow a later sound if it was once started by a press. */
export function allowLater() {
  const { stick, sleeve, label, gold } = prepareSounds();
  [...stick, sleeve, label, gold].forEach((a) => {
    if (!a.paused) return;
    a.muted = true;
    const silent = () => {
      // unless it has been called for in the meantime
      if (!a.muted) return;
      a.pause();
      a.muted = false;
    };
    a.play().then(silent, silent);
  });
}
