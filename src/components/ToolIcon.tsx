import type { ReactNode } from 'react';
import { useT } from '@/i18n';
import { BRAND } from './brandIcons';
import styles from './ToolIcon.module.scss';

const badge = (t: string) => (
  <text x="12" y="16.2" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="700" fontSize={t.length > 2 ? 8 : 10.5} fill="currentColor" stroke="none">
    {t}
  </text>
);

// Small marks drawn for this prototype, one per tool, so the rows read as icons and not as words.
const GLYPHS: Record<string, ReactNode> = {
  React: (
    <g fill="none" strokeWidth="1.3">
      <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </g>
  ),
  TypeScript: (
    <g>
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="currentColor" stroke="none" />
      <text x="12" y="17" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="700" fontSize="9.5" fill="var(--paper)" stroke="none">
        TS
      </text>
    </g>
  ),
  'SCSS Modules': badge('Sc'),
  Tailwind: <path d="M4 10c1.6-3.2 3.6-4.6 6-4 1.4.4 2.2 1.4 3.2 2.4C14.6 9.8 16 11 18.4 10.4M4 16c1.6-3.2 3.6-4.6 6-4 1.4.4 2.2 1.4 3.2 2.4 1.4 1.4 2.8 2.6 5.2 2" fill="none" strokeWidth="1.6" strokeLinecap="round" />,
  'Three.js': <path d="M12 3l7 17H5zM12 3l-3.5 8.5h7M8.5 11.5L5 20M15.5 11.5L19 20" fill="none" strokeWidth="1.3" strokeLinejoin="round" />,
  Blender: (
    <g fill="none" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="13" cy="13" r="5" />
      <circle cx="13" cy="13" r="1.8" />
      <path d="M3 10h8M5 7h5" />
    </g>
  ),
  Firebase: <path d="M6 18L8 5l3 5 2-4 5 12-6 3.5z" fill="none" strokeWidth="1.5" strokeLinejoin="round" />,
  Stripe: badge('S'),
  Resend: badge('R'),
  Swift: <path d="M19 6c-3 4-7 6.5-12 7 2.5 3.5 6 4 9 3-.5 1.5-2 2.5-4.5 2.5C8 18.5 4.5 15 4.5 10.5 8 13 12 12 15 8.5 12.5 10 9.5 9.5 7.5 8 11 8 15 8 19 6z" fill="currentColor" stroke="none" />,
  'Claude Code': <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" fill="none" strokeWidth="1.6" strokeLinecap="round" />,
  Figma: (
    <g fill="none" strokeWidth="1.4">
      <rect x="6" y="3" width="6" height="6" rx="3" />
      <rect x="12" y="3" width="6" height="6" rx="3" />
      <rect x="6" y="9" width="6" height="6" rx="3" />
      <circle cx="15" cy="12" r="3" />
      <path d="M6 18a3 3 0 016 0v3H9a3 3 0 01-3-3z" />
    </g>
  ),
};

interface Props {
  name: string;
  href: string;
}

/** A 32px square icon link for a tool; the name is kept as the accessible name and a tooltip. */
export function ToolIcon({ name, href }: Props) {
  const t = useT();
  return (
    <a className={styles.icon} href={href} target="_blank" rel="noreferrer noopener" aria-label={t('about.newTab', { name })} title={name}>
      <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" aria-hidden="true">
        {BRAND[name] ? <path d={BRAND[name]} fill="currentColor" stroke="none" /> : (GLYPHS[name] ?? badge(name.slice(0, 2)))}
      </svg>
    </a>
  );
}
