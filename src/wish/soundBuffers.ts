import { asset } from '@/data/projects';

// The sounds on a phone. There an ordinary audio element is no use: it answers a third of a second late, every change of its place makes it start
// over, and the page stops while it is asked to play. Web Audio plays from memory, at once and to the hundredth of a second. Its only wish is to be
// woken by a finger (`wake`), and the page is touched long before the first sound is due.

let ctx: AudioContext | null = null;
// the film's soundtrack, while it is heard
interface Track {
  source: AudioBufferSourceNode;
  gain: GainNode;
  /** The clock of the sound card when the first second of the soundtrack would have been. */
  zero: number;
}
let track: Track | null = null;
const files = new Map<string, Promise<AudioBuffer | null>>();
const ready = new Map<string, AudioBuffer>();

/** Fetches a sound and unpacks it, off the page's own thread. Needs no finger yet. */
export function load(name: string) {
  let file = files.get(name);
  if (!file) {
    file = fetch(asset(`sounds/${name}.mp3`))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`sound ${name}: ${r.status}`))))
      .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
      .then((sound) => {
        ready.set(name, sound);
        return sound;
      })
      .catch(() => {
        // it may be asked for again
        files.delete(name);
        return null;
      });
    files.set(name, file);
  }
  return file;
}

/** The sound card's side of it, asleep. Setting it up may hold the page for a moment, so it is done behind the loading bar. */
export function setUp() {
  if (ctx) return;
  // heard with the ring switch on silent too, as a film would be
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  ctx = new AudioContext({ latencyHint: 'interactive' });
}

const PATIENCE = 1500; // ms before it is asked again
let asked = -PATIENCE;
/**
 * To be called in a touch: a phone plays nothing before. Real phones take up to a second to switch their loudspeaker on, and the page stands still
 * meanwhile. So it is done once, in the tap that opens the page and behind its loading bar (Juice.tsx), and it stays awake until the page is left.
 */
export function wake() {
  setUp();
  if (!ctx || ctx.state === 'running' || document.hidden || performance.now() - asked < PATIENCE) return;
  // Safari allows it to a tap, not to a finger that has dragged something: asked for nothing, it would only be refused
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  asked = performance.now();
  void ctx.resume().catch(() => undefined);
}

/** The page has been left. */
export function sleep() {
  if (ctx?.state === 'running') void ctx.suspend().catch(() => undefined);
  asked = -PATIENCE;
}

export function play(name: string) {
  const sound = ready.get(name);
  if (!sound) return void load(name);
  // (still asleep: a sound that came long after its touch would only confuse. Nor is it woken from here: Safari does not count a touch until it has
  // ended, and a refusal now would stand in the way of the call that comes right after)
  if (ctx?.state !== 'running') return;
  const source = new AudioBufferSourceNode(ctx, { buffer: sound });
  source.connect(ctx.destination);
  source.start();
}

// ───────────────────────────── the film's soundtrack ─────────────────────────────
const FADE = 0.04;
const APART = 0.12; // s: the picture may be so far from its sound before the sound is moved

function drop(t: Track, seconds: number) {
  if (!ctx) return;
  const now = ctx.currentTime;
  t.gain.gain.cancelScheduledValues(now);
  t.gain.gain.setValueAtTime(t.gain.gain.value, now);
  t.gain.gain.linearRampToValueAtTime(0, now + seconds);
  t.source.stop(now + seconds + 0.02);
}

/** Every frame of the film: the soundtrack is at `at` seconds, wherever the picture has got to. */
export function follow(name: string, at: number) {
  const sound = ready.get(name);
  if (!sound) return void load(name);
  if (!ctx) return;
  if (ctx.state !== 'running') return wake();
  const now = ctx.currentTime;
  if (track && Math.abs(now - track.zero - at) < APART) return;
  if (at >= sound.duration - 0.1) return;
  if (track) drop(track, FADE);
  const gain = new GainNode(ctx, { gain: 0 });
  const source = new AudioBufferSourceNode(ctx, { buffer: sound });
  source.connect(gain).connect(ctx.destination);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(1, now + FADE);
  source.start(now, at);
  track = { source, gain, zero: now - at };
}

/** `ms` null: it is left to ring out. */
export function endTrack(ms: number | null) {
  if (track && ms !== null) drop(track, ms / 1000);
  track = null;
}

// (it is woken again by the next touch)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sleep();
  else if (track) wake();
});
