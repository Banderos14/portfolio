import styles from './TapChip.module.scss';

/** Lies on a picture that can be tapped and says what the tap does. Drawn as the site's buttons; the press itself belongs to the whole picture.
 *  Without words only the finger is left, for pictures too small to carry both. */
export function TapChip({ children }: { children?: string }) {
  return (
    <span className={styles.place} aria-hidden="true">
      <span className={styles.chip}>
          {children && <span className={styles.label}>{children}</span>}
          <span className={styles.sign}>
            {/* a finger on a glass */}
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.500 12.500V5.700a1.700 1.700 0 0 1 3.400 0v5.300l4.700 1.100a2.300 2.300 0 0 1 1.750 2.550l-.55 3.850A3.500 3.500 0 0 1 15.350 21.500H12.600a4 4 0 0 1-3.100-1.450L5.600 15.200a1.500 1.500 0 0 1 2.150-2.050z" />
              <path d="M6.300 7.900a5 5 0 1 1 9.800 0" />
            </svg>
          </span>
      </span>
    </span>
  );
}
