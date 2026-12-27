import type { FocusEvent } from 'react';
import { AiLink } from './AiLink';
import { askTargets, EMAIL, socials } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { asset } from '@/data/projects';
import { BRAND } from './brandIcons';
import { scrollStyle } from './calm';
import { useNav } from './Juice';
import { LangSwitch } from './Header';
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

/** Closing block: a huge "LET'S TALK", then AI links, socials, section links and contact facts with a photo. */
export function Footer() {
  const nav = useNav();
  const t = useT();
  const { askPrompt } = useContent();
  const q = encodeURIComponent(askPrompt);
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
      <p className={styles.talk}>{t('footer.talk')}</p>

      <div className={styles.cols}>
        <div className={styles.col}>
          <h3 className={styles.h}>{t('footer.lookMeUp')}</h3>
          <div className={styles.ai}>
            {askTargets.map((target) => (
              <AiLink key={target.id} id={target.id} label={target.label} href={target.url(q)} />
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
              <a key={s.id} className={styles.social} href={s.href} target="_blank" rel="noreferrer noopener" aria-label={s.label}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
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
          <p className={styles.muted}>{t('footer.noPay')}</p>
          <p className={styles.line}>{t('footer.role')}</p>
          <LangSwitch />
          <p className={styles.muted}>
            {t('footer.kinds1')}
            <br />
            {t('footer.kinds2')}
          </p>
          <img className={styles.photo} src={asset('/img/portrait-sm.webp')} alt={t('about.portrait')} loading="lazy" />
        </div>
      </div>

      <div className={styles.bottom}>
        <span>© 2026</span>
        <span>{t('footer.credit')}</span>
      </div>
      </div>
    </footer>
  );
}
