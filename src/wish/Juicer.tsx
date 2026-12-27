import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { WipeButton } from '@/components/WipeButton';
import { useLang } from '@/i18n';
import type { FruitId } from '@/theme/fruits';
import type { FruitExport } from './FruitScene';
import type { JuiceApi } from './JuiceScene';
import { setSceneLang } from './sceneText';
import styles from './Juicer.module.scss';

const JuiceScene = lazy(() => import('./JuiceScene'));

interface Props {
  fruit: FruitId;
  fruitName: string;
  data: FruitExport;
  stickerSrcs: string[];
  wish: string;
  onBack: () => void;
  onAgain: () => void;
  onContact: () => void;
  /** false while the film is being got ready, unseen, behind the page; true from the press of the button. */
  go: boolean;
  /** The first frame is on screen: the page can let go of its own fruit and scroll away. */
  onStart: () => void;
}

const ArrowLeft = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);
const Again = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" />
  </svg>
);

/**
 * The wish, made as juice. The stickered fruit drops onto a board and is cut, the pieces fall into a blender,
 * and the juice is poured into a can whose label carries the stickers and the wish. The can turns left and right.
 */
export function Juicer({ fruit, fruitName, data, stickerSrcs, wish, onBack, onAgain, onContact, onStart, go }: Props) {
  const { lang, t } = useLang();
  // the words painted in the 3D scene are read from here when it builds its textures, so the language is set before it mounts
  setSceneLang(lang);
  const api = useRef<JuiceApi | null>(null);
  const [done, setDone] = useState(false);
  const [accent, accentSoft] = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    return [css.getPropertyValue('--accent').trim() || '#ff8a1f', css.getPropertyValue('--accent-soft').trim() || '#ffe2c4'];
  }, []);

  return (
    <motion.div className={styles.page} data-waiting={!go || undefined} data-native-cursor initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
      <motion.div className={styles.bar} initial={{ opacity: 0 }} animate={{ opacity: go ? 1 : 0 }} transition={{ delay: 1.2, duration: 0.5 }}>
        <WipeButton onClick={onBack} icon={<ArrowLeft />}>
          {t('juicer.back')}
        </WipeButton>
        <div className={styles.right}>
          {!done && (
            <WipeButton onClick={() => api.current?.skip()}>
              {t('juicer.skip')}
            </WipeButton>
          )}
          <span className={done ? undefined : styles.later}>
            <WipeButton arrow onClick={onContact}>
              {t('juicer.contact')}
            </WipeButton>
          </span>
        </div>
      </motion.div>

      <div className={styles.scene}>
        <Suspense fallback={null}>
          <JuiceScene
            fruit={fruit}
            data={data}
            stickerSrcs={stickerSrcs}
            wish={wish}
            fruitName={fruitName}
            accent={accent}
            accentSoft={accentSoft}
            apiRef={api}
            go={go}
            onReady={() => setDone(true)}
            onStart={onStart}
          />
        </Suspense>
      </div>

      {/* the wish is drawn on the can; this says it in words */}
      <p className="sr-only" role="status">
        {done ? wish : ''}
      </p>

      {done && (
        <>
          <motion.p className={styles.hint} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
            <span className={styles.hintIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />
              </svg>
            </span>
            <span>{t('juicer.drag')}</span>
          </motion.p>
          <motion.div className={styles.actions} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <WipeButton onClick={onAgain} icon={<Again />}>
              {t('juicer.again')}
            </WipeButton>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
