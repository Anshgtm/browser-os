/**
 * Adapted from ThanasOS src/components/apps/LaunchpadApp.tsx (MIT).
 * Preserves fullscreen blurred Launchpad (7×4 paginated grid, staggered entry/exit animations,
 * centered liquid-glass search pill, Escape dismiss), while retaining Strata's filters,
 * drag-to-reorder, Ecosystem diagram view, and pin/uninstall context menu.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MoreHorizontal, Network, Pin, Search, X } from 'lucide-react';
import { applicationCategories, applications, isCoreApp, type AppCategory, type CoreAppId } from '../system/applications';
import { setAppInstalled } from '../system/app-installation';
import { useDesktop } from '../system/desktop-state';
import { useWindows } from '../system/windows';
import { CommandMenu, type MenuPosition } from './command-menu';
import { EcosystemDiagram } from './ecosystem-diagram';
import { ThanasAppIcon } from './thanas-app-icon';

const DRAG_TYPE = 'application/x-strata-launcher';
const PAGE_SIZE = 28;
const categories = Object.entries(applicationCategories) as [AppCategory, string][];
type View = 'all' | 'pinned' | 'recent' | 'diagram';

export function ApplicationLauncher({
  open,
  onOpenChange,
  onClosingChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClosingChange?: (closing: boolean) => void;
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [view, setView] = useState<View>('all');
  const [category, setCategory] = useState<AppCategory | 'all'>('all');
  const [menu, setMenu] = useState<{ app: CoreAppId; position: MenuPosition }>();
  const [over, setOver] = useState<CoreAppId>();
  const [closing, setClosing] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const { dockApps, launcherOrder, removedApps, update } = useDesktop();
  const recent = useWindows((state) => state.recent);

  const installed = Object.keys(applications).filter(isCoreApp).filter((id) => !removedApps.includes(id));
  const order = [...new Set([...launcherOrder.filter((id) => installed.includes(id)), ...installed])];
  const source = view === 'recent' ? recent : view === 'pinned' ? dockApps : order;
  const needle = query.trim().toLowerCase();

  const results = source.filter((id) => {
    if (!installed.includes(id)) return false;
    const app = applications[id];
    return (
      (category === 'all' || category === app.category) &&
      (app.name + ' ' + app.description + ' ' + applicationCategories[app.category]).toLowerCase().includes(needle)
    );
  });

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const pageItems = results.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const resetState = useCallback(() => {
    setMenu(undefined);
    setOver(undefined);
    setQuery('');
    setPage(0);
    setView('all');
    setCategory('all');
    setClosing(false);
    onClosingChange?.(false);
  }, [onClosingChange]);

  const dismiss = useCallback(() => {
    if (closing) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      resetState();
      onOpenChange(false);
      return;
    }
    setClosing(true);
    onClosingChange?.(true);
    window.setTimeout(() => {
      resetState();
      onOpenChange(false);
    }, 320);
  }, [closing, onClosingChange, onOpenChange, resetState]);

  useEffect(() => {
    if (!open) return;
    setClosing(false);
    onClosingChange?.(false);
    const t = window.setTimeout(() => searchRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menu) { setMenu(undefined); return; }
        dismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, menu, dismiss, onClosingChange]);

  if (!open) return null;

  const launch = (id: CoreAppId) => {
    useWindows.getState().launch(id);
    dismiss();
  };

  const reorder = (src: CoreAppId, target: CoreAppId) => {
    if (src === target) return;
    const index = order.indexOf(target);
    const next = order.filter((id) => id !== src);
    next.splice(index, 0, src);
    update({ launcherOrder: next });
  };

  const canReorder = view === 'all' && !needle && category === 'all';
  const menuIndex = menu ? order.indexOf(menu.app) : -1;

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Launchpad"
        data-state="open"
        className={`fixed inset-0 z-[60] flex flex-col text-white select-none ${closing ? 'launchpad-exit' : 'launchpad-enter'}`}
        style={{
          background: 'rgba(0,0,0,0.38)',
          backdropFilter: 'blur(60px) saturate(160%)',
          WebkitBackdropFilter: 'blur(60px) saturate(160%)',
        }}
        onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}
      >
        {/* Top search bar & compact controls */}
        <div className="pt-10 pb-4 px-4 flex flex-col items-center gap-3">
          <form
            role="search"
            onSubmit={(e) => { e.preventDefault(); if (view !== 'diagram' && results[0]) launch(results[0]); }}
            className="relative flex items-center w-80 max-w-full"
          >
            <Search className="w-3.5 h-3.5 text-white/55 absolute left-3.5 pointer-events-none" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              aria-label="Search applications"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(0); if (view === 'diagram') setView('all'); }}
              placeholder="Search"
              className="w-full pl-9 pr-9 py-1.5 rounded-full liquid-glass-dark text-white placeholder-white/50 text-center outline-none text-sm"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute right-2.5 p-0.5 rounded-full hover:bg-white/15 text-white/60"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[12px]">
            {([['all', 'All'], ['pinned', 'Pinned'], ['recent', 'Recent'], ['diagram', 'Ecosystem']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                onClick={() => { setView(id); setPage(0); setCategory('all'); setMenu(undefined); }}
                className={`px-3 py-1 rounded-full transition-colors flex items-center gap-1 ${
                  view === id ? 'bg-white/25 text-white font-medium' : 'bg-white/10 text-white/75 hover:bg-white/15'
                }`}
              >
                {id === 'diagram' && <Network className="w-3.5 h-3.5" aria-hidden="true" />}
                {label}
              </button>
            ))}
            {view !== 'diagram' && (
              <select
                aria-label="Application category"
                value={category}
                onChange={(e) => {
                  const next = e.target.value;
                  if (next === 'all' || Object.hasOwn(applicationCategories, next)) {
                    setCategory(next as AppCategory | 'all');
                    setPage(0);
                  }
                }}
                className="px-2.5 py-1 rounded-full bg-white/10 text-white/85 text-[12px] outline-none border border-white/15"
              >
                <option value="all" className="text-black">All categories</option>
                {categories.map(([id, label]) => (
                  <option key={id} value={id} className="text-black">{label}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Grid area */}
        <div
          className="flex-1 px-6 sm:px-12 pt-4 pb-24 overflow-y-auto no-scrollbar"
          onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}
        >
          {view === 'diagram' ? (
            <div className="max-w-5xl mx-auto rounded-2xl p-4 liquid-glass-dark">
              <EcosystemDiagram removed={removedApps} />
            </div>
          ) : pageItems.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-x-4 gap-y-7 max-w-5xl mx-auto">
              {pageItems.map((id, idx) => {
                const app = applications[id];
                return (
                  <div
                    key={id}
                    draggable={canReorder}
                    data-drop-target={over === id}
                    className={`relative flex flex-col items-center group ${closing ? 'launchpad-item-exit' : ''}`}
                    style={
                      closing
                        ? { animationDelay: `${idx * 8}ms` }
                        : { animation: 'launchpadItemIn 0.35s cubic-bezier(0.2,0.7,0.2,1) both', animationDelay: `${idx * 18}ms` }
                    }
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData(DRAG_TYPE, id);
                      e.dataTransfer.setData('application/x-strata-dock', id);
                    }}
                    onDragOver={(e) => {
                      if (canReorder && e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); setOver(id); }
                    }}
                    onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(undefined); }}
                    onDragEnd={() => setOver(undefined)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setOver(undefined);
                      const src = e.dataTransfer.getData(DRAG_TYPE);
                      if (canReorder && isCoreApp(src) && installed.includes(src)) reorder(src, id);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setMenu({ app: id, position: { x: e.clientX, y: e.clientY } });
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => launch(id)}
                      aria-label={app.name}
                      title={app.description}
                      className={`flex flex-col items-center gap-2 focus:outline-none rounded-2xl p-1 ${
                        over === id ? 'ring-2 ring-white/70 bg-white/10' : ''
                      }`}
                    >
                      <div className="rounded-2xl overflow-hidden shadow-2xl group-hover:scale-110 group-active:scale-95 transition-transform">
                        <ThanasAppIcon appId={id} size={76} radius={18} />
                      </div>
                      <span className="text-white text-[12px] text-center drop-shadow-lg max-w-[6.5rem] truncate flex items-center gap-1">
                        {app.name}
                        {dockApps.includes(id) && <Pin className="w-2.5 h-2.5 opacity-65 shrink-0" aria-hidden="true" />}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Options for ${app.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        const r = e.currentTarget.getBoundingClientRect();
                        setMenu({ app: id, position: { x: r.left, y: r.bottom + 4 } });
                      }}
                      className="absolute top-0 right-1 w-6 h-6 rounded-full bg-black/55 hover:bg-black/80 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                    >
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-white/60 pt-16 text-sm" role="status">
              {needle || category !== 'all' ? 'No matching applications.' : view === 'pinned' ? 'No pinned apps.' : 'No recently opened apps.'}
            </p>
          )}
        </div>

        {/* Pagination dots */}
        {view !== 'diagram' && pages > 1 && (
          <div className="pb-24 flex justify-center gap-2">
            {Array.from({ length: pages }).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Page ${i + 1}`}
                onClick={() => setPage(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === safePage ? 'bg-white scale-110' : 'bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {menu && (
        <CommandMenu
          position={menu.position}
          close={() => setMenu(undefined)}
          actions={[
            { label: 'Open ' + applications[menu.app].name, run: () => launch(menu.app) },
            {
              label: dockApps.includes(menu.app) ? 'Unpin from Dock' : 'Pin to Dock',
              run: () => update({
                dockApps: dockApps.includes(menu.app)
                  ? dockApps.filter((id) => id !== menu.app)
                  : [...dockApps, menu.app],
              }),
            },
            ...(canReorder ? [
              { label: 'Move earlier', disabled: menuIndex <= 0, run: () => { if (order[menuIndex - 1]) reorder(menu.app, order[menuIndex - 1]); } },
              { label: 'Move later', disabled: menuIndex >= order.length - 1, run: () => { if (order[menuIndex + 1]) reorder(menu.app, order[menuIndex + 1]); } },
            ] : []),
            ...(applications[menu.app].optional ? [{ label: 'Uninstall ' + applications[menu.app].name, run: () => setAppInstalled(menu.app, false) }] : []),
          ]}
        />
      )}
    </>
  );
}
