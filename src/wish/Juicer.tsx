import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { WipeButton } from '@/components/WipeButton';
import { useLang } from '@/i18n';
import type { FruitId } from '@/theme/fruits';
import type { FruitExport } from './FruitScene';
import type { JuiceApi } from './JuiceScene';
import { metalOf } from './metals';
import { countFound, found as foundBefore, recipes, type Recipe } from './recipes';
import { setSceneLang } from './sceneText';
import styles from './Juicer.module.scss';

interface Props {
  fruit: FruitId;
  fruitName: string;
  data: FruitExport;
  wish: string;
  /** The secret recipe the stickers make, or null: then the can is an ordinary one. */
  gold: Recipe | null;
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
export function Juicer({ fruit, fruitName, data, wish, gold, onBack, onAgain, onContact, onStart, go }: Props) {
  const { lang, t } = useLang();
  // the words painted in the 3D scene are read from here when it builds its textures, so the language is set before it mounts
  setSceneLang(lang);
  const api = useRef<JuiceApi | null>(null);
  // asked for anew with every try: code that did not come in once would be remembered as missing
  const [JuiceScene] = useState(() => lazy(() => import('./JuiceScene')));
  const [done, setDone] = useState(false);
  const [found, setFound] = useState(0);
  // the small can being looked at: in the rack with the pointer, or by its number below
  const [picked, setPicked] = useState<string | null>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  // back on the page: the film waits for the next wish
  useEffect(() => {
    if (!go) {
      setDone(false);
      setPicked(null);
    }
  }, [go]);
  const finish = () => {
    setFound(countFound(gold));
    setDone(true);
  };
  // what stands on the shelf as this film begins: the new find is not there yet, it arrives in the film
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const shelf = useMemo(foundBefore, [wish, gold, go]);
  const count = { n: String(found), all: String(recipes.length) };
  const secret = gold ? t(found === recipes.length ? 'juicer.goldAll' : 'juicer.gold', { ...count, name: gold.name[lang] }) : t('juicer.secret', count);
  const known = useMemo(() => (done ? foundBefore() : []), [done]);
  const told = done ? recipes.find((r) => r.id === picked) : undefined;
  // a riddle until it is found, and then its own words
  const riddle = (r: Recipe) => (known.includes(r.id) ? r.wish : r.hint)[lang];
  const [accent, accentDeep] = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    return [css.getPropertyValue('--accent').trim() || '#ff8a1f', css.getPropertyValue('--accent-deep').trim() || '#cb4a10'];
    // read again for every fruit: the page's colours change with it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fruit]);

  return (
    <div className={styles.page} data-waiting={!go || undefined} {...(go ? {} : { inert: '' })}>
      <motion.div className={styles.bar} data-ready initial={{ opacity: 0 }} animate={{ opacity: go ? 1 : 0 }} transition={go ? { delay: 1.2, duration: 0.5 } : { duration: 0.2 }}>
        <WipeButton onClick={onBack} icon={<ArrowLeft />} iconMove="back">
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
            lang={lang}
            data={data}
            wish={wish}
            gold={gold}
            shelf={shelf}
            fruitName={fruitName}
            accent={accent}
            accentDeep={accentDeep}
            apiRef={api}
            go={go}
            onReady={finish}
            onStart={onStart}
            picked={done ? picked : null}
            onPick={setPicked}
            tagRef={tag}
          />
        </Suspense>
      </div>

      <div className={styles.worn} aria-hidden="true" />

      {/* the wish is drawn on the can; this says it in words */}
      <p className="sr-only" role="status">
        {done ? `${gold ? gold.wish[lang] : wish} ${secret}` : ''}
      </p>

      {done && (
        <>
          <motion.div className={styles.secret} data-gold={!!gold || undefined} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: gold ? 0.2 : 1.2 }}>
            <p aria-live="polite">{told ? `${{ en: 'No.', fr: 'N°', ru: '№' }[lang]} ${told.no}. ${riddle(told)}` : secret}</p>
            <ul>
              {recipes.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    data-found={known.includes(r.id) || undefined}
                    style={{ '--metal': metalOf(r).body } as CSSProperties}
                    aria-pressed={picked === r.id}
                    aria-label={t('juicer.recipe', { n: String(r.no) })}
                    onClick={() => setPicked((id) => (id === r.id ? null : r.id))}
                  >
                    {r.no}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
          {/* the same words on a tag beside the can in the rack */}
          <p ref={tag} className={styles.tag} data-on={!!told || undefined} aria-hidden="true">
            {told && (
              <>
                <strong>{known.includes(told.id) ? told.name[lang] : t('juicer.mix', { n: String(told.mix.length) })}</strong>
                {riddle(told)}
              </>
            )}
          </p>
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
    </div>
  );
}
