import type { ReactNode } from 'react';
import { EMAIL } from '@/data/content';
import { useLang } from '@/i18n';
import { terms } from '@/i18n/terms';
import { Footer } from '@/components/Footer';
import { PageStage } from '@/components/PageStage';
import styles from './Terms.module.scss';

const paper = () => 'paper' as const;

/** `{email}` in a text becomes a link to write to. */
const withMail = (text: string): ReactNode => {
  const [before, after] = text.split('{email}');
  if (after === undefined) return text;
  return (
    <>
      {before}
      <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
      {after}
    </>
  );
};

/** Privacy and terms, one column of plain text, laid out as on the reference. */
export default function Terms() {
  const { lang } = useLang();
  const { title, updated, sections } = terms[lang];
  return (
    <main>
      <PageStage tone={paper}>
        <article className={styles.page}>
          <header>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.updated}>{updated}</p>
          </header>
          {sections.map((section) => (
            <section key={section.title} className={styles.section}>
              <h2>{section.title}</h2>
              {section.parts.map((part) =>
                typeof part === 'string' ? (
                  <p key={part}>{withMail(part)}</p>
                ) : (
                  <ul key={part[0]}>
                    {part.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ),
              )}
            </section>
          ))}
        </article>
      </PageStage>
      <Footer />
    </main>
  );
}
