import type { Project } from '@/data/projects';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import type { UiKey } from '@/i18n/ui';
import styles from './ProjectStory.module.scss';

const STATUSES = ['In production', 'In development', 'Live', 'Concept', 'macOS app'];

/** A project told in order: the facts in one row; why it was made, how, and what came of it; what it can do; what each tool does in it. */
export function ProjectStory({ project }: { project: Project }) {
  const { details } = useContent();
  const t = useT();
  const info = details[project.slug];
  const status = STATUSES.includes(project.status) ? t(`status.${project.status}` as UiKey) : project.status;
  const facts: Array<[UiKey, string | number]> = [
    ['project.kind', project.context],
    ['project.role', info.role],
    ['project.year', project.year],
    ['project.status', status],
  ];
  const chapters = (
    [
      ['project.why', info.why],
      ['project.built', info.built],
      ['project.result', info.result],
      ['works.who', info.audience],
    ] as Array<[UiKey, string | undefined]>
  ).filter((c): c is [UiKey, string] => !!c[1]);
  const lists: Array<[UiKey, Array<string | [string, string]>]> = [
    ['cases.whatItDoes', info.features ?? []],
    ['cases.builtWith', info.stack],
  ];
  return (
    <div className={styles.story}>
      <dl className={styles.facts}>
        {facts.map(([key, value]) => (
          <div key={key}>
            <dt>{t(key)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.chapters}>
        {chapters.map(([key, text]) => (
          <section key={key}>
            <h3>{t(key)}</h3>
            {text.split('\n').map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}
      </div>
      {info.how && (
        <section className={styles.part}>
          <h3>{t('works.how')}</h3>
          <ol className={styles.items}>
            {info.how.map((h, i) => (
              <li key={h}>
                <strong>{i + 1}</strong>
                <span>{h}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {lists.map(
        ([key, items]) =>
          items.length > 0 && (
            <section key={key} className={styles.part}>
              <h3>{t(key)}</h3>
              <ul className={styles.items}>
                {items.map((item) => {
                  const [name, line] = typeof item === 'string' ? [item] : item;
                  return (
                    <li key={name}>
                      <strong>{name}</strong>
                      {line && <span>{line}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ),
      )}
    </div>
  );
}
