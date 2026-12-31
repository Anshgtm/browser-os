/**
 * Central asset & icon registry for the ThanasOS UI layer inside Strata.
 * Code integration adapted from ThanasOS (MIT). Copyright (c) 2026 Thanas R.
 * Cursor SVGs credited to ful1e5/apple_cursor. See THIRD_PARTY_NOTICES.md.
 */
import type { CoreAppId } from '../system/applications';

export interface WallpaperOption {
  id:
    | 'wallpaper-mountain'
    | 'wallpaper-tahoe'
    | 'wallpaper-aurora'
    | 'wallpaper-dolomites'
    | 'wallpaper-alps'
    | 'wallpaper-annapurna'
    | 'wallpaper-pacific-coast'
    | 'wallpaper-sunset-waves'
    | 'prism'
    | 'indigo'
    | 'golden'
    | 'ridgeline'
    | 'graphite';
  label: string;
  src?: string;
  previewClass?: string;
  group: 'thanas' | 'strata';
}

export const THANAS_WALLPAPERS: readonly WallpaperOption[] = [
  { id: 'wallpaper-mountain', label: 'Mountain', src: '/thanas/wallpapers/wallpaper-mountain.jpg', group: 'thanas' },
  { id: 'wallpaper-tahoe', label: 'Tahoe', src: '/thanas/wallpapers/wallpaper-tahoe.jpg', group: 'thanas' },
  { id: 'wallpaper-aurora', label: 'Aurora', src: '/thanas/wallpapers/wallpaper-aurora.jpg', group: 'thanas' },
  { id: 'wallpaper-dolomites', label: 'Dolomites', src: '/thanas/wallpapers/wallpaper-dolomites.jpg', group: 'thanas' },
  { id: 'wallpaper-alps', label: 'Alps', src: '/thanas/wallpapers/wallpaper-alps.jpg', group: 'thanas' },
  { id: 'wallpaper-annapurna', label: 'Annapurna', src: '/thanas/wallpapers/wallpaper-annapurna.jpg', group: 'thanas' },
  { id: 'wallpaper-pacific-coast', label: 'Pacific Coast', src: '/thanas/wallpapers/wallpaper-pacific-coast.png', group: 'strata' },
  { id: 'wallpaper-sunset-waves', label: 'Sunset Waves', src: '/thanas/wallpapers/wallpaper-sunset-waves.png', group: 'strata' },
  { id: 'prism', label: 'Prism', previewClass: 'prism', group: 'strata' },
  { id: 'indigo', label: 'Indigo', previewClass: 'indigo', group: 'strata' },
  { id: 'golden', label: 'Golden', previewClass: 'golden', group: 'strata' },
  { id: 'ridgeline', label: 'Ridgeline', previewClass: 'ridge', group: 'strata' },
  { id: 'graphite', label: 'Graphite', previewClass: 'graphite', group: 'strata' },
] as const;

export const THANAS_LOCK_WALLPAPER = '/thanas/wallpapers/wallpaper-tahoe.jpg';
export const THANAS_CONTROL_CENTER_ICON = '/thanas/icons/control-centre.svg';
export const THANAS_TURTLE_LOGO = '/thanas/icons/turtle-logo.png';
export const THANAS_LAUNCHPAD_ICON = '/thanas/icons/launchpad-icon.png';
export const THANAS_TRASH_ICON = '/thanas/icons/trash-icon.png';
export const THANAS_DOCUMENT_ICON = '/thanas/icons/document-icon.png';
export const THANAS_FOLDER_ICON = '/thanas/icons/folder-icon.png';
export const THANAS_ALBUM_COVER = '/thanas/icons/image-asset.jpg';

export const WALLPAPER_URL_MAP: Partial<Record<string, string>> = Object.fromEntries(
  THANAS_WALLPAPERS.filter((w) => w.src).map((w) => [w.id, w.src!]),
);

/** Matching macOS-style PNG icons extracted from ThanasOS for Strata apps. */
export const APP_PNG_ICONS: Partial<Record<CoreAppId, string>> = {
  files: '/thanas/icons/finder-icon.png',
  terminal: '/thanas/icons/terminal-icon.png',
  'system-monitor': '/thanas/icons/journey-icon.png',
  notes: '/thanas/icons/notes-icon.png',
  weather: '/thanas/icons/maps-icon.png',
  calendar: '/thanas/icons/calendar-icon-new.png',
  editor: '/thanas/icons/vscode-icon.png',
  browser: '/thanas/icons/safari-icon.png',
  music: '/thanas/icons/apple-music-icon.png',
  contacts: '/thanas/icons/contact-icon.png',
  calculator: '/thanas/icons/calculator-new-icon.png',
  'app-store': '/thanas/icons/appstore-icon.png',
  settings: '/thanas/icons/settings-icon.png',
};

/** ThanasOS-style glass gradient tiles for Strata apps without a matching PNG icon. */
export const APP_TILE_GRADIENTS: Record<CoreAppId, { bg: string; color: string }> = {
  files: { bg: 'linear-gradient(145deg, #4db5ff 0%, #1c7ef2 100%)', color: '#ffffff' },
  settings: { bg: 'linear-gradient(145deg, #9898a0 0%, #5b5b62 100%)', color: '#ffffff' },
  terminal: { bg: 'linear-gradient(145deg, #2d2f36 0%, #14151a 100%)', color: '#a3f900' },
  'task-manager': { bg: 'linear-gradient(145deg, #3b82f6 0%, #1d4ed8 100%)', color: '#ffffff' },
  'system-monitor': { bg: 'linear-gradient(145deg, #10b981 0%, #047857 100%)', color: '#ffffff' },
  'app-store': { bg: 'linear-gradient(145deg, #38bdf8 0%, #0284c7 100%)', color: '#ffffff' },
  notes: { bg: 'linear-gradient(145deg, #fde047 0%, #eab308 100%)', color: '#422006' },
  editor: { bg: 'linear-gradient(145deg, #60a5fa 0%, #2563eb 100%)', color: '#ffffff' },
  calendar: { bg: 'linear-gradient(145deg, #fb7185 0%, #e11d48 100%)', color: '#ffffff' },
  calculator: { bg: 'linear-gradient(145deg, #fb923c 0%, #ea580c 100%)', color: '#ffffff' },
  clock: { bg: 'linear-gradient(145deg, #3f3f46 0%, #18181b 100%)', color: '#fb923c' },
  todo: { bg: 'linear-gradient(145deg, #a78bfa 0%, #7c3aed 100%)', color: '#ffffff' },
  pdf: { bg: 'linear-gradient(145deg, #f87171 0%, #dc2626 100%)', color: '#ffffff' },
  photos: { bg: 'linear-gradient(145deg, #f472b6 0%, #fb923c 50%, #38bdf8 100%)', color: '#ffffff' },
  music: { bg: 'linear-gradient(145deg, #fb7185 0%, #fa2d48 100%)', color: '#ffffff' },
  video: { bg: 'linear-gradient(145deg, #818cf8 0%, #4f46e5 100%)', color: '#ffffff' },
  screenshots: { bg: 'linear-gradient(145deg, #34d399 0%, #0d9488 100%)', color: '#ffffff' },
  paint: { bg: 'linear-gradient(145deg, #c084fc 0%, #ec4899 100%)', color: '#ffffff' },
  browser: { bg: 'linear-gradient(145deg, #38bdf8 0%, #2563eb 100%)', color: '#ffffff' },
  weather: { bg: 'linear-gradient(145deg, #0ea5e9 0%, #38bdf8 60%, #fde047 100%)', color: '#ffffff' },
  mail: { bg: 'linear-gradient(145deg, #60a5fa 0%, #1d4ed8 100%)', color: '#ffffff' },
  contacts: { bg: 'linear-gradient(145deg, #a8a29e 0%, #57534e 100%)', color: '#ffffff' },
  linkedin: { bg: 'linear-gradient(145deg, #38bdf8 0%, #0a66c2 100%)', color: '#ffffff' },
  github: { bg: 'linear-gradient(145deg, #55545f 0%, #17171c 100%)', color: '#ffffff' },
  'my-application': { bg: 'linear-gradient(145deg, #76a7f6 0%, #3453a8 100%)', color: '#ffffff' },
};
