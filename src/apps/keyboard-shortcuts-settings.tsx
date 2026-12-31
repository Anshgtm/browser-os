'use client';

import { useEffect, useMemo, useState } from 'react';
import { SYSTEM_SHORTCUTS, shortcutFromEvent, shortcutLabel, type ShortcutCategory } from '../system/keyboard-shortcuts';
import { useSystemPreferences } from '../system/preferences';

const categories: ShortcutCategory[] = ['System', 'Desktop', 'Window Management', 'Applications', 'Dock', 'Browser', 'Media & Controls'];

export function KeyboardShortcutsSettings() {
  const preferences = useSystemPreferences();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ShortcutCategory | 'All'>('All');
  const [recording, setRecording] = useState<string>();
  const [recordError, setRecordError] = useState('');

  const visible = useMemo(() => SYSTEM_SHORTCUTS.filter((shortcut) => {
    if (category !== 'All' && shortcut.category !== category) return false;
    const text = `${shortcut.action} ${shortcut.description} ${shortcut.category}`.toLowerCase();
    return text.includes(query.trim().toLowerCase());
  }), [category, query]);

  useEffect(() => {
    if (!recording) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === 'Escape') {
        setRecording(undefined);
        setRecordError('');
        return;
      }
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      if (event.isComposing || event.repeat) return;
      if (!event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
        setRecordError('Choose a shortcut with at least one modifier key.');
        return;
      }
      const next = shortcutFromEvent(event);
      const conflict = SYSTEM_SHORTCUTS.find((shortcut) => {
        if (shortcut.id === recording || preferences.disabledShortcuts.includes(shortcut.id)) return false;
        const assigned = preferences.shortcutBindings[shortcut.id]
          ? [preferences.shortcutBindings[shortcut.id]]
          : shortcut.keys;
        return assigned.includes(next);
      });
      if (conflict) {
        setRecordError(`That key combination is assigned to ${conflict.action}.`);
        return;
      }
      preferences.update({ shortcutBindings: { ...preferences.shortcutBindings, [recording]: next } });
      setRecording(undefined);
      setRecordError('');
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording, preferences.disabledShortcuts, preferences.shortcutBindings, preferences.update]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search shortcuts"
          aria-label="Search shortcuts"
          className="min-w-[180px] flex-1 px-3 py-2 rounded-xl text-[13px] bg-black/[0.05] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 outline-none focus:ring-2 focus:ring-blue-500/50"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as ShortcutCategory | 'All')}
          aria-label="Filter shortcut category"
          className="px-3 py-2 rounded-xl text-[13px] bg-black/[0.05] dark:bg-white/[0.08] border border-black/10 dark:border-white/10"
        >
          <option>All</option>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button
          type="button"
          onClick={() => { preferences.update({ shortcutBindings: {}, disabledShortcuts: [] }); setRecording(undefined); setRecordError(''); }}
          className="px-3 py-2 rounded-xl text-[12px] bg-black/[0.05] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 hover:bg-black/10 dark:hover:bg-white/15"
        >
          Reset defaults
        </button>
      </div>

      {recordError && <p role="alert" className="text-[12px] text-red-500">{recordError}</p>}
      <div className="max-h-[480px] overflow-y-auto space-y-2 pr-1">
        {visible.map((shortcut) => {
          const disabled = preferences.disabledShortcuts.includes(shortcut.id);
          const assigned = preferences.shortcutBindings[shortcut.id] ?? shortcut.keys[0];
          return (
            <div key={shortcut.id} className={`flex items-center gap-3 rounded-xl p-3 border border-black/[0.07] dark:border-white/[0.08] ${disabled ? 'opacity-55' : ''}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium">{shortcut.action}</span>
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400">{shortcut.category}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">{shortcut.description}</p>
              </div>
              <div className="shrink-0 text-right">
                <kbd className="font-mono text-[10px] px-2 py-1 rounded-md bg-black/[0.05] dark:bg-white/10 border border-black/10 dark:border-white/10">{recording === shortcut.id ? 'Press keys…' : shortcutLabel(assigned)}</kbd>
                {!preferences.shortcutBindings[shortcut.id] && shortcut.keys.length > 1 && <div className="mt-1 max-w-40 text-[9px] leading-tight text-neutral-500">or {shortcut.keys.slice(1).map(shortcutLabel).join(' · ')}</div>}
              </div>
              <button
                type="button"
                aria-label={`Change ${shortcut.action} shortcut`}
                onClick={() => { setRecording(shortcut.id); setRecordError(''); }}
                className="px-2 py-1 rounded-lg text-[11px] hover:bg-black/[0.06] dark:hover:bg-white/10"
              >
                Change
              </button>
              <button
                type="button"
                aria-pressed={!disabled}
                aria-label={`${disabled ? 'Enable' : 'Disable'} ${shortcut.action}`}
                onClick={() => preferences.update({ disabledShortcuts: disabled
                  ? preferences.disabledShortcuts.filter((id) => id !== shortcut.id)
                  : [...preferences.disabledShortcuts, shortcut.id] })}
                className={`w-9 h-6 rounded-full transition-colors ${disabled ? 'bg-neutral-300 dark:bg-white/15' : 'bg-blue-500'}`}
              >
                <span className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${disabled ? 'translate-x-1' : 'translate-x-4'}`} />
              </button>
            </div>
          );
        })}
        {!visible.length && <p className="py-8 text-center text-[13px] text-neutral-500">No shortcuts match that search.</p>}
      </div>
      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Windows can reserve Win-key combinations before the browser sees them. Strata provides Alt+Shift alternatives for its desktop actions.</p>
    </div>
  );
}
