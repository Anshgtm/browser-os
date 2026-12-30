import { Menu } from 'lucide-react';
import { applications, isCoreApp, type CoreAppId } from '../system/applications';
import { useWindows } from '../system/windows';
import { useState } from 'react';
import { useDesktop } from '../system/desktop-state';
import { CommandMenu, type MenuPosition } from './command-menu';
import { useDockMagnification } from './dock-magnification';
import styles from './taskbar.module.css';

type DockApp = CoreAppId;
const dragType = 'application/x-strata-dock';

export function Taskbar({ openMenu, menuOpen }: { openMenu: () => void; menuOpen: boolean }) {
  const { dockApps, dockSide, dockAutoHide, removedApps, update } = useDesktop();
  const { trackPointer, resetMagnification } = useDockMagnification(dockSide);
  const [menu, setMenu] = useState<{ app: DockApp; position: MenuPosition }>();
  const windows = useWindows((state) => state.windows);
  const activeSpace = useWindows((state) => state.activeSpace);
  const active = windows.filter((entry) => !entry.minimized && entry.workspaceId === activeSpace).at(-1);
  const visibleApps = [...new Set([...dockApps, ...windows.map((entry) => entry.app)])];

  function pin(source: string, target?: DockApp) {
    if (!isCoreApp(source) || removedApps.includes(source)) return;
    if (source === target) return;
    const next = dockApps.filter((app) => app !== source);
    const index = target ? next.indexOf(target) : -1;
    next.splice(index < 0 ? next.length : index, 0, source);
    update({ dockApps: next });
  }

  return <>
    <div className={`dock-zone ${styles.shell}`} data-side={dockSide} data-auto-hide={dockAutoHide} data-menu={Boolean(menu) || menuOpen}
      onDragOver={(event) => { if (event.dataTransfer.types.includes(dragType)) event.preventDefault(); }}
      onDrop={(event) => { event.preventDefault(); pin(event.dataTransfer.getData(dragType)); }}>
      <nav className={`dock ${styles.bar}`} aria-label="Application dock" onPointerMove={trackPointer}
        onPointerLeave={(event) => resetMagnification(event.currentTarget)}
        onPointerCancel={(event) => resetMagnification(event.currentTarget)}
        onDragStart={(event) => resetMagnification(event.currentTarget)}>
        <button type="button" className={`dock-app dock-menu ${styles.item}`} aria-label="Open application menu"
          aria-haspopup="dialog" aria-expanded={menuOpen} onClick={openMenu}>
          <span className={`dock-icon ${styles.icon}`}><Menu size={21} aria-hidden="true" /></span>
          <span className="dock-tooltip" aria-hidden="true">Applications</span>
        </button>
        {visibleApps.map((app) => {
          const { name: label, icon: Icon } = applications[app];
          const running = windows.some((entry) => entry.app === app);
          return <button key={app} type="button" className={`dock-app ${styles.item}`} aria-label={label} draggable aria-haspopup="menu"
            aria-pressed={active?.app === app} data-active={running}
            onClick={() => {
              const manager = useWindows.getState();
              if (active?.app === app) manager.minimize(active.id);
              else manager.launch(app);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              setMenu({ app, position: { x: event.clientX, y: event.clientY, above: true } });
            }}
            onKeyDown={(event) => {
              if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                event.preventDefault();
                const rect = event.currentTarget.getBoundingClientRect();
                setMenu({ app, position: { x: rect.left, y: rect.top, above: true } });
              }
            }}
            onDragStart={(event) => {
              event.dataTransfer.setData(dragType, app);
              if (dockApps.includes(app)) event.dataTransfer.setData('application/x-strata-dock-pinned', app);
            }}
            onDrop={(event) => {
              event.preventDefault();
              event.stopPropagation();
              pin(event.dataTransfer.getData(dragType), app);
            }}>
            <span className={`dock-icon ${styles.icon}`} data-app={app}><Icon size={21} aria-hidden="true" /></span>
            <span className="dock-tooltip" aria-hidden="true">{label}</span>
          </button>;
        })}
      </nav>
    </div>
    {menu && <CommandMenu position={menu.position} close={() => setMenu(undefined)} actions={[
      ...windows.filter((entry) => entry.app === menu.app).map((entry) => ({
        label: (entry.minimized ? 'Restore window ' : 'Switch to window ') + entry.id,
        run: () => useWindows.getState().focus(entry.id),
      })),
      { label: 'Open ' + applications[menu.app].name, run: () => useWindows.getState().launch(menu.app) },
      ...(applications[menu.app].instances === 'multiple' ? [{
        label: 'New window', run: () => useWindows.getState().launch(menu.app, true),
      }] : []),
      { label: 'Keep in Dock', checked: dockApps.includes(menu.app), run: () => {
        update({ dockApps: dockApps.includes(menu.app) ? dockApps.filter((app) => app !== menu.app) : [...dockApps, menu.app] });
      } },
    ]} />}
  </>;
}
