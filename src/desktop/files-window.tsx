'use client';

import Image from 'next/image';
import { ChevronRight, FileText, Folder, HardDrive, ImageIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FilesLibrary } from './files-library';
import { useFileNavigation } from '../system/file-navigation';
import { useDesktop } from '../system/desktop-state';

const locations = ['Home', 'Documents', 'Pictures', 'Desktop', 'Library'] as const;
type Location = (typeof locations)[number];

type Sample =
  | { name: string; kind: 'folder'; location: Location }
  | { name: string; kind: 'text'; text: string }
  | { name: string; kind: 'image' };

const notes: Sample = {
  name: 'Field notes.txt', kind: 'text',
  text: 'Cloud settled in the valley before sunrise. From the upper ridge, only the higher peaks were visible.',
};
const image: Sample = { name: 'Ridgeline.png', kind: 'image' };

const samples: Record<Location, readonly Sample[]> = {
  Home: [
    { name: 'Documents', kind: 'folder', location: 'Documents' },
    { name: 'Pictures', kind: 'folder', location: 'Pictures' },
    notes,
    image,
  ],
  Documents: [notes],
  Pictures: [image],
  Desktop: [],
  Library: [],
};

const kinds = { folder: 'Folder', text: 'Text document', image: 'PNG image' };
const icons = { folder: Folder, text: FileText, image: ImageIcon };

export default function FilesWindow() {
  const [location, setLocation] = useState<Location>('Home');
  const [selection, setSelection] = useState<Sample>(notes);
  const [folder, setFolder] = useState<string | null>(null);
  const [desktopSelection, setDesktopSelection] = useState<string>();
  const desktopItems = useDesktop((state) => state.items);
  const request = useFileNavigation((state) => state.request);
  useEffect(() => {
    if (!request) return;
    const item = useDesktop.getState().items.find(({ id }) => id === request.id);
    if (item) {
      setLocation('Desktop');
      setFolder(item.kind === 'folder' ? item.id : item.parent);
      setDesktopSelection(item.kind === 'text' ? item.id : undefined);
    }
    useFileNavigation.setState({ request: undefined });
  }, [request]);
  const currentFolder = desktopItems.find(({ id }) => id === folder);
  const desktopEntries = desktopItems.filter(({ parent }) => parent === (currentFolder?.id ?? null));
  const preview = desktopEntries.find(({ id }) => id === desktopSelection);
  const entries = samples[location];
  const itemCount = location === 'Desktop' ? desktopEntries.length : entries.length;

  function navigate(next: Location) {
    setLocation(next);
    setSelection(next === 'Home' ? notes : samples[next][0] ?? notes);
    setFolder(null);
    setDesktopSelection(undefined);
  }

  function activate(entry: Sample) {
    if (entry.kind === 'folder') navigate(entry.location);
    else setSelection(entry);
  }

  return (
    <>

    <div className="file-body">
      <nav className="locations" aria-label="File locations">
        <p>Places</p>
        {locations.map((name) => {
          const Icon = name === 'Home' ? HardDrive : name === 'Pictures' ? ImageIcon : Folder;
          return (
            <button key={name} type="button" aria-current={name === location ? 'page' : undefined} onClick={() => navigate(name)}>
              <Icon size={16} aria-hidden="true" /> {name}
            </button>
          );
        })}
      </nav>

      <div className="file-main">
        {location === 'Library' ? <FilesLibrary /> : <>
        <nav className="breadcrumb" aria-label="Folder path">
          {location === 'Desktop' ? (
            <><button type="button" onClick={() => { setFolder(currentFolder?.parent ?? null); setDesktopSelection(undefined); }}>{currentFolder ? 'Up' : 'Desktop'}</button>
              {currentFolder && <><ChevronRight size={13} aria-hidden="true" /><span>{currentFolder.name}</span></>}</>
          ) : location === 'Home' ? <span>Home</span> : (
            <><button type="button" onClick={() => navigate('Home')}>Home</button><ChevronRight size={13} aria-hidden="true" /><span>{location}</span></>
          )}
        </nav>

        <ul className="file-list" aria-label={location + ' items'}>
          {location === 'Desktop' ? desktopEntries.map((entry) => (
            <li key={entry.id}>
              <button type="button" className="file-row"
                aria-pressed={entry.kind === 'text' ? entry.id === desktopSelection : undefined}
                onClick={() => {
                  if (entry.kind === 'folder') { setFolder(entry.id); setDesktopSelection(undefined); }
                  else setDesktopSelection(entry.id);
                }}>
                {entry.kind === 'folder' ? <Folder size={18} /> : <FileText size={18} />}
                <span>{entry.name}</span><small>{kinds[entry.kind]}</small>
              </button>
            </li>
          )) : entries.map((entry) => {
            const Icon = icons[entry.kind];
            return (
              <li key={entry.name}>
                <button type="button" className="file-row"
                  aria-pressed={entry.kind === 'folder' ? undefined : entry === selection}
                  onClick={() => activate(entry)}>
                  <Icon size={18} aria-hidden="true" />
                  <span>{entry.name}</span>
                  <small>{kinds[entry.kind]}</small>
                  {entry.kind === 'folder' && <ChevronRight className="row-arrow" size={14} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul></>}
      </div>

      {location === 'Library' ? null : location === 'Desktop' ? (
        <aside className="file-preview" aria-label="File preview">
          <p className="preview-label">Preview</p>
          {preview ? <><strong>{preview.name}</strong><p className="desktop-file-preview">{preview.text || 'Empty document'}</p></> :
            <small>{itemCount ? 'Select a text file to preview it.' : 'This folder is empty.'}</small>}
        </aside>
      ) : selection.kind !== 'folder' && (
        <aside className="file-preview" aria-label="File preview">
          <p className="preview-label">Preview</p>
          {selection.kind === 'text' ? (
            <div className="text-sheet"><h1>Field notes</h1><p>{selection.text}</p></div>
          ) : (
            <Image src="/ridgeline.png" alt="Granite ridges above a misty valley" width={1536} height={1024} className="image-preview" />
          )}
          <strong>{selection.name}</strong>
          <small>{kinds[selection.kind]}</small>
        </aside>
      )}
    </div>

    <footer className="file-status" hidden={location === 'Library'}><span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span><span>{location === 'Library' ? 'File library' : location === 'Desktop' ? 'Virtual desktop' : 'Sample files'}</span></footer>
    </>
  );
}
