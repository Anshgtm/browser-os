import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { virtualFiles } from '../system/virtual-files';

interface Note {
  id: string;
  title: string;
  text: string;
  file?: string;
}

const useNotes = create<{ notes: Note[]; save: (note: Note) => void; remove: (id: string) => void }>()(persist(
  (set) => ({
    notes: [],
    save: (note) => set(({ notes }) => ({ notes: notes.some(({ id }) => id === note.id)
      ? notes.map((entry) => entry.id === note.id ? note : entry) : [note, ...notes] })),
    remove: (id) => set(({ notes }) => ({ notes: notes.filter((note) => note.id !== id) })),
  }),
  { name: 'strata-notes', skipHydration: true },
));

export default function Notes() {
  const { notes, save, remove } = useNotes();
  const [selected, setSelected] = useState<string>();
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const note = notes.find(({ id }) => id === selected) ?? notes[0];
  const matches = notes.filter(({ title, text }) => (title + ' ' + text).toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => { void useNotes.persist.rehydrate(); }, []);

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
        while (files.some((file) => file.name.toLowerCase() === name.toLowerCase())) name = title + ' ' + suffix++ + '.txt';
        virtualFiles.create('text', null, name, note.text);
        const exported = virtualFiles.list(null).find((file) => file.name === name);
        save({ ...note, file: exported?.id });
      }
      setMessage('Saved to Files → Desktop.');
    } catch {
      setMessage('Could not save this note to Files.');
    }
  }

  return <div className="app-padding notes-app">
    <div className="app-toolbar">
      <button type="button" onClick={() => {
        const id = crypto.randomUUID();
        save({ id, title: '', text: '' });
        setSelected(id); setQuery(''); setMessage('');
      }}>New note</button>
      <input type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} />
    </div>
    <div className="notes-columns">
      <ul aria-label="Notes">{matches.map((entry) => <li key={entry.id}><button type="button" aria-pressed={note?.id === entry.id}
        onClick={() => { setSelected(entry.id); setMessage(''); }}>{entry.title || 'Untitled note'}</button></li>)}</ul>
      {note ? <section className="notes-editor" aria-label="Note editor">
        <input aria-label="Note title" placeholder="Untitled note" maxLength={90} value={note.title}
          onChange={(event) => save({ ...note, title: event.target.value })} />
        <textarea aria-label="Note text" placeholder="Write a note…" maxLength={100000} value={note.text}
          onChange={(event) => save({ ...note, text: event.target.value })} />
        <div className="app-toolbar">
          <button type="button" onClick={exportNote}>Save to Files</button>
          <button type="button" onClick={() => { remove(note.id); setSelected(undefined); setMessage('Note deleted.'); }}>Delete note</button>
        </div>
      </section> : <p className="app-hint">Create a note to start writing.</p>}
    </div>
    {query.trim() && !matches.length && <p className="app-hint">No matching notes.</p>}
    <p role="status" className="app-hint">{message}</p>
  </div>;
}
