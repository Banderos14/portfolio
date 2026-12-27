import type { FruitId } from '@/theme/fruits';
import { asset } from '@/data/projects';

interface Props {
  fruit: FruitId;
  size?: number;
  className?: string;
}

/** The round cut of a fruit. */
export function FruitIcon({ fruit, size = 48, className }: Props) {
  return <img src={asset(`img/fruits/${fruit}-slice.webp`)} width={size} height={size} alt="" aria-hidden="true" draggable={false} className={className} style={{ objectFit: 'contain' }} />;
}
