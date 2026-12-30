import { useSyncExternalStore } from 'react';

/** A yes or no that any part of the page can wait for. */
function flag() {
  let on = false;
  const told = new Set<() => void>();
  const listen = (tell: () => void) => {
    told.add(tell);
    return () => void told.delete(tell);
  };
  return {
    is: () => on,
    set: (next: boolean) => {
      if (on === next) return;
      on = next;
      told.forEach((tell) => tell());
    },
    use: () => useSyncExternalStore(listen, () => on),
  };
}

// While the juice covers the screen on the way to another page: the page under it waits with its entrance until it can be seen.
const covered = flag();
export const setCovered = covered.set;
export const useCovered = covered.use;

// From the first drop to the last one: whatever is heavy and can wait, waits.
const passing = flag();
export const setPassing = passing.set;
export const isPassing = passing.is;
export const usePassing = passing.use;
