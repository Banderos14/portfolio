import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { wantsCalm } from './calm';

// How a project leaves the board and comes back. Everything that carries a data-fly name is measured where it is seen just before the
// change and again just after it, and then runs from the one place to the other: the picture itself goes up to its new place while the
// rest makes way, and back along the same road. Only transforms are animated, so the browser can run it apart from the page's own work.

// On a phone the projects stand one under another over ten screens. Sent along, all of them would rush past the one that was chosen. So there only that
// one moves, the short way from where it was seen to where it is seen next, and whatever else is in the window then simply comes up round it.
const oneColumn = () => window.matchMedia('(max-width: 700px)').matches;

const FLY: KeyframeAnimationOptions = { duration: 760, easing: 'cubic-bezier(0.45, 0, 0.1, 1)' };
export const FLIGHT_MS = 760;
// the way back sets out at once: it answers a press
const HOME: KeyframeAnimationOptions = { duration: 640, easing: 'cubic-bezier(0.25, 0.6, 0.1, 1)' };

interface Before {
  boxes: Map<string, DOMRect>;
  /** The picture file the card was showing: it is loaded, so it can fly at once. */
  still?: string;
  scroll: number;
  /** What leaves the page at once: copies of the words, and the frame the recording had come to. */
  words: HTMLElement[];
  frame: HTMLCanvasElement | null;
}

// the page's title stands outside the board and moves with it
const named = (board: Element) => [...(board.closest('main') ?? board).querySelectorAll<HTMLElement>('[data-fly]')];

function lastFrame(video: HTMLVideoElement | null) {
  // (seen only where it says so, or on a phone what holds it)
  if (!video?.videoWidth || !(oneColumn() ? video.closest('[data-on]') : video.dataset.on !== undefined)) return null;
  const c = document.createElement('canvas');
  c.width = video.videoWidth;
  c.height = video.videoHeight;
  c.getContext('2d')?.drawImage(video, 0, 0);
  // framed as the recording was
  c.style.cssText = video.style.cssText;
  return c;
}

/**
 * `scene` holds everything that moves. `ready()` is to be called right before the choice changes (the browser's Back is noticed here).
 * Returns the still that the open project should show until it has landed.
 */
export function useFlight(scene: RefObject<HTMLElement>, selected: string | null) {
  const before = useRef<Before | null>(null);
  const running = useRef<Animation[]>([]);
  // where the board was scrolled to when the first project was opened
  const from = useRef(0);
  const still = useRef<{ slug: string; src: string } | null>(null);

  const ready = useCallback(
    (next: string | null) => {
      const root = scene.current;
      if (!root?.offsetParent) return;
      const words = [...root.querySelectorAll<HTMLElement>('[data-words]')].map((e) => {
        const box = e.getBoundingClientRect();
        const ghost = e.cloneNode(true) as HTMLElement;
        ghost.setAttribute('aria-hidden', 'true');
        ghost.setAttribute('inert', '');
        ghost.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
        Object.assign(ghost.style, { position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, margin: '0', pointerEvents: 'none' });
        return ghost;
      });
      before.current = {
        boxes: new Map(named(root).map((e) => [e.dataset.fly as string, e.getBoundingClientRect()])),
        scroll: window.scrollY,
        words,
        // on a phone the picture is a recording on the way out too
        frame: lastFrame(root.querySelector(next && oneColumn() ? `[data-fly="picture-${next}"] video` : '[data-lifted] video')),
      };
      if (next) {
        const img = root.querySelector<HTMLImageElement>(`[data-fly="picture-${next}"] img`);
        still.current = img?.currentSrc ? { slug: next, src: img.currentSrc } : null;
      }
    },
    [scene],
  );

  // Back and Forward change the choice too. Heard first, before the page is drawn anew.
  useEffect(() => {
    const back = () => ready((history.state as { usr?: { open?: string } } | null)?.usr?.open ?? window.location.pathname.match(/^\/works\/(\w+)/)?.[1] ?? null);
    window.addEventListener('popstate', back, true);
    return () => window.removeEventListener('popstate', back, true);
  }, [ready]);

  const was = useRef(selected);
  useLayoutEffect(() => {
    const old = was.current;
    was.current = selected;
    const root = scene.current;
    const b = before.current;
    before.current = null;
    if (!root || old === selected || !root.offsetParent) return;
    running.current.forEach((a) => a.cancel());
    running.current = [];

    if (selected) {
      if (!old && b) from.current = b.scroll;
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      // back to the place the board was left at, if the card that returns can be seen from there
      window.scrollTo({ top: from.current, behavior: 'instant' });
      const card = root.querySelector(`[data-fly="picture-${old}"]`)?.getBoundingClientRect();
      if (card && (card.top < 80 || card.bottom > window.innerHeight)) window.scrollBy({ top: card.top + card.height / 2 - window.innerHeight / 2, behavior: 'instant' });
    }
    if (!b || wantsCalm()) return;

    const way = selected ? FLY : HOME;
    const fly = (e: Element, frames: Keyframe[], o: KeyframeAnimationOptions = way) => {
      const a = e.animate(frames, o);
      running.current.push(a);
      return a;
    };
    // one project gives way to another: the old one has already gone out where it stood, and is simply there again in its card
    const swap = !!(old && selected);
    const quiet = oneColumn();
    const now = new Map(named(root).map((e) => [e, e.getBoundingClientRect()]));
    now.forEach((to, e) => {
      if (swap && e.dataset.fly === `picture-${old}`) return void fly(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 340, easing: 'ease-out', fill: 'backwards' });
      const at = b.boxes.get(e.dataset.fly as string);
      if (!at || !to.width) return;
      const chosen = e.dataset.fly === `picture-${selected ?? old}`;
      if (quiet && !chosen) {
        const seen = to.bottom > 0 && to.top < window.innerHeight;
        // (not what holds the one that moves: it would fade along with it)
        if (seen && !e.querySelector(`[data-fly="picture-${selected ?? old}"]`)) fly(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 160, easing: 'ease-out', fill: 'backwards' });
        return;
      }
      // the title was above the window: coming down it would run through the name in the corner
      if (e.dataset.fly === 'title' && at.bottom < 0) return void fly(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 260, easing: 'ease-out', fill: 'backwards' });
      // what stands inside something that moves itself has only the rest of the way to go
      const holder = e.parentElement?.closest<HTMLElement>('[data-fly]');
      const h0 = !quiet && holder && b.boxes.get(holder.dataset.fly as string);
      const h1 = holder && now.get(holder);
      const x = at.left - to.left - (h0 && h1 ? h0.left - h1.left : 0);
      const y = at.top - to.top - (h0 && h1 ? h0.top - h1.top : 0);
      const grows = Math.abs(at.width - to.width) > 1;
      if (Math.abs(x) + Math.abs(y) < 1 && !grows) return;
      const moved = fly(e, [{ transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${at.width / to.width})` }, { transformOrigin: '0 0', transform: 'none' }]);
      const comesBack = e.dataset.fly === `picture-${old}`;
      if (!comesBack && e.dataset.fly !== `picture-${selected}`) return;
      // On a phone both ends show the recording. What it had come to stays over the other end's until that one runs, and it goes on from the same moment.
      const screen = quiet && b.frame && e.querySelector('img')?.parentElement;
      if (screen && b.frame) {
        const frame = b.frame;
        Object.assign(frame.style, { position: 'absolute', inset: '0', zIndex: '1', width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', pointerEvents: 'none' });
        screen.append(frame);
        frame.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 1300, fill: 'forwards' }).finished.finally(() => frame.remove());
      }
      // the one that travels goes over the others
      if (holder) fly(holder, [{ zIndex: 5 }, { zIndex: 5 }], { duration: way.duration });
      // its corners look equally round the whole way, whatever it is scaled to
      const round = e.querySelector<HTMLElement>('[data-round]') ?? e;
      const radius = parseFloat(getComputedStyle(round).borderTopLeftRadius);
      const from = at.width / to.width;
      const corners = [0, 0.2, 0.4, 0.6, 0.8, 1].map((offset) => {
        const r = `${radius / (from + (1 - from) * offset)}px`;
        return { offset, borderRadius: r, clipPath: `inset(0 round ${r})` };
      });
      fly(round, corners);
      // the card opens up under the pointer only once it is back in its place
      e.dataset.flying = '';
      moved.finished.catch(() => undefined).finally(() => delete e.dataset.flying);
      if (!quiet && comesBack && b.frame) {
        const frame = b.frame;
        Object.assign(frame.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' });
        // inside the rounded part, so it is cut to the same corners
        round.append(frame);
        frame.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: way.duration, fill: 'forwards' }).finished.finally(() => frame.remove());
      }
    });
    if (!swap) b.words.forEach((words) => {
      root.append(words);
      words.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished.finally(() => words.remove());
    });
  }, [scene, selected]);

  return { ready, still: still.current && still.current.slug === selected ? still.current.src : null };
}
