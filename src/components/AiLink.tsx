import type { ReactNode } from 'react';
import { useT } from '@/i18n';
import { BRAND } from './brandIcons';
import styles from './AiLink.module.scss';

/** Fallback glyphs, used only if a logo is missing from brandIcons (all five assistants have their real marks there). */
const GLYPHS: Record<string, ReactNode> = {
  claude: (
    <g strokeLinecap="round">
      <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
    </g>
  ),
  perplexity: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 2.5v19M5 7l7 5 7-5M5 7v10l7-5 7 5V7M5 7l7-4.5L19 7" />
    </g>
  ),
  chatgpt: (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 2.8l7.6 4.4v9.6L12 21.2l-7.6-4.4V7.2zM12 2.8v9.2l7.6 4.8M12 12L4.4 16.8M4.4 7.2L12 12l7.6-4.8" />
    </g>
  ),
  grok: (
    <g strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M7 18L17 6" />
    </g>
  ),
  google: (
    <text x="12" y="17.5" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="700" fontSize="18" fill="currentColor" stroke="none">
      G
    </text>
  ),
};

interface Props {
  id: string;
  label: string;
  href: string;
  /** the name comes out over it instead, for a row at the foot of the screen */
  above?: boolean;
}

/** 32px square icon link. On hover the assistant's name comes out under it. */
export function AiLink({ id, label, href, above }: Props) {
  const t = useT();
  return (
    <a className={styles.link} data-above={above || undefined} href={href} target="_blank" rel="noreferrer noopener" aria-label={t('about.newTab', { name: label })}>
      <svg className={styles.icon} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        {BRAND[id] ? <path d={BRAND[id]} fill="currentColor" fillRule="evenodd" stroke="none" /> : GLYPHS[id]}
      </svg>
      <span className={styles.name} aria-hidden="true">
        {label}
      </span>
    </a>
  );
}
