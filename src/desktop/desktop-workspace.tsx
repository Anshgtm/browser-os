import { applications, isCoreApp, type CoreAppId } from '../system/applications';
import { useWindows } from '../system/windows';
import { Battery, FileText, Folder, Layers, SlidersHorizontal, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { useDesktop, type ItemKind } from '../system/desktop-state';
import { CommandMenu, type MenuAction, type MenuPosition } from './command-menu';
import { DesktopWidgets, useOnline } from './desktop-widgets';
import { ItemDialog } from './item-dialog';
import { useLocalTime } from './local-time';

type Menu = 'Strata' | 'File' | 'Edit' | 'View' | 'Window' | 'Desktop' | 'Item';
const menus = ['Strata', 'File', 'Edit', 'View', 'Window'] as const;
const widgets = ['calendar', 'weather', 'system'] as const;
const sizes = ['small', 'medium', 'large'] as const;
const sorts = ['manual', 'name', 'type', 'date'] as const;
const dockPositions = ['bottom', 'left', 'right'] as const;

function SystemStatus() {
  const online = useOnline();
  const now = useLocalTime();
  const [charge, setCharge] = useState<number>();
  useEffect(() => {
    type BatteryStatus = EventTarget & { level: number };
    const device = navigator as Navigator & { getBattery?: () => Promise<BatteryStatus> };
    let active = true;
    let status: BatteryStatus | undefined;
    const update = () => { if (status) setCharge(Math.round(status.level * 100)); };
    void device.getBattery?.().then((battery) => {
      if (!active) return;
      status = battery;
      update();
      battery.addEventListener('levelchange', update);
    }).catch(() => undefined);
    return () => {
      active = false;
      status?.removeEventListener('levelchange', update);
    };
  }, []);

  return <>
    {online !== undefined && <span className="connection-status" title={online ? 'Browser online' : 'Browser offline'} role="img" aria-label={online ? 'Browser online' : 'Browser offline'}>
      {online ? <Wifi size={15} /> : <WifiOff size={15} />}
    </span>}
    {charge !== undefined && <span className="connection-status" role="img" title={'Battery ' + charge + '%'} aria-label={'Battery ' + charge + '%'}><Battery size={17} /></span>}
    <time dateTime={now?.toISOString()}>
      <span className="system-date">{now?.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
      <span>{now?.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
    </time>
  </>;
}

interface WorkspaceProps {
  filesOpen: boolean;
  showFiles: () => void;
  hideFiles: () => void;
  showAppearance: () => void;
  showLauncher: () => void;
  alerts: ReactNode;
}

export function DesktopWorkspace({ filesOpen, showFiles, hideFiles, showAppearance, showLauncher, alerts }: WorkspaceProps) {
  const desktop = useDesktop();
  const { items, sort, iconSize, iconsVisible, update } = desktop;
  const [selected, setSelected] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<string>();
  const [clipboard, setClipboard] = useState<{ ids: string[]; cut: boolean }>();
  const [dialog, setDialog] = useState<{ id: string; rename: boolean }>();
  const [menu, setMenu] = useState<{ name: Menu; position: MenuPosition }>();
  const [message, setMessage] = useState('');
  const rootItems = items.filter(({ parent }) => parent === null);
  if (sort !== 'manual') rootItems.sort((first, second) => {
    if (sort === 'date') return second.modified - first.modified || first.name.localeCompare(second.name);
    if (sort === 'type' && first.kind !== second.kind) return first.kind.localeCompare(second.kind);
    return first.name.localeCompare(second.name, undefined, { numeric: true });
  });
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
    ...sizes.map((size) => ({ label: size[0].toUpperCase() + size.slice(1) + ' icons', checked: iconSize === size, run: () => update({ iconSize: size }) })),
    ...sorts.map((mode) => ({ label: mode === 'manual' ? 'Manual grid order' : 'Sort by ' + mode, checked: sort === mode, run: () => update({ sort: mode }) })),
    ...widgets.map((widget) => ({ label: widget[0].toUpperCase() + widget.slice(1) + ' widget', checked: desktop.widgets.includes(widget), run: () => {
      update({ widgets: desktop.widgets.includes(widget) ? desktop.widgets.filter((value) => value !== widget) : [...desktop.widgets, widget] });
    } })),
  ];
  const registered = Object.keys(applications).filter(isCoreApp).filter((id) => !desktop.removedApps.includes(id));
  const togglePin = (app: CoreAppId) => update({
    dockApps: desktop.dockApps.includes(app) ? desktop.dockApps.filter((value) => value !== app) : [...desktop.dockApps, app],
  });
  const appActions: Record<Menu, MenuAction[]> = {
    Strata: [
      { label: 'Applications…', run: showLauncher },
      ...registered.map((app) => ({ label: 'Open ' + applications[app].name, run: () => useWindows.getState().launch(app) })),
      { label: 'Appearance…', run: showAppearance },
      ...dockPositions.map((side) => ({ label: 'Dock: ' + side, checked: desktop.dockSide === side, run: () => update({ dockSide: side }) })),
      { label: 'Auto-hide Dock', checked: desktop.dockAutoHide, run: () => update({ dockAutoHide: !desktop.dockAutoHide }) },
      ...registered.map((app) => ({
        label: 'Pin ' + applications[app].name + ' to Dock',
        checked: desktop.dockApps.includes(app),
        run: () => togglePin(app),
      })),
    ],
    File: fileActions,
    Edit: editActions,
    View: viewActions,
    Window: [
      { label: 'Show Files', disabled: filesOpen, run: showFiles },
      { label: 'Close Files', disabled: !filesOpen, run: hideFiles },
    ],
    Desktop: [...fileActions.slice(0, 2), editActions[2], editActions[3], { label: 'Refresh desktop', run: () => void refresh() }, { label: 'Change wallpaper…', run: showAppearance }, ...viewActions],
    Item: [
      { label: 'Open', disabled: count !== 1, run: () => setDialog({ id: selected[0], rename: false }) },
      ...editActions.slice(0, 2), ...fileActions.slice(2),
    ],
  };

  function context(event: MouseEvent, id?: string) {
    event.preventDefault();
    event.stopPropagation();
    if (id && !selected.includes(id)) setSelected([id]);
    if (!id) setSelected([]);
    setMenu({ name: id ? 'Item' : 'Desktop', position: { x: event.clientX, y: event.clientY } });
  }

  return <>
    <header className="system-bar">
      <nav className="system-menus" aria-label="System menu">
        {menus.map((name) => <button key={name} type="button" className={name === 'Strata' ? 'wordmark' : undefined}
          aria-haspopup="menu" aria-expanded={menu?.name === name} onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setMenu({ name, position: { x: rect.left, y: rect.bottom + 4 } });
          }}>{name === 'Strata' && <Layers size={17} aria-hidden="true" />}{name}</button>)}
      </nav>
      <div className="system-actions">
        <SystemStatus />
        {alerts}
        <button type="button" className="icon-button" aria-label="Open appearance" onClick={showAppearance}><SlidersHorizontal size={17} /></button>
      </div>
    </header>

    <section className="desktop-surface" aria-label="Desktop items" tabIndex={0}
      onClick={(event) => { if (event.target === event.currentTarget) { setSelected([]); setAnchor(undefined); } }}
      onContextMenu={(event) => context(event)}
      onDragOver={(event) => { if (event.dataTransfer.types.some((type) => type === 'application/x-strata-item' || type === 'application/x-strata-dock-pinned')) event.preventDefault(); }}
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
        const commands: Record<string, () => void> = modifier ?
          { a: selectAll, c: () => copy(false), x: () => copy(true), v: paste } :
          { Delete: remove, F2: rename, Escape: () => setSelected([]) };
        const action = commands[modifier ? event.key.toLowerCase() : event.key];
        if (action) { event.preventDefault(); action(); }
        if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
          event.preventDefault();
          const rect = (event.target as HTMLElement).getBoundingClientRect();
          const id = (event.target as HTMLElement).dataset.item;
          if (id && !selected.includes(id)) setSelected([id]);
          setMenu({ name: id ? 'Item' : 'Desktop', position: { x: rect.left + 8, y: rect.top + 8 } });
        }
      }}>
      <div className="desktop-layout">
        {iconsVisible && <nav className="desktop-grid desktop-app-rail" data-size={iconSize} aria-label="Desktop applications">
          {registered.map((id) => {
            const app = applications[id];
            return <button key={id} type="button" className="desktop-item desktop-app-shortcut"
              data-category={app.category} title={app.name} draggable
              onClick={() => useWindows.getState().launch(id)}
              onDragStart={(event) => event.dataTransfer.setData('application/x-strata-dock', id)}>
              <span className="desktop-app-icon"><app.icon aria-hidden="true" /></span>
              <span>{app.name}</span>
            </button>;
          })}
        </nav>}
        <div className="desktop-content">
        {iconsVisible && <div className="desktop-grid" data-size={iconSize}>
          {rootItems.map(({ id, name, kind }) => {
            const Icon = kind === 'folder' ? Folder : FileText;
            return <button key={id} type="button" className="desktop-item" data-item={id} draggable title={name}
              aria-pressed={selected.includes(id)} data-cut={clipboard?.cut && clipboard.ids.includes(id)}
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
              }}>
              <Icon aria-hidden="true" /><span>{name}</span>
            </button>;
          })}
        </div>}
        <DesktopWidgets />
        </div>
      </div>
    </section>
    <span role="status" className="sr-only">{message}</span>
    {menu && <CommandMenu position={menu.position} actions={appActions[menu.name]} close={() => setMenu(undefined)} />}
    {target && dialog && <ItemDialog key={target.id + dialog.rename} item={target} rename={dialog.rename} close={() => setDialog(undefined)} />}
  </>;
}
