import { WipeButton } from '@/components/WipeButton';
import { useT } from '@/i18n';
import styles from './WishWords.module.scss';

/** The wish in plain words, for when the can cannot be made: the visitor still gets what was asked for. */
export function WishWords({ wish, onBack, onContact }: { wish: string; onBack?: () => void; onContact: () => void }) {
  const t = useT();
  return (
    <div className={styles.words}>
      <p className={styles.wish} role="status">
        {wish}
      </p>
      <div className={styles.actions}>
        {onBack && <WipeButton onClick={onBack}>{t('juicer.back')}</WipeButton>}
        <WipeButton arrow onClick={onContact}>
          {t('juicer.contact')}
        </WipeButton>
      </div>
    </div>
  );
}
