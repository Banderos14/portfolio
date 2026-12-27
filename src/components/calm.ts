/** The visitor asked their system for less motion. */
export const wantsCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** For scrollTo and scrollIntoView. */
export const scrollStyle = (): ScrollBehavior => (wantsCalm() ? 'instant' : 'smooth');
