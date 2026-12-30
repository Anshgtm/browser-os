'use client';

import { FilePlus2, FolderOutput, Search, SquarePen, StickyNote, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppProps } from '../system/applications';
import { virtualFiles } from '../system/virtual-files';

interface Note {
  id: string;
  title: string;
  text: string;
  file?: string;
  updatedAt?: number;
}

const useNotes = create<{ notes: Note[]; save: (note: Note) => void; remove: (id: string) => void }>()(
  persist(
    (set) => ({
      notes: [],
      save: (note) =>
        set(({ notes }) => ({
          notes: notes.some(({ id }) => id === note.id)
            ? notes.map((entry) => (entry.id === note.id ? note : entry))
            : [note, ...notes],
        })),
      remove: (id) => set(({ notes }) => ({ notes: notes.filter((note) => note.id !== id) })),
    }),
    { name: 'strata-notes', skipHydration: true },
  ),
);

function formatDate(timestamp?: number): string {
  if (!timestamp) return 'Note';
  const date = new Date(timestamp);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

function previewLine(text: string): string {
  const first = text.split('\n').find((line) => line.trim().length > 0);
  return first ? first.trim() : 'No additional text';
}

export default function Notes(_props?: AppProps) {
  const { notes, save, remove } = useNotes();
  const [selected, setSelected] = useState<string>();
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    void useNotes.persist.rehydrate();
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(({ title, text }) => (title + ' ' + text).toLowerCase().includes(q));
  }, [notes, query]);

  const note = notes.find(({ id }) => id === selected) ?? matches[0] ?? notes[0];

  function createNote() {
    const id = crypto.randomUUID();
    save({ id, title: '', text: '', updatedAt: Date.now() });
    setSelected(id);
    setQuery('');
    setMessage('');
  }

  function exportNote() {
    if (!note) return;
    try {
      if (note.file && virtualFiles.find(note.file)?.kind === 'text') {
        virtualFiles.write(note.file, note.text);
      } else {
        const title = (note.title.trim() || 'Untitled note').replace(/[\\/]/g, '-').replace(/\.txt$/i, '');
        const files = virtualFiles.list(null);
        let name = title + '.txt';
        let suffix = 2;
        while (files.some((file) => file.name.toLowerCase() === name.toLowerCase())) {
          name = `${title} ${suffix++}.txt`;
        }
        virtualFiles.create('text', null, name, note.text);
        const exported = virtualFiles.list(null).find((file) => file.name === name);
        save({ ...note, file: exported?.id, updatedAt: Date.now() });
      }
      setMessage('Saved to Files → Desktop.');
    } catch {
      setMessage('Could not save this note to Files.');
    }
  }

  function deleteActiveNote() {
    if (!note) return;
    remove(note.id);
    setSelected(undefined);
    setMessage('Note deleted.');
  }

  return (
    <div
      className="h-full w-full flex overflow-hidden bg-white dark:bg-[#1c1c1e] text-neutral-900 dark:text-neutral-100"
      style={{ fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
    >
      {/* Translucent macOS Notes sidebar — leaves top-left room for traffic lights */}
      <aside className="w-60 sm:w-64 shrink-0 flex flex-col border-r border-black/10 dark:border-white/8 bg-[#f4f3ef]/90 dark:bg-[#1f1e21]/95 backdrop-blur-xl">
        <div className="flex items-center gap-2 pl-[76px] pr-3 pt-2.5 pb-2.5 shrink-0">
          <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.07] min-w-0">
            <Search className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 shrink-0" />
            <input
              type="search"
              aria-label="Search notes"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              className="flex-1 bg-transparent outline-none text-[12px] text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400 min-w-0"
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-4 pb-2 shrink-0">
          <div>
            <div className="text-[12px] font-semibold tracking-tight text-neutral-800 dark:text-white/90">Notes</div>
            <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400">
              {matches.length} {matches.length === 1 ? 'note' : 'notes'}
            </div>
          </div>
          <button
            type="button"
            onClick={createNote}
            aria-label="New note"
            title="New note"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#c79500] dark:text-[#f5c542] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        </div>

        <ul aria-label="Notes" className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5 thin-scrollbar">
          {matches.map((entry) => {
            const isActive = note?.id === entry.id;
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setSelected(entry.id);
                    setMessage('');
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[#f5c542]/30 dark:bg-[#e4af00]/25 ring-1 ring-inset ring-[#e4af00]/35'
                      : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="font-semibold text-[13px] text-neutral-900 dark:text-white truncate">
                    {entry.title || 'Untitled note'}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="shrink-0">{formatDate(entry.updatedAt)}</span>
                    <span className="truncate opacity-80">{previewLine(entry.text)}</span>
                  </div>
                </button>
              </li>
            );
          })}
          {matches.length === 0 && (
            <li className="px-3 py-8 text-center text-[12px] text-neutral-500 dark:text-neutral-500">
              {query.trim() ? 'No matching notes.' : 'No notes yet.'}
            </li>
          )}
        </ul>
      </aside>

      {/* Main Editor Surface */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#1c1c1e]">
        {/* Top toolbar */}
        <header className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-black/[0.07] dark:border-white/[0.06] px-4">
          <p role="status" className="text-[11.5px] text-neutral-500 dark:text-neutral-400 truncate">
            {message || (note?.updatedAt ? `Edited ${new Date(note.updatedAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'All notes saved locally')}
          </p>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={createNote}
              className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-[#b58900] dark:text-[#f5c542] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New</span>
            </button>
            {note && (
              <>
                <button
                  type="button"
                  onClick={exportNote}
                  className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
                >
                  <FolderOutput className="h-3.5 w-3.5 text-[#c79500] dark:text-[#f5c542]" />
                  <span className="hidden sm:inline">Save to Files</span>
                </button>
                <button
                  type="button"
                  onClick={deleteActiveNote}
                  aria-label="Delete note"
                  className="flex h-7 items-center gap-1 rounded-md px-2 text-[12px] text-neutral-500 dark:text-neutral-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Delete</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* Writing canvas */}
        {note ? (
          <section className="flex-1 flex flex-col min-h-0 overflow-y-auto thin-scrollbar" aria-label="Note editor">
            <div className="flex-1 flex flex-col w-full max-w-2xl mx-auto px-7 sm:px-10 pt-6 pb-8">
              <div className="text-[11px] text-neutral-400 dark:text-neutral-500 text-center mb-4">
                {note.updatedAt
                  ? new Date(note.updatedAt).toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
                  : 'New note'}
              </div>
              <input
                aria-label="Note title"
                placeholder="Untitled note"
                maxLength={90}
                value={note.title}
                onChange={(event) => save({ ...note, title: event.target.value, updatedAt: Date.now() })}
                className="w-full bg-transparent outline-none text-[22px] font-bold tracking-tight text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-600 caret-[#e4af00] mb-3"
              />
              <textarea
                aria-label="Note text"
                placeholder="Write a note…"
                maxLength={100000}
                value={note.text}
                onChange={(event) => save({ ...note, text: event.target.value, updatedAt: Date.now() })}
                className="flex-1 min-h-[200px] w-full resize-none bg-transparent outline-none text-[14.5px] leading-[1.65] text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-600 caret-[#e4af00]"
              />
            </div>
          </section>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5c542]/15 text-[#c79500] dark:text-[#f5c542]">
              <StickyNote className="h-7 w-7" />
            </div>
            <div className="text-[14px] font-medium text-neutral-800 dark:text-neutral-200">
              Create a note to start writing
            </div>
            <p className="text-[12px] text-neutral-500 dark:text-neutral-400 max-w-xs">
              Notes are saved automatically in your browser and can be exported to Files.
            </p>
            <button
              type="button"
              onClick={createNote}
              className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#e4af00] hover:bg-[#f5c542] px-4 py-1.5 text-[12.5px] font-semibold text-neutral-950 transition-colors"
            >
              <SquarePen className="h-3.5 w-3.5" /> New Note
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
