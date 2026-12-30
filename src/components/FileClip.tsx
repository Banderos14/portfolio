import { useRef } from 'react';
import { useT } from '@/i18n';
import styles from './FileClip.module.scss';

const MOST = 5;
const LARGEST = 5 * 1024 * 1024;
const KINDS = 'image/*,.pdf,.doc,.docx,.txt,.rtf,.xls,.xlsx,.ppt,.pptx,.fig,.sketch,.zip';

/** Something was left out: too large, or one too many. */
export type Refused = boolean;

/** The files there are with the new ones after them, as far as they can be sent, and whether any was left out. */
export function sendable(have: File[], more: File[]): [File[], Refused] {
  const fresh = more.filter((f) => !have.some((h) => h.name === f.name && h.size === f.size && h.lastModified === f.lastModified));
  const fit = fresh.filter((f) => f.size <= LARGEST);
  return [[...have, ...fit].slice(0, MOST), fit.length < fresh.length || have.length + fit.length > MOST];
}

const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** The paper clip at the end of a field. Its name comes up over it, as over every icon of the site. */
export function FileClip({ onAdd }: { onAdd: (files: File[]) => void }) {
  const t = useT();
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={styles.clip} aria-label={t('contact.attach')} onClick={() => picker.current?.click()}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 11.5l-8.1 8.1a5.300 5.300 0 0 1-7.500-7.500l8.500-8.500a3.500 3.500 0 0 1 5 5l-8.500 8.500a1.800 1.800 0 0 1-2.500-2.500l7.800-7.800" />
        </svg>
        <span className={styles.name} aria-hidden="true">
          {t('contact.attach')}
        </span>
      </button>
      <input
        ref={picker}
        type="file"
        multiple
        accept={KINDS}
        hidden
        onChange={(e) => {
          onAdd([...(e.currentTarget.files ?? [])]);
          // the same file can be chosen again after it was taken away
          e.currentTarget.value = '';
        }}
      />
    </>
  );
}

/** What has been attached, each with a way to take it off again. */
export function FileList({ files, refused, onDrop }: { files: File[]; refused: Refused; onDrop: (index: number) => void }) {
  const t = useT();
  return (
    <div role="status">
      {files.length > 0 && (
        <ul className={styles.files}>
          {files.map((f, i) => (
            <li key={`${f.name}-${f.size}-${f.lastModified}`}>
              <span className={styles.file}>{f.name}</span>
              <span className={styles.size}>{sizeOf(f.size)}</span>
              <button type="button" aria-label={t('contact.fileDrop', { name: f.name })} onClick={() => onDrop(i)}>
                <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M2 2l8 8M10 2l-8 8" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {refused && <p className={styles.limit}>{t('contact.fileLimit')}</p>}
    </div>
  );
}
