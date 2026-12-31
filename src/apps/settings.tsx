import { useMemo, useState, type ComponentType, type ReactNode } from 'react';
import {
  Bell,
  Bluetooth,
  Check,
  ChevronRight,
  HardDrive,
  Image as ImageIcon,
  Keyboard,
  Layout,
  Moon,
  Palette,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { IoGrid } from 'react-icons/io5';
import { applications, applicationCategories, isCoreApp, type AppProps } from '../system/applications';
import { useAppearance } from '../system/appearance';
import { useDesktop } from '../system/desktop-state';
import { previewAlert, useNotices, useSystemPreferences } from '../system/preferences';
import { useOriginStorage } from '../system/resource-usage';
import { useWindows } from '../system/windows';
import { ThanasAppIcon } from '../desktop/thanas-app-icon';
import { THANAS_WALLPAPERS } from '../desktop/thanas-assets';

type SectionId =
  | 'account'
  | 'wifi'
  | 'bluetooth'
  | 'focus'
  | 'sound'
  | 'displays'
  | 'wallpaper'
  | 'appearance'
  | 'desktop'
  | 'keyboard'
  | 'general'
  | 'applications'
  | 'storage';

interface NavEntry {
  id: SectionId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  tint: string;
}

const SIDEBAR_NETWORK: NavEntry[] = [
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi, tint: '#0a84ff' },
  { id: 'bluetooth', label: 'Bluetooth', icon: Bluetooth, tint: '#0a84ff' },
  { id: 'focus', label: 'Focus', icon: Moon, tint: '#a855f7' },
];

const SIDEBAR_MEDIA: NavEntry[] = [
  { id: 'sound', label: 'Sound & Alerts', icon: Volume2, tint: '#ff375f' },
  { id: 'displays', label: 'Displays', icon: Sun, tint: '#0a84ff' },
  { id: 'wallpaper', label: 'Wallpaper', icon: ImageIcon, tint: '#06b6d4' },
  { id: 'appearance', label: 'Appearance', icon: Palette, tint: '#3a3a3c' },
];

const SIDEBAR_SYSTEM: NavEntry[] = [
  { id: 'desktop', label: 'Desktop & Dock', icon: Layout, tint: '#8e8e93' },
  { id: 'keyboard', label: 'Keyboard', icon: Keyboard, tint: '#8e8e93' },
  { id: 'general', label: 'General', icon: SettingsIcon, tint: '#8e8e93' },
  { id: 'applications', label: 'Applications', icon: IoGrid, tint: '#34c759' },
  { id: 'storage', label: 'Storage', icon: HardDrive, tint: '#8e8e93' },
];

const ACCENT_SWATCHES = [
  { id: 'blue' as const, label: 'Blue', color: '#0a84ff' },
  { id: 'red' as const, label: 'Vermilion', color: '#ff453a' },
  { id: 'green' as const, label: 'Green', color: '#30d158' },
];

const STRATA_PREVIEW_BG: Record<string, string> = {
  prism: 'linear-gradient(154deg, #ac8eea 8%, #e46c7d 32%, #23764d 49%, #bde96b 100%)',
  indigo: 'url(/indigo.png) center / cover, #171725',
  golden: 'url(/golden.png) center / cover, #8a735e',
  ridge: 'url(/ridgeline.png) center 57% / cover, #44484c',
  graphite: 'linear-gradient(145deg, #4b4f56 0%, #26292e 100%)',
};

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
}

export default function Settings({ openAppearance }: AppProps) {
  const preferences = useSystemPreferences();
  const desktop = useDesktop();
  const appearance = useAppearance();
  const storage = useOriginStorage();
  const noticeCount = useNotices((state) => state.notices.length);
  const recent = useWindows((state) => state.recent);
  const openWindowCount = useWindows((state) => state.windows.length);

  const [section, setSection] = useState<SectionId>('appearance');
  const [query, setQuery] = useState('');
  const [audioError, setAudioError] = useState(false);

  const dark = preferences.theme === 'dark';
  const activeWallpaperOption = THANAS_WALLPAPERS.find((wallpaper) => wallpaper.id === appearance.wallpaper);
  const activeWallpaperBackground = activeWallpaperOption?.src
    ? `center / cover url("${activeWallpaperOption.src}")`
    : STRATA_PREVIEW_BG[activeWallpaperOption?.previewClass ?? 'graphite'];

  const allNav = useMemo(
    () => [...SIDEBAR_NETWORK, ...SIDEBAR_MEDIA, ...SIDEBAR_SYSTEM],
    [],
  );

  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return allNav.filter((item) => item.label.toLowerCase().includes(q));
  }, [allNav, query]);

  const installedApps = useMemo(
    () =>
      Object.entries(applications).filter(
        ([id]) => isCoreApp(id) && !desktop.removedApps.includes(id),
      ),
    [desktop.removedApps],
  );

  const activeLabel =
    section === 'account'
      ? 'Strata Account'
      : allNav.find((n) => n.id === section)?.label ?? 'Settings';

  const groups: NavEntry[][] = filteredNav
    ? [filteredNav]
    : [SIDEBAR_NETWORK, SIDEBAR_MEDIA, SIDEBAR_SYSTEM];

  return (
    <div
      className={`settings-app h-full w-full flex overflow-hidden select-none text-[13.5px] ${
        dark
          ? 'dark bg-neutral-950 text-neutral-100'
          : 'bg-[#f5f5f7] text-neutral-900'
      }`}
    >
      {/* Left Frosted Sidebar */}
      <aside className="w-[232px] shrink-0 flex flex-col border-r border-black/10 dark:border-white/10 bg-white/65 dark:bg-neutral-900/75 backdrop-blur-2xl pt-11">
        {/* Search */}
        <div className="px-3 pb-2.5">
          <div className="flex items-center gap-2 px-2.5 h-8 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] ring-1 ring-black/[0.06] dark:ring-white/[0.08] focus-within:ring-2 focus-within:ring-blue-500/60 transition">
            <Search className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search settings"
              className="flex-1 bg-transparent outline-none text-[12.5px] min-w-0 placeholder:text-neutral-500 dark:placeholder:text-neutral-400"
            />
          </div>
        </div>

        {/* Profile Card */}
        <button
          type="button"
          onClick={() => setSection('account')}
          className={`mx-2.5 mb-2 flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
            section === 'account'
              ? 'bg-blue-500 text-white shadow-sm'
              : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-semibold text-[13px] ${
              section === 'account'
                ? 'bg-white/25 text-white ring-1 ring-white/30'
                : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm'
            }`}
          >
            {initialsFor(preferences.profile)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold truncate leading-tight">
              {preferences.profile || 'Local user'}
            </div>
            <div
              className={`text-[11px] truncate leading-tight mt-0.5 ${
                section === 'account'
                  ? 'text-white/80'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              Strata Account
            </div>
          </div>
        </button>

        {/* Categorized Navigation */}
        <nav className="flex-1 overflow-y-auto thin-scrollbar px-2.5 pb-4 space-y-2.5">
          {groups.map((group, gi) => (
            <div key={gi} className="space-y-0.5">
              {group.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[13px] text-left transition-colors ${
                      active
                        ? 'bg-blue-500 text-white font-medium shadow-sm'
                        : 'text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-[6px] flex items-center justify-center text-white shrink-0 shadow-xs"
                      style={{
                        background: active ? 'rgba(255,255,255,0.22)' : item.tint,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
          {filteredNav && filteredNav.length === 0 && (
            <div className="px-2 py-4 text-center text-[12px] text-neutral-500 dark:text-neutral-400">
              No matching settings
            </div>
          )}
        </nav>
      </aside>

      {/* Right Scrollable Detail Pane */}
      <main className="flex-1 overflow-y-auto thin-scrollbar bg-[#f5f5f7] dark:bg-[#1c1c1e]">
        <div className="max-w-2xl mx-auto px-7 pt-7 pb-12">
          {section !== 'account' && (
            <header className="mb-5 flex items-center justify-between gap-3">
              <h1 className="text-[22px] font-bold tracking-tight">{activeLabel}</h1>
            </header>
          )}

          {section === 'account' && (
            <div>
              <div className="flex flex-col items-center pt-2 pb-6 text-center">
                <div className="w-20 h-20 rounded-full flex items-center justify-center text-[28px] font-semibold text-white bg-gradient-to-br from-blue-500 via-indigo-500 to-cyan-500 shadow-lg ring-4 ring-white/40 dark:ring-white/10 mb-3">
                  {initialsFor(preferences.profile)}
                </div>
                <div className="text-[22px] font-semibold tracking-tight">
                  {preferences.profile || 'Local user'}
                </div>
                <div className="text-[12.5px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Strata Local Account · Core System
                </div>
              </div>

              <Card>
                <Row label="Display name" desc="Shown in Settings and the system menu.">
                  <input
                    aria-label="Display name"
                    value={preferences.profile}
                    maxLength={50}
                    onChange={(e) => preferences.update({ profile: e.target.value })}
                    className="w-44 px-2.5 py-1.5 rounded-lg text-[13px] bg-black/[0.04] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </Row>
                <KV k="Storage" v={storage} />
                <KV k="Open Windows" v={`${openWindowCount}`} />
              </Card>
            </div>
          )}

          {section === 'wifi' && (
            <Card>
              <Row
                label="Wi-Fi"
                desc={preferences.wifi ? 'Connected to StrataOS-Net' : 'Off'}
              >
                <MacSwitch
                  checked={preferences.wifi}
                  onChange={(wifi) => preferences.update({ wifi })}
                  label="Toggle Wi-Fi"
                />
              </Row>
              {preferences.wifi && (
                <>
                  <KV k="Active Network" v="StrataOS-Net" />
                  <KV k="Security" v="WPA3 Personal (Simulated)" />
                </>
              )}
              <Row
                label="AirDrop"
                desc="Allow nearby simulated file sharing discovery."
              >
                <MacSwitch
                  checked={preferences.airdrop}
                  onChange={(airdrop) => preferences.update({ airdrop })}
                  label="Toggle AirDrop"
                />
              </Row>
            </Card>
          )}

          {section === 'bluetooth' && (
            <Card>
              <Row label="Bluetooth" desc={preferences.bluetooth ? 'Discoverable' : 'Off'}>
                <MacSwitch
                  checked={preferences.bluetooth}
                  onChange={(bluetooth) => preferences.update({ bluetooth })}
                  label="Toggle Bluetooth"
                />
              </Row>
              <Row
                label="Low Power Mode"
                desc="Reduce energy usage and turn the battery indicator yellow."
              >
                <MacSwitch
                  checked={preferences.lowPowerMode}
                  onChange={(lowPowerMode) => preferences.update({ lowPowerMode })}
                  label="Toggle Low Power Mode"
                />
              </Row>
            </Card>
          )}

          {section === 'focus' && (
            <Card>
              <Row
                label="Do Not Disturb"
                desc="Quiet notifications while you stay focused."
              >
                <MacSwitch
                  checked={preferences.focus}
                  onChange={(focus) => preferences.update({ focus })}
                  label="Toggle Do Not Disturb"
                />
              </Row>
            </Card>
          )}

          {section === 'sound' && (
            <>
              <Card>
                <Row
                  label="Alert volume"
                  desc={`Current output level: ${preferences.volume}%`}
                >
                  <div className="flex items-center gap-2.5 w-48">
                    {preferences.volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-neutral-400 shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                    )}
                    <MacSlider
                      min={0}
                      max={100}
                      value={preferences.volume}
                      onChange={(volume) => preferences.update({ volume })}
                      label="Strata alert volume"
                    />
                  </div>
                </Row>
                <Row label="Mute" desc="Silence all system alert sounds.">
                  <MacSwitch
                    checked={preferences.volume === 0}
                    onChange={(muted) => preferences.update({ volume: muted ? 0 : 65 })}
                    label="Mute sound"
                  />
                </Row>
                <Row
                  label="Sound Preview"
                  desc={audioError ? 'Audio is unavailable in this browser.' : 'Play the system chime at current volume.'}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAudioError(false);
                      void previewAlert(preferences.volume).catch(() => setAudioError(true));
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] transition-colors"
                  >
                    Preview alert
                  </button>
                </Row>
              </Card>

              <Card>
                <Row label="Show system alerts" desc="Display notifications in the top-right corner.">
                  <MacSwitch
                    checked={preferences.notify}
                    onChange={(notify) => preferences.update({ notify })}
                    label="Show system alerts"
                  />
                </Row>
                <Row
                  label="Alert History"
                  desc={noticeCount === 0 ? 'No unread alerts.' : `${noticeCount} active alert${noticeCount === 1 ? '' : 's'}.`}
                >
                  <button
                    type="button"
                    disabled={!noticeCount}
                    onClick={() => useNotices.getState().clear()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] disabled:opacity-40 disabled:pointer-events-none transition-colors"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    Clear alerts ({noticeCount})
                  </button>
                </Row>
              </Card>
            </>
          )}

          {section === 'displays' && (
            <Card>
              <Row
                label="Display brightness"
                desc={`${preferences.brightness}% screen luminance`}
              >
                <div className="flex items-center gap-2.5 w-52">
                  <Sun className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <MacSlider
                    min={20}
                    max={100}
                    value={preferences.brightness}
                    onChange={(brightness) => preferences.update({ brightness })}
                    label="Display brightness"
                  />
                  <Sun className="w-4 h-4 text-neutral-600 dark:text-neutral-300 shrink-0" />
                </div>
              </Row>
              <div className="px-4 py-3.5">
                <div
                  className="h-20 rounded-xl overflow-hidden relative ring-1 ring-black/10 dark:ring-white/10"
                  style={{
                    background: activeWallpaperBackground,
                  }}
                >
                  <div
                    className="absolute inset-0 bg-black transition-opacity"
                    style={{ opacity: Math.max(0, (100 - preferences.brightness) / 115) }}
                  />
                  <div className="absolute bottom-2 left-3 px-2 py-0.5 rounded-md bg-black/45 backdrop-blur-md text-[11px] font-medium text-white">
                    Live preview · {preferences.brightness}%
                  </div>
                </div>
              </div>
              <div className="px-4 pb-4">
                <div className="text-[12px] font-medium text-neutral-700 dark:text-neutral-200 mb-2">Wallpaper</div>
                <div className="grid grid-cols-2 gap-3">
                  {THANAS_WALLPAPERS.filter((wallpaper) =>
                    wallpaper.id === 'wallpaper-pacific-coast' || wallpaper.id === 'wallpaper-sunset-waves',
                  ).map((wallpaper) => (
                    <button
                      key={wallpaper.id}
                      type="button"
                      onClick={() => appearance.setWallpaper(wallpaper.id)}
                      aria-pressed={appearance.wallpaper === wallpaper.id}
                      className={`relative overflow-hidden rounded-xl border text-left transition ${
                        appearance.wallpaper === wallpaper.id
                          ? 'border-blue-500 ring-2 ring-blue-500/40'
                          : 'border-black/10 dark:border-white/10 hover:border-blue-400'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={wallpaper.src} alt="" className="w-full aspect-video object-cover" />
                      <span className="block px-2.5 py-2 text-[11.5px] font-medium">{wallpaper.label}</span>
                      {appearance.wallpaper === wallpaper.id && (
                        <Check className="absolute top-2 right-2 w-4 h-4 rounded-full bg-blue-500 text-white p-0.5" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {section === 'wallpaper' && (
            <>
              <Card>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5">
                  {THANAS_WALLPAPERS.map((w) => {
                    const active = appearance.wallpaper === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => appearance.setWallpaper(w.id)}
                        aria-pressed={active}
                        className={`group relative rounded-xl overflow-hidden aspect-video text-left transition-all ${
                          active
                            ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[#f5f5f7] dark:ring-offset-[#1c1c1e] scale-[1.01]'
                            : 'ring-1 ring-black/10 dark:ring-white/10 hover:scale-[1.02]'
                        }`}
                      >
                        {w.src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={w.src}
                            alt={w.label}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div
                            className="w-full h-full"
                            style={{ background: STRATA_PREVIEW_BG[w.previewClass ?? 'graphite'] }}
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-gradient-to-t from-black/65 to-transparent text-white text-[11px] font-medium flex items-center justify-between">
                          <span className="truncate">{w.label}</span>
                          {active && <Check className="w-3.5 h-3.5 text-blue-300 shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <span className="text-[12px] text-neutral-500 dark:text-neutral-400">
                    Want to use your own photo or image?
                  </span>
                  <button
                    type="button"
                    onClick={openAppearance}
                    className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-blue-500 text-white hover:bg-blue-600 transition-colors"
                  >
                    Choose Custom Image…
                  </button>
                </div>
              </Card>
            </>
          )}

          {section === 'appearance' && (
            <>
              <Card>
                <div className="px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="font-medium">Appearance</div>
                    <div className="text-[12px] text-neutral-500 dark:text-neutral-400">
                      Choose light or dark macOS surfaces.
                    </div>
                  </div>
                  <div className="flex gap-3">
                    {(['light', 'dark'] as const).map((opt) => {
                      const active = preferences.theme === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => preferences.update({ theme: opt })}
                          aria-pressed={active}
                          className="flex flex-col items-center gap-1.5 group"
                        >
                          <div
                            className={`w-[76px] h-[50px] rounded-lg p-1.5 transition-all flex flex-col justify-between ring-2 ${
                              active
                                ? 'ring-blue-500 shadow-md'
                                : 'ring-black/10 dark:ring-white/15 group-hover:ring-black/25 dark:group-hover:ring-white/30'
                            }`}
                            style={{
                              background:
                                opt === 'light'
                                  ? 'linear-gradient(145deg, #f5f5f7, #e4e4ea)'
                                  : 'linear-gradient(145deg, #2c2c30, #161618)',
                            }}
                          >
                            <div className="flex gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#ff5f57]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-[#febc2e]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-[#28c840]" />
                            </div>
                            <div
                              className="h-4 rounded-sm"
                              style={{
                                background:
                                  opt === 'light' ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.12)',
                              }}
                            />
                          </div>
                          <span
                            className={`text-[11.5px] capitalize ${
                              active ? 'font-semibold text-blue-500' : 'text-neutral-500 dark:text-neutral-400'
                            }`}
                          >
                            {opt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Row label="Accent color" desc="Highlight color for buttons, selections, and controls.">
                  <div className="flex items-center gap-2.5">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const active = preferences.accent === swatch.id;
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          title={swatch.label}
                          aria-label={swatch.label}
                          aria-pressed={active}
                          onClick={() => preferences.update({ accent: swatch.id })}
                          className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform ${
                            active ? 'scale-110 ring-2 ring-offset-2 ring-neutral-400 dark:ring-offset-[#262629]' : 'hover:scale-105'
                          }`}
                          style={{ background: swatch.color }}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                </Row>

                <Row
                  label="Turtle menu bar logo"
                  desc="Display the ThanasOS turtle emblem in the top menu bar."
                >
                  <MacSwitch
                    checked={preferences.showTurtleLogo}
                    onChange={(showTurtleLogo) => preferences.update({ showTurtleLogo })}
                    label="Use turtle menu bar logo"
                  />
                </Row>

                <Row label="Desktop icon size" desc="Adjust the size of icons on your desktop.">
                  <Segmented
                    value={desktop.iconSize}
                    options={[
                      { value: 'small', label: 'Small' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'large', label: 'Large' },
                    ]}
                    onChange={(iconSize) => desktop.update({ iconSize })}
                  />
                </Row>
              </Card>
            </>
          )}

          {section === 'desktop' && (
            <Card>
              <Row label="Position on screen" desc="Choose which edge holds the Dock.">
                <Segmented
                  value={desktop.dockSide}
                  options={[
                    { value: 'left', label: 'Left' },
                    { value: 'bottom', label: 'Bottom' },
                    { value: 'right', label: 'Right' },
                  ]}
                  onChange={(dockSide) => desktop.update({ dockSide })}
                />
              </Row>
              <Row
                label="Automatically hide and show the Dock"
                desc="Keep the Dock tucked away until you hover near its edge."
              >
                <MacSwitch
                  checked={desktop.dockAutoHide}
                  onChange={(dockAutoHide) => desktop.update({ dockAutoHide })}
                  label="Auto-hide dock"
                />
              </Row>
              <Row label="Show desktop icons" desc="Display shortcuts and files on the desktop surface.">
                <MacSwitch
                  checked={desktop.iconsVisible}
                  onChange={(iconsVisible) => desktop.update({ iconsVisible })}
                  label="Show desktop icons"
                />
              </Row>
              <Row label="Desktop icon size" desc="Scale desktop folders and app shortcuts.">
                <Segmented
                  value={desktop.iconSize}
                  options={[
                    { value: 'small', label: 'Small' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'large', label: 'Large' },
                  ]}
                  onChange={(iconSize) => desktop.update({ iconSize })}
                />
              </Row>
            </Card>
          )}

          {section === 'keyboard' && (
            <Card>
              <Row label="Switch apps shortcut" desc="Keyboard chord to open the app switcher.">
                <select
                  aria-label="Switch apps shortcut"
                  value={preferences.shortcutKey}
                  onChange={(e) =>
                    preferences.update({ shortcutKey: e.target.value === 'j' ? 'j' : 'k' })
                  }
                  className="px-3 py-1.5 rounded-lg text-[13px] bg-black/[0.05] dark:bg-white/[0.09] border border-black/10 dark:border-white/10 outline-none focus:ring-2 focus:ring-blue-500/50"
                >
                  <option value="k">Alt + Shift + K</option>
                  <option value="j">Alt + Shift + J</option>
                </select>
              </Row>
            </Card>
          )}

          {section === 'general' && (
            <>
              <div className="flex flex-col items-center py-4 mb-2">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 flex items-center justify-center shadow-lg mb-3">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <div className="text-[24px] font-bold tracking-tight">Strata Desktop</div>
                <div className="text-[12.5px] text-neutral-500 dark:text-neutral-400">
                  ThanasOS Interface · Core System
                </div>
              </div>
              <Card>
                <KV k="Profile" v={preferences.profile || 'Local user'} />
                <KV k="Theme" v={preferences.theme === 'dark' ? 'Dark' : 'Light'} />
                <KV k="Installed Apps" v={`${installedApps.length}`} />
                <KV k="Open Windows" v={`${openWindowCount}`} />
                <KV k="Browser Storage" v={storage} />
              </Card>
            </>
          )}

          {section === 'applications' && (
            <>
              {recent.length > 0 && (
                <div className="mb-4 text-[12px] text-neutral-500 dark:text-neutral-400 px-1">
                  Recent:{' '}
                  <span className="text-neutral-800 dark:text-neutral-200">
                    {recent
                      .filter((app) => !desktop.removedApps.includes(app))
                      .slice(0, 6)
                      .map((app) => applications[app].name)
                      .join(', ')}
                  </span>
                </div>
              )}
              <Card>
                {installedApps.map(([id, app]) => {
                  const coreId = isCoreApp(id) ? id : null;
                  const pinned = coreId !== null && desktop.dockApps.includes(coreId);
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-3 px-4 py-2.5"
                    >
                      {coreId && <ThanasAppIcon appId={coreId} size={32} radius={8} />}
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-medium truncate">{app.name}</div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {applicationCategories[app.category]}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (coreId) useWindows.getState().launch(coreId);
                        }}
                        className="px-3 py-1 rounded-full text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] transition-colors"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        aria-label={(pinned ? 'Unpin ' : 'Pin ') + app.name}
                        onClick={() => {
                          if (!coreId) return;
                          desktop.update({
                            dockApps: pinned
                              ? desktop.dockApps.filter((v) => v !== coreId)
                              : [...desktop.dockApps, coreId],
                          });
                        }}
                        className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors ${
                          pinned
                            ? 'bg-blue-500 text-white hover:bg-blue-600'
                            : 'bg-black/[0.04] dark:bg-white/[0.06] text-neutral-700 dark:text-neutral-300 hover:bg-black/[0.09] dark:hover:bg-white/[0.12]'
                        }`}
                      >
                        {pinned ? 'Unpin' : 'Pin'}
                      </button>
                    </div>
                  );
                })}
              </Card>
            </>
          )}

          {section === 'storage' && (
            <>
              <Card>
                <div className="px-4 py-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Origin Storage</span>
                    <span className="text-[12px] text-neutral-500 dark:text-neutral-400">
                      {storage}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden bg-black/[0.08] dark:bg-white/[0.1] flex">
                    <div className="h-full bg-blue-500 w-[18%]" title="System & apps" />
                    <div className="h-full bg-emerald-500 w-[8%]" title="Preferences" />
                    <div className="h-full bg-amber-500 w-[5%]" title="User files" />
                  </div>
                  <div className="flex flex-wrap gap-4 mt-2.5 text-[11.5px] text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500" />
                      Apps ({installedApps.length})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      System State
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      Files ({desktop.items.length})
                    </span>
                  </div>
                </div>
              </Card>
              <Card>
                <Row label="Display name" desc="Profile label saved in local storage.">
                  <input
                    aria-label="Profile display name"
                    value={preferences.profile}
                    maxLength={50}
                    onChange={(e) => preferences.update({ profile: e.target.value })}
                    className="w-44 px-2.5 py-1.5 rounded-lg text-[13px] bg-black/[0.04] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </Row>
                <button
                  type="button"
                  onClick={() => setSection('applications')}
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
                >
                  <span className="text-[13px] font-medium">Manage Applications</span>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#262629] ring-1 ring-black/[0.06] dark:ring-white/[0.08] divide-y divide-black/[0.06] dark:divide-white/[0.07] mb-4 shadow-xs overflow-hidden">
      {children}
    </div>
  );
}

function Row({
  label,
  desc,
  children,
}: {
  label: string;
  desc?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium leading-snug">{label}</div>
        {desc && (
          <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
            {desc}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5 text-[13px]">
      <span className="text-neutral-800 dark:text-neutral-200">{k}</span>
      <span className="text-neutral-500 dark:text-neutral-400 text-right truncate">{v}</span>
    </div>
  );
}

function MacSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-6 rounded-full shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        checked ? 'bg-blue-500' : 'bg-neutral-300 dark:bg-neutral-600'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
        }`}
      />
    </button>
  );
}

function MacSlider({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  label: string;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="relative flex-1 h-5 flex items-center">
      <div className="absolute inset-x-0 h-[5px] rounded-full bg-black/15 dark:bg-white/20 overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div
        className="w-4 h-4 rounded-full bg-white shadow-md ring-1 ring-black/15 pointer-events-none absolute -translate-x-1/2"
        style={{ left: `${pct}%` }}
      />
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="inline-flex p-0.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.08]">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1 rounded-md text-[12px] font-medium transition-all ${
              active
                ? 'bg-white dark:bg-neutral-600 text-neutral-900 dark:text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
