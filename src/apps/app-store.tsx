import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Download,
  Globe,
  Layers,
  Palette,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { IoCloudDownloadOutline } from 'react-icons/io5';
import {
  applicationCatalog,
  applicationCategories,
  applications,
  isCoreApp,
  type AppCategory,
} from '../system/applications';
import { setAppInstalled } from '../system/app-installation';
import { useDesktop } from '../system/desktop-state';
import { useSystemPreferences } from '../system/preferences';
import { useWindows } from '../system/windows';
import { ThanasAppIcon } from '../desktop/thanas-app-icon';

type StoreView = 'discover' | 'installed' | 'updates' | AppCategory;

const CATEGORY_ICONS: Record<AppCategory, typeof Layers> = {
  system: Layers,
  productivity: Sparkles,
  media: Palette,
  internet: Globe,
};

export default function AppStore() {
  const removed = useDesktop((state) => state.removedApps);
  const theme = useSystemPreferences((state) => state.theme);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<StoreView>('discover');

  const dark = theme === 'dark';

  const allEntries = useMemo(() => Object.entries(applicationCatalog), []);
  const installedCount = useMemo(
    () => allEntries.filter(([id]) => isCoreApp(id) && !removed.includes(id)).length,
    [allEntries, removed],
  );

  const visibleEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter(([id, app]) => {
      if (q) {
        const hay = `${app.name} ${app.description} ${applicationCategories[app.category]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (view === 'discover') return true;
      if (view === 'installed') return isCoreApp(id) && !removed.includes(id);
      if (view === 'updates') return false;
      return app.category === view;
    });
  }, [allEntries, query, view, removed]);

  const featuredId = isCoreApp('music') ? 'music' : isCoreApp('browser') ? 'browser' : 'files';
  const featuredApp = applications[featuredId];
  const featuredInstalled = !removed.includes(featuredId);

  const half = Math.ceil(visibleEntries.length / 2);
  const colA = visibleEntries.slice(0, half);
  const colB = visibleEntries.slice(half);

  const viewTitle =
    view === 'discover'
      ? 'Discover'
      : view === 'installed'
        ? 'Installed'
        : view === 'updates'
          ? 'Updates'
          : applicationCategories[view];

  const viewSubtitle =
    view === 'discover'
      ? 'Browse, install, and launch apps for Strata Desktop.'
      : view === 'installed'
        ? `${installedCount} app${installedCount === 1 ? '' : 's'} currently available on your desktop.`
        : view === 'updates'
          ? 'Keep all your desktop apps current.'
          : `Curated ${applicationCategories[view].toLowerCase()} apps.`;

  const renderCard = ([id, app]: [string, (typeof applicationCatalog)[string]]) => {
    const runnable = isCoreApp(id);
    const installed = runnable && !removed.includes(id);
    const optional = runnable && applications[id].optional;

    return (
      <div
        key={id}
        className="group flex items-center gap-3.5 p-3 rounded-2xl bg-white/80 dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.07] hover:bg-white dark:hover:bg-white/[0.08] transition-all"
      >
        {runnable ? (
          <ThanasAppIcon appId={id} size={48} radius={12} className="shadow-sm" />
        ) : (
          <div className="w-12 h-12 rounded-xl shrink-0 bg-neutral-200/80 dark:bg-neutral-800 flex items-center justify-center">
            <app.icon size={22} aria-hidden="true" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <strong className="text-[13.5px] font-semibold truncate">{app.name}</strong>
          </div>
          <div className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
            {applicationCategories[app.category]}
          </div>
          <p className="text-[12px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
            {app.description}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {runnable ? (
            <>
              {installed ? (
                <button
                  type="button"
                  aria-label={'Open ' + app.name}
                  onClick={() => useWindows.getState().launch(id)}
                  className="px-4 py-1.5 rounded-full text-[12px] font-semibold bg-neutral-200/80 dark:bg-white/[0.12] text-blue-600 dark:text-blue-400 hover:bg-blue-500 hover:text-white dark:hover:bg-blue-500 dark:hover:text-white transition-colors"
                >
                  Open
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={'Install ' + app.name}
                  onClick={() => setAppInstalled(id, true)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[12px] font-semibold bg-blue-500/12 text-blue-600 dark:text-blue-400 hover:bg-blue-500 hover:text-white transition-colors"
                >
                  <IoCloudDownloadOutline className="w-4 h-4" />
                  Install
                </button>
              )}
              {installed && optional && (
                <button
                  type="button"
                  aria-label={'Uninstall ' + app.name}
                  title="Uninstall"
                  onClick={() => setAppInstalled(id, false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          ) : (
            <small className="px-2.5 py-1 rounded-full text-[11px] bg-black/[0.05] dark:bg-white/[0.08] text-neutral-500">
              Planned
            </small>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`h-full w-full flex overflow-hidden select-none ${
        dark
          ? 'dark bg-[#141417] text-neutral-100'
          : 'bg-[#f5f5f7] text-neutral-900'
      }`}
    >
      {/* Left Translucent Sidebar */}
      <aside className="w-[216px] shrink-0 flex flex-col border-r border-black/10 dark:border-white/10 bg-white/70 dark:bg-neutral-900/70 backdrop-blur-2xl pt-11">
        <div className="px-3 pb-3">
          <div className="flex items-center gap-2 px-2.5 h-8 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] ring-1 ring-black/[0.06] dark:ring-white/[0.08] focus-within:ring-2 focus-within:ring-blue-500/60">
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              type="search"
              aria-label="Search App Store"
              placeholder="Search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent outline-none text-[12.5px] min-w-0"
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto thin-scrollbar px-2.5 pb-4 space-y-4 text-[13px]">
          <div className="space-y-0.5">
            <SideBtn
              active={view === 'discover'}
              onClick={() => setView('discover')}
              icon={<Compass className="w-4 h-4" />}
              label="Discover"
            />
          </div>

          <div>
            <div className="px-2.5 mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Categories
            </div>
            <div className="space-y-0.5">
              {(Object.keys(applicationCategories) as AppCategory[]).map((cat) => {
                const Icon = CATEGORY_ICONS[cat];
                return (
                  <SideBtn
                    key={cat}
                    active={view === cat}
                    onClick={() => setView(cat)}
                    icon={<Icon className="w-4 h-4" />}
                    label={applicationCategories[cat]}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <div className="px-2.5 mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Library
            </div>
            <div className="space-y-0.5">
              <SideBtn
                active={view === 'installed'}
                onClick={() => setView('installed')}
                icon={<Download className="w-4 h-4" />}
                label="Installed"
                badge={installedCount}
              />
              <SideBtn
                active={view === 'updates'}
                onClick={() => setView('updates')}
                icon={<RefreshCw className="w-4 h-4" />}
                label="Updates"
              />
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto thin-scrollbar px-7 pt-7 pb-10">
        <header className="mb-5">
          <h1 className="text-[26px] font-bold tracking-tight">{viewTitle}</h1>
          <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            {viewSubtitle}
          </p>
        </header>

        {/* Hero Banner Card on Discover */}
        {view === 'discover' && !query.trim() && (
          <section className="relative rounded-2xl overflow-hidden mb-7 p-6 text-white shadow-lg ring-1 ring-white/15 bg-gradient-to-br from-[#0a84ff] via-[#3b5bfd] to-[#7c3aed]">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 82% 25%, rgba(255,255,255,0.6), transparent 45%), radial-gradient(circle at 12% 90%, rgba(56,189,248,0.6), transparent 45%)',
              }}
            />
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
              <ThanasAppIcon
                appId={featuredId}
                size={76}
                radius={18}
                className="shadow-2xl ring-2 ring-white/25"
              />
              <div className="flex-1 min-w-0">
                <div className="text-[10.5px] font-semibold uppercase tracking-widest text-white/75 mb-1">
                  Featured App
                </div>
                <h2 className="text-[22px] font-bold tracking-tight leading-tight">
                  {featuredApp.name}
                </h2>
                <p className="text-[13px] text-white/85 mt-1 max-w-md">
                  {featuredApp.description} Crafted for fast, distraction-free desktop listening with a frosted Now Playing controller.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  featuredInstalled
                    ? useWindows.getState().launch(featuredId)
                    : setAppInstalled(featuredId, true)
                }
                className="shrink-0 self-start sm:self-center px-5 py-2 rounded-full text-[13px] font-semibold bg-white text-blue-600 hover:bg-white/90 shadow-md transition-colors"
              >
                {featuredInstalled ? 'Open' : 'Get'}
              </button>
            </div>
          </section>
        )}

        {/* Updates View */}
        {view === 'updates' && !query.trim() ? (
          <div className="rounded-2xl bg-white/80 dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.07] py-14 px-6 flex flex-col items-center text-center">
            <CheckCircle2 className="w-11 h-11 text-emerald-500 mb-3" />
            <h2 className="text-[17px] font-semibold">All Apps Are Up to Date</h2>
            <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm">
              All {installedCount} installed Strata apps are running the latest built-in version.
            </p>
          </div>
        ) : visibleEntries.length === 0 ? (
          <p role="status" className="text-[13px] text-neutral-500 dark:text-neutral-400 py-10 text-center">
            No matching apps.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
            <div className="flex flex-col gap-3">{colA.map(renderCard)}</div>
            <div className="flex flex-col gap-3">{colB.map(renderCard)}</div>
          </div>
        )}
      </main>
    </div>
  );
}

function SideBtn({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
        active
          ? 'bg-blue-500 text-white font-medium shadow-xs'
          : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
      }`}
    >
      <span className={active ? 'text-white' : 'text-blue-500'}>{icon}</span>
      <span className="truncate flex-1">{label}</span>
      {badge !== undefined && (
        <span
          className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full ${
            active
              ? 'bg-white/25 text-white'
              : 'bg-black/[0.07] dark:bg-white/[0.1] text-neutral-600 dark:text-neutral-300'
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
