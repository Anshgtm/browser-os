import { useLibrary } from '../system/file-library';

export function LibraryPicker({ filter, onPick }: { filter: (file: File) => boolean; onPick: (file: File) => void }) {
  const { files, status } = useLibrary();
  const available = files.filter(({ file }) => filter(file));
  return <label className="local-file-picker">Files library
    <select aria-label="Open from Files library" value="" disabled={!available.length} onChange={(event) => {
      const entry = available.find(({ id }) => id === event.target.value);
      if (entry) onPick(entry.file);
    }}>
      <option value="">{available.length ? 'Choose a file' : status === 'loading' ? 'Loading…' : 'No compatible files'}</option>
      {available.map(({ id, file }) => <option value={id} key={id}>{file.name}</option>)}
    </select>
  </label>;
}
