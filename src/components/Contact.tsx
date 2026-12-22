import { useState, type FormEvent } from 'react';
import { EMAIL } from '@/data/content';
import { useT } from '@/i18n';
import { WipeButton } from './WipeButton';
import styles from './Contact.module.scss';

/**
 * Sits in the same stage as Ask, so it shares the fruit colour and turns dark once the consent line is reached. Prototype form: it validates and shows a message, but sends nothing.
 */
export function Contact() {
  const t = useT();
  const [sent, setSent] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <section id="contact" className={styles.contact} aria-labelledby="contact-title">
      <div className={styles.cols}>
        <div className={styles.copy}>
          <h2 id="contact-title" className={styles.title}>
            {t('contact.title')}
          </h2>
          <p className={styles.lede}>{t('contact.lede')}</p>
          <a className={styles.mail} href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </div>

        <form className={styles.form} onSubmit={submit}>
          <label className={styles.field}>
            <span className="label">{t('contact.name')}</span>
            <input name="name" type="text" required autoComplete="name" placeholder={t('contact.namePh')} />
          </label>
          <label className={styles.field}>
            <span className="label">{t('contact.email')}</span>
            <input name="email" type="email" required autoComplete="email" placeholder={t('contact.emailPh')} />
          </label>
          <label className={`${styles.field} ${styles.wide}`}>
            <span className="label">{t('contact.link')}</span>
            <input name="link" type="url" placeholder={t('contact.linkPh')} />
          </label>
          <label className={`${styles.field} ${styles.wide}`}>
            <span className="label">{t('contact.message')}</span>
            <textarea name="message" rows={3} placeholder={t('contact.messagePh')} />
          </label>
          <label id="contact-consent" className={`${styles.check} ${styles.wide}`}>
            <input type="checkbox" required />
            <span>{t('contact.consent')}</span>
          </label>
          <div className={`${styles.actions} ${styles.wide}`}>
            <WipeButton type="submit" arrow>
              {t('contact.submit')}
            </WipeButton>
            {sent && (
              <p className={styles.sent} role="status">
                {t('contact.sent', { email: EMAIL })}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
