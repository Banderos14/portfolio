import styles from './WornSheet.module.scss';

/** The ground of the Wish page is an old print: dust and scratches, a rim in the fruit's colour, and the paper's edge flaked off round it. */
export function WornSheet() {
  return (
    <div className={styles.worn} aria-hidden="true">
      <div className={styles.rim} />
      <div className={styles.frame} />
    </div>
  );
}
