import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc,
  Film,
  FolderOpen,
  Heart,
  ListMusic,
  Pause,
  Play,
  Radio,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { IoPlay, IoPlayBack, IoPlayForward } from 'react-icons/io5';
import { LibraryPicker } from './library-picker';
import { useLocalMedia } from './local-media';
import { useSystemPreferences } from '../system/preferences';
import { THANAS_ALBUM_COVER } from '../desktop/thanas-assets';

type MusicView = 'listen-now' | 'library' | 'queue';

const MOOD_CARDS = [
  { title: 'Late Night Focus', subtitle: 'Ambient & Instrumental', gradient: 'from-[#1d2671] via-[#c33764] to-[#fa2d48]' },
  { title: 'Morning Espresso', subtitle: 'Acoustic Favorites', gradient: 'from-[#f97316] via-[#fb7185] to-[#e11d48]' },
  { title: 'Deep Code Flow', subtitle: 'Minimal Electronic', gradient: 'from-[#0ea5e9] via-[#2563eb] to-[#4f46e5]' },
  { title: 'Weekend Drive', subtitle: 'Feel-Good Classics', gradient: 'from-[#10b981] via-[#0d9488] to-[#0369a1]' },
];

const ACCENT = '#fa2d48';

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function MusicPlayer() {
  const media = useLocalMedia();
  const preferences = useSystemPreferences();
  const dark = preferences.theme === 'dark';

  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [view, setView] = useState<MusicView>('listen-now');
  const [query, setQuery] = useState('');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const tracks = media.files;
  const asset = media.asset;
  const volume = Math.max(0, Math.min(100, preferences.volume ?? 65));

  // Sync audio element volume with global system preferences
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume, asset?.url]);

  // Autoplay when track changes while playing
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !asset) return;
    setCurrentTime(0);
    setDuration(0);
    setError(false);
    if (playing) {
      void el.play().catch(() => setPlaying(false));
    }
  }, [asset?.url]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks
      .map((file, index) => ({ file, index }))
      .filter(({ file }) => !q || file.name.toLowerCase().includes(q));
  }, [tracks, query]);

  const move = (index: number, autoPlay = true) => {
    media.setIndex(index);
    setError(false);
    if (autoPlay) setPlaying(true);
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!asset || !el) {
      fileInputRef.current?.click();
      return;
    }
    if (el.paused) {
      void el.play().then(() => setPlaying(true)).catch(() => setError(true));
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  useEffect(() => {
    if (!asset) return;
    const onMediaShortcut = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id;
      if (id === 'media-play-pause') togglePlay();
      else if (id === 'media-next' && media.index + 1 < tracks.length) move(media.index + 1, playing);
      else if (id === 'media-previous' && media.index > 0) move(media.index - 1, playing);
    };
    window.addEventListener('strata:media-shortcut', onMediaShortcut);
    return () => window.removeEventListener('strata:media-shortcut', onMediaShortcut);
  }, [asset, media.index, playing, tracks.length, togglePlay]);

  const handleSeek = (value: number) => {
    const el = audioRef.current;
    if (!el || !duration) return;
    const next = (value / 1000) * duration;
    el.currentTime = next;
    setCurrentTime(next);
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const activeKey = asset ? `${media.index}-${asset.file.name}` : '';

  return (
    <div
      className={`h-full w-full flex flex-col relative overflow-hidden select-none ${
        dark
          ? 'dark bg-[#1c1c1e] text-[#f5f5f7]'
          : 'bg-white text-[#1c1c1e]'
      }`}
    >
      {/* Hidden real audio element */}
      {asset && (
        <audio
          ref={audioRef}
          key={asset.url}
          src={asset.url}
          preload="metadata"
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            setDuration(e.currentTarget.duration);
            e.currentTarget.volume = volume / 100;
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => {
            setError(true);
            setPlaying(false);
          }}
          onEnded={() => {
            if (media.index + 1 < tracks.length) {
              move(media.index + 1, true);
            } else {
              setPlaying(false);
            }
          }}
        />
      )}

      <div className="flex-1 flex min-h-0">
        {/* Left Sidebar (pt-11 clearance for traffic lights) */}
        <aside className="w-[216px] shrink-0 flex flex-col border-r border-black/10 dark:border-white/[0.08] bg-[#f6f6f8]/90 dark:bg-[#252528]/90 backdrop-blur-2xl pt-11 px-3 pb-3">
          <div className="flex items-center justify-between px-1 mb-2.5">
            <span className="text-[15px] font-bold tracking-tight" style={{ color: ACCENT }}>
              Music
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Open audio files"
              className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5" style={{ color: ACCENT }} />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) {
                media.setFiles(files);
                setError(false);
                setPlaying(true);
              }
            }}
          />

          <div className="flex items-center gap-1.5 h-8 rounded-lg px-2.5 mb-3 bg-black/[0.05] dark:bg-white/[0.07] ring-1 ring-black/[0.06] dark:ring-white/[0.08]">
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search music library"
              className="bg-transparent outline-none text-[12px] flex-1 min-w-0"
            />
          </div>

          <nav className="space-y-0.5 text-[13px] flex-1 overflow-y-auto thin-scrollbar">
            <MusicNavBtn
              active={view === 'listen-now'}
              onClick={() => setView('listen-now')}
              icon={<Radio className="w-4 h-4" />}
              label="Listen Now"
            />
            <MusicNavBtn
              active={view === 'library'}
              onClick={() => setView('library')}
              icon={<Disc className="w-4 h-4" />}
              label="Library"
              badge={tracks.length || undefined}
            />
            <MusicNavBtn
              active={view === 'queue'}
              onClick={() => setView('queue')}
              icon={<ListMusic className="w-4 h-4" />}
              label="Queue"
            />

            <div className="pt-4 mt-4 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2 px-1">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-neutral-400">
                Add Audio
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-1.5 px-2.5 rounded-lg text-[12px] font-medium text-white flex items-center justify-center gap-1.5 shadow-xs hover:brightness-110 transition"
                style={{ background: ACCENT }}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Open Local Audio
              </button>
              <div className="text-[11px] [&_.local-file-picker]:flex-col [&_.local-file-picker]:items-stretch [&_select]:w-full [&_select]:text-[11.5px] [&_select]:rounded-lg [&_select]:px-2 [&_select]:py-1 [&_select]:border [&_select]:border-black/10 dark:[&_select]:border-white/10 [&_select]:bg-white dark:[&_select]:bg-white/[0.08]">
                <LibraryPicker
                  filter={(file) => file.type.startsWith('audio/')}
                  onPick={(file) => {
                    media.setFiles([...tracks, file]);
                    media.setIndex(tracks.length);
                    setError(false);
                    setPlaying(true);
                  }}
                />
              </div>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto thin-scrollbar px-7 pt-7 pb-28">
          {error && (
            <div role="alert" className="mb-4 px-3.5 py-2 rounded-xl text-[12.5px] bg-red-500/15 text-red-600 dark:text-red-300 ring-1 ring-red-500/25">
              The browser could not play this format.
            </div>
          )}

          {view === 'listen-now' && (
            <>
              <div className="flex items-end justify-between gap-4 mb-5">
                <div>
                  <h1 className="text-[26px] font-bold tracking-tight leading-tight">Listen Now</h1>
                  <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {tracks.length > 0
                      ? `${tracks.length} local track${tracks.length === 1 ? '' : 's'} ready to play`
                      : 'Add local audio files or pick from your Files library.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="h-9 px-4 rounded-full text-[12.5px] font-semibold text-white flex items-center gap-2 shadow-sm hover:brightness-110 transition shrink-0"
                  style={{ background: ACCENT }}
                >
                  {playing ? <Pause className="w-3.5 h-3.5" fill="currentColor" /> : <Play className="w-3.5 h-3.5" fill="currentColor" />}
                  {tracks.length > 0 ? (playing ? 'Pause' : 'Play') : 'Choose Audio'}
                </button>
              </div>

              {/* Frosted Gradient Album Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {MOOD_CARDS.map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => (tracks.length > 0 ? move(0, true) : fileInputRef.current?.click())}
                    className="group text-left"
                  >
                    <div
                      className={`aspect-square rounded-2xl bg-gradient-to-br ${card.gradient} relative overflow-hidden p-4 flex flex-col justify-end shadow-md ring-1 ring-black/10 dark:ring-white/10 group-hover:scale-[1.02] transition-transform`}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.28),transparent_55%)]"
                      />
                      <span className="relative text-[10px] uppercase tracking-widest text-white/75 font-semibold">
                        Collection
                      </span>
                      <span className="relative text-[15px] font-bold text-white leading-tight mt-0.5">
                        {card.title}
                      </span>
                      <span className="relative text-[11px] text-white/80 mt-0.5 truncate">
                        {card.subtitle}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Loaded Tracks Preview or Empty CTA */}
              {tracks.length > 0 ? (
                <>
                  <h2 className="text-[15px] font-semibold mb-3">Your Audio</h2>
                  <TrackTable
                    items={filteredTracks}
                    activeIndex={media.index}
                    playing={playing}
                    onSelect={(idx) => move(idx, true)}
                  />
                </>
              ) : (
                <div className="rounded-2xl p-8 text-center bg-black/[0.03] dark:bg-white/[0.04] ring-1 ring-black/[0.06] dark:ring-white/[0.07]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={THANAS_ALBUM_COVER}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover mx-auto mb-3 shadow-md ring-1 ring-black/10 dark:ring-white/15"
                  />
                  <h3 className="text-[16px] font-semibold">No local tracks loaded</h3>
                  <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 mt-1 mb-4">
                    Select MP3, WAV, M4A, or OGG files from your device to start playback.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-full text-[12.5px] font-semibold text-white hover:brightness-110 transition"
                    style={{ background: ACCENT }}
                  >
                    Open Local Audio Files
                  </button>
                </div>
              )}
            </>
          )}

          {view === 'library' && (
            <>
              <h1 className="text-[26px] font-bold tracking-tight mb-1">Library</h1>
              <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 mb-5">
                {tracks.length} song{tracks.length === 1 ? '' : 's'}
              </p>
              {filteredTracks.length === 0 ? (
                <div className="py-12 text-center text-[13px] text-neutral-500">
                  {tracks.length === 0 ? 'Add audio files to populate your library.' : 'No matching tracks.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredTracks.map(({ file, index }) => {
                    const isCurrent = index === media.index;
                    return (
                      <button
                        key={`${file.name}-${index}`}
                        type="button"
                        onClick={() => move(index, true)}
                        className="text-left group"
                      >
                        <div
                          className={`aspect-square rounded-xl overflow-hidden relative shadow-sm ring-2 transition-all ${
                            isCurrent
                              ? 'ring-[#fa2d48]'
                              : 'ring-black/10 dark:ring-white/10 group-hover:scale-[1.02]'
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={THANAS_ALBUM_COVER} alt="" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent flex items-end justify-end p-2.5">
                            <span
                              className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md"
                              style={{ background: isCurrent ? ACCENT : 'rgba(0,0,0,0.55)' }}
                            >
                              {isCurrent && playing ? (
                                <Pause className="w-3.5 h-3.5" fill="currentColor" />
                              ) : (
                                <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" />
                              )}
                            </span>
                          </div>
                        </div>
                        <div
                          className="mt-2 text-[12.5px] font-semibold truncate"
                          style={{ color: isCurrent ? ACCENT : undefined }}
                        >
                          {file.name}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {Math.max(1, Math.round(file.size / 1024))} KB
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {view === 'queue' && (
            <>
              <h1 className="text-[26px] font-bold tracking-tight mb-1">Up Next Queue</h1>
              <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 mb-5">
                {tracks.length} queued item{tracks.length === 1 ? '' : 's'}
              </p>
              {filteredTracks.length === 0 ? (
                <div className="py-12 text-center text-[13px] text-neutral-500">
                  Your playback queue is empty.
                </div>
              ) : (
                <TrackTable
                  items={filteredTracks}
                  activeIndex={media.index}
                  playing={playing}
                  onSelect={(idx) => move(idx, true)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Floating Translucent NowPlayingPill */}
      <div
        className="absolute bottom-3.5 z-20 rounded-2xl pl-2.5 pr-3.5 py-2 flex items-center gap-3 select-none"
        style={{
          left: 'calc(216px + (100% - 216px) / 2)',
          transform: 'translateX(-50%)',
          width: 'min(640px, calc(100% - 240px))',
          background: dark ? 'rgba(28,28,32,0.72)' : 'rgba(255,255,255,0.78)',
          backdropFilter: 'blur(36px) saturate(180%)',
          WebkitBackdropFilter: 'blur(36px) saturate(180%)',
          border: dark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(0,0,0,0.08)',
          boxShadow: '0 14px 36px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.2)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={THANAS_ALBUM_COVER}
          alt=""
          className="w-10 h-10 rounded-lg object-cover ring-1 ring-black/10 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="text-[12.5px] font-semibold truncate leading-tight">
            {asset ? asset.file.name : 'Not Playing'}
          </div>
          <div className="flex items-center justify-between gap-2 text-[10.5px] text-neutral-500 dark:text-neutral-400">
            <span className="truncate">{asset ? 'Local Audio' : 'Choose a file to start'}</span>
            {asset && (
              <span className="tabular-nums shrink-0">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            )}
          </div>
          <div className="mt-1 relative h-[5px]">
            <div className="absolute inset-0 rounded-full bg-black/10 dark:bg-white/15" />
            <div
              className="absolute top-0 left-0 h-full rounded-full"
              style={{ width: `${progressPct}%`, background: ACCENT }}
            />
            <input
              type="range"
              min={0}
              max={1000}
              disabled={!asset || !duration}
              value={Math.round(progressPct * 10)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Seek song"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
            />
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={media.index <= 0 || tracks.length === 0}
            onClick={() => move(media.index - 1, playing)}
            aria-label="Previous"
            className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/15 disabled:opacity-30 transition-colors"
          >
            <IoPlayBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
            className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/15 transition-colors"
          >
            {playing ? <Pause className="w-4 h-4" fill="currentColor" /> : <IoPlay className="w-4 h-4" />}
          </button>
          <button
            type="button"
            disabled={media.index + 1 >= tracks.length}
            onClick={() => move(media.index + 1, playing)}
            aria-label="Next"
            className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/15 disabled:opacity-30 transition-colors"
          >
            <IoPlayForward className="w-4 h-4" />
          </button>
        </div>

        {/* Volume synced to useSystemPreferences().volume */}
        <div className="hidden sm:flex items-center gap-1.5 w-[104px] shrink-0">
          <button
            type="button"
            onClick={() => preferences.update({ volume: volume === 0 ? 65 : 0 })}
            aria-label={volume === 0 ? 'Unmute' : 'Mute'}
            className="text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
          >
            {volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <div className="relative h-[5px] flex-1">
            <div className="absolute inset-0 rounded-full bg-black/10 dark:bg-white/15" />
            <div
              className="absolute top-0 left-0 h-full rounded-full bg-neutral-800 dark:bg-white"
              style={{ width: `${volume}%` }}
            />
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => preferences.update({ volume: Number(e.target.value) })}
              aria-label="Music volume"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={!asset}
          onClick={() => setLiked((prev) => ({ ...prev, [activeKey]: !prev[activeKey] }))}
          aria-label="Favorite track"
          className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/15 disabled:opacity-30 transition-colors shrink-0"
        >
          <Heart
            className="w-4 h-4"
            style={{ color: liked[activeKey] ? ACCENT : undefined }}
            fill={liked[activeKey] ? ACCENT : 'none'}
          />
        </button>
      </div>
    </div>
  );
}

function MusicNavBtn({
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
      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
        active
          ? 'bg-black/[0.08] dark:bg-white/[0.12] font-semibold'
          : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
      }`}
    >
      <span style={{ color: ACCENT }}>{icon}</span>
      <span className="truncate flex-1">{label}</span>
      {badge !== undefined && (
        <span className="text-[10.5px] text-neutral-500 dark:text-neutral-400">{badge}</span>
      )}
    </button>
  );
}

function TrackTable({
  items,
  activeIndex,
  playing,
  onSelect,
}: {
  items: { file: File; index: number }[];
  activeIndex: number;
  playing: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="rounded-2xl overflow-hidden ring-1 ring-black/[0.06] dark:ring-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03] divide-y divide-black/[0.05] dark:divide-white/[0.06]">
      {items.map(({ file, index }) => {
        const active = index === activeIndex;
        return (
          <button
            key={`${file.name}-${index}`}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(index)}
            className={`w-full h-12 px-3.5 flex items-center gap-3 text-left transition-colors ${
              active
                ? 'bg-[#fa2d48]/10'
                : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
            }`}
          >
            <span
              className="w-6 text-center text-[12px] tabular-nums shrink-0"
              style={{ color: active ? ACCENT : undefined }}
            >
              {active && playing ? '▶' : index + 1}
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={THANAS_ALBUM_COVER} alt="" className="w-8 h-8 rounded-md object-cover shrink-0" />
            <span
              className="text-[13px] font-medium truncate flex-1"
              style={{ color: active ? ACCENT : undefined }}
            >
              {file.name}
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
              {Math.max(1, Math.round(file.size / 1024))} KB
            </span>
          </button>
        );
      })}
    </div>
  );
}

function VideoPlayerApp() {
  const media = useLocalMedia();
  const [error, setError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tracks = media.files;
  const asset = media.asset;

  const move = (index: number) => {
    media.setIndex(index);
    setError(false);
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#0c0c10] text-neutral-100 overflow-hidden">
      {/* Dark Frosted Media Toolbar */}
      <header className="shrink-0 flex items-center flex-wrap gap-2 px-4 py-2.5 border-b border-white/10 bg-white/[0.04] backdrop-blur-xl">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white/10 hover:bg-white/15 transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Open Video
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) {
              media.setFiles(files);
              setError(false);
            }
          }}
        />
        <div className="text-[12px] [&_select]:bg-white/10 [&_select]:border [&_select]:border-white/15 [&_select]:text-white [&_select]:rounded-lg [&_select]:px-2 [&_select]:py-1 [&_select]:text-[12px]">
          <LibraryPicker
            filter={(file) => file.type.startsWith('video/')}
            onPick={(file) => {
              media.setFiles([...tracks, file]);
              media.setIndex(tracks.length);
              setError(false);
            }}
          />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            disabled={media.index === 0 || tracks.length === 0}
            onClick={() => move(media.index - 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] bg-white/10 hover:bg-white/15 disabled:opacity-30 transition-colors"
          >
            <SkipBack className="w-3.5 h-3.5" />
            Previous
          </button>
          <button
            type="button"
            disabled={media.index + 1 >= tracks.length}
            onClick={() => move(media.index + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] bg-white/10 hover:bg-white/15 disabled:opacity-30 transition-colors"
          >
            Next
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Dark Cinema Stage */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 overflow-y-auto thin-scrollbar">
        {asset ? (
          <div className="w-full max-w-4xl flex flex-col gap-3">
            <video
              key={asset.url}
              src={asset.url}
              controls
              preload="metadata"
              onError={() => setError(true)}
              onEnded={() => {
                if (media.index + 1 < tracks.length) move(media.index + 1);
              }}
              className="w-full max-h-[60vh] rounded-2xl bg-black shadow-2xl ring-1 ring-white/10"
            />
            <div className="flex items-center justify-between px-1">
              <span className="text-[13px] font-medium truncate">{asset.file.name}</span>
              <span className="text-[11px] text-neutral-400">
                {media.index + 1} / {tracks.length}
              </span>
            </div>
            {error && (
              <p role="alert" className="text-[12px] text-red-400 px-1">
                The browser could not play this format.
              </p>
            )}
            {tracks.length > 1 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {tracks.map((file, idx) => (
                  <button
                    key={`${file.name}-${idx}`}
                    type="button"
                    aria-pressed={media.index === idx}
                    onClick={() => move(idx)}
                    className={`px-3 py-1 rounded-full text-[11.5px] truncate max-w-[200px] transition-colors ${
                      media.index === idx
                        ? 'bg-indigo-500 text-white font-medium'
                        : 'bg-white/10 text-neutral-300 hover:bg-white/15'
                    }`}
                  >
                    {file.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center max-w-xs">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center mx-auto mb-4 shadow-xl ring-1 ring-white/20">
              <Film className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-[17px] font-semibold">No Video Selected</h2>
            <p className="text-[12.5px] text-neutral-400 mt-1 mb-4">
              Choose a local video file to play it with crisp dark cinema controls.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-full text-[12.5px] font-semibold bg-indigo-500 hover:bg-indigo-600 text-white transition-colors"
            >
              Open Local Videos
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Music() {
  return <MusicPlayer />;
}

export function VideoPlayer() {
  return <VideoPlayerApp />;
}
