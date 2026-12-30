import { useId, useRef, useState, type FocusEvent } from 'react';
import { useMotionValueEvent, useScroll } from 'motion/react';
import { askTargets, EMAIL, socials } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { asset } from '@/data/projects';
import { BRAND } from './brandIcons';
import { scrollStyle } from './calm';
import { useNav } from './Juice';
import { LangSwitch } from './Header';
import { WipeButton } from './WipeButton';
import styles from './Footer.module.scss';

// the real marks, from brandIcons (the GitHub one is stored under its display name)
const MARK: Record<string, string> = { github: 'GitHub', linkedin: 'linkedin', instagram: 'instagram' };
const SECTIONS: { key: UiKey; id: string }[] = [
  { key: 'sec.work', id: 'work' },
  { key: 'sec.services', id: 'services' },
  { key: 'sec.about', id: 'about' },
  { key: 'sec.ask', id: 'ask' },
  { key: 'sec.contact', id: 'contact' },
];

// three unequal swells, twice over, so that a shift by half the width shows no seam
const swells = (x: number) =>
  `C${x + 60} 4 ${x + 130} 0 ${x + 200} 30 S${x + 330} 66 ${x + 410} 36 S${x + 540} 8 ${x + 620} 34 S${x + 760} 74 ${x + 850} 40 S${x + 1000} -2 ${x + 1080} 14 S${x + 1160} 36 ${x + 1200} 34`;
const SURFACE = `M0 34 ${swells(0)} ${swells(1200)}`;

/** Bubbles that rise through the juice: place in percent, size in em, seconds to the surface, how far on they already are. */
const BUBBLES: Array<[number, number, number, number]> = [
  [6.2, 0.016, 4.6, 1],
  [8.6, 0.01, 3.4, 2.2],
  [18.5, 0.012, 5.2, 3],
  [22, 0.018, 4.1, 0.4],
  [30.4, 0.012, 3.8, 1.7],
  [44, 0.017, 4.9, 2.6],
  [47.5, 0.01, 3.2, 0.9],
  [51, 0.013, 4.4, 3.6],
  [59.6, 0.014, 4, 1.3],
  [66.4, 0.01, 3.6, 2.9],
  [77.6, 0.017, 4.8, 0.7],
  [82.5, 0.011, 3.5, 2.1],
  [88, 0.014, 4.3, 3.3],
];

/** Closing block: a huge "LET'S TALK", then AI links, socials, section links and contact facts with a photo. */
export function Footer() {
  const nav = useNav();
  const t = useT();
  const { askPrompt } = useContent();
  const q = encodeURIComponent(askPrompt);
  // Once most of the word has been uncovered, juice rises into the foot of its letters and never lies still there.
  const talk = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [full, setFull] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', () => {
    const word = talk.current;
    const box = word?.closest('footer')?.getBoundingClientRect();
    // the form still covers everything above this line
    if (word && box?.height) setFull(box.top + window.innerHeight < word.getBoundingClientRect().top + word.offsetHeight * 0.4);
  });
  // The panel waits behind the form and is uncovered as the form scrolls away (see the styles). A control reached with the
  // keyboard must not stay covered: bring the form's edge above it.
  const uncover = (e: FocusEvent<HTMLElement>) => {
    if (!e.target.matches(':focus-visible')) return;
    const formEnd = e.currentTarget.getBoundingClientRect().top + window.innerHeight;
    if (formEnd > e.target.getBoundingClientRect().top - 16) window.scrollBy({ top: formEnd, behavior: scrollStyle() });
  };

  return (
    <footer className={styles.footer} onFocus={uncover}>
      <div className={styles.panel}>
      <p ref={talk} className={styles.talk} data-full={full || undefined}>
        {t('footer.talk')}
        <span className={styles.juice} aria-hidden="true">
          <span className={styles.slosh}>
            {(['back', 'middle', 'front'] as const).map((layer) => (
              <svg key={layer} className={styles[layer]} viewBox="0 0 2400 200" preserveAspectRatio="none">
                <linearGradient id={`${id}-${layer}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" />
                  <stop offset="0.32" />
                  <stop offset="1" />
                </linearGradient>
                <path d={`${SURFACE} V200 H0 Z`} fill={`url(#${id}-${layer})`} />
                {/* the light along its edge */}
                <path className={styles.shine} d={SURFACE} vectorEffect="non-scaling-stroke" />
              </svg>
            ))}
          </span>
          {BUBBLES.map(([x, size, time, wait]) => (
            <i key={x} className={styles.bubble} style={{ left: `${x}%`, width: `${size}em`, animationDuration: `${time}s`, animationDelay: `-${wait}s` }} />
          ))}
        </span>
      </p>

      <div className={styles.cols}>
        <div className={styles.col}>
          <h3 className={styles.h}>{t('footer.lookMeUp')}</h3>
          <div className={styles.ai}>
            {askTargets.map((target) => (
              <WipeButton key={target.id} variant="plain" arrow="out" external href={target.url(q)} label={t('about.newTab', { name: target.label })}>
                {target.label}
              </WipeButton>
            ))}
          </div>
          <p className={styles.note}>
            {t('footer.note1')}
            <br />
            {t('footer.note2')}
          </p>

          <h3 className={`${styles.h} ${styles.hGap}`}>{t('footer.social')}</h3>
          <div className={styles.socials}>
            {socials.map((s) => (
              <a key={s.id} className={styles.social} href={s.href} target="_blank" rel="noreferrer noopener" aria-label={t('about.newTab', { name: s.label })}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d={BRAND[MARK[s.id]]} />
                </svg>
              </a>
            ))}
          </div>
        </div>

        <nav className={styles.links} aria-label={t('nav.sections')}>
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" className={styles.link} onClick={() => nav.section(s.id)}>
              {t(s.key)}
            </button>
          ))}
        </nav>

        <div className={styles.col}>
          <a className={styles.mail} href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
          <p className={styles.muted}>{t('footer.reply')}</p>
          <p className={styles.line}>{t('footer.role')}</p>
          <p className={styles.muted}>
            {t('footer.kinds1')}
            <br />
            {t('footer.kinds2')}
          </p>
          <LangSwitch />
          <img className={styles.photo} src={asset('/img/portrait-sm.webp')} alt={t('about.portrait')} loading="lazy" />
        </div>
      </div>

      <div className={styles.bottom}>
        <span>© 2026</span>
        <a
          href="/terms"
          onClick={(e) => {
            // new tab, new window and the like stay the browser's business
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
            e.preventDefault();
            nav.to('/terms');
          }}
        >
          {t('terms.short')}
        </a>
        <span>{t('footer.credit')}</span>
      </div>
      </div>
    </footer>
  );
}
