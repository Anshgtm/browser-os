import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Wallpaper = 'prism' | 'indigo' | 'golden' | 'ridgeline' | 'graphite' | 'custom';

interface Appearance {
  wallpaper: Wallpaper;
  setWallpaper: (wallpaper: Wallpaper) => void;
}

export const useAppearance = create<Appearance>()(
  persist(
    (set) => ({
      wallpaper: 'prism',
      setWallpaper: (wallpaper) => set({ wallpaper }),
    }),
    {
      name: 'strata-appearance',
      version: 3,
      skipHydration: true,
      migrate: (stored, version) => {
        const previous = (stored as Partial<Appearance> | undefined)?.wallpaper;
        return { wallpaper: version === 2 && previous && previous !== 'indigo' ? previous : 'prism' };
      },
    },
  ),
);
