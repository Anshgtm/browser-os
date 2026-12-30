'use client';

import Image from 'next/image';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderOpen,
  HardDrive,
  ImageIcon,
  LayoutGrid,
  List,
  Monitor,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { AppProps } from '../system/applications';
import { useDesktop } from '../system/desktop-state';
import { useFileNavigation } from '../system/file-navigation';
import { FilesLibrary } from './files-library';

const locations = ['Home', 'Documents', 'Pictures', 'Desktop', 'Library'] as const;
type Location = (typeof locations)[number];
type ViewMode = 'grid' | 'list';

type Sample =
  | { name: string; kind: 'folder'; location: Location }
  | { name: string; kind: 'text'; text: string }
  | { name: string; kind: 'image' };

interface HistoryEntry {
  location: Location;
  folder: string | null;
}

const notes: Sample = {
  name: 'Field notes.txt',
  kind: 'text',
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

const kinds = { folder: 'Folder', text: 'Text document', image: 'PNG image' } as const;

const sidebarIcons: Record<Location, typeof HardDrive> = {
  Home: HardDrive,
  Documents: FileText,
  Pictures: ImageIcon,
  Desktop: Monitor,
  Library: FolderOpen,
};

const FolderThumb = ({ size = 56 }: { size?: number }) => (
  <img
    src="/thanas/icons/folder-icon.png"
    alt=""
    width={size}
    height={size}
    className="object-contain shrink-0 pointer-events-none select-none"
    style={{ width: size, height: size }}
  />
);

const DocumentThumb = ({ size = 50 }: { size?: number }) => (
  <img
    src="/thanas/icons/document-icon.png"
    alt=""
    width={size}
    height={size}
    className="object-contain shrink-0 pointer-events-none select-none"
    style={{ width: size, height: size }}
  />
);

export default function FilesWindow(_props?: AppProps) {
  const [navHistory, setNavHistory] = useState<HistoryEntry[]>([{ location: 'Home', folder: null }]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [view, setView] = useState<ViewMode>('grid');
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<Sample>(notes);
  const [desktopSelection, setDesktopSelection] = useState<string>();

  const desktopItems = useDesktop((state) => state.items);
  const request = useFileNavigation((state) => state.request);

  const currentNav = navHistory[historyIndex] ?? { location: 'Home', folder: null };
  const { location, folder } = currentNav;

  function pushNav(next: HistoryEntry) {
    setNavHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      const last = sliced[sliced.length - 1];
      if (last && last.location === next.location && last.folder === next.folder) return sliced;
      return [...sliced, next];
    });
    setHistoryIndex((idx) => {
      const last = navHistory[idx];
      if (last && last.location === next.location && last.folder === next.folder) return idx;
      return idx + 1;
    });
  }

  useEffect(() => {
    if (!request) return;
    const item = useDesktop.getState().items.find(({ id }) => id === request.id);
    if (item) {
      const targetFolder = item.kind === 'folder' ? item.id : item.parent;
      setNavHistory((prev) => [...prev.slice(0, historyIndex + 1), { location: 'Desktop', folder: targetFolder }]);
      setHistoryIndex((idx) => idx + 1);
      setDesktopSelection(item.kind === 'text' ? item.id : undefined);
      setQuery('');
    }
    useFileNavigation.setState({ request: undefined });
  }, [request, historyIndex]);

  const currentFolder = desktopItems.find(({ id }) => id === folder);
  const desktopEntries = useMemo(
    () => desktopItems.filter(({ parent }) => parent === (currentFolder?.id ?? null)),
    [desktopItems, currentFolder],
  );
  const rawSampleEntries = samples[location];

  const trimmedQuery = query.trim().toLowerCase();
  const filteredDesktopEntries = useMemo(
    () => (trimmedQuery ? desktopEntries.filter((entry) => entry.name.toLowerCase().includes(trimmedQuery)) : desktopEntries),
    [desktopEntries, trimmedQuery],
  );
  const filteredSampleEntries = useMemo(
    () => (trimmedQuery ? rawSampleEntries.filter((entry) => entry.name.toLowerCase().includes(trimmedQuery)) : rawSampleEntries),
    [rawSampleEntries, trimmedQuery],
  );

  const preview = desktopEntries.find(({ id }) => id === desktopSelection);
  const itemCount = location === 'Desktop' ? filteredDesktopEntries.length : filteredSampleEntries.length;

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < navHistory.length - 1;

  function goBack() {
    if (!canGoBack) return;
    setHistoryIndex(historyIndex - 1);
    setDesktopSelection(undefined);
    setQuery('');
  }

  function goForward() {
    if (!canGoForward) return;
    setHistoryIndex(historyIndex + 1);
    setDesktopSelection(undefined);
    setQuery('');
  }

  function navigate(next: Location) {
    pushNav({ location: next, folder: null });
    setSelection(next === 'Home' ? notes : samples[next][0] ?? notes);
    setDesktopSelection(undefined);
    setQuery('');
  }

  function openDesktopFolder(folderId: string | null) {
    pushNav({ location: 'Desktop', folder: folderId });
    setDesktopSelection(undefined);
    setQuery('');
  }

  function activateSample(entry: Sample) {
    if (entry.kind === 'folder') navigate(entry.location);
    else setSelection(entry);
  }

  const headerTitle = location === 'Desktop' && currentFolder ? currentFolder.name : location;

  return (
    <div
      className="h-full w-full flex overflow-hidden select-none bg-white/95 dark:bg-[#1c1c1e]/95 text-neutral-900 dark:text-neutral-100"
      style={{ fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
    >
      {/* Frosted Translucent Sidebar — top padding clears floating macOS traffic lights */}
      <nav
        aria-label="File locations"
        className="w-44 sm:w-48 shrink-0 pt-11 px-2.5 pb-3 border-r border-black/10 dark:border-white/10 bg-[#f0efe9]/85 dark:bg-[#1f1e21]/90 backdrop-blur-xl flex flex-col overflow-y-auto thin-scrollbar"
      >
        <p className="text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-white/45 px-2.5 mb-1.5">
          Favorites
        </p>
        <div className="space-y-0.5">
          {locations.map((name) => {
            const Icon = sidebarIcons[name];
            const isActive = name === location;
            return (
              <button
                key={name}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => navigate(name)}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#007aff] dark:bg-[#0a84ff]/85 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-white/85 hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{name}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Unified Toolbar */}
        <header className="h-11 shrink-0 flex items-center gap-2 px-3 border-b border-black/10 dark:border-white/10 bg-[#f7f6f2]/85 dark:bg-[#252528]/85 backdrop-blur-xl">
          {/* Back / Forward */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={goBack}
              disabled={!canGoBack}
              aria-label="Back"
              className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-700 dark:text-white/85 hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goForward}
              disabled={!canGoForward}
              aria-label="Forward"
              className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-700 dark:text-white/85 hover:bg-black/[0.06] dark:hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Title / Path Breadcrumb */}
          <nav aria-label="Folder path" className="flex-1 flex items-center gap-1 min-w-0 text-[13px] font-semibold text-neutral-800 dark:text-white/90">
            {location === 'Desktop' && currentFolder ? (
              <>
                <button
                  type="button"
                  onClick={() => openDesktopFolder(currentFolder.parent ?? null)}
                  className="text-neutral-500 dark:text-white/55 hover:text-neutral-900 dark:hover:text-white font-medium shrink-0 transition-colors"
                >
                  {currentFolder.parent ? 'Up' : 'Desktop'}
                </button>
                <ChevronRight className="h-3.5 w-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{currentFolder.name}</span>
              </>
            ) : (
              <span className="truncate">{headerTitle}</span>
            )}
          </nav>

          {/* Grid / List View Switcher */}
          {location !== 'Library' && (
            <div className="flex items-center gap-0.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.08] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setView('grid')}
                aria-label="Grid view"
                aria-pressed={view === 'grid'}
                className={`flex h-6 w-7 items-center justify-center rounded-md transition-colors ${
                  view === 'grid'
                    ? 'bg-white dark:bg-white/20 text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-500 dark:text-white/55 hover:text-neutral-800 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                aria-label="List view"
                aria-pressed={view === 'list'}
                className={`flex h-6 w-7 items-center justify-center rounded-md transition-colors ${
                  view === 'list'
                    ? 'bg-white dark:bg-white/20 text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-500 dark:text-white/55 hover:text-neutral-800 dark:hover:text-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Search input */}
          {location !== 'Library' && (
            <div className="hidden sm:flex w-36 md:w-44 shrink-0 items-center gap-1.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.08] px-2 py-1">
              <Search className="h-3.5 w-3.5 text-neutral-500 dark:text-white/45 shrink-0" />
              <input
                type="search"
                aria-label="Search files"
                placeholder="Search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 min-w-0 bg-transparent outline-none text-[12px] text-neutral-900 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-white/45"
              />
            </div>
          )}
        </header>

        {/* Body */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {location === 'Library' ? (
            <div className="flex-1 overflow-auto min-w-0 thin-scrollbar">
              <FilesLibrary />
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto min-w-0 p-4 thin-scrollbar">
                {location === 'Desktop' ? (
                  filteredDesktopEntries.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-[12.5px] text-neutral-500 dark:text-white/45">
                      {trimmedQuery ? 'No matching items.' : 'This folder is empty.'}
                    </div>
                  ) : view === 'grid' ? (
                    <ul aria-label="Desktop items" className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2 content-start">
                      {filteredDesktopEntries.map((entry) => {
                        const isSelected = entry.kind === 'text' && entry.id === desktopSelection;
                        return (
                          <li key={entry.id}>
                            <button
                              type="button"
                              aria-pressed={entry.kind === 'text' ? isSelected : undefined}
                              onClick={() => {
                                if (entry.kind === 'folder') openDesktopFolder(entry.id);
                                else setDesktopSelection(entry.id);
                              }}
                              className={`w-full flex flex-col items-center gap-1.5 rounded-xl p-2 transition-colors ${
                                isSelected
                                  ? 'bg-[#007aff]/20 dark:bg-[#0a84ff]/30 ring-1 ring-[#007aff]/50'
                                  : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                              }`}
                            >
                              {entry.kind === 'folder' ? <FolderThumb size={56} /> : <DocumentThumb size={48} />}
                              <span
                                className={`text-[12px] text-center leading-tight line-clamp-2 w-full rounded px-1 ${
                                  isSelected ? 'bg-[#007aff] text-white' : 'text-neutral-800 dark:text-neutral-100'
                                }`}
                              >
                                {entry.name}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="space-y-0.5">
                      <div className="grid grid-cols-[1fr_110px] px-2.5 pb-1.5 text-[11px] font-medium text-neutral-500 dark:text-white/45 border-b border-black/[0.06] dark:border-white/[0.08]">
                        <span>Name</span>
                        <span className="text-right">Kind</span>
                      </div>
                      <ul aria-label="Desktop items" className="pt-1 space-y-0.5">
                        {filteredDesktopEntries.map((entry) => {
                          const isSelected = entry.kind === 'text' && entry.id === desktopSelection;
                          return (
                            <li key={entry.id}>
                              <button
                                type="button"
                                aria-pressed={entry.kind === 'text' ? isSelected : undefined}
                                onClick={() => {
                                  if (entry.kind === 'folder') openDesktopFolder(entry.id);
                                  else setDesktopSelection(entry.id);
                                }}
                                className={`w-full grid grid-cols-[1fr_110px] items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] text-left transition-colors ${
                                  isSelected
                                    ? 'bg-[#007aff] text-white'
                                    : 'text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  {entry.kind === 'folder' ? <FolderThumb size={20} /> : <DocumentThumb size={18} />}
                                  <span className="truncate">{entry.name}</span>
                                </span>
                                <span className={`text-[11.5px] text-right truncate ${isSelected ? 'text-white/85' : 'text-neutral-500 dark:text-white/50'}`}>
                                  {kinds[entry.kind]}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )
                ) : filteredSampleEntries.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-[12.5px] text-neutral-500 dark:text-white/45">
                    {trimmedQuery ? 'No matching items.' : 'This folder is empty.'}
                  </div>
                ) : view === 'grid' ? (
                  <ul aria-label={location + ' items'} className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2 content-start">
                    {filteredSampleEntries.map((entry) => {
                      const isSelected = entry.kind !== 'folder' && entry === selection;
                      return (
                        <li key={entry.name}>
                          <button
                            type="button"
                            aria-pressed={entry.kind === 'folder' ? undefined : isSelected}
                            onClick={() => activateSample(entry)}
                            className={`w-full flex flex-col items-center gap-1.5 rounded-xl p-2 transition-colors ${
                              isSelected
                                ? 'bg-[#007aff]/20 dark:bg-[#0a84ff]/30 ring-1 ring-[#007aff]/50'
                                : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            {entry.kind === 'folder' ? (
                              <FolderThumb size={56} />
                            ) : entry.kind === 'image' ? (
                              <div className="flex h-[52px] w-[62px] items-center justify-center overflow-hidden rounded-md border border-black/10 dark:border-white/15 bg-black/5 shadow-xs">
                                <Image
                                  src="/ridgeline.png"
                                  alt=""
                                  width={120}
                                  height={80}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <DocumentThumb size={48} />
                            )}
                            <span
                              className={`text-[12px] text-center leading-tight line-clamp-2 w-full rounded px-1 ${
                                isSelected ? 'bg-[#007aff] text-white' : 'text-neutral-800 dark:text-neutral-100'
                              }`}
                            >
                              {entry.name}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="space-y-0.5">
                    <div className="grid grid-cols-[1fr_110px] px-2.5 pb-1.5 text-[11px] font-medium text-neutral-500 dark:text-white/45 border-b border-black/[0.06] dark:border-white/[0.08]">
                      <span>Name</span>
                      <span className="text-right">Kind</span>
                    </div>
                    <ul aria-label={location + ' items'} className="pt-1 space-y-0.5">
                      {filteredSampleEntries.map((entry) => {
                        const isSelected = entry.kind !== 'folder' && entry === selection;
                        return (
                          <li key={entry.name}>
                            <button
                              type="button"
                              aria-pressed={entry.kind === 'folder' ? undefined : isSelected}
                              onClick={() => activateSample(entry)}
                              className={`w-full grid grid-cols-[1fr_110px] items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] text-left transition-colors ${
                                isSelected
                                  ? 'bg-[#007aff] text-white'
                                  : 'text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                {entry.kind === 'folder' ? <FolderThumb size={20} /> : <DocumentThumb size={18} />}
                                <span className="truncate">{entry.name}</span>
                              </span>
                              <span className={`text-[11.5px] text-right truncate flex items-center justify-end gap-1 ${isSelected ? 'text-white/85' : 'text-neutral-500 dark:text-white/50'}`}>
                                {kinds[entry.kind]}
                                {entry.kind === 'folder' && <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right Preview Inspector Pane */}
              {location === 'Desktop' ? (
                <aside
                  aria-label="File preview"
                  className="hidden md:flex w-52 lg:w-56 shrink-0 flex-col gap-3 border-l border-black/10 dark:border-white/10 bg-[#f6f5f0]/80 dark:bg-[#222225]/85 p-4 overflow-y-auto thin-scrollbar"
                >
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-white/45">
                    Preview
                  </p>
                  {preview ? (
                    <>
                      <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1a1a1d] p-3 text-[12px] leading-relaxed text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-words min-h-[120px] shadow-xs">
                        {preview.text || 'Empty document'}
                      </div>
                      <div>
                        <strong className="block text-[12.5px] font-semibold break-words">{preview.name}</strong>
                        <small className="block text-[11px] text-neutral-500 dark:text-white/50 mt-0.5">
                          Text document · {preview.text.length} chars
                        </small>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                      <FolderThumb size={48} />
                      <small className="text-[11.5px] text-neutral-500 dark:text-white/45">
                        {itemCount ? 'Select a text file to preview it.' : 'This folder is empty.'}
                      </small>
                    </div>
                  )}
                </aside>
              ) : (
                selection.kind !== 'folder' && (
                  <aside
                    aria-label="File preview"
                    className="hidden md:flex w-52 lg:w-56 shrink-0 flex-col gap-3 border-l border-black/10 dark:border-white/10 bg-[#f6f5f0]/80 dark:bg-[#222225]/85 p-4 overflow-y-auto thin-scrollbar"
                  >
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-white/45">
                      Preview
                    </p>
                    {selection.kind === 'text' ? (
                      <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1a1a1d] p-3.5 shadow-xs">
                        <h3 className="text-[15px] font-serif font-semibold mb-1.5 text-neutral-900 dark:text-white">
                          Field notes
                        </h3>
                        <p className="text-[11.5px] leading-relaxed font-serif text-neutral-700 dark:text-neutral-300">
                          {selection.text}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10 shadow-xs">
                        <Image
                          src="/ridgeline.png"
                          alt="Granite ridges above a misty valley"
                          width={1536}
                          height={1024}
                          className="block w-full h-auto"
                        />
                      </div>
                    )}
                    <div>
                      <strong className="block text-[12.5px] font-semibold break-words">{selection.name}</strong>
                      <small className="block text-[11px] text-neutral-500 dark:text-white/50 mt-0.5">
                        {kinds[selection.kind]}
                      </small>
                    </div>
                  </aside>
                )
              )}
            </>
          )}
        </div>

        {/* Subtle Bottom Status Bar */}
        {location !== 'Library' && (
          <footer className="h-7 shrink-0 flex items-center justify-between px-3 border-t border-black/10 dark:border-white/10 bg-[#f7f6f2]/80 dark:bg-[#222225]/80 text-[11px] text-neutral-500 dark:text-white/50">
            <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
            <span>{location === 'Desktop' ? 'Virtual desktop' : 'Sample files'}</span>
          </footer>
        )}
      </div>
    </div>
  );
}
