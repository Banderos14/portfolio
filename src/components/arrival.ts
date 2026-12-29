import { useSyncExternalStore } from 'react';

// While the juice covers the screen on the way to another page: the page under it waits with its entrance until it can be seen.
let covered = false;
const told = new Set<() => void>();

export function setCovered(next: boolean) {
  if (covered === next) return;
  covered = next;
  told.forEach((tell) => tell());
}

const listen = (tell: () => void) => {
  told.add(tell);
  return () => told.delete(tell);
};

export const useCovered = () => useSyncExternalStore(listen, () => covered);
