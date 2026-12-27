import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { EMAIL } from '@/data/content';
import { useT } from '@/i18n';
import { rise } from './rise';
import { WipeButton } from './WipeButton';
import styles from './Contact.module.scss';

// A public Web3Forms key (it is meant to live in the page). Without one the form opens the visitor's own mail app.
const FORM_KEY: string | undefined = import.meta.env.VITE_WEB3FORMS_KEY;

type State = 'idle' | 'sending' | 'sent' | 'failed' | 'mailApp';

/**
 * Sits in the same stage as Ask, so it shares the fruit colour and turns dark once the consent line is reached.
 */
export function Contact() {
  const t = useT();
  const [state, setState] = useState<State>('idle');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    // the honeypot: people never see the field, so anything in it comes from a bot
    if (data.get('botcheck')) return;
    const value = (name: string) => String(data.get(name) ?? '').trim();

    if (!FORM_KEY) {
      const body = [value('message'), value('link'), `${value('name')} <${value('email')}>`].filter(Boolean).join('\n\n');
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Portfolio: ${value('name')}`)}&body=${encodeURIComponent(body)}`;
      setState('mailApp');
      return;
    }

    setState('sending');
    try {
      data.set('access_key', FORM_KEY);
      data.set('subject', `Portfolio: ${value('name')}`);
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: data });
      if (!res.ok) throw new Error(`form service answered ${res.status}`);
      form.reset();
      setState('sent');
    } catch (error) {
      console.error(error);
      setState('failed');
    }
  };

  return (
    <section id="contact" className={styles.contact} aria-labelledby="contact-title">
      <div className={styles.cols}>
        <motion.div className={styles.copy} {...rise()}>
          <h2 id="contact-title" className={styles.title}>
            {t('contact.title')}
          </h2>
          <p className={styles.lede}>{t('contact.lede')}</p>
          <a className={styles.mail} href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </motion.div>

        <motion.form className={styles.form} onSubmit={submit} {...rise(0.15)}>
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
            <input name="link" type="text" inputMode="url" placeholder={t('contact.linkPh')} />
          </label>
          <label className={`${styles.field} ${styles.wide}`}>
            <span className="label">{t('contact.message')}</span>
            <textarea name="message" rows={3} placeholder={t('contact.messagePh')} />
          </label>
          <input type="checkbox" name="botcheck" className="sr-only" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <label id="contact-consent" className={`${styles.check} ${styles.wide}`}>
            <input type="checkbox" required />
            <span>{t('contact.consent')}</span>
          </label>
          <div className={`${styles.actions} ${styles.wide}`}>
            <WipeButton type="submit" arrow>
              {t(state === 'sending' ? 'contact.sending' : 'contact.submit')}
            </WipeButton>
            {state !== 'idle' && state !== 'sending' && (
              <p className={styles.sent} role="status">
                {t(`contact.${state}`, { email: EMAIL })}
              </p>
            )}
          </div>
        </motion.form>
      </div>
    </section>
  );
}
