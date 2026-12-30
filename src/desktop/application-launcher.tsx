import * as Dialog from '@radix-ui/react-dialog';
import { LayoutGrid, MoreHorizontal, Network, Pin, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { applicationCategories, applications, isCoreApp, type AppCategory, type CoreAppId } from '../system/applications';
import { setAppInstalled } from '../system/app-installation';
import { useDesktop } from '../system/desktop-state';
import { useWindows } from '../system/windows';
import { CommandMenu, type MenuPosition } from './command-menu';
import { EcosystemDiagram } from './ecosystem-diagram';
import styles from './application-launcher.module.css';

const dragType = 'application/x-strata-launcher';
const categories = Object.entries(applicationCategories) as [AppCategory, string][];
type View = 'all' | 'pinned' | 'recent' | 'diagram';

export function ApplicationLauncher({ open, onOpenChange }: {
  open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('all');
  const [category, setCategory] = useState<AppCategory | 'all'>('all');
  const [menu, setMenu] = useState<{ app: CoreAppId; position: MenuPosition }>();
  const [over, setOver] = useState<CoreAppId>();
  const search = useRef<HTMLInputElement>(null);
  const { dockApps, launcherOrder, removedApps, update } = useDesktop();
  const recent = useWindows((state) => state.recent);
  const installed = Object.keys(applications).filter(isCoreApp).filter((id) => !removedApps.includes(id));
  const order = [...new Set([...launcherOrder.filter((id) => installed.includes(id)), ...installed])];
  const source = view === 'recent' ? recent : view === 'pinned' ? dockApps : order;
  const needle = query.trim().toLowerCase();
  const results = source.filter((id) => {
    if (!installed.includes(id)) return false;
    const app = applications[id];
    return (category === 'all' || category === app.category) &&
      (app.name + ' ' + app.description + ' ' + applicationCategories[app.category]).toLowerCase().includes(needle);
  });
  const sections = view === 'pinned' || view === 'recent'
    ? [[view === 'pinned' ? 'Pinned' : 'Recent', results] as const]
    : categories.map(([id, label]) => [label, results.filter((app) => applications[app].category === id)] as const);

  function close() {
    setMenu(undefined);
    setOver(undefined);
    setQuery('');
    setView('all');
    setCategory('all');
    onOpenChange(false);
  }

  function launch(id: CoreAppId) {
    useWindows.getState().launch(id);
    close();
  }

  function reorder(source: CoreAppId, target: CoreAppId) {
    if (source === target || applications[source].category !== applications[target].category) return;
    const index = order.indexOf(target);
    const next = order.filter((id) => id !== source);
    next.splice(index, 0, source);
    update({ launcherOrder: next });
  }

  const group = menu ? order.filter((id) => applications[id].category === applications[menu.app].category) : [];
  const index = menu ? group.indexOf(menu.app) : -1;
  const canReorder = view === 'all' && !needle;

  return <Dialog.Root open={open} onOpenChange={(next) => { if (!next) close(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay launcher-overlay" />
      <Dialog.Content className={`launcher-dialog ${styles.launchpad}`}
        onOpenAutoFocus={(event) => { event.preventDefault(); search.current?.focus(); }}
        onEscapeKeyDown={(event) => {
          if (menu) { event.preventDefault(); setMenu(undefined); }
        }}>
        <header className="launcher-header">
          <Dialog.Title><LayoutGrid size={19} aria-hidden="true" /> Applications</Dialog.Title>
          <Dialog.Close className="launcher-close" aria-label="Close launcher"><X size={19} /></Dialog.Close>
        </header>
        <Dialog.Description className="sr-only">Search, launch and organize installed Strata apps.</Dialog.Description>
        <div className="launcher-tools">
          <form role="search" className="launcher-search" onSubmit={(event) => {
            event.preventDefault();
            if (view !== 'diagram' && results[0]) launch(results[0]);
          }}>
            <Search size={18} aria-hidden="true" />
            <input ref={search} type="search" aria-label="Search applications" placeholder="Search applications" value={query}
              onChange={(event) => { setQuery(event.target.value); if (view === 'diagram') setView('all'); }} />
            <kbd aria-hidden="true">↵</kbd>
          </form>
          <div className="launcher-filters" role="group" aria-label="Application views">
            {([['all', 'All apps'], ['pinned', 'Pinned'], ['recent', 'Recent'], ['diagram', 'Ecosystem']] as const).map(([id, label]) =>
              <button key={id} type="button" aria-pressed={view === id} onClick={() => {
                setView(id); setCategory('all'); setMenu(undefined);
              }}>{id === 'diagram' && <Network size={14} aria-hidden="true" />}{label}</button>)}
            {view !== 'diagram' && <select aria-label="Application category" value={category} onChange={(event) => {
              const next = event.target.value;
              if (next === 'all' || Object.hasOwn(applicationCategories, next)) setCategory(next as AppCategory | 'all');
            }}>
              <option value="all">All categories</option>
              {categories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>}
          </div>
        </div>
        <div className="launcher-content">
          {view === 'diagram' ? <EcosystemDiagram removed={removedApps} /> :
            results.length ? sections.map(([label, ids]) => ids.length > 0 && <section key={label} className="launcher-section" aria-label={label}>
              <h3>{label}</h3>
              <ul className="launcher-app-grid">{ids.map((id, index) => {
                const app = applications[id];
                // Staggered icon entry adapted from ThanasOS LaunchpadApp.tsx (MIT).
                return <li key={id} data-category={app.category} data-drop-target={over === id} draggable={canReorder}
                  style={{ animationDelay: `${index * 18}ms` }}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData(dragType, id);
                    event.dataTransfer.setData('application/x-strata-dock', id);
                  }}
                  onDragOver={(event) => {
                    if (canReorder && event.dataTransfer.types.includes(dragType)) { event.preventDefault(); setOver(id); }
                  }}
                  onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(undefined); }}
                  onDragEnd={() => setOver(undefined)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setOver(undefined);
                    const sourceId = event.dataTransfer.getData(dragType);
                    if (canReorder && isCoreApp(sourceId) && installed.includes(sourceId)) reorder(sourceId, id);
                  }}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    setMenu({ app: id, position: { x: event.clientX, y: event.clientY } });
                  }}>
                  <button type="button" className="launcher-app" aria-label={app.name} aria-describedby={'launcher-app-description-' + id} title={app.description} onClick={() => launch(id)}>
                    <span className="launcher-app-icon"><app.icon size={22} aria-hidden="true" /></span>
                    <span><strong>{app.name}{dockApps.includes(id) && <Pin size={11} aria-hidden="true" />}</strong><small id={'launcher-app-description-' + id} className="sr-only">{app.description}</small></span>
                  </button>
                  <button type="button" className="launcher-app-menu" aria-label={'Options for ' + app.name} aria-haspopup="menu"
                    aria-expanded={menu?.app === id} onClick={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect();
                      setMenu({ app: id, position: { x: rect.left, y: rect.bottom + 3 } });
                    }}><MoreHorizontal size={17} /></button>
                </li>;
              })}</ul>
            </section>) : <p className="launcher-empty" role="status">{needle || category !== 'all' ? 'No matching applications.' : view === 'pinned' ? 'No apps pinned.' : 'No apps opened yet.'}</p>}
        </div>
        {menu && <CommandMenu position={menu.position} close={() => setMenu(undefined)} actions={[
          { label: 'Open ' + applications[menu.app].name, run: () => launch(menu.app) },
          { label: dockApps.includes(menu.app) ? 'Unpin from Dock' : 'Pin to Dock',
            run: () => update({ dockApps: dockApps.includes(menu.app) ? dockApps.filter((id) => id !== menu.app) : [...dockApps, menu.app] }) },
          ...(canReorder ? [
            { label: 'Move earlier', disabled: index <= 0, run: () => { if (group[index - 1]) reorder(menu.app, group[index - 1]); } },
            { label: 'Move later', disabled: index === group.length - 1, run: () => { if (group[index + 1]) reorder(menu.app, group[index + 1]); } },
          ] : []),
          ...(applications[menu.app].optional ? [{ label: 'Uninstall ' + applications[menu.app].name, run: () => setAppInstalled(menu.app, false) }] : []),
        ]} />}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
