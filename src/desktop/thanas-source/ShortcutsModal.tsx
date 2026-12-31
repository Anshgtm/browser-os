/**
 * Adapted from ThanasOS src/components/macos/ShortcutsModal.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useMemo, useState } from 'react';
import { SYSTEM_SHORTCUTS, shortcutLabel, type ShortcutCategory } from '../../system/keyboard-shortcuts';
import { useSystemPreferences } from '../../system/preferences';
import { FrostedModal } from './FrostedModal';

export const ShortcutsModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const preferences = useSystemPreferences();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ShortcutCategory | 'All'>('All');
  const shortcuts = useMemo(() => SYSTEM_SHORTCUTS.filter((shortcut) => {
    if (category !== 'All' && shortcut.category !== category) return false;
    const text = `${shortcut.action} ${shortcut.description} ${shortcut.category}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  }), [category, query]);

  return (
    <FrostedModal open={open} onClose={onClose} title="Keyboard Shortcuts" width={620}>
      <div className="flex gap-2 mb-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search shortcuts"
          aria-label="Search keyboard shortcuts"
          className="min-w-0 flex-1 px-3 py-2 rounded-xl text-[13px] bg-black/20 border border-white/10 outline-none focus:ring-2 focus:ring-blue-400/50"
        />
        <select value={category} onChange={(event) => setCategory(event.target.value as ShortcutCategory | 'All')} aria-label="Filter shortcut category" className="px-2 py-2 rounded-xl text-[12px] bg-[#26262a] border border-white/10">
          <option>All</option>
          {['System', 'Desktop', 'Window Management', 'Applications', 'Dock', 'Browser', 'Media & Controls'].map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <div className="max-h-[min(55vh,460px)] overflow-y-auto grid grid-cols-1 gap-2 pr-1">
        {shortcuts.map((shortcut) => {
          const disabled = preferences.disabledShortcuts.includes(shortcut.id);
          const keys = preferences.shortcutBindings[shortcut.id] ?? shortcut.keys[0];
          return (
            <div key={shortcut.id} className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 bg-white/5 ${disabled ? 'opacity-45' : ''}`}>
              <div className="min-w-0">
                <div className="text-sm text-white/90">{shortcut.action}</div>
                <div className="text-[10px] text-white/50">{shortcut.category} · {shortcut.description}</div>
              </div>
              <div className="shrink-0 text-right">
                <kbd className="font-mono text-xs px-2 py-1 rounded-md bg-white/10 border border-white/15">{shortcutLabel(keys)}</kbd>
                {!preferences.shortcutBindings[shortcut.id] && shortcut.keys.length > 1 && <div className="mt-1 text-[9px] text-white/45">or {shortcut.keys.slice(1).map(shortcutLabel).join(' · ')}</div>}
              </div>
            </div>
          );
        })}
        {!shortcuts.length && <p className="py-6 text-center text-sm text-white/55">No shortcuts match.</p>}
      </div>
      <p className="mt-3 text-xs text-white/50">Windows may reserve some Win-key combinations before Strata can receive them.</p>
    </FrostedModal>
  );
};
