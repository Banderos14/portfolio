import type { CSSProperties } from 'react';
import { useT } from '@/i18n';
import type { Device } from './deviceChange';
import styles from './DeviceSwitch.module.scss';

const ICONS: Record<Device, string> = {
  desktop: 'M4 5h16v11H4zM2 19.500h20',
  tablet: 'M5.500 2.500h13A1.500 1.500 0 0 1 20 4v16a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 20V4a1.500 1.500 0 0 1 1.500-1.500zM11 18.500h2',
  phone: 'M7.500 2.500h9a1.500 1.500 0 0 1 1.500 1.500v16a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 6 20V4a1.500 1.500 0 0 1 1.500-1.500zM10.500 5h3',
};
const shape = (path: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`)}")`;
const LOOK = Object.fromEntries(Object.entries(ICONS).map(([d, path]) => [d, { '--icon': shape(path) } as CSSProperties])) as Record<Device, CSSProperties>;

/** The open project on a computer, on a tablet or on a phone. */
export function DeviceSwitch({ device, onChange }: { device: Device; onChange: (device: Device) => void }) {
  const t = useT();
  return (
    <div className={styles.bar} role="group" aria-label={t('live.device')}>
      {(['desktop', 'tablet', 'phone'] as const).map((d) => (
        <button key={d} type="button" style={LOOK[d]} aria-pressed={device === d} aria-label={t(`live.${d}`)} title={t(`live.${d}`)} onClick={() => onChange(d)} />
      ))}
    </div>
  );
}
