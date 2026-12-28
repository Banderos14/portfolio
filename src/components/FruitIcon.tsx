import { fruits, type FruitId } from '@/theme/fruits';
import { asset } from '@/data/projects';
import styles from './FruitIcon.module.scss';

interface Props {
  fruit: FruitId;
  size?: number;
  className?: string;
}

/** The round cut of a fruit. */
export function FruitIcon({ fruit, size = 48, className }: Props) {
  return <img src={asset(`img/fruits/${fruit}-slice.webp`)} width={size} height={size} alt="" aria-hidden="true" draggable={false} className={className} style={{ objectFit: 'contain' }} />;
}

/** The fruit of the moment: when another one is chosen, the old cut melts into the new one. */
export function CurrentFruit({ fruit, size }: { fruit: FruitId; size: number }) {
  return (
    <span className={styles.stack} style={{ width: size, height: size }}>
      {fruits.map((f) => (
        <span key={f.id} data-on={f.id === fruit || undefined}>
          <FruitIcon fruit={f.id} size={size} />
        </span>
      ))}
    </span>
  );
}
