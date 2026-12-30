import { useEffect, useState } from 'react';
import { removeLibraryFile, saveLibraryFiles, useLibrary } from '../system/file-library';

export function FilesLibrary() {
  const { files, status } = useLibrary();
  const [selected, setSelected] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [url, setUrl] = useState<string>();
  const entry = files.find(({ id }) => id === selected);
  const file = entry?.file;
  useEffect(() => {
    if (!file) { setUrl(undefined); return; }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  async function importFiles(incoming: File[]) {
    if (!incoming.length) return;
    setBusy(true);
    try {
      await saveLibraryFiles(incoming);
      setNotice(incoming.length + (incoming.length === 1 ? ' file imported.' : ' files imported.'));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not import those files.');
    } finally { setBusy(false); }
  }

  return <section className="app-padding files-library" aria-label="Files library">
    <div className="app-toolbar"><label className="local-file-picker">Import files
      <input type="file" multiple disabled={busy} onChange={(event) => {
        void importFiles(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = '';
      }} /></label></div>
    <p className="app-hint" role="status">{notice || (status === 'loading' ? 'Reading library…' : status === 'error' ? 'File library unavailable.' :
      files.length ? 'Select a file to download or remove it.' : 'No files in the library.')}</p>
    <ul className="utility-list">{files.map(({ id, file: item }) => <li key={id}>
      <button type="button" aria-pressed={id === selected} onClick={() => setSelected(id)}>{item.name}</button>
      <small>{Math.ceil(item.size / 1024)} KB</small>
    </li>)}</ul>
    {entry && url && <div className="app-toolbar">
      <a href={url} download={entry.file.name}>Download {entry.file.name}</a>
      <button type="button" onClick={() => {
        void removeLibraryFile(entry.id).then(() => { setSelected(undefined); setNotice('File removed.'); })
          .catch(() => setNotice('Could not remove that file.'));
      }}>Remove from library</button>
    </div>}
  </section>;
}
