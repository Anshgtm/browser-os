import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CoreAppId } from './applications';

export type ItemKind = 'folder' | 'text';
export type Widget = 'calendar' | 'weather' | 'system';
export type Sort = 'manual' | 'name' | 'type' | 'date';
export type IconSize = 'small' | 'medium' | 'large';

export interface DesktopItem {
  id: string;
  name: string;
  kind: ItemKind;
  parent: string | null;
  text: string;
  modified: number;
}

interface DesktopState {
  items: DesktopItem[];
  sort: Sort;
  iconSize: IconSize;
  iconsVisible: boolean;
  showAppRail: boolean;
  widgets: Widget[];
  dockSide: 'bottom' | 'left' | 'right';
  dockAutoHide: boolean;
  dockApps: CoreAppId[];
  launcherOrder: CoreAppId[];
  removedApps: CoreAppId[];
  update: (preferences: Partial<Pick<DesktopState, 'sort' | 'iconSize' | 'iconsVisible' | 'showAppRail' | 'widgets' | 'dockSide' | 'dockAutoHide' | 'dockApps' | 'launcherOrder' | 'removedApps'>>) => void;
  add: (kind: ItemKind, parent: string | null, name?: string, text?: string) => string;
  edit: (id: string, changes: Partial<Pick<DesktopItem, 'name' | 'text'>>) => void;
  remove: (ids: string[]) => void;
  paste: (ids: string[], cut: boolean, parent: string | null) => string[];
  reorder: (source: string, target?: string) => void;
}

function uniqueName(items: DesktopItem[], name: string, parent: string | null, except?: string) {
  const names = new Set(items.filter((item) => item.parent === parent && item.id !== except).map((item) => item.name.toLowerCase()));
  if (!names.has(name.toLowerCase())) return name;
  const extension = name.lastIndexOf('.');
  const base = extension > 0 ? name.slice(0, extension) : name;
  const suffix = extension > 0 ? name.slice(extension) : '';
  let number = 2;
  while (names.has((base + ' ' + number + suffix).toLowerCase())) number++;
  return base + ' ' + number + suffix;
}

function descendants(items: DesktopItem[], ids: string[]) {
  const result = new Set(ids);
  const queue = [...ids];
  for (const parent of queue) {
    for (const item of items) {
      if (item.parent === parent && !result.has(item.id)) {
        result.add(item.id);
        queue.push(item.id);
      }
    }
  }
  return result;
}

const DEFAULT_WIDGETS: Widget[] = ['weather', 'calendar', 'system'];
const DEFAULT_DOCK_APPS: CoreAppId[] = [
  'files',
  'terminal',
  'system-monitor',
  'notes',
  'weather',
  'calendar',
  'editor',
  'browser',
  'music',
  'contacts',
  'calculator',
  'app-store',
  'settings',
  'linkedin',
  'github',
  'my-application',
];
const NEW_DOCK_PINS: CoreAppId[] = ['linkedin', 'github'];

export const useDesktop = create<DesktopState>()(persist((set, get) => ({
  items: [],
  sort: 'manual',
  iconSize: 'medium',
  iconsVisible: true,
  showAppRail: false,
  widgets: DEFAULT_WIDGETS,
  dockSide: 'bottom',
  dockAutoHide: false,
  dockApps: DEFAULT_DOCK_APPS,
  launcherOrder: [],
  removedApps: [],
  update: (preferences) => set(preferences),
  add: (kind, parent, name, text = '') => {
    const id = crypto.randomUUID();
    set(({ items }) => ({
      items: [...items, { id, parent, kind, name: uniqueName(items, name ?? (kind === 'folder' ? 'New folder' : 'Untitled.txt'), parent), text, modified: Date.now() }],
    }));
    return id;
  },
  edit: (id, changes) => set(({ items }) => ({
    items: items.map((item) => item.id === id ? {
      ...item,
      ...changes,
      name: changes.name?.trim() ? uniqueName(items, changes.name.trim(), item.parent, id) : item.name,
      modified: Date.now(),
    } : item),
  })),
  remove: (ids) => set(({ items }) => {
    const removed = descendants(items, ids);
    return { items: items.filter((item) => !removed.has(item.id)) };
  }),
  paste: (ids, cut, parent) => {
    const original = get().items;
    const selected = original.filter((item) => ids.includes(item.id));
    const roots = selected.filter((item) => !selected.some((other) => other !== item && descendants(original, [other.id]).has(item.id)));
    if (cut && parent && descendants(original, roots.map(({ id }) => id)).has(parent)) return [];
    const items = [...original];
    function copy(item: DesktopItem, destination: string | null): string {
      const id = crypto.randomUUID();
      items.push({ ...item, id, parent: destination, name: uniqueName(items, item.name, destination), modified: Date.now() });
      original.filter((child) => child.parent === item.id).forEach((child) => copy(child, id));
      return id;
    }
    const pasted = roots.map((item) => {
      if (!cut) return copy(item, parent);
      const index = items.indexOf(item);
      items[index] = { ...item, parent, name: uniqueName(items, item.name, parent, item.id), modified: Date.now() };
      return item.id;
    });
    set({ items });
    return pasted;
  },
  reorder: (source, target) => set(({ items }) => {
    if (source === target) return {};
    const item = items.find(({ id }) => id === source);
    if (!item) return {};
    const next = items.filter(({ id }) => id !== source);
    const index = target ? next.findIndex(({ id }) => id === target) : -1;
    next.splice(index < 0 ? next.length : index, 0, item);
    return { items: next, sort: 'manual' };
  }),
}), {
  name: 'strata-desktop',
  version: 5,
  skipHydration: true,
  migrate: (stored, version) => {
    const previous = stored as (Omit<Partial<DesktopState>, 'dockApps'> & { dockApps?: (CoreAppId | 'appearance')[] }) | undefined;
    const mappedDock = (previous?.dockApps ?? []).map((app) => (app === 'appearance' ? 'settings' : app)) as CoreAppId[];
    const mergedDock = version < 3
      ? Array.from(new Set([...DEFAULT_DOCK_APPS, ...mappedDock]))
      : version < 4
        ? (mappedDock.length ? Array.from(new Set([...mappedDock, ...NEW_DOCK_PINS])) : DEFAULT_DOCK_APPS)
        : version < 5
          ? (mappedDock.length ? Array.from(new Set([...mappedDock, 'my-application' as CoreAppId])) : DEFAULT_DOCK_APPS)
        : (mappedDock.length ? mappedDock : DEFAULT_DOCK_APPS);
    const nextWidgets = version < 3
      ? (previous?.widgets && previous.widgets.length > 0 ? previous.widgets : DEFAULT_WIDGETS)
      : (previous?.widgets ?? DEFAULT_WIDGETS);
    return {
      ...previous,
      showAppRail: previous?.showAppRail ?? false,
      widgets: nextWidgets,
      dockApps: mergedDock,
    };
  },
}));
