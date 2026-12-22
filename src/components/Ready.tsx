import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface ReadyState {
  ready: boolean;
  setReady: (v: boolean) => void;
}

const ReadyContext = createContext<ReadyState>({ ready: false, setReady: () => undefined });

/** True once the preloader has finished, so hero entrances can start after it. */
export function ReadyProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const value = useMemo(() => ({ ready, setReady }), [ready]);
  return <ReadyContext.Provider value={value}>{children}</ReadyContext.Provider>;
}

export const useReady = () => useContext(ReadyContext);
