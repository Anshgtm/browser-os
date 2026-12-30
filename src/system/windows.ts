import { useDesktop } from './desktop-state';
import { create } from 'zustand';
import { applications, type CoreAppId } from './applications';
import type { Bounds } from './contracts';

export type WindowLayout = 'floating' | 'maximized' | 'left' | 'right';

export interface AppWindow {
  id: number;
  app: CoreAppId;
  openedAt: number;
  minimized: boolean;
  layout: WindowLayout;
  bounds: Bounds;
}

interface WindowManager {
  windows: AppWindow[];
  nextId: number;
  recent: CoreAppId[];
  launch: (app: CoreAppId, another?: boolean) => void;
  focus: (id: number) => void;
  close: (id: number) => void;
  minimize: (id: number) => void;
  layout: (id: number, layout: WindowLayout) => void;
  move: (id: number, bounds: Bounds) => void;
}

export const useWindows = create<WindowManager>((set, get) => ({
  windows: [],
  nextId: 1,
  recent: [],
  launch: (app, another) => {
    if (useDesktop.getState().removedApps.includes(app)) return;
    const state = get();
    const prior = state.windows.filter((entry) => entry.app === app).at(-1);
    if (prior && (!another || applications[app].instances === 'single')) {
      state.focus(prior.id);
      return;
    }
    const [width, height] = applications[app].size;
    const offset = (state.windows.length % 5) * 24;
    const bounds = {
      x: Math.max(6, (window.innerWidth - width) / 2 + offset),
      y: Math.max(6, (window.innerHeight - height - 125) / 2 + offset),
      width, height,
    };
    set({
      nextId: state.nextId + 1,
      windows: [...state.windows, { id: state.nextId, app, bounds, openedAt: Date.now(), minimized: false, layout: 'floating' }],
      recent: [app, ...state.recent.filter((entry) => entry !== app)],
    });
  },
  focus: (id) => set(({ windows, recent }) => {
    const entry = windows.find((item) => item.id === id);
    if (!entry) return {};
    return {
      windows: [...windows.filter((item) => item.id !== id), { ...entry, minimized: false }],
      recent: [entry.app, ...recent.filter((app) => app !== entry.app)],
    };
  }),
  close: (id) => set(({ windows }) => ({ windows: windows.filter((item) => item.id !== id) })),
  minimize: (id) => set(({ windows }) => ({
    windows: windows.map((item) => item.id === id ? { ...item, minimized: true } : item),
  })),
  layout: (id, layout) => set(({ windows }) => ({
    windows: windows.map((item) => item.id === id ? { ...item, layout } : item),
  })),
  move: (id, bounds) => set(({ windows }) => ({
    windows: windows.map((item) => item.id === id ? { ...item, bounds, layout: 'floating' } : item),
  })),
}));
