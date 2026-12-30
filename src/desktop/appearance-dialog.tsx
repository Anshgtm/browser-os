'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import { useAppearance } from '../system/appearance';
import { readWallpaper, writeWallpaper } from '../system/wallpaper-storage';
import { THANAS_WALLPAPERS } from './thanas-assets';

export function useCustomWallpaper() {
  const [image, setImage] = useState<Blob>();
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let active = true;
    void readWallpaper().then((blob) => { if (active) setImage(blob); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const next = image && URL.createObjectURL(image);
    setUrl(next);
    return () => { if (next) URL.revokeObjectURL(next); };
  }, [image]);

  return { url, setImage };
}

export function AppearanceDialog({
  open,
  onOpenChange,
  customUrl,
  setImage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customUrl?: string;
  setImage: (image: Blob) => void;
}) {
  const wallpaper = useAppearance((state) => state.wallpaper);
  const setWallpaper = useAppearance((state) => state.setWallpaper);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function importImage(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'].includes(file.type) || file.size > 25 * 1024 * 1024) {
        setError('Choose a PNG, JPEG, WebP, AVIF, or GIF under 25 MB.');
        return;
      }
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      await writeWallpaper(file);
      setImage(file);
      setWallpaper('custom');
    } catch {
      setError('Could not read or save that image.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="appearance-dialog">
          <Dialog.Title>Wallpaper &amp; Appearance</Dialog.Title>
          <Dialog.Description>Choose a curated ThanasOS or Strata desktop wallpaper, or import your own.</Dialog.Description>

          <div className="wallpaper-options" role="group" aria-label="Wallpaper">
            {THANAS_WALLPAPERS.map((wp) => (
              <button
                key={wp.id}
                type="button"
                aria-pressed={wallpaper === wp.id}
                onClick={() => setWallpaper(wp.id)}
              >
                <span
                  className={`wallpaper-preview ${wp.previewClass ?? ''}`}
                  style={wp.src ? { background: `center / cover no-repeat url("${wp.src}")` } : undefined}
                />
                {wp.label}
              </button>
            ))}
            {customUrl && (
              <button type="button" aria-pressed={wallpaper === 'custom'} onClick={() => setWallpaper('custom')}>
                <span className="wallpaper-preview" style={{ background: `center / cover url("${customUrl}")` }} />
                Custom
              </button>
            )}
          </div>

          <label className="wallpaper-import">
            Import wallpaper
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
              disabled={busy}
              onChange={(event) => {
                void importImage(event.currentTarget.files?.[0]);
                event.currentTarget.value = '';
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <Dialog.Close className="done-button">Done</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
