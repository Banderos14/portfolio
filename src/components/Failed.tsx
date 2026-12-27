import { useT } from '@/i18n';
import { WipeButton } from './WipeButton';
import styles from './Failed.module.scss';

/** What a visitor sees when a page could not be shown. */
export function Failed({ text }: { text: 'failed.page' | 'failed.wish' }) {
  const t = useT();
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t(text)}</h1>
      <WipeButton arrow onClick={() => window.location.reload()}>
        {t('failed.retry')}
      </WipeButton>
    </main>
  );
}
