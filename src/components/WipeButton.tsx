import type { MouseEventHandler, ReactNode } from 'react';
import styles from './WipeButton.module.scss';

interface Props {
  children?: ReactNode;
  onClick?: MouseEventHandler<HTMLElement>;
  href?: string;
  external?: boolean;
  /** chip: white label button · solid: dark label button · accent: icon-only square */
  variant?: 'chip' | 'solid' | 'accent';
  icon?: ReactNode;
  /** what the icon does under the pointer: a full turn (start again), or it leaves to the left and comes back in (go back) */
  iconMove?: 'turn' | 'back' | 'none';
  /** adds the fruit-coloured arrow square attached to the label; 'down' draws the arrow pointing down (the slide on hover stays sideways, as on the reference) */
  arrow?: boolean | 'down';
  /** icon-only arrow square (no label) */
  square?: boolean;
  label?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
}

function Arrow({ down }: { down?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={down ? 'M12 5v14M6 13l6 6 6-6' : 'M5 12h14M13 6l6 6-6 6'} />
    </svg>
  );
}

function ArrowSquare({ down }: { down?: boolean }) {
  return (
    <span className={styles.sq}>
      <span className={styles.arrows}>
        <span className={styles.arrowOut}>
          <Arrow down={down} />
        </span>
        <span className={styles.arrowIn}>
          <Arrow down={down} />
        </span>
      </span>
    </span>
  );
}

/**
 * Same build as the reference buttons: a white 40px plate, a 32px outlined label, and an optional arrow square.
 * On hover a tilted dark slab rises from below the button, straightening from 15deg to 0, and the label turns white.
 */
export function WipeButton({ children, onClick, href, external, variant = 'chip', icon, iconMove = 'turn', arrow, square, label, type = 'button', disabled }: Props) {
  const cls = [styles.btn, styles[variant], square && !children ? styles.iconOnly : ''].join(' ');
  const inner = (
    <>
      <span className={styles.wipe} aria-hidden="true" />
      {(children || icon) && (
        <span className={styles.mask} data-bare={!children || undefined}>
          {icon && (
            <span className={styles.icon} data-move={iconMove}>
              <span className={styles.iconOut}>{icon}</span>
              {iconMove === 'back' && <span className={styles.iconIn}>{icon}</span>}
            </span>
          )}
          {children && <span className={styles.label}>{children}</span>}
        </span>
      )}
      {(arrow || square) && <ArrowSquare down={arrow === 'down'} />}
    </>
  );

  if (href) {
    return (
      <a className={cls} href={href} onClick={onClick} aria-label={label} {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}>
        {inner}
      </a>
    );
  }
  return (
    <button className={cls} type={type} onClick={onClick} aria-label={label} disabled={disabled}>
      {inner}
    </button>
  );
}
