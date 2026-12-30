'use client';

import { useState, type MouseEvent, type ReactNode } from 'react';
import { applications, isCoreApp, type CoreAppId } from '../system/applications';
import { useDesktop, type ItemKind } from '../system/desktop-state';
import { useSystemPreferences } from '../system/preferences';
import { useWindows } from '../system/windows';
import { CommandMenu, type MenuAction, type MenuPosition } from './command-menu';
import { DesktopWidgets } from './desktop-widgets';
import { ItemDialog } from './item-dialog';
import { ThanasAppIcon } from './thanas-app-icon';
import { THANAS_DOCUMENT_ICON, THANAS_FOLDER_ICON } from './thanas-assets';
import { ThanasMenuBar, useFocusedApplication } from './thanas-menu-bar';

type Menu = 'Strata' | 'File' | 'Edit' | 'View' | 'Window' | 'Help' | 'Desktop' | 'Item';
const menus = ['Strata', 'File', 'Edit', 'View', 'Window', 'Help'] as const;
const widgets = ['calendar', 'weather', 'system'] as const;
const sizes = ['small', 'medium', 'large'] as const;
const sorts = ['manual', 'name', 'type', 'date'] as const;
const dockPositions = ['bottom', 'left', 'right'] as const;

interface WorkspaceProps {
  filesOpen: boolean;
  showFiles: () => void;
  hideFiles: () => void;
  showAppearance: () => void;
  showLauncher: () => void;
  showMission: () => void;
  pauseDesktop: () => void;
  sleepDesktop: () => void;
  restartDesktop: () => void;
  showShortcuts: () => void;
  showHelp: () => void;
  onSpotlight: () => void;
  onControlCenter: () => void;
  onNotifications: () => void;
  onOpenSettings: () => void;
  controlCenterOpen: boolean;
  notificationOpen: boolean;
  noticeCount: number;
  alerts?: ReactNode;
  renderShell: (surfaces: { menuBar: ReactNode; desktopItems: ReactNode }) => ReactNode;
}

export function DesktopWorkspace({
  filesOpen,
  showFiles,
  hideFiles,
  showAppearance,
  showLauncher,
  showMission,
  pauseDesktop,
  sleepDesktop,
  restartDesktop,
  showShortcuts,
  showHelp,
  onSpotlight,
  onControlCenter,
  onNotifications,
  onOpenSettings,
  controlCenterOpen,
  notificationOpen,
  noticeCount,
  alerts,
  renderShell,
}: WorkspaceProps) {
  const desktop = useDesktop();
  const prefs = useSystemPreferences();
  const { focusedWindow, focusedApp } = useFocusedApplication();
  const { items, sort, iconSize, iconsVisible, update } = desktop;
  const [selected, setSelected] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<string>();
  const [clipboard, setClipboard] = useState<{ ids: string[]; cut: boolean }>();
  const [dialog, setDialog] = useState<{ id: string; rename: boolean }>();
  const [menu, setMenu] = useState<{ name: Menu; position: MenuPosition }>();
  const [message, setMessage] = useState('');

  const rootItems = items.filter(({ parent }) => parent === null);
  if (sort !== 'manual') {
    rootItems.sort((first, second) => {
      if (sort === 'date') return second.modified - first.modified || first.name.localeCompare(second.name);
      if (sort === 'type' && first.kind !== second.kind) return first.kind.localeCompare(second.kind);
      return first.name.localeCompare(second.name, undefined, { numeric: true });
    });
  }
  const target = dialog && items.find(({ id }) => id === dialog.id);
  const count = selected.length;

  function create(kind: ItemKind) {
    const id = desktop.add(kind, null);
    update({ iconsVisible: true });
    setSelected([id]);
    setAnchor(id);
    setDialog({ id, rename: true });
  }
  function rename() {
    if (count === 1) setDialog({ id: selected[0], rename: true });
  }
  function remove() {
    if (!count) return;
    desktop.remove(selected);
    setSelected([]);
    setAnchor(undefined);
    setMessage(count + (count === 1 ? ' desktop item deleted.' : ' desktop items deleted.'));
  }
  function copy(cut: boolean) {
    if (count) setClipboard({ ids: selected, cut });
  }
  function paste() {
    if (!clipboard) return;
    const ids = desktop.paste(clipboard.ids, clipboard.cut, null);
    if (!ids.length) return;
    setSelected(ids);
    setAnchor(ids[0]);
    if (clipboard.cut) setClipboard(undefined);
  }
  function selectAll() {
    if (iconsVisible) setSelected(rootItems.map(({ id }) => id));
  }
  async function refresh() {
    await useDesktop.persist.rehydrate();
    setSelected([]);
    setAnchor(undefined);
    setMessage('Desktop refreshed.');
  }

  const fileActions: MenuAction[] = [
    { label: 'New folder', run: () => create('folder') },
    { label: 'New text file', run: () => create('text') },
    { label: 'Rename', disabled: count !== 1, run: rename },
    { label: 'Delete', disabled: !count, run: remove },
  ];
  const editActions: MenuAction[] = [
    { label: 'Copy', disabled: !count, run: () => copy(false) },
    { label: 'Cut', disabled: !count, run: () => copy(true) },
    { label: 'Paste', disabled: !clipboard?.ids.some((id) => items.some((item) => item.id === id)), run: paste },
    { label: 'Select all desktop items', disabled: !rootItems.length || !iconsVisible, run: selectAll },
  ];
  const viewActions: MenuAction[] = [
    { label: 'Show desktop icons', checked: iconsVisible, run: () => {
      if (iconsVisible) setSelected([]);
      update({ iconsVisible: !iconsVisible });
    } },
    { label: 'Show app shortcuts rail', checked: desktop.showAppRail, run: () => update({ showAppRail: !desktop.showAppRail }) },
    ...sizes.map((size) => ({ label: size[0].toUpperCase() + size.slice(1) + ' icons', checked: iconSize === size, run: () => update({ iconSize: size }) })),
    ...sorts.map((mode) => ({ label: mode === 'manual' ? 'Manual grid order' : 'Sort by ' + mode, checked: sort === mode, run: () => update({ sort: mode }) })),
    ...widgets.map((widget) => ({
      label: widget[0].toUpperCase() + widget.slice(1) + ' widget',
      checked: desktop.widgets.includes(widget),
      run: () => {
        update({ widgets: desktop.widgets.includes(widget) ? desktop.widgets.filter((value) => value !== widget) : [...desktop.widgets, widget] });
      },
    })),
    {
      label: 'Show Turtle Logo',
      checked: prefs.showTurtleLogo,
      run: () => prefs.update({ showTurtleLogo: !prefs.showTurtleLogo }),
    },
  ];

  const registered = Object.keys(applications).filter(isCoreApp).filter((id) => !desktop.removedApps.includes(id));

  const appActions: Record<Menu, MenuAction[]> = {
    Strata: [
      { label: 'About Strata Desktop', run: onOpenSettings },
      { label: 'System Settings…', run: onOpenSettings },
      { label: 'App Store', run: () => useWindows.getState().launch('app-store') },
      { label: 'Launchpad…', run: showLauncher },
      { label: 'Wallpaper & Appearance…', run: showAppearance },
      ...dockPositions.map((side) => ({ label: 'Dock: ' + side, checked: desktop.dockSide === side, run: () => update({ dockSide: side }) })),
      { label: 'Auto-hide Dock', checked: desktop.dockAutoHide, run: () => update({ dockAutoHide: !desktop.dockAutoHide }) },
      { label: 'Use Turtle Menu Logo', checked: prefs.showTurtleLogo, run: () => prefs.update({ showTurtleLogo: !prefs.showTurtleLogo }) },
      { label: 'Sleep', run: sleepDesktop },
      { label: 'Restart…', run: restartDesktop },
      { label: 'Lock Screen', run: pauseDesktop },
    ],
    File: fileActions,
    Edit: editActions,
    View: viewActions,
    Window: [
      { label: 'Mission Control', run: showMission },
      { label: 'Minimize active window', disabled: !focusedWindow, run: () => {
        if (focusedWindow) useWindows.getState().minimize(focusedWindow.id);
      } },
      { label: focusedWindow?.layout === 'maximized' ? 'Restore active window' : 'Maximize active window',
        disabled: !focusedWindow || Boolean(focusedApp?.noMaximize), run: () => {
          if (focusedWindow && !focusedApp?.noMaximize) useWindows.getState().layout(focusedWindow.id, focusedWindow.layout === 'maximized' ? 'floating' : 'maximized');
        } },
      { label: 'Close active window', disabled: !focusedWindow, run: () => {
        if (focusedWindow) useWindows.getState().close(focusedWindow.id);
      } },
      { label: 'Show or restore desktop', run: () => useWindows.getState().showDesktop() },
      { label: 'Show Files', disabled: filesOpen, run: showFiles },
      { label: 'Close Files', disabled: !filesOpen, run: hideFiles },
    ],
    Help: [
      { label: 'Strata Desktop Help', run: showHelp },
      { label: 'Keyboard Shortcuts', run: showShortcuts },
      { label: 'Open Spotlight', run: onSpotlight },
    ],
    Desktop: [
      ...fileActions.slice(0, 2),
      editActions[2],
      editActions[3],
      { label: 'Refresh desktop', run: () => void refresh() },
      { label: 'Change wallpaper…', run: showAppearance },
      ...viewActions,
    ],
    Item: [
      { label: 'Open', disabled: count !== 1, run: () => setDialog({ id: selected[0], rename: false }) },
      ...editActions.slice(0, 2),
      ...fileActions.slice(2),
    ],
  };

  function context(event: MouseEvent, id?: string) {
    event.preventDefault();
    event.stopPropagation();
    if (id && !selected.includes(id)) setSelected([id]);
    if (!id) setSelected([]);
    setMenu({ name: id ? 'Item' : 'Desktop', position: { x: event.clientX, y: event.clientY } });
  }

  const shortcutIconSize = iconSize === 'small' ? 38 : iconSize === 'large' ? 58 : 48;

  const menuBar = (
    <ThanasMenuBar
      menus={menus}
      activeMenu={menu?.name}
      appName={focusedApp?.name ?? 'Finder'}
      status={alerts}
      onCloseMenu={() => setMenu(undefined)}
      onSpotlightClick={onSpotlight}
      onControlCenterClick={onControlCenter}
      onNotificationClick={onNotifications}
      onOpenSettings={onOpenSettings}
      controlCenterOpen={controlCenterOpen}
      notificationOpen={notificationOpen}
      noticeCount={noticeCount}
      onAppearance={showAppearance}
      onMenu={(name, event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setMenu({ name, position: { x: rect.left, y: 28 } });
      }}
    />
  );

  const desktopItems = (
    <section
      className="desktop-surface"
      aria-label="Desktop items"
      tabIndex={0}
      onClick={(event) => { if (event.target === event.currentTarget) { setSelected([]); setAnchor(undefined); } }}
      onContextMenu={(event) => context(event)}
      onDragOver={(event) => {
        if (event.dataTransfer.types.some((type) => type === 'application/x-strata-item' || type === 'application/x-strata-dock-pinned')) {
          event.preventDefault();
        }
      }}
      onDrop={(event) => {
        const app = event.dataTransfer.getData('application/x-strata-dock-pinned');
        if (app) {
          event.preventDefault();
          update({ dockApps: desktop.dockApps.filter((value) => value !== app) });
          return;
        }
        const id = event.dataTransfer.getData('application/x-strata-item');
        if (id) { event.preventDefault(); desktop.reorder(id); }
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.altKey) return;
        const modifier = event.ctrlKey || event.metaKey;
        const commands: Record<string, () => void> = modifier
          ? { a: selectAll, c: () => copy(false), x: () => copy(true), v: paste }
          : { Delete: remove, F2: rename, Escape: () => setSelected([]) };
        const action = commands[modifier ? event.key.toLowerCase() : event.key];
        if (action) { event.preventDefault(); action(); }
        if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
          event.preventDefault();
          const rect = (event.target as HTMLElement).getBoundingClientRect();
          const id = (event.target as HTMLElement).dataset.item;
          if (id && !selected.includes(id)) setSelected([id]);
          setMenu({ name: id ? 'Item' : 'Desktop', position: { x: rect.left + 8, y: rect.top + 8 } });
        }
      }}
    >
      <div className="desktop-layout">
        <div className="desktop-content">
          <DesktopWidgets />
          {iconsVisible && rootItems.length > 0 && (
            <div className="desktop-grid" data-size={iconSize}>
              {rootItems.map(({ id, name, kind }) => (
                <button
                  key={id}
                  type="button"
                  className="desktop-item"
                  data-item={id}
                  draggable
                  title={name}
                  aria-pressed={selected.includes(id)}
                  data-cut={clipboard?.cut && clipboard.ids.includes(id)}
                  onClick={(event) => {
                    if (event.shiftKey && anchor) {
                      const first = rootItems.findIndex((item) => item.id === anchor);
                      const last = rootItems.findIndex((item) => item.id === id);
                      setSelected(first < 0 ? [id] : rootItems.slice(Math.min(first, last), Math.max(first, last) + 1).map((item) => item.id));
                    } else {
                      setSelected(event.ctrlKey || event.metaKey ? (selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]) : [id]);
                      setAnchor(id);
                    }
                    if (event.detail === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey) setDialog({ id, rename: false });
                  }}
                  onDoubleClick={() => setDialog({ id, rename: false })}
                  onContextMenu={(event) => context(event, id)}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('application/x-strata-item', id);
                  }}
                  onDrop={(event) => {
                    const source = event.dataTransfer.getData('application/x-strata-item');
                    if (source) { event.preventDefault(); event.stopPropagation(); desktop.reorder(source, id); }
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={kind === 'folder' ? THANAS_FOLDER_ICON : THANAS_DOCUMENT_ICON}
                    alt=""
                    style={{ width: shortcutIconSize, height: shortcutIconSize, objectFit: 'contain' }}
                    draggable={false}
                  />
                  <span>{name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {iconsVisible && desktop.showAppRail && (
          <nav className="desktop-grid desktop-app-rail" data-size={iconSize} aria-label="Desktop applications">
            {registered.map((id) => {
              const app = applications[id];
              return (
                <button
                  key={id}
                  type="button"
                  className="desktop-item desktop-app-shortcut"
                  data-category={app.category}
                  title={app.name}
                  draggable
                  onClick={() => useWindows.getState().launch(id)}
                  onDragStart={(event) => event.dataTransfer.setData('application/x-strata-dock', id)}
                >
                  <span className="desktop-app-icon">
                    <ThanasAppIcon appId={id} size={shortcutIconSize} />
                  </span>
                  <span>{app.name}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </section>
  );

  return (
    <>
      {renderShell({ menuBar, desktopItems })}
      <span role="status" className="sr-only">{message}</span>
      {menu && <CommandMenu position={menu.position} actions={appActions[menu.name]} close={() => setMenu(undefined)} />}
      {target && dialog && (
        <ItemDialog key={target.id + dialog.rename} item={target} rename={dialog.rename} close={() => setDialog(undefined)} />
      )}
    </>
  );
}
