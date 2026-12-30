import * as Dialog from '@radix-ui/react-dialog';
import { FileText, Folder, Search, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { applications, isCoreApp } from '../system/applications';
import { useDesktop } from '../system/desktop-state';
import { revealDesktopFile } from '../system/file-navigation';
import { searchSpotlight, type SpotlightEntry } from '../system/spotlight-ranking';
import { useWindows } from '../system/windows';

interface Match extends SpotlightEntry { id: string; label: string; type: string; icon: LucideIcon; run: () => void }

export function Spotlight({ open, onOpenChange, openAppearance }: {
  open: boolean; onOpenChange: (open: boolean) => void; openAppearance: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState(0);
  const listId = useId();
  const search = useRef<HTMLInputElement>(null);
  const files = useDesktop((state) => state.items);
  const removed = useDesktop((state) => state.removedApps);
  const recent = useWindows((state) => state.recent);
  const needle = query.trim().toLowerCase();
  const candidates: Match[] = [];
  for (const id of [...new Set([...recent, ...Object.keys(applications)])]) {
    if (!isCoreApp(id) || removed.includes(id) || (!needle && !recent.includes(id))) continue;
    const app = applications[id];
    candidates.push({ id, title: app.name, label: app.name, keywords: app.description, kind: 'app',
      type: 'Application', icon: app.icon, run: () => useWindows.getState().launch(id) });
  }
  if (needle) {
    for (const file of files) {
      candidates.push({ id: file.id, title: file.name, label: file.name, keywords: file.name,
        kind: file.kind === 'folder' ? 'folder' : 'document',
        type: file.kind === 'folder' ? 'Folder' : 'Desktop document',
        icon: file.kind === 'folder' ? Folder : FileText, run: () => revealDesktopFile(file.id) });
    }
    candidates.push({ id: 'appearance', title: 'Appearance', label: 'Appearance', keywords: 'wallpaper theme settings background',
      kind: 'setting', type: 'Setting', icon: SlidersHorizontal, run: openAppearance });
  }
  const matches = needle ? searchSpotlight(candidates, query) : candidates;
  const selected = Math.min(selection, matches.length - 1);

  function close() {
    setQuery('');
    setSelection(0);
    onOpenChange(false);
  }
  function activate(match?: Match) {
    if (!match) return;
    close();
    match.run();
  }

  return <Dialog.Root open={open} onOpenChange={(next) => { if (!next) close(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay launcher-overlay" />
      <Dialog.Content className="spotlight-dialog" onOpenAutoFocus={(event) => { event.preventDefault(); search.current?.focus(); }}>
        <Dialog.Title className="sr-only">Spotlight</Dialog.Title>
        <Dialog.Description className="sr-only">Find applications, desktop documents, and settings.</Dialog.Description>
        <form role="search" className="spotlight-search" onSubmit={(event) => { event.preventDefault(); activate(matches[selected]); }}>
          <Search size={21} aria-hidden="true" />
          <input ref={search} role="combobox" type="search" aria-label="Spotlight search" aria-expanded={matches.length > 0}
            aria-controls={listId} aria-activedescendant={selected < 0 ? undefined : listId + '-' + selected}
            placeholder="Search Strata" value={query} onChange={(event) => { setQuery(event.target.value); setSelection(0); }}
            onKeyDown={(event) => {
              if (!matches.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
              event.preventDefault();
              const next = (selected + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
              setSelection(next);
              document.getElementById(listId + '-' + next)?.scrollIntoView({ block: 'nearest' });
            }} />
          <kbd aria-hidden="true">↵</kbd>
        </form>
        <ul className="spotlight-results" role="listbox" aria-label="Search results" id={listId}>
          {matches.map((match, index) => <li key={match.id} id={listId + '-' + index} role="option" aria-selected={index === selected}
            onMouseDown={(event) => event.preventDefault()} onClick={() => activate(match)}>
            <match.icon size={17} aria-hidden="true" /><span>{match.label}</span><small>{match.type}</small>
          </li>)}
        </ul>
        {!matches.length && <p className="spotlight-empty" role="status">{needle ? 'No results.' : 'Search apps, desktop documents, and settings.'}</p>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
