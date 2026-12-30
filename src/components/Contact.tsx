import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { EMAIL } from '@/data/content';
import { useLang } from '@/i18n';
import { setOrder, useOrder } from '@/wish/order';
import { listFeatures } from '@/wish/wishText';
import { stickerOf } from '@/wish/stickerData';
import { rise } from './rise';
import { FileClip, FileList, sendable, type Refused } from './FileClip';
import { WipeButton } from './WipeButton';
import { Words } from './Words';
import styles from './Contact.module.scss';

// The public id of the form at Web3Forms: it only says whose mailbox a message goes to and is meant to stand in the page.
// An empty one makes the form open the visitor's own mail app instead.
const FORM_ID: string = import.meta.env.VITE_WEB3FORMS_KEY ?? '3db172d3-74c2-4a92-bfa3-35278b5c5021';

// Web3Forms passes files on only on its paid plan. Until there is one, or another way for them, the paper clip is seen only while the site is
// being worked on and not on the published one.
const TAKES_FILES = import.meta.env.DEV;

type State = 'idle' | 'sending' | 'sent' | 'sentNoFiles' | 'failed' | 'mailApp';

const post = async (data: FormData) => {
  const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: data });
  const said = (await res.json().catch(() => null)) as { success?: boolean } | null;
  if (!res.ok || said?.success === false) throw new Error(`form service answered ${res.status}`);
};

/**
 * Sits in the same stage as Ask, so it shares the fruit colour and turns dark once the consent line is reached.
 */
export function Contact() {
  const { lang, t } = useLang();
  const [state, setState] = useState<State>('idle');
  const [files, setFiles] = useState<File[]>([]);
  const [refused, setRefused] = useState<Refused>(false);
  const add = (more: File[]) => {
    const [next, some] = sendable(files, more);
    setFiles(next);
    setRefused(some);
    setState('idle');
  };
  // a can sent from the Wish page is written into the message; words the visitor has typed there themselves are never lost
  const order = useOrder();
  const message = useRef<HTMLTextAreaElement>(null);
  const written = useRef('');
  useEffect(() => {
    const field = message.current;
    if (!field) return;
    const text = order ? t('contact.orderText', { text: listFeatures(order.stickers, lang) }) : '';
    if (written.current && field.value.includes(written.current)) field.value = field.value.replace(written.current, text).trim();
    else if (text) field.value = [text, field.value.trim()].filter(Boolean).join('\n');
    written.current = text;
    if (text) setState('idle');
  }, [order, lang, t]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    // the honeypot: people never see the field, so anything in it comes from a bot
    if (data.get('botcheck')) return;
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const who = form.elements.namedItem('name') as HTMLInputElement;
    if (!value('name')) {
      who.value = '';
      return void form.reportValidity();
    }
    const button = form.querySelector<HTMLElement>('button[type=submit]');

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
      let arrived = true;
      if (files.length) {
        const whole = new FormData();
        data.forEach((v, k) => whole.append(k, v));
        files.forEach((f) => whole.append('attachment', f));
        // the words must not be lost because of the files: refused with them, the message goes alone, and says what is missing
        arrived = await post(whole).then(
          () => true,
          () => false,
        );
        if (!arrived) data.set('message', [value('message'), `Files that did not come through: ${files.map((f) => f.name).join(', ')}`].filter(Boolean).join('\n\n'));
      }
      if (!files.length || !arrived) await post(data);
      form.reset();
      setFiles([]);
      setRefused(false);
      written.current = '';
      setOrder(null);
      setState(arrived ? 'sent' : 'sentNoFiles');
    } catch (error) {
      console.error(error);
      setState('failed');
    }
    // it could not be pressed for a moment, and lost the keyboard
    window.setTimeout(() => document.activeElement === document.body && button?.focus({ preventScroll: true }), 50);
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

        <motion.form className={styles.form} onSubmit={submit} onInput={() => state !== 'sending' && setState('idle')} {...rise(0.15)}>
          <label className={styles.field}>
            <span className="label">{t('contact.name')}</span>
            <input name="name" type="text" required autoComplete="name" placeholder={t('contact.namePh')} />
          </label>
          <label className={styles.field}>
            <span className="label">{t('contact.email')}</span>
            <input name="email" type="email" required autoComplete="email" placeholder={t('contact.emailPh')} />
          </label>
          <div className={`${styles.wide} ${styles.link}`} data-clip={TAKES_FILES || undefined}>
            <label className={styles.field}>
              <span className="label">{t('contact.link')}</span>
              <input name="link" type="text" inputMode="url" placeholder={t('contact.linkPh')} />
            </label>
            {TAKES_FILES && <FileClip onAdd={add} />}
            {TAKES_FILES && <FileList files={files} refused={refused} onDrop={(i) => (setFiles(files.filter((_, k) => k !== i)), setRefused(false))} />}
          </div>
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
            <span>
              {t('contact.consent')}{' '}
              <a href="/terms" target="_blank" rel="noreferrer">
                {t('terms.how')}
              </a>
            </span>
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
