import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type VideoHTMLAttributes } from 'react';
import { asset } from '@/data/projects';

// Every film is kept in a few files (made by fruit-reel/web60.mjs):
//   <name>-4k.av1.mp4, <name>-4k.hevc.mp4    3840x2160, 60 frames (only the films played `big`)
//   <name>.av1.mp4, <name>.hevc.mp4          2560x1440, 60 frames
//   <name>.mp4                               1920x1080, 60 frames, H.264: plays everywhere
//   tall/<name>.hevc.mp4, tall/<name>.mp4    1110x1732 and 780x1218, 60 frames, for a phone (data/tall.ts); so is showreel-tall, 1080x1920
// The shorter films about the sites are `lite`: only <name>.av1.mp4 and <name>.mp4.
const CODECS = [
  ['av1', 'video/mp4; codecs="av01.0.13M.08"'],
  ['hevc', 'video/mp4; codecs="hvc1.1.6.L153.B0"'],
] as const;

/** Whether this machine plays it with its video chip: on the processor alone 4K at 60 frames would stutter and heat it. */
async function easy(contentType: string, width: number, height: number) {
  try {
    const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType, width, height, bitrate: 12e6, framerate: 60 } });
    return r.supported && r.smooth && r.powerEfficient;
  } catch {
    return false;
  }
}

/** The files this screen and this machine are up to, the sharpest first. The last one plays everywhere. */
const choose = async (name: string, big: boolean, lite: boolean): Promise<string[]> => {
  const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const points = Math.max(window.innerWidth, window.innerHeight) * window.devicePixelRatio;
  const files: string[] = [];
  // the films of a phone: every iPhone plays the first file with its video chip, the second one plays everywhere
  if (/tall/.test(name)) return (await easy(CODECS[1][1], 1080, 1920)) ? [`${name}.hevc.mp4`, `${name}.mp4`] : [`${name}.mp4`];
  if (!saves && window.innerWidth > 800) {
    const first = async (size: string, codecs: readonly (typeof CODECS)[number][], w: number, h: number) => {
      for (const [end, type] of codecs) if (await easy(type, w, h)) return void files.push(`${name}${size}.${end}.mp4`);
    };
    if (big && !lite && points > 2900) await first('-4k', CODECS, 3840, 2160);
    if (points > 1500) await first('', lite ? CODECS.slice(0, 1) : CODECS, 2560, 1440);
  }
  return [...files, `${name}.mp4`];
};

const LOOK_MS = 1500;

/** Told when the film does not keep up: it stands still for want of data, or a good part of its frames is lost although the page has its full rate. */
function watchFilm(film: HTMLVideoElement, tooHeavy: () => void) {
  let turns = 0;
  let id = requestAnimationFrame(function turn() {
    turns++;
    id = requestAnimationFrame(turn);
  });
  let was = { at: -1, all: 0, lost: 0, bad: 0 };
  const look = window.setInterval(() => {
    const q = film.getVideoPlaybackQuality();
    const [all, lost] = [q.totalVideoFrames - was.all, q.droppedVideoFrames - was.lost];
    // Chrome gives every page 30 frames when the battery is low: no lighter file would help
    const full = turns > (LOOK_MS / 1000) * 50;
    const runs = !film.paused && !film.ended && !film.seeking && document.visibilityState === 'visible';
    const bad = runs && (film.currentTime === was.at || (full && all > 30 && lost / all > 0.2));
    was = { at: film.currentTime, all: q.totalVideoFrames, lost: q.droppedVideoFrames, bad: bad ? was.bad + 1 : 0 };
    turns = 0;
    if (was.bad >= 2) {
      was.bad = 0;
      tooHeavy();
    }
  }, LOOK_MS);
  return () => {
    cancelAnimationFrame(id);
    window.clearInterval(look);
  };
}

type Props = { name: string; big?: boolean; lite?: boolean } & Omit<VideoHTMLAttributes<HTMLVideoElement>, 'src'>;

/**
 * A silent film in a circle, in the sharpest file that this screen can show and this machine plays with ease. `big`: it fills most of the
 * window. Should a file be missing or prove too heavy after all, the next lighter one takes over from the same moment.
 */
export const Film = forwardRef<HTMLVideoElement, Props>(function Film({ name, big = false, lite = false, ...rest }, ref) {
  const [files, setFiles] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const film = useRef<HTMLVideoElement>(null);
  const resume = useRef<{ time: number; runs: boolean } | null>(null);
  useImperativeHandle(ref, () => film.current as HTMLVideoElement, []);
  useEffect(() => {
    let here = true;
    void choose(name, big, lite).then((list) => {
      if (!here) return;
      setAt(0);
      setFiles(list);
    });
    return () => {
      here = false;
    };
  }, [name, big, lite]);
  const more = at < files.length - 1;
  const lighter = useRef(() => undefined as void);
  lighter.current = () => {
    const v = film.current;
    if (!v || !more) return;
    resume.current = { time: v.currentTime, runs: !v.paused };
    setAt(at + 1);
  };
  useEffect(() => {
    if (!big || !more || !film.current) return;
    return watchFilm(film.current, () => lighter.current());
  }, [big, more, at]);
  return (
    <video
      ref={film}
      src={files[at] && asset(files[at])}
      muted
      loop
      playsInline
      {...rest}
      onError={() => lighter.current()}
      onLoadedMetadata={(e) => {
        const from = resume.current;
        resume.current = null;
        if (!from) return;
        e.currentTarget.currentTime = from.time;
        if (from.runs || rest.autoPlay) void e.currentTarget.play().catch(() => undefined);
      }}
    />
  );
});
