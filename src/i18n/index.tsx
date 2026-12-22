import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ui, type UiKey } from './ui';

export const LANGS = ['en', 'fr', 'ru'] as const;
export type Lang = (typeof LANGS)[number];

/** English is what a first-time visitor always sees; a language chosen later is remembered. */
export const DEFAULT_LANG: Lang = 'en';

const KEY = 'lang';

const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);

function readInitial(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage blocked, fall back to English
  }
  return DEFAULT_LANG;
}

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** A UI string in the current language; `{name}` placeholders are filled from `vars`. Falls back to English. */
  t: (key: UiKey, vars?: Record<string, string | number>) => string;
}

const LangContext = createContext<LangState | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitial);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = ui['meta.title'][lang];
    document.querySelector('meta[name="description"]')?.setAttribute('content', ui['meta.description'][lang]);
    document.querySelector('meta[property="og:locale"]')?.setAttribute('content', { en: 'en_US', fr: 'fr_FR', ru: 'ru_RU' }[lang]);
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback<LangState['t']>(
    (key, vars) => {
      const entry: { en: string; fr?: string; ru?: string } = ui[key];
      const text = entry[lang] ?? entry.en;
      return vars ? text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`)) : text;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangState {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}

/** Shorthand for components that only need the translator. */
export function useT(): LangState['t'] {
  return useLang().t;
}
