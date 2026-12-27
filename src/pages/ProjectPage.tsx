import { asset, type Project } from '@/data/projects';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import { wantsCalm } from '@/components/calm';
import { useNav } from '@/components/Juice';
import { WipeButton } from '@/components/WipeButton';
import styles from './ProjectPage.module.scss';

const STATUSES = ['In production', 'In development', 'Live', 'Concept', 'macOS app'];

/** One project told in full: title, the big picture, what it does, its screens one under another, the facts, and the next project. */
export function ProjectPage({ project }: { project: Project }) {
  const { projects, details } = useContent();
  const t = useT();
  const nav = useNav();
  const info = details[project.slug];
  const next = projects[(projects.findIndex((p) => p.slug === project.slug) + 1) % projects.length];
  const status = STATUSES.includes(project.status) ? t(`status.${project.status}` as UiKey) : project.status;

  const links = (
    <div className={styles.links}>
      {project.live && (
        <WipeButton href={project.live} external arrow>
          {t('cases.openSite')}
        </WipeButton>
      )}
      {project.github && (
        <WipeButton href={project.github} external arrow>
          {t('cases.githubTitle')}
        </WipeButton>
      )}
      {!project.live && !project.github && <span className="label">{t('cases.notPublic')}</span>}
    </div>
  );

  return (
    <article className={styles.case}>
      <header className={styles.head}>
        <h1 className={styles.title}>{project.title}</h1>
        <p className={styles.lead}>{project.desc}</p>
        <div className={styles.headRow}>
          <ul className={styles.tags}>
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          {/* the real thing first: the live site and its code, before the story */}
          {links}
        </div>
      </header>

      {project.video ? (
        <video className={styles.hero} src={asset(project.video)} poster={asset(project.image)} autoPlay={!wantsCalm()} controls={wantsCalm()} muted loop playsInline />
      ) : (
        <img className={styles.hero} src={asset(project.image)} alt={project.title} />
      )}

      {info?.features && (
        <section className={styles.block}>
          <h2>{t('cases.whatItDoes')}</h2>
          <ul className={styles.features}>
            {info.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}
      {info?.how && (
        <section className={styles.block}>
          <h2>{t('works.how')}</h2>
          <ol className={styles.how}>
            {info.how.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
        </section>
      )}
      {info?.audience && (
        <section className={styles.block}>
          <h2>{t('works.who')}</h2>
          <p>{info.audience}</p>
        </section>
      )}

      {info?.gallery?.map((shot) => (
        <figure key={shot.src} className={styles.shot}>
          <figcaption>{shot.caption}</figcaption>
          <img src={asset(shot.src)} alt={shot.caption} loading="lazy" />
        </figure>
      ))}

      <dl id={`facts-${project.slug}`} className={styles.facts}>
        <div>
          <dt>{t('project.kind')}</dt>
          <dd>{project.context}</dd>
        </div>
        <div>
          <dt>{t('project.year')}</dt>
          <dd>{project.year}</dd>
        </div>
        {info?.role && (
          <div>
            <dt>{t('project.role')}</dt>
            <dd>{info.role}</dd>
          </div>
        )}
        <div>
          <dt>{t('project.status')}</dt>
          <dd>{status}</dd>
        </div>
        <div>
          <dt>{t('cases.builtWith')}</dt>
          <dd>{project.tags.join(' · ')}</dd>
        </div>
      </dl>

      {links}

      <a
        className={styles.next}
        href={`#/works/${next.slug}`}
        data-cursor="view"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          nav.to(`/works/${next.slug}`);
        }}
      >
        <span className="label">{t('project.next')}</span>
        <span className={styles.nextName}>{next.title}</span>
        <span className={styles.nextShort}>{next.short}</span>
        <img src={asset(next.image)} alt="" loading="lazy" />
      </a>
    </article>
  );
}
