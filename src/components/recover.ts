import { useEffect, useMemo, useRef, useState } from 'react';

// What the site does by itself when a file does not come in, so that the visitor has nothing to read about it and nothing to press.

const rest = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** A short break in the line is no reason to give up: the same thing is asked for twice more. */
export async function again<T>(load: () => Promise<T>): Promise<T> {
  for (const wait of [300, 1200]) {
    try {
      return await load();
    } catch {
      await rest(wait);
    }
  }
  return load();
}

const KEY = 'renewed-from';

/**
 * A tab left open while a new version of the site is published asks for files the server no longer has. Then, and only then, the page is opened
 * afresh. Resolves to false if that would change nothing.
 */
export async function renewIfOutdated(): Promise<boolean> {
  const mine = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.getAttribute('src');
  if (!mine) return false;
  try {
    // (once from any one version: never round and round)
    if (sessionStorage.getItem(KEY) === mine) return false;
    const res = await fetch(window.location.pathname, { cache: 'reload' });
    if (!res.ok || (await res.text()).includes(mine)) return false;
    sessionStorage.setItem(KEY, mine);
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

const WAITS = [300, 1200, 3000];

/**
 * Builds a part that failed again, a few times, a little later each time. `n` changes with every try; `over` means it will not come.
 * `clean` forgets what was remembered as broken.
 */
export function useTries(clean: () => unknown) {
  const [state, setState] = useState({ n: 0, over: false });
  const timer = useRef(0);
  const left = useRef(WAITS.length);
  // it has failed, and the next try has not begun
  const down = useRef(false);
  const latest = useRef(clean);
  latest.current = clean;
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const acts = useMemo(() => {
    const next = (wait: number) => {
      window.clearTimeout(timer.current);
      const id = window.setTimeout(async () => {
        await Promise.race([latest.current(), rest(1500)]);
        // (another try has been set off meanwhile)
        if (timer.current !== id) return;
        down.current = false;
        setState((s) => ({ n: s.n + 1, over: false }));
      }, wait);
      timer.current = id;
    };
    return {
      /** It has failed. A browser without 3D is not asked twice. */
      fail(error: unknown) {
        down.current = true;
        const hopeless = error instanceof Error && /webgl/i.test(error.message);
        if (hopeless || left.current <= 0) return setState((s) => ({ ...s, over: true }));
        next(WAITS[WAITS.length - left.current]);
        left.current -= 1;
      },
      /** It is wanted this very moment: if it is not there, one last try, at once. */
      hurry() {
        left.current = Math.min(left.current, down.current ? 0 : 1);
        if (down.current) next(0);
      },
      /** Nobody waits for it any more, or something else is to be built: the count begins anew. */
      calm() {
        left.current = WAITS.length;
        if (down.current) next(WAITS[0]);
      },
    };
  }, []);
  return { ...state, ...acts };
}
