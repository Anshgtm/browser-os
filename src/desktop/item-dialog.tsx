import * as Dialog from '@radix-ui/react-dialog';
import { FileText, Folder } from 'lucide-react';
import { useState } from 'react';
import { useDesktop, type DesktopItem } from '../system/desktop-state';

export function ItemDialog({ item, rename, close }: { item: DesktopItem; rename: boolean; close: () => void }) {
  const edit = useDesktop((state) => state.edit);
  const add = useDesktop((state) => state.add);
  const items = useDesktop((state) => state.items);
  const [current, setCurrent] = useState(item.id);
  const opened = items.find(({ id }) => id === current);
  const [name, setName] = useState(item.name);
  const [draft, setDraft] = useState(item.text);
  if (!opened) return null;

  function open(id: string) {
    const next = useDesktop.getState().items.find((entry) => entry.id === id);
    if (!next) return;
    setCurrent(id);
    setDraft(next.text);
  }

  return (
    <Dialog.Root open onOpenChange={(openState) => { if (!openState) close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="appearance-dialog item-dialog">
          <Dialog.Title>{rename ? 'Rename item' : opened.name}</Dialog.Title>
          <Dialog.Description>{rename ? 'Enter a new name.' : opened.kind === 'text' ? 'Desktop text document' : 'Desktop folder'}</Dialog.Description>
          {rename || opened.kind === 'text' ? (
            <form onSubmit={(event) => {
              event.preventDefault();
              edit(opened.id, rename ? { name } : { text: draft });
              close();
            }}>
              {rename ? <input aria-label="Name" value={name} required maxLength={100} onChange={(event) => setName(event.target.value)} /> :
                <textarea aria-label="Document text" value={draft} maxLength={100000} onChange={(event) => setDraft(event.target.value)} />}
              <button className="done-button" type="submit">Save</button>
            </form>
          ) : (
            <>
              <ul className="folder-items">
                {items.filter(({ parent }) => parent === current).map((entry) => (
                  <li key={entry.id}><button type="button" onClick={() => open(entry.id)}>
                    {entry.kind === 'folder' ? <Folder size={16} /> : <FileText size={16} />}{entry.name}
                  </button></li>
                ))}
              </ul>
              <div className="folder-actions">
                <button type="button" onClick={() => add('folder', current)}>New folder</button>
                <button type="button" onClick={() => open(add('text', current))}>New text file</button>
                {opened.id !== item.id && opened.parent && <button type="button" onClick={() => open(opened.parent!)}>Back</button>}
                <Dialog.Close className="done-button">Done</Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
