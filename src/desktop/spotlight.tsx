/**
 * Adapted from ThanasOS src/components/macos/Spotlight.tsx (MIT).
 * Preserves floating liquid-glass bar, blur backdrop, quick shortcut pills & keyboard nav,
 * wired to Strata's 22 apps, desktop documents, Settings & spotlight-ranking.ts.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  FileText,
  Folder,
  Globe,
  LayoutGrid,
  Search,
  Settings as Cog,
} from 'lucide-react';
import { applications, isCoreApp, type CoreAppId } from '../system/applications';
import { useDesktop } from '../system/desktop-state';
import { revealDesktopFile } from '../system/file-navigation';
import { searchSpotlight, type SpotlightEntry } from '../system/spotlight-ranking';
import { useWindows } from '../system/windows';
import { ThanasAppIcon } from './thanas-app-icon';

interface Match extends SpotlightEntry {
  id: string;
  label: string;
  type: string;
  appId?: CoreAppId;
  iconNode?: ReactNode;
  run: () => void;
}

export function Spotlight({
  open,
  onOpenChange,
  openAppearance,
  openLauncher,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openAppearance: () => void;
  openLauncher?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  const files = useDesktop((state) => state.items);
  const removed = useDesktop((state) => state.removedApps);
  const recent = useWindows((state) => state.recent);
  const needle = query.trim().toLowerCase();

  const candidates = useMemo<Match[]>(() => {
    const out: Match[] = [];
    for (const id of [...new Set([...recent, ...Object.keys(applications)])]) {
      if (!isCoreApp(id) || removed.includes(id)) continue;
      if (!needle && !recent.includes(id)) continue;
      const app = applications[id];
      out.push({
        id: `app:${id}`,
        title: app.name,
        label: app.name,
        keywords: `${app.name} ${app.description} ${app.category}`,
        kind: 'app',
        type: 'Application',
        appId: id,
        run: () => useWindows.getState().launch(id),
      });
    }
    if (needle) {
      for (const file of files) {
        out.push({
          id: `file:${file.id}`,
          title: file.name,
          label: file.name,
          keywords: file.name,
          kind: file.kind === 'folder' ? 'folder' : 'document',
          type: file.kind === 'folder' ? 'Folder' : 'Desktop document',
          iconNode: file.kind === 'folder' ? <Folder className="w-4 h-4 text-white/75" /> : <FileText className="w-4 h-4 text-white/75" />,
          run: () => revealDesktopFile(file.id),
        });
      }
      out.push({
        id: 'setting:appearance',
        title: 'Appearance & Wallpaper',
        label: 'Appearance & Wallpaper',
        keywords: 'wallpaper theme settings background appearance dark light',
        kind: 'setting',
        type: 'Setting',
        iconNode: <Cog className="w-4 h-4 text-white/75" />,
        run: openAppearance,
      });
    }
    return out;
  }, [recent, removed, needle, files, openAppearance]);

  const matches = useMemo(
    () => (needle ? searchSpotlight(candidates, query) : candidates),
    [candidates, needle, query],
  );
  const selected = matches.length ? Math.min(selection, matches.length - 1) : -1;

  const close = () => {
    setQuery('');
    setSelection(0);
    onOpenChange(false);
  };

  const activate = (match?: Match) => {
    if (!match) return;
    close();
    match.run();
  };

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelection(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'ArrowDown' && matches.length) {
        e.preventDefault();
        setSelection((i) => (i + 1) % matches.length);
      } else if (e.key === 'ArrowUp' && matches.length) {
        e.preventDefault();
        setSelection((i) => (i - 1 + matches.length) % matches.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const shortcuts = [
    { id: 'apps', label: 'Apps', icon: <LayoutGrid className="w-4 h-4" />, run: () => { close(); openLauncher?.(); } },
    { id: 'files', label: 'Files', icon: <Folder className="w-4 h-4" />, run: () => { close(); useWindows.getState().launch('files'); } },
    { id: 'web', label: 'Web', icon: <Globe className="w-4 h-4" />, run: () => { close(); useWindows.getState().launch('browser'); } },
    { id: 'settings', label: 'Settings', icon: <Cog className="w-4 h-4" />, run: () => { close(); useWindows.getState().launch('settings'); } },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="spotlight-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Spotlight Search"
          data-state="open"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.16 }}
          onClick={close}
          className="fixed inset-0 z-[9995] flex items-start justify-center pt-[16vh]"
          style={{
            background: 'rgba(0,0,0,0.2)',
            backdropFilter: 'blur(18px) saturate(140%)',
            WebkitBackdropFilter: 'blur(18px) saturate(140%)',
          }}
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -8, scale: 0.98 }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl mx-4"
          >
            <div
              className="rounded-[28px] overflow-hidden"
              style={{
                background: 'rgba(28,28,32,0.62)',
                backdropFilter: 'blur(40px) saturate(180%)',
                WebkitBackdropFilter: 'blur(40px) saturate(180%)',
                border: '1px solid rgba(255,255,255,0.16)',
                boxShadow: '0 30px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08)',
              }}
            >
              <form
                role="search"
                onSubmit={(e) => { e.preventDefault(); if (selected >= 0) activate(matches[selected]); }}
                className="flex items-center gap-3 px-5 h-[60px]"
              >
                <Search className="w-5 h-5 text-white/70 shrink-0" aria-hidden="true" />
                <input
                  ref={inputRef}
                  role="combobox"
                  type="search"
                  aria-label="Spotlight search"
                  aria-expanded={matches.length > 0}
                  aria-controls={listId}
                  aria-activedescendant={selected < 0 ? undefined : `${listId}-${selected}`}
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setSelection(0); }}
                  placeholder="Spotlight Search"
                  className="flex-1 bg-transparent outline-none text-white text-lg placeholder-white/40 min-w-0"
                />
                <kbd className="text-[11px] text-white/45 px-1.5 py-0.5 rounded bg-white/10 border border-white/10" aria-hidden="true">⌘K</kbd>
              </form>

              {!needle && (
                <div className="border-t border-white/10 px-3 py-3 flex items-center gap-2 flex-wrap">
                  {shortcuts.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={s.run}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/12 text-white/85 text-sm transition-colors"
                    >
                      {s.icon}
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {matches.length > 0 && (
                <ul
                  id={listId}
                  role="listbox"
                  aria-label="Search results"
                  className="border-t border-white/10 max-h-[55vh] overflow-y-auto py-2 px-2 thin-scrollbar"
                >
                  {matches.map((match, i) => (
                    <li
                      key={match.id}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === selected}
                      onMouseEnter={() => setSelection(i)}
                      onClick={() => activate(match)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                        i === selected ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-white/10 shrink-0 flex items-center justify-center">
                        {match.appId ? (
                          <ThanasAppIcon appId={match.appId} size={36} radius={8} />
                        ) : (
                          match.iconNode
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{match.label}</div>
                        <div className={`text-xs truncate ${i === selected ? 'text-white/75' : 'text-white/50'}`}>
                          {match.type}
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider text-white/40 mr-1">{match.kind}</span>
                      <ArrowRight className={`w-4 h-4 shrink-0 ${i === selected ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
                    </li>
                  ))}
                </ul>
              )}

              {needle && matches.length === 0 && (
                <div className="border-t border-white/10 px-5 py-6 text-white/55 text-sm" role="status">
                  No results for &ldquo;{query}&rdquo;
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
