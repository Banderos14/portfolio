import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { EMAIL } from '@/data/content';
import { useT } from '@/i18n';
import { setOrder, useOrder } from '@/wish/order';
import { stickerOf } from '@/wish/stickerData';
import { rise } from './rise';
import { WipeButton } from './WipeButton';
import { Words } from './Words';
import styles from './Contact.module.scss';

// The public id of the form at Web3Forms: it only says whose mailbox a message goes to and is meant to stand in the page.
// An empty one makes the form open the visitor's own mail app instead.
const FORM_ID: string = import.meta.env.VITE_WEB3FORMS_KEY ?? '3db172d3-74c2-4a92-bfa3-35278b5c5021';

type State = 'idle' | 'sending' | 'sent' | 'failed' | 'mailApp';

/**
 * Sits in the same stage as Ask, so it shares the fruit colour and turns dark once the consent line is reached.
 */
export function Contact() {
  const t = useT();
  const [state, setState] = useState<State>('idle');
  // a can sent from the Wish page is written into the message; words the visitor has typed there themselves are never lost
  const order = useOrder();
  const message = useRef<HTMLTextAreaElement>(null);
  const written = useRef('');
  useEffect(() => {
    const field = message.current;
    if (!field) return;
    const text = order ? t('contact.orderText', { text: order.text.charAt(0).toLowerCase() + order.text.slice(1) }) : '';
    if (written.current && field.value.includes(written.current)) field.value = field.value.replace(written.current, text).trim();
    else if (text) field.value = [text, field.value.trim()].filter(Boolean).join('\n');
    written.current = text;
    if (text) setState('idle');
  }, [order, t]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    // the honeypot: people never see the field, so anything in it comes from a bot
    if (data.get('botcheck')) return;
    const value = (name: string) => String(data.get(name) ?? '').trim();

    if (!FORM_ID) {
      const body = [value('message'), value('link'), `${value('name')} <${value('email')}>`].filter(Boolean).join('\n\n');
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Portfolio: ${value('name')}`)}&body=${encodeURIComponent(body)}`;
      setState('mailApp');
      return;
    }

    setState('sending');
    try {
      data.set('access_key', FORM_ID);
      data.set('from_name', 'Portfolio');
      data.set('subject', `Portfolio: ${value('name')}`);
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: data });
      if (!res.ok) throw new Error(`form service answered ${res.status}`);
      form.reset();
      written.current = '';
      setOrder(null);
      setState('sent');
    } catch (error) {
      console.error(error);
      setState('failed');
    }
  };

  return (
    <section id="contact" className={styles.contact} aria-labelledby="contact-title">
      <div className={styles.cols}>
        <div className={styles.copy}>
          <h2 id="contact-title" className={styles.title} aria-label={t('contact.title')}>
            <Words lines={[t('contact.title')]} />
          </h2>
          <motion.p className={styles.lede} {...rise(0.12)}>
            {t('contact.lede')}
          </motion.p>
          <motion.a className={styles.mail} href={`mailto:${EMAIL}`} {...rise(0.2)}>
            {EMAIL}
          </motion.a>
        </div>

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
            <textarea ref={message} name="message" rows={3} placeholder={t('contact.messagePh')} />
          </label>
          {order && (
            <div className={`${styles.order} ${styles.wide}`}>
              <span>{t('contact.order')}</span>
              {order.stickers.map((id) => (
                <img key={id} src={stickerOf(id).src} alt="" />
              ))}
              <button type="button" onClick={() => setOrder(null)}>
                {t('contact.orderDrop')}
              </button>
            </div>
          )}
          <input type="checkbox" name="botcheck" className="sr-only" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <label id="contact-consent" className={`${styles.check} ${styles.wide}`}>
            <input type="checkbox" required />
            <span>{t('contact.consent')}</span>
          </label>
          <div className={`${styles.actions} ${styles.wide}`}>
            <WipeButton type="submit" arrow disabled={state === 'sending'}>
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
