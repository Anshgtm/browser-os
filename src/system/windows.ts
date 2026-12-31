import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useDesktop } from './desktop-state';
import { applications, type CoreAppId } from './applications';
import type { Bounds } from './contracts';
import { planShowDesktop } from './show-desktop';

export type WindowLayout = 'floating' | 'maximized' | 'vertical' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface AppWindow {
  id: number;
  app: CoreAppId;
  workspaceId: string;
  openedAt: number;
  minimized: boolean;
  layout: WindowLayout;
  bounds: Bounds;
}

interface DesktopSpace { id: string; name: string }

interface WindowManager {
  windows: AppWindow[];
  nextId: number;
  recent: CoreAppId[];
  spaces: DesktopSpace[];
  activeSpace: string;
  desktopStash: Record<string, number[]>;
  addSpace: () => void;
  switchSpace: (id: string) => void;
  renameSpace: (id: string, name: string) => void;
  removeSpace: (id: string) => void;
  sendToSpace: (id: number, target: string) => void;
  showDesktop: () => void;
  launch: (app: CoreAppId, another?: boolean) => void;
  focus: (id: number) => void;
  close: (id: number) => void;
  minimize: (id: number) => void;
  layout: (id: number, layout: WindowLayout) => void;
  move: (id: number, bounds: Bounds) => void;
}

const firstSpace = { id: 'main', name: 'Desktop 1' };

export const useWindows = create<WindowManager>()(persist((set, get) => ({
  windows: [],
  nextId: 1,
  recent: [],
  spaces: [firstSpace],
  activeSpace: firstSpace.id,
  desktopStash: {},
  addSpace: () => set(({ spaces }) => {
    const id = crypto.randomUUID();
    let number = 1;
    while (spaces.some(({ name }) => name === 'Desktop ' + number)) number++;
    return { spaces: [...spaces, { id, name: 'Desktop ' + number }], activeSpace: id };
  }),
  switchSpace: (id) => set(({ spaces }) => spaces.some((space) => space.id === id) ? { activeSpace: id } : {}),
  renameSpace: (id, name) => set(({ spaces }) => ({
    spaces: spaces.map((space) => space.id === id && name.trim() ? { ...space, name: name.trim().slice(0, 40) } : space),
  })),
  removeSpace: (id) => set(({ spaces, activeSpace, windows, desktopStash }) => {
    if (spaces.length <= 1 || !spaces.some((space) => space.id === id)) return {};
    const remaining = spaces.filter((space) => space.id !== id);
    const destination = activeSpace === id ? remaining[0].id : activeSpace;
    const nextStash = { ...desktopStash };
    delete nextStash[id];
    return { spaces: remaining, activeSpace: destination, desktopStash: nextStash,
      windows: windows.map((entry) => entry.workspaceId === id ? { ...entry, workspaceId: destination } : entry) };
  }),
  sendToSpace: (id, target) => set(({ windows, spaces }) => {
    if (!spaces.some((space) => space.id === target)) return {};
    return { windows: windows.map((entry) => entry.id === id ? { ...entry, workspaceId: target } : entry) };
  }),
  showDesktop: () => set(({ windows, activeSpace, desktopStash }) => {
    const plan = planShowDesktop(windows, activeSpace, desktopStash[activeSpace] ?? []);
    return {
      windows: windows.map((entry) => plan.minimize.includes(entry.id) ? { ...entry, minimized: true }
        : plan.restore.includes(entry.id) ? { ...entry, minimized: false } : entry),
      desktopStash: { ...desktopStash, [activeSpace]: plan.nextStash },
    };
  }),
  launch: (app, another) => {
    if (useDesktop.getState().removedApps.includes(app)) return;
    const state = get();
    const instances = state.windows.filter((entry) => entry.app === app);
    const prior = instances.filter((entry) => entry.workspaceId === state.activeSpace).at(-1) ?? instances.at(-1);
    if (prior && (!another || applications[app].instances === 'single')) {
      state.focus(prior.id);
      return;
    }
    const [width, height] = applications[app].size;
    const offset = (state.windows.filter((entry) => entry.workspaceId === state.activeSpace).length % 5) * 24;
    const bounds = {
      x: Math.max(6, (window.innerWidth - width) / 2 + offset),
      y: Math.max(6, (window.innerHeight - height - 125) / 2 + offset),
      width, height,
    };
    set({
      nextId: state.nextId + 1,
      windows: [...state.windows, { id: state.nextId, app, workspaceId: state.activeSpace, bounds, openedAt: Date.now(), minimized: false, layout: 'floating' }],
      recent: [app, ...state.recent.filter((entry) => entry !== app)],
    });
  },
  focus: (id) => set(({ windows, recent }) => {
    const entry = windows.find((item) => item.id === id);
    if (!entry) return {};
    return {
      activeSpace: entry.workspaceId,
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
}), {
  name: 'strata-workspaces',
  skipHydration: true,
  partialize: ({ spaces, activeSpace }) => ({ spaces, activeSpace }),
}));
