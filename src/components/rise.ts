/** The one entrance used by headings and blocks as they come into view: a short rise and fade, once. */
export const rise = (delay = 0) =>
  ({
    initial: { opacity: 0, y: 40 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px -10% 0px' },
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1], delay },
  }) as const;
