import { asset } from '@/data/projects';
import type { FruitId } from '@/theme/fruits';
import { T_CLOSE, T_HIT, wallAt } from './film';
import * as buffers from './soundBuffers';

// The sounds of the Wish page, all of them quiet: a sticker pressed onto the fruit, one lifted off, and the film's own soundtrack, one
// finished mix for each fruit (made by media-originals/sounds/touch.cjs and film.cjs). Ordinary audio elements play them: Web Audio would
// be the obvious tool, but starting it stops the whole page for a tenth of a second or more, just as the first sticker lands. On a phone it is the
// other way round, and there it is Web Audio (soundBuffers.ts).

const PHONE = window.matchMedia('(hover: none)').matches;
/** To be called in a touch of the page: a phone lets nothing be heard before. */
export const wakeSound = () => PHONE && buffers.wake();
/** The page has been left. */
export const sleepSound = () => PHONE && buffers.sleep();

const STARTS = 0.22; // a player asked to play is heard only about this much later
const LEAD = 0.5; // the soundtrack begins with this much silence: LEAD in film.cjs

const make = (name: string) => {
  const a = new Audio(asset(`sounds/${name}.mp3`));
  a.preload = 'auto';
  return a;
};
// sound is a flourish: a browser that refuses it changes nothing
const play = (a: HTMLAudioElement) => void a.play().catch(() => undefined);

/** A few takes of one sound, a shade apart in pitch: none cuts the last one off. */
function takes(...names: string[]) {
  let all: HTMLAudioElement[] | null = null;
  let turn = 0;
  const ready = () => (all ??= names.map(make));
  if (PHONE) return { ready: () => void names.forEach(buffers.load), next: () => buffers.play(names[turn++ % names.length]) };
  const next = () => {
    const list = ready();
    const a = list[turn++ % list.length];
    a.currentTime = 0;
    play(a);
  };
  return { ready, next };
}

const sticks = takes('stick-1', 'stick-2', 'stick-3', 'stick-4');
const offs = takes('off');
const taps = takes('tap-1', 'tap-2', 'tap-3');
const golds = takes('gold');

/** Fetch them ahead of time. */
export const prepareSounds = () => {
  if (PHONE) buffers.setUp();
  [sticks, offs, taps].forEach((s) => s.ready());
};
/** A sticker lands on the fruit. */
export const playStick = sticks.next;
/** One is taken off it again. */
export const playOff = offs.next;
/** One of them goes onto the can, in the film. */
export const playTap = taps.next;
/** A secret recipe turns the can to gold. */
export const playGold = golds.next;

// ───────────────────────────── the film's soundtrack ─────────────────────────────
const tracks = new Map<FruitId, HTMLAudioElement>();
let now: HTMLAudioElement | null = null;
let fading = 0;

const trackOf = (fruit: FruitId) => {
  let a = tracks.get(fruit);
  if (!a) {
    a = make(`film-${fruit}`);
    // it is hurried or held back by a hair to stay with the picture: plainly, as a tape would be
    a.preservesPitch = false;
    tracks.set(fruit, a);
  }
  return a;
};
export const prepareFilmSound = (fruit: FruitId) => {
  if (!PHONE) return void trackOf(fruit);
  void buffers.load(`film-${fruit}`);
  golds.ready();
};
// a phone: whose soundtrack is being played
let playing: FruitId | null = null;

/** Call it in the press of the button itself: Safari lets a sound play later only if it was started once by a hand. */
export function armFilmSound(fruit: FruitId) {
  stopFilmSound(0);
  if (PHONE) {
    buffers.wake();
    playing = fruit;
    return;
  }
  const a = trackOf(fruit);
  now = a;
  a.currentTime = 0;
  a.volume = 1;
  play(a); // silence, for its first half second
  a.pause();
  // the bells of a golden can too
  golds.ready()?.forEach((g) => {
    play(g);
    g.pause();
  });
}

// How the soundtrack is brought into step. A player answers late: it is silent for about a quarter of a second after it is asked to play, and a
// change of its speed is heard only some 150 ms later. Steering it all the time therefore overshoots. So it is started ahead by what it loses,
// listened to for a moment, moved by exactly what is missing, and left alone until that has been heard.
const step = { from: 0, wait: 0, until: 0, sum: 0, n: 0 };
const ANSWERS = 200; // ms until a change of speed has surely been heard

/** Every frame of the film: the soundtrack is kept where the picture is, whatever the picture does. */
export function followFilm(t: number) {
  if (PHONE) {
    if (playing && !document.hidden) buffers.follow(`film-${playing}`, LEAD + wallAt(t));
    return;
  }
  const a = now;
  if (!a || fading || document.hidden) return;
  const want = LEAD + wallAt(t);
  if (a.ended || want >= (a.duration || Infinity)) return;
  const off = a.currentTime - want;
  const time = performance.now();
  // before the fruit hits the board there is next to nothing to be heard, so there it may be moved quickly; later on too little for the ear
  const still = t < T_HIT - 0.1;
  if (a.paused || Math.abs(off) > (still ? 0.5 : 0.25)) {
    step.from = want + STARTS;
    step.wait = Infinity;
    a.currentTime = step.from;
    a.playbackRate = 1;
    // refused by the browser: this film goes on without it
    if (a.paused) a.play().catch((e: Error) => e.name === 'NotAllowedError' && now === a && (now = null));
    return;
  }
  // it is under way: the first hundredth or two are only announced, and then it stands still again
  if (step.wait === Infinity && a.currentTime > step.from + 0.05) Object.assign(step, { wait: time, until: 0, sum: 0, n: 0 });
  if (step.until && time >= step.until) {
    a.playbackRate = 1;
    Object.assign(step, { wait: time + ANSWERS, until: 0, sum: 0, n: 0 });
  }
  if (step.until || time < step.wait) return;
  step.sum += off;
  step.n++;
  if (time < step.wait + (still ? 60 : 200)) return;
  const by = step.sum / step.n;
  if (Math.abs(by) < (still ? 0.006 : 0.015)) return void Object.assign(step, { wait: time, sum: 0, n: 0 });
  const rate = Math.max(-0.7, Math.min(0.7, still ? -by / 0.16 : -Math.sign(by) * 0.06));
  a.playbackRate = 1 + rate;
  step.until = time + (Math.abs(by) / Math.abs(rate)) * 1000;
}

/** The film has come to its end: what still rings is left to ring out, unless it was cut short. */
export function endFilmSound(cut: boolean) {
  if (cut) return stopFilmSound();
  if (now) now.playbackRate = 1;
  now = null;
  playing = null;
  buffers.endTrack(null);
}

/** Fades it out quickly: skipped, or the visitor has gone back. */
export function stopFilmSound(ms = 220) {
  playing = null;
  buffers.endTrack(ms);
  cancelAnimationFrame(fading);
  fading = 0;
  tracks.forEach((a) => {
    if (a.paused) return;
    if (ms <= 0) return a.pause();
    const from = performance.now();
    const step = () => {
      const left = 1 - (performance.now() - from) / ms;
      a.volume = Math.max(0, left);
      if (left > 0) return void (fading = requestAnimationFrame(step));
      fading = 0;
      a.pause();
      a.volume = 1;
    };
    fading = requestAnimationFrame(step);
  });
  now = null;
}

/** Skipped, if the film had not yet come to where an ordinary can is finished. */
export const cutShort = (t: number) => t < T_CLOSE - 0.1;

// the film stands still while its tab is hidden, and so does its sound; the next frame picks it up again
document.addEventListener('visibilitychange', () => {
  if (document.hidden) now?.pause();
});
