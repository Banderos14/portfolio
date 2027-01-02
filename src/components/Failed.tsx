import { useEffect, useState } from 'react';
import { useT } from '@/i18n';
import { renewIfOutdated } from './recover';
import { WipeButton } from './WipeButton';
import styles from './Failed.module.scss';

/** What a visitor sees when a page could not be loaded at all, and opening it afresh would not help. */
export function Failed() {
  const t = useT();
  const [sure, setSure] = useState(false);
  useEffect(() => {
    let live = true;
    void renewIfOutdated().then((renewed) => live && !renewed && setSure(true));
    return () => {
      live = false;
    };
  }, []);
  if (!sure) return null;
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t('failed.page')}</h1>
      <WipeButton arrow onClick={() => window.location.reload()}>
        {t('failed.retry')}
      </WipeButton>
    </main>
  );
}
