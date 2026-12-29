import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_FRUIT, fruits, type FruitId } from './fruits';

interface FruitState {
  fruit: FruitId;
  setFruit: (id: FruitId) => void;
}

const FruitContext = createContext<FruitState | null>(null);

const KEY = 'fruit';
// a little longer than the fade itself (html[data-recolour] in global.scss)
const RECOLOUR = 1000;

function readInitial(): FruitId {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && fruits.some((f) => f.id === saved)) return saved as FruitId;
  } catch {
    // storage blocked, fall back to default
  }
  return DEFAULT_FRUIT;
}

export function FruitProvider({ children }: { children: ReactNode }) {
  const [fruit, setFruitState] = useState<FruitId>(readInitial);

  useEffect(() => {
    document.documentElement.dataset.fruit = fruit;
    // the sign on the browser's tab is in the colour of the fruit too
    document.querySelector('link[rel="icon"]')?.setAttribute('href', `${import.meta.env.BASE_URL}favicon-${fruit}.svg`);
  }, [fruit]);

  const fading = useRef(0);
  const setFruit = useCallback((id: FruitId) => {
    document.documentElement.dataset.recolour = '';
    window.clearTimeout(fading.current);
    fading.current = window.setTimeout(() => delete document.documentElement.dataset.recolour, RECOLOUR);
    setFruitState(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(() => ({ fruit, setFruit }), [fruit, setFruit]);
  return <FruitContext.Provider value={value}>{children}</FruitContext.Provider>;
}

export function useFruit(): FruitState {
  const ctx = useContext(FruitContext);
  if (!ctx) throw new Error('useFruit must be used inside FruitProvider');
  return ctx;
}
