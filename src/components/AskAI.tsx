import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { askTargets } from '@/data/content';
import { useContent } from '@/i18n/content';
import { useT } from '@/i18n';
import { wantsCalm } from './calm';
import { AiLink } from './AiLink';
import styles from './AskAI.module.scss';

const TYPE_MS = 34;
const DELETE_MS = 16;
const HOLD_MS = 1900;

/** Types each example question into the empty field, holds it, deletes it, and moves on. */
function useTypedHint(list: string[], paused: boolean) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<'type' | 'hold' | 'delete'>('type');

  useEffect(() => {
    if (paused || wantsCalm()) return;
    const full = list[i].length;
    let t: number;
    if (phase === 'type') {
      t = n < full ? window.setTimeout(() => setN(n + 1), TYPE_MS) : window.setTimeout(() => setPhase('hold'), 0);
    } else if (phase === 'hold') {
      t = window.setTimeout(() => setPhase('delete'), HOLD_MS);
    } else if (n > 0) {
      t = window.setTimeout(() => setN(n - 1), DELETE_MS);
    } else {
      t = window.setTimeout(() => {
        setI((v) => (v + 1) % list.length);
        setPhase('type');
      }, 200);
    }
    return () => window.clearTimeout(t);
  }, [list, i, n, phase, paused]);

  return wantsCalm() ? list[0] : list[i].slice(0, n);
}

const WORD_KEYS = ['ask.w1', 'ask.w2', 'ask.w3', 'ask.w4', 'ask.w5'] as const;

/**
 * Centred section. Its colour comes from the stage around it (see Finale).
 */
export function AskAI() {
  const t = useT();
  const { askPrompt, askQuestions } = useContent();
  const [question, setQuestion] = useState('');
  const [copied, setCopied] = useState(false);
  // out of sight, or behind another page, the typing and the light round the box rest
  const section = useRef<HTMLElement>(null);
  const seen = useInView(section);
  const typed = useTypedHint(askQuestions, question.length > 0 || !seen);

  const full = question.trim() ? `${question.trim()}\n\n${t('ask.context')}: ${askPrompt}` : askPrompt;
  const q = encodeURIComponent(full);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked: the text is still passed in the links
    }
  };

  return (
    <section ref={section} id="ask" data-off={!seen || undefined} className={styles.ask} aria-labelledby="ask-title">
      <div className={styles.inner}>
        <h2 id="ask-title" className={styles.title}>
          {WORD_KEYS.map((key, i) => (
            <motion.span
              key={key}
              className={styles.word}
              initial={{ opacity: 0, y: 48 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '0px 0px -10% 0px' }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.07 }}
            >
              {t(key)}
            </motion.span>
          ))}
        </h2>
        <motion.p
          className={styles.lede}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
        >
          {t('ask.lede')}
        </motion.p>

        <motion.div
          id="ask-box"
          className={styles.box}
          data-typed={question.length > 0}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.42 }}
        >
          <span className={styles.ring} aria-hidden="true">
            <span className={styles.trail} />
          </span>
          <label className={styles.field}>
            <span className="sr-only">{t('ask.question')}</span>
            <textarea className={styles.input} value={question} onChange={(e) => setQuestion(e.target.value)} />
            {question.length === 0 && (
              <span className={styles.hint} aria-hidden="true">
                {typed}
                <i className={styles.caret} />
              </span>
            )}
          </label>
          <div className={styles.row}>
            <span className="label">{t('ask.sendTo')}</span>
            <div className={styles.icons}>
              {askTargets.map((target) => (
                <AiLink key={target.id} id={target.id} label={target.label} href={target.url(q)} />
              ))}
            </div>
            <button type="button" className={styles.copy} onClick={copy}>
              {copied ? t('ask.copied') : t('ask.copy')}
            </button>
          </div>
        </motion.div>

        <motion.p
          className={styles.note}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.54 }}
        >
          {t('ask.note')}
        </motion.p>
      </div>
    </section>
  );
}
