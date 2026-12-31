import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SystemPreferences {
  theme: 'light' | 'dark';
  accent: 'red' | 'blue' | 'green';
  profile: string;
  volume: number;
  brightness: number;
  wifi: boolean;
  bluetooth: boolean;
  airdrop: boolean;
  focus: boolean;
  lowPowerMode: boolean;
  showTurtleLogo: boolean;
  notify: boolean;
  shortcutKey: 'j' | 'k';
  shortcutBindings: Record<string, string>;
  disabledShortcuts: string[];
  update: (patch: Partial<Omit<SystemPreferences, 'update'>>) => void;
}

export const useSystemPreferences = create<SystemPreferences>()(persist((set) => ({
  theme: 'dark',
  accent: 'blue',
  profile: 'Local user',
  volume: 65,
  brightness: 90,
  wifi: true,
  bluetooth: true,
  airdrop: true,
  focus: false,
  lowPowerMode: false,
  showTurtleLogo: true,
  notify: true,
  shortcutKey: 'k',
      shortcutBindings: {},
      disabledShortcuts: [],
  update: (patch) => set(patch),
}), { name: 'strata-system', version: 2, skipHydration: true, migrate: (stored) => {
  const previous = (stored as Partial<SystemPreferences> | undefined) ?? {};
  return {
    theme: previous.theme ?? 'dark',
    accent: previous.accent ?? 'blue',
    profile: previous.profile ?? 'Local user',
    volume: typeof previous.volume === 'number' ? previous.volume : 65,
    brightness: typeof previous.brightness === 'number' ? previous.brightness : 90,
    wifi: previous.wifi ?? true,
    bluetooth: previous.bluetooth ?? true,
    airdrop: previous.airdrop ?? true,
    focus: previous.focus ?? false,
    lowPowerMode: previous.lowPowerMode ?? false,
    showTurtleLogo: previous.showTurtleLogo ?? true,
    notify: previous.notify ?? true,
    shortcutKey: previous.shortcutKey ?? 'k',
    shortcutBindings: previous.shortcutBindings ?? {},
    disabledShortcuts: previous.disabledShortcuts ?? [],
  };
} }));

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
