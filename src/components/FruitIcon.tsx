import type { FruitId } from '@/theme/fruits';
import { asset } from '@/data/projects';

interface Props {
  fruit: FruitId;
  kind?: 'whole' | 'slice';
  size?: number;
  className?: string;
}

/** Rendered stills: `slice` is the round cut shown in pickers, `whole` is the full fruit. */
export function FruitIcon({ fruit, kind = 'whole', size = 48, className }: Props) {
  const src = asset(`img/fruits/${fruit}${kind === 'slice' ? '-slice' : ''}.png`);
  return <img src={src} width={size} height={size} alt="" aria-hidden="true" draggable={false} className={className} style={{ objectFit: 'contain' }} />;
}
