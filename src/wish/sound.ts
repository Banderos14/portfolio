// The sticker's "pum-pum": two soft low thumps, made with the Web Audio API (no sound files to download).
// The AudioContext is created on the first call, which always comes from a drag the visitor just made.

let ctx: AudioContext | null = null;

function thump(at: number, freq: number, gain: number) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  // a drum-like drop in pitch, then a quick fade
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.38, at + 0.12);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.17);
  osc.connect(amp).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + 0.2);
}

export function playStick() {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime + 0.01;
    thump(t, 190, 0.5);
    thump(t + 0.11, 150, 0.4);
  } catch {
    // sound is a flourish; never let it break the page
  }
}
