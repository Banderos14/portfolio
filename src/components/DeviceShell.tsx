import type { CSSProperties, ReactNode } from 'react';
import type { Held } from './screens';
import styles from './DeviceShell.module.scss';

/**
 * The site's own iPhone or iPad (the drawings of the live block and of the films) with something on its screen. It takes the width it is given; everything
 * in it is drawn in shares of that width. `bar`: the colour of the site along its top edge, which the strip with the clock continues.
 */
export function DeviceShell({ held, bar, children }: { held: Held; bar: string; children: ReactNode }) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(bar.slice(i, i + 2), 16));
  const light = r * 0.3 + g * 0.59 + b * 0.11 > 140;
  return (
    <span className={styles.device} data-pad={held === 'pad' || undefined} style={{ '--bar': bar, '--on-bar': light ? '#000' : '#fff' } as CSSProperties}>
      <span className={styles.glass} data-round>
        <span className={styles.status} aria-hidden="true">
          <span>9:41</span>
          <i />
          <svg viewBox="0 0 78 14" fill="currentColor">
            <rect x="0" y="8.600" width="3.200" height="4.400" rx="1" />
            <rect x="5" y="6.300" width="3.200" height="6.700" rx="1" />
            <rect x="10" y="3.700" width="3.200" height="9.300" rx="1" />
            <rect x="15" y="1" width="3.200" height="12" rx="1" />
            <path d="M33.500 3.500c2.500 0 4.800 1 6.500 2.600.13.120.33.120.46 0l1.230-1.250a.34.340 0 0 0 0-.490 11.900 11.900 0 0 0-16.380 0 .34.340 0 0 0 0 .490l1.230 1.250c.13.120.33.120.46 0a9.400 9.400 0 0 1 6.500-2.600zm0 4.070c1.370 0 2.700.510 3.710 1.430.14.130.35.130.48 0l1.230-1.250a.35.350 0 0 0 0-.500 7.900 7.900 0 0 0-10.840 0 .35.350 0 0 0 0 .500l1.230 1.250c.13.130.34.130.48 0a5.500 5.500 0 0 1 3.710-1.430zm2.420 2.730a.35.350 0 0 1 0 .510l-2.180 2.200a.34.340 0 0 1-.480 0l-2.180-2.200a.35.350 0 0 1 0-.510 3.700 3.700 0 0 1 4.840 0z" />
            <rect x="49.500" y="1.500" width="23" height="11" rx="3.700" fill="none" stroke="currentColor" opacity="0.4" />
            <path d="M74 5.200v3.600c.8-.300 1.300-1 1.300-1.800s-.5-1.500-1.300-1.800z" opacity="0.45" />
            <rect x="51" y="3" width="20" height="8" rx="2.400" />
          </svg>
        </span>
        <span className={styles.screen}>{children}</span>
      </span>
    </span>
  );
}
