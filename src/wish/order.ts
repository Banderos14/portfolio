// The can a visitor sends to Anton: kept here between the Wish page and the contact form, which are never on screen together.

import { useSyncExternalStore } from 'react';
import type { StickerId } from './stickerData';

export interface Order {
  text: string;
  stickers: StickerId[];
}

let order: Order | null = null;
const listeners = new Set<() => void>();

export const setOrder = (next: Order | null) => {
  order = next;
  listeners.forEach((l) => l());
};

export const useOrder = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => order,
  );
