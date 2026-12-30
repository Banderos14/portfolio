import type { ReactNode } from 'react';
import { useT } from '@/i18n';
import styles from './IconLink.module.scss';

/** 32px square icon link. On hover it lights up in the fruit's colour and its name comes up over it. */
export function IconLink({ name, href, children }: { name: string; href: string; children: ReactNode }) {
  const t = useT();
  return (
    <a className={styles.link} href={href} target="_blank" rel="noreferrer noopener" aria-label={t('about.newTab', { name })}>
      {children}
      <span className={styles.name} aria-hidden="true">
        {name}
      </span>
    </a>
  );
}
