import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Wallpaper =
  | 'wallpaper-mountain'
  | 'wallpaper-tahoe'
  | 'wallpaper-aurora'
  | 'wallpaper-dolomites'
  | 'wallpaper-alps'
  | 'wallpaper-annapurna'
  | 'wallpaper-pacific-coast'
  | 'wallpaper-sunset-waves'
  | 'prism'
  | 'indigo'
  | 'golden'
  | 'ridgeline'
  | 'graphite'
  | 'custom';

interface Appearance {
  wallpaper: Wallpaper;
  setWallpaper: (wallpaper: Wallpaper) => void;
}

export const useAppearance = create<Appearance>()(
  persist(
    (set) => ({
      wallpaper: 'wallpaper-mountain',
      setWallpaper: (wallpaper) => set({ wallpaper }),
    }),
    {
      name: 'strata-appearance',
      version: 4,
      skipHydration: true,
      migrate: (stored, version) => {
        const previous = (stored as Partial<Appearance> | undefined)?.wallpaper;
        if (version >= 3 && previous && previous !== 'prism' && previous !== 'indigo') {
          return { wallpaper: previous };
        }
        return { wallpaper: 'wallpaper-mountain' };
      },
    },
  ),
);
