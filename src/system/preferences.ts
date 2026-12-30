import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SystemPreferences {
  theme: 'light' | 'dark';
  accent: 'red' | 'blue' | 'green';
  profile: string;
  volume: number;
  notify: boolean;
  shortcutKey: 'j' | 'k';
  update: (patch: Partial<Omit<SystemPreferences, 'update'>>) => void;
}

export const useSystemPreferences = create<SystemPreferences>()(persist((set) => ({
  theme: 'light', accent: 'red', profile: 'Local user', volume: 40, notify: true, shortcutKey: 'k',
  update: (patch) => set(patch),
}), { name: 'strata-system', version: 1, skipHydration: true }));

interface Notice {
  id: string;
  message: string;
}

export const useNotices = create<{
  notices: Notice[];
  publish: (message: string) => void;
  clear: () => void;
  dismiss: (id: string) => void;
}>((set) => ({
  notices: [],
  publish: (message) => {
    const { notify, volume } = useSystemPreferences.getState();
    if (!notify) return;
    if (volume > 0) void previewAlert(volume).catch(() => undefined);
    set(({ notices }) => ({ notices: [...notices.slice(-19), { id: crypto.randomUUID(), message }] }));
  },
  clear: () => set({ notices: [] }),
  dismiss: (id) => set(({ notices }) => ({ notices: notices.filter((notice) => notice.id !== id) })),
}));

export async function previewAlert(volume: number) {
  const audio = new AudioContext();
  try {
    await audio.resume();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    gain.gain.value = volume / 500;
    oscillator.frequency.value = 520;
    oscillator.connect(gain).connect(audio.destination);
    await new Promise<void>((resolve) => {
      oscillator.onended = () => resolve();
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.15);
    });
  } finally {
    await audio.close();
  }
}
