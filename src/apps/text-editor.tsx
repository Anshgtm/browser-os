import { useState } from 'react';
import { useDesktop } from '../system/desktop-state';
import { virtualFiles } from '../system/virtual-files';

export default function TextEditor() {
  const entries = useDesktop((state) => state.items);
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [status, setStatus] = useState('');
  const selection = entries.find((item) => item.id === id);
  return <div className="app-padding editor-app">
    <form className="app-toolbar" onSubmit={(event) => {
      event.preventDefault();
      try {
        if (selection) virtualFiles.write(selection.id, text);
        else {
          const filename = name.trim() || 'Document.txt';
          virtualFiles.create('text', null, filename, text);
          setId(virtualFiles.list(null).find((entry) => entry.name === filename)?.id ?? '');
        }
        setStatus('Saved in Files → Desktop.');
      } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not save.'); }
    }}>
      <select aria-label="Open desktop text file" value={id} onChange={(event) => {
        const item = entries.find((entry) => entry.id === event.target.value);
        setId(item?.id ?? ''); setName(item?.name ?? ''); setText(item?.text ?? ''); setStatus('');
      }}>
        <option value="">New document</option>
        {entries.filter(({ kind }) => kind === 'text').map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
      </select>
      {!selection && <input aria-label="Document filename" placeholder="Document.txt" value={name} onChange={(event) => setName(event.target.value)} />}
      <button type="submit">Save</button>
    </form>
    <textarea aria-label="Document content" value={text} maxLength={100000} onChange={(event) => setText(event.target.value)} />
    <div className="app-toolbar">
      <input aria-label="Find text" placeholder="Find" value={find} onChange={(event) => setFind(event.target.value)} />
      <input aria-label="Replacement text" placeholder="Replace with" value={replace} onChange={(event) => setReplace(event.target.value)} />
      <button type="button" disabled={!find || !text.includes(find)} onClick={() => setText(text.replaceAll(find, () => replace))}>Replace all</button>
    </div>
    <p role="status">{status}</p>
  </div>;
}
