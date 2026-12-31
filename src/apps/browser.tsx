import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  ExternalLink,
  Globe,
  History,
  Home,
  Loader2,
  Lock,
  Plus,
  RotateCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStorage } from './app-storage';
import { useSystemPreferences } from '../system/preferences';

const START_PAGE = 'strata://start';

interface Tab {
  id: string;
  url: string;
  title: string;
  loading: boolean;
  history: string[];
  histIdx: number;
}

interface FavoriteTile {
  title: string;
  url: string;
  gradient: string;
  letter: string;
}

const DEFAULT_FAVORITES: FavoriteTile[] = [
  { title: 'Wikipedia', url: 'https://en.wikipedia.org', gradient: 'from-slate-500 to-slate-700', letter: 'W' },
  { title: 'MDN Docs', url: 'https://developer.mozilla.org', gradient: 'from-blue-500 to-indigo-600', letter: 'M' },
  { title: 'Archive.org', url: 'https://archive.org', gradient: 'from-amber-500 to-orange-600', letter: 'A' },
  { title: 'OpenStreetMap', url: 'https://www.openstreetmap.org', gradient: 'from-emerald-500 to-teal-600', letter: 'O' },
  { title: 'GitHub', url: 'https://github.com', gradient: 'from-neutral-700 to-neutral-900', letter: 'G' },
  { title: 'Next.js', url: 'https://nextjs.org', gradient: 'from-zinc-600 to-black', letter: 'N' },
  { title: 'DuckDuckGo', url: 'https://duckduckgo.com', gradient: 'from-orange-500 to-red-500', letter: 'D' },
  { title: 'BBC News', url: 'https://www.bbc.com/news', gradient: 'from-rose-600 to-red-700', letter: 'B' },
];

function webAddress(text: string): string {
  const value = text.trim();
  if (!value) return '';
  if (value === START_PAGE || value.toLowerCase() === 'start' || value.toLowerCase() === 'favorites') {
    return START_PAGE;
  }
  if (!/^[a-z][a-z\d+.-]*:/i.test(value) && !/^[^\s]+\.[^\s]+$/.test(value)) {
    return 'https://duckduckgo.com/?q=' + encodeURIComponent(value);
  }
  const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : 'https://' + value);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Use an HTTP or HTTPS address.');
  }
  return url.href;
}

function hostLabel(url: string): string {
  if (url === START_PAGE) return 'Start Page';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function makeTab(url = START_PAGE): Tab {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    url,
    title: hostLabel(url),
    loading: false,
    history: [url],
    histIdx: 0,
  };
}

export default function BrowserApp() {
  const theme = useSystemPreferences((state) => state.theme);
  const dark = theme === 'dark';

  const [history, setHistory, historyUnavailable] = useAppStorage<string[]>('strata-browser-history', []);
  const [bookmarks, setBookmarks, bookmarksUnavailable] = useAppStorage<string[]>('strata-browser-bookmarks', []);
  const [tabs, setTabs] = useState<Tab[]>(() => [makeTab()]);
  const [closedTabs, setClosedTabs] = useState<Tab[]>([]);
  const [activeId, setActiveId] = useState<string>(() => tabs[0].id);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [frameKey, setFrameKey] = useState(0);
  const [showEmbedTip, setShowEmbedTip] = useState(false);
  const addressInput = useRef<HTMLInputElement>(null);

  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const isStartPage = active.url === START_PAGE;
  const isBookmarked = !isStartPage && bookmarks.includes(active.url);
  const unavailable = historyUnavailable || bookmarksUnavailable;

  useEffect(() => {
    setInput(active.url === START_PAGE ? '' : active.url);
    setShowEmbedTip(false);
    setError('');
  }, [active.id, active.url]);

  // Show a gentle external-open fallback card if an embedded site appears slow/blocked
  useEffect(() => {
    if (isStartPage || !active.loading) return;
    const timer = window.setTimeout(() => setShowEmbedTip(true), 4000);
    return () => window.clearTimeout(timer);
  }, [isStartPage, active.loading, active.url]);

  const recordHistory = useCallback(
    (url: string) => {
      if (url === START_PAGE) return;
      setHistory((prev) => [url, ...prev.filter((entry) => entry !== url)].slice(0, 30));
    },
    [setHistory],
  );

  const navigate = useCallback(
    (raw: string) => {
      try {
        const url = webAddress(raw);
        if (!url) return;
        setError('');
        setShowEmbedTip(false);
        recordHistory(url);
        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== active.id) return t;
            const nextHist = t.history.slice(0, t.histIdx + 1).concat(url);
            return {
              ...t,
              url,
              title: hostLabel(url),
              loading: url !== START_PAGE,
              history: nextHist,
              histIdx: nextHist.length - 1,
            };
          }),
        );
        setFrameKey((k) => k + 1);
      } catch {
        setError('Enter a valid HTTP or HTTPS address or a search term.');
      }
    },
    [active.id, recordHistory],
  );

  const goBack = () => {
    if (active.histIdx <= 0) return;
    const idx = active.histIdx - 1;
    const url = active.history[idx];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === active.id
          ? { ...t, url, histIdx: idx, title: hostLabel(url), loading: url !== START_PAGE }
          : t,
      ),
    );
  };

  const goForward = () => {
    if (active.histIdx >= active.history.length - 1) return;
    const idx = active.histIdx + 1;
    const url = active.history[idx];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === active.id
          ? { ...t, url, histIdx: idx, title: hostLabel(url), loading: url !== START_PAGE }
          : t,
      ),
    );
  };

  const reload = () => {
    if (isStartPage) return;
    setShowEmbedTip(false);
    setTabs((prev) => prev.map((t) => (t.id === active.id ? { ...t, loading: true } : t)));
    setFrameKey((k) => k + 1);
  };

  const addTab = () => {
    const next = makeTab();
    setTabs((prev) => [...prev, next]);
    setActiveId(next.id);
  };

  const closeTab = (id: string) => {
    const closing = tabs.find((tab) => tab.id === id);
    if (closing) setClosedTabs((previous) => [...previous.slice(-9), closing]);
    setTabs((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        const fresh = makeTab();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === active.id) {
        setActiveId(next[next.length - 1].id);
      }
      return next;
    });
  };

  const toggleBookmark = () => {
    if (isStartPage) return;
    setBookmarks((prev) =>
      prev.includes(active.url)
        ? prev.filter((url) => url !== active.url)
        : [active.url, ...prev],
    );
  };

  useEffect(() => {
    const onShortcut = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id;
      switch (id) {
        case 'browser-new-tab': addTab(); break;
        case 'browser-close-tab': closeTab(active.id); break;
        case 'browser-reopen-tab': {
          const closed = closedTabs.at(-1);
          if (closed) {
            setClosedTabs((previous) => previous.slice(0, -1));
            setTabs((previous) => [...previous, closed]);
            setActiveId(closed.id);
          }
          break;
        }
        case 'browser-next-tab': {
          const index = tabs.findIndex((tab) => tab.id === active.id);
          setActiveId(tabs[(index + 1) % tabs.length].id);
          break;
        }
        case 'browser-previous-tab': {
          const index = tabs.findIndex((tab) => tab.id === active.id);
          setActiveId(tabs[(index - 1 + tabs.length) % tabs.length].id);
          break;
        }
        default: {
          if (id?.startsWith('browser-tab-')) {
            const index = Number(id.slice('browser-tab-'.length)) - 1;
            if (tabs[index]) setActiveId(tabs[index].id);
          }
          break;
        }
        case 'browser-address': addressInput.current?.focus(); addressInput.current?.select(); break;
        case 'browser-reload': reload(); break;
        case 'browser-back': goBack(); break;
        case 'browser-forward': goForward(); break;
        case 'browser-bookmark': toggleBookmark(); break;
      }
    };
    window.addEventListener('strata:browser-shortcut', onShortcut);
    return () => window.removeEventListener('strata:browser-shortcut', onShortcut);
  }, [active.id, addTab, closeTab, closedTabs, goBack, goForward, reload, tabs, toggleBookmark]);

  const openExternal = (url = active.url) => {
    if (url === START_PAGE) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className={`h-full w-full flex flex-col overflow-hidden ${
        dark
          ? 'dark bg-[#141418] text-neutral-100'
          : 'bg-[#f4f5f7] text-neutral-900'
      }`}
    >
      {/* Unified Translucent Top Toolbar (clearance for integrated traffic lights) */}
      <header className="shrink-0 flex items-center gap-1.5 pl-[80px] pr-3 h-12 border-b border-black/10 dark:border-white/10 bg-white/75 dark:bg-neutral-900/75 backdrop-blur-2xl">
        <ToolbarBtn onClick={goBack} disabled={active.histIdx <= 0} label="Back">
          <ArrowLeft className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={goForward}
          disabled={active.histIdx >= active.history.length - 1}
          label="Forward"
        >
          <ArrowRight className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => navigate(START_PAGE)} label="Start Page">
          <Home className="w-3.5 h-3.5" />
        </ToolbarBtn>

        {/* Rounded Liquid-Glass URL Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(input);
          }}
          className="flex-1 max-w-[600px] mx-auto flex items-center gap-2 h-8 px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] ring-1 ring-black/[0.08] dark:ring-white/[0.1] focus-within:ring-2 focus-within:ring-blue-500/60 focus-within:bg-white dark:focus-within:bg-neutral-800/90 transition-all"
        >
          {active.loading ? (
            <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin shrink-0" />
          ) : isStartPage ? (
            <Compass className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          )}
          <input
            ref={addressInput}
            aria-label="Web address or search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search or enter website name"
            className="flex-1 bg-transparent outline-none text-[12.5px] min-w-0 placeholder:text-neutral-500 dark:placeholder:text-neutral-400"
          />
          {!isStartPage && (
            <>
              <button
                type="button"
                onClick={toggleBookmark}
                title={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
                className={`p-1 rounded-md transition-colors ${
                  isBookmarked
                    ? 'text-blue-500'
                    : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                onClick={reload}
                title="Reload"
                aria-label="Reload page"
                className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </form>

        <ToolbarBtn onClick={() => openExternal()} disabled={isStartPage} label="Open in external browser">
          <ExternalLink className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={addTab} label="New Tab">
          <Plus className="w-4 h-4" />
        </ToolbarBtn>
      </header>

      {/* Safari Tab Strip */}
      <div className="shrink-0 flex items-center gap-1 px-2.5 h-8 border-b border-black/[0.07] dark:border-white/[0.07] bg-black/[0.03] dark:bg-black/25 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isCurrent = tab.id === active.id;
          return (
            <div
              key={tab.id}
              onClick={() => setActiveId(tab.id)}
              role="tab"
              aria-selected={isCurrent}
              className={`group flex items-center gap-2 px-3 h-6 rounded-md text-[11.5px] min-w-[110px] max-w-[200px] flex-1 cursor-pointer transition-all ${
                isCurrent
                  ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-xs ring-1 ring-black/[0.06] dark:ring-white/[0.08] font-medium'
                  : 'text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              {tab.loading ? (
                <Loader2 className="w-3 h-3 animate-spin text-blue-500 shrink-0" />
              ) : (
                <Globe className="w-3 h-3 shrink-0 opacity-65" />
              )}
              <span className="truncate flex-1">{tab.title}</span>
              <button
                type="button"
                aria-label={`Close ${tab.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-black/10 dark:hover:bg-white/15 rounded p-0.5 transition-opacity"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="px-4 py-1.5 text-[12px] bg-red-500/15 text-red-600 dark:text-red-300 border-b border-red-500/20">
          {error}
        </div>
      )}

      {/* Viewport */}
      <div className="flex-1 min-h-0 relative overflow-hidden">
        {isStartPage ? (
          <div className="h-full overflow-y-auto thin-scrollbar px-6 py-10">
            <div className="max-w-2xl mx-auto">
              <div className="text-center mb-8">
                <h1 className="text-[28px] font-bold tracking-tight">Favorites</h1>
                <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 mt-1">
                  Quick links, bookmarks, and history stored locally in Strata.
                </p>
              </div>

              {/* Rounded Glass Favorite Tiles */}
              <div className="grid grid-cols-4 gap-5 mb-10">
                {DEFAULT_FAVORITES.map((fav) => (
                  <button
                    key={fav.url}
                    type="button"
                    onClick={() => navigate(fav.url)}
                    className="flex flex-col items-center gap-2 group"
                  >
                    <div
                      className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${fav.gradient} text-white flex items-center justify-center text-[22px] font-bold shadow-md ring-1 ring-white/25 group-hover:scale-105 group-hover:shadow-lg transition-all`}
                    >
                      {fav.letter}
                    </div>
                    <span className="text-[12px] text-neutral-700 dark:text-neutral-300 truncate max-w-full">
                      {fav.title}
                    </span>
                  </button>
                ))}
              </div>

              {/* Saved Bookmarks */}
              <section className="mb-7">
                <div className="flex items-center gap-2 mb-2.5 px-1">
                  <BookOpen className="w-4 h-4 text-blue-500" />
                  <h2 className="text-[14px] font-semibold">Bookmarks</h2>
                </div>
                {bookmarks.length > 0 ? (
                  <div className="rounded-2xl bg-white/75 dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] divide-y divide-black/[0.05] dark:divide-white/[0.06] overflow-hidden">
                    {bookmarks.map((url) => (
                      <div key={url} className="flex items-center gap-3 px-4 py-2.5 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                        <Globe className="w-4 h-4 text-neutral-400 shrink-0" />
                        <button
                          type="button"
                          onClick={() => navigate(url)}
                          className="flex-1 text-left text-[12.5px] truncate hover:text-blue-500 transition-colors"
                        >
                          {url}
                        </button>
                        <button
                          type="button"
                          onClick={() => openExternal(url)}
                          title="Open externally"
                          className="p-1 text-neutral-400 hover:text-blue-500"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setBookmarks((prev) => prev.filter((u) => u !== url))}
                          title="Remove bookmark"
                          className="p-1 text-neutral-400 hover:text-red-500"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-neutral-500 dark:text-neutral-400 px-1">
                    No bookmarks yet. Click the bookmark icon in the address bar while visiting a page.
                  </p>
                )}
              </section>

              {/* History */}
              <section>
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-blue-500" />
                    <h2 className="text-[14px] font-semibold">History</h2>
                  </div>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHistory([])}
                      className="inline-flex items-center gap-1 text-[11.5px] text-neutral-500 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  )}
                </div>
                {history.length > 0 ? (
                  <div className="rounded-2xl bg-white/75 dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.08] divide-y divide-black/[0.05] dark:divide-white/[0.06] overflow-hidden">
                    {history.map((url) => (
                      <div key={url} className="flex items-center gap-3 px-4 py-2 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                        <button
                          type="button"
                          onClick={() => navigate(url)}
                          className="flex-1 text-left text-[12.5px] truncate hover:text-blue-500 transition-colors"
                        >
                          {url}
                        </button>
                        <button
                          type="button"
                          onClick={() => openExternal(url)}
                          title="Open externally"
                          className="p-1 text-neutral-400 hover:text-blue-500"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-neutral-500 dark:text-neutral-400 px-1">
                    No history yet.
                  </p>
                )}
              </section>

              {unavailable && (
                <p role="alert" className="mt-5 text-[12px] text-amber-600 dark:text-amber-400">
                  History could not be saved to this browser.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full h-full relative bg-white">
            <iframe
              key={`${active.id}-${frameKey}-${active.url}`}
              src={active.url}
              title={active.title}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="no-referrer-when-downgrade"
              onLoad={() =>
                setTabs((prev) =>
                  prev.map((t) => (t.id === active.id ? { ...t, loading: false } : t)),
                )
              }
              className="w-full h-full border-0 bg-white"
            />

            {/* External-open fallback pill when a site blocks iframe embedding */}
            <div
              className={`absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-full bg-neutral-900/85 text-white backdrop-blur-xl shadow-xl ring-1 ring-white/15 text-[12px] transition-opacity ${
                showEmbedTip ? 'opacity-100' : 'opacity-85 hover:opacity-100'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate max-w-[260px]">
                Blank page? Some sites block embedding.
              </span>
              <button
                type="button"
                onClick={() => openExternal()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500 hover:bg-blue-600 text-white font-medium shrink-0 transition-colors"
              >
                Open Externally
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ToolbarBtn({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="w-7 h-7 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] disabled:opacity-30 disabled:pointer-events-none transition-colors shrink-0"
    >
      {children}
    </button>
  );
}
