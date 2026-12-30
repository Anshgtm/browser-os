import { create } from 'zustand';

interface LibraryFile {
  id: string;
  file: File;
}

interface LibraryState {
  files: LibraryFile[];
  status: 'loading' | 'ready' | 'error';
}

export const useLibrary = create<LibraryState>(() => ({ files: [], status: 'loading' }));

async function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('strata-file-library', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadLibrary() {
  try {
    const db = await openLibrary();
    try {
      const files = await new Promise<LibraryFile[]>((resolve, reject) => {
        const request = db.transaction('files').objectStore('files').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      useLibrary.setState({ files, status: 'ready' });
    } finally { db.close(); }
  } catch {
    useLibrary.setState({ status: 'error' });
  }
}

async function changeLibrary(write: (store: IDBObjectStore) => void) {
  const db = await openLibrary();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('files', 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      write(transaction.objectStore('files'));
    });
  } finally { db.close(); }
}

export async function saveLibraryFiles(files: File[]) {
  if (files.some((file) => file.size > 150 * 1024 * 1024)) throw new Error('Files must be 150 MB or smaller.');
  const additions = files.map((file) => ({ id: crypto.randomUUID(), file }));
  await changeLibrary((store) => { for (const entry of additions) store.add(entry); });
  useLibrary.setState(({ files: existing }) => ({
    files: [...existing, ...additions.filter(({ id }) => !existing.some((entry) => entry.id === id))],
    status: 'ready',
  }));
}

export async function removeLibraryFile(id: string) {
  await changeLibrary((store) => { store.delete(id); });
  useLibrary.setState(({ files }) => ({ files: files.filter((entry) => entry.id !== id) }));
}
