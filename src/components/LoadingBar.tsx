import { AnimatePresence, motion } from 'motion/react';
import { useT } from '@/i18n';
import styles from './LoadingBar.module.scss';

/** The wait for the Wish page, shown as a glass filling: it appears on the click and leaves under the juice. */
export function LoadingBar({ value }: { value: number | null }) {
  const t = useT();
  return (
    <AnimatePresence>
      {value !== null && (
        <motion.div className={styles.veil} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className={styles.box}>
            <span className="label">
              {t('wish.loading')} · {Math.round(value * 100)}%
            </span>
            <div className={styles.track} role="progressbar" aria-label={t('wish.loading')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
              <div className={styles.fill} style={{ transform: `scaleX(${value})` }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
