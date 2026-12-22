import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_FRUIT, fruits, type FruitId } from './fruits';

interface FruitState {
  fruit: FruitId;
  setFruit: (id: FruitId) => void;
  chosen: boolean;
  confirm: () => void;
}

const FruitContext = createContext<FruitState | null>(null);

const KEY = 'fruit';

function hasSaved(): boolean {
  try {
    const saved = localStorage.getItem(KEY);
    return !!saved && fruits.some((f) => f.id === saved);
  } catch {
    return false;
  }
}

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
  // Nobody is asked up front: the orange is the default and a note in the header invites a change, once.
  const [chosen, setChosen] = useState(hasSaved);

  useEffect(() => {
    document.documentElement.dataset.fruit = fruit;
  }, [fruit]);

  const setFruit = useCallback((id: FruitId) => {
    setFruitState(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const confirm = useCallback(() => setChosen(true), []);

  const value = useMemo(() => ({ fruit, setFruit, chosen, confirm }), [fruit, setFruit, chosen, confirm]);
  return <FruitContext.Provider value={value}>{children}</FruitContext.Provider>;
}

export function useFruit(): FruitState {
  const ctx = useContext(FruitContext);
  if (!ctx) throw new Error('useFruit must be used inside FruitProvider');
  return ctx;
}
