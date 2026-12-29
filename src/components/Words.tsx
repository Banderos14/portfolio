import { Fragment } from 'react';
import { motion } from 'motion/react';

/**
 * A heading comes up word by word as it arrives on the screen, once. `lines`: where it breaks. `blur`: the words also come into focus.
 * The heading around it carries the whole sentence for screen readers (aria-label).
 */
export function Words({ lines, blur }: { lines: string[]; blur?: boolean }) {
  let order = 0;
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line.split(' ').map((word, w) => (
        <Fragment key={`${word}-${w}`}>
          {w > 0 && ' '}
          <motion.span
            aria-hidden="true"
            style={{ display: 'inline-block' }}
            initial={{ opacity: 0, y: 48, ...(blur && { filter: 'blur(10px)' }) }}
            whileInView={{ opacity: 1, y: 0, ...(blur && { filter: 'blur(0px)' }) }}
            viewport={{ once: true, margin: '0px 0px -8% 0px' }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: order++ * 0.07 }}
          >
            {word}
          </motion.span>
        </Fragment>
      ))}
    </Fragment>
  ));
}
