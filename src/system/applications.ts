import {
  Activity, Brush, Calculator, CalendarDays, Camera, CheckSquare, Clock, CloudSun,
  Contact, FileText, Folder, Github, Globe, Image, Linkedin, ListTree, Mail, Music2, NotebookPen,
  Settings, Store, Terminal, Video, AppWindow, type LucideIcon,
} from 'lucide-react';
import { lazy, type ComponentType } from 'react';
import type { Application } from './contracts';

export interface AppProps {
  openAppearance: () => void;
}

export type CoreAppId = 'files' | 'settings' | 'terminal' | 'task-manager' | 'system-monitor'
  | 'app-store' | 'notes' | 'calculator'
  | 'editor' | 'calendar' | 'clock' | 'todo' | 'pdf' | 'photos' | 'music' | 'video' | 'screenshots' | 'paint' | 'browser' | 'weather' | 'mail' | 'contacts' | 'linkedin' | 'github' | 'my-application';

export const applicationCategories = {
  system: 'System',
  productivity: 'Productivity',
  media: 'Media & Creative',
  internet: 'Internet & Communication',
} as const;
export type AppCategory = keyof typeof applicationCategories;

interface CatalogApp {
  name: string;
  category: AppCategory;
  diagramCategory?: AppCategory;
  icon: LucideIcon;
  description: string;
}

interface RegisteredApp extends Omit<Application, 'category'>, CatalogApp {
  optional?: boolean;
  version: string;
  description: string;
  size: readonly [number, number];
  minimum: readonly [number, number];
  chromeMode?: 'default' | 'transparent' | 'integrated';
  chromeColor?: string;
  nonResizable?: boolean;
  noMaximize?: boolean;
  component: ComponentType<AppProps>;
}

function optionalApp(
  app: Omit<RegisteredApp, 'size' | 'minimum' | 'instances' | 'version'> & Partial<Pick<RegisteredApp, 'size' | 'minimum'>>,
): RegisteredApp {
  return { optional: true, size: [660, 474], minimum: [300, 240], instances: 'single', version: '1.0.0', ...app };
}

export const applications: Record<CoreAppId, RegisteredApp> = {
  'my-application': {
    id: 'my-application', name: 'My Application', category: 'internet', instances: 'single', version: '1.0.0',
    description: 'Save and open a website or project.', icon: AppWindow,
    size: [680, 460], minimum: [320, 240], chromeMode: 'integrated',
    component: lazy(() => import('../apps/my-application')),
  },
  'task-manager': {
    id: 'task-manager', name: 'Task Manager', category: 'system', instances: 'single', version: '1.0.0',
    description: 'Inspect open Strata apps and end their processes.', icon: ListTree,
    size: [660, 420], minimum: [330, 240],
    component: lazy(() => import('../apps/task-manager')),
  },
  settings: {
    id: 'settings', name: 'Settings', category: 'system', instances: 'single', version: '1.0.0',
    description: 'Manage Strata preferences, apps and storage.', icon: Settings,
    size: [920, 680], minimum: [330, 240], chromeMode: 'integrated',
    component: lazy(() => import('../apps/settings')),
  },
  terminal: {
    id: 'terminal', name: 'Terminal', category: 'system', instances: 'multiple', version: '1.0.0',
    description: 'Work with virtual desktop files using local commands.', icon: Terminal,
    size: [655, 405], minimum: [300, 210], chromeMode: 'transparent', chromeColor: '#1d1f21',
    component: lazy(() => import('../apps/terminal')),
  },
  'system-monitor': {
    id: 'system-monitor', name: 'System Monitor', category: 'system', instances: 'single', version: '1.0.0',
    description: 'Track app activity and browser origin storage.', icon: Activity,
    size: [670, 450], minimum: [330, 230],
    component: lazy(() => import('../apps/system-monitor')),
  },
  'app-store': {
    id: 'app-store', name: 'App Store', category: 'system', instances: 'single', version: '1.0.0',
    description: 'Manage the apps available on this desktop.', icon: Store,
    size: [980, 660], minimum: [300, 230], chromeMode: 'integrated',
    component: lazy(() => import('../apps/app-store')),
  },
  files: {
    id: 'files', name: 'Files', category: 'system', instances: 'single', version: '1.0.0',
    description: 'Browse desktop documents and bundled samples.', icon: Folder,
    size: [880, 465], minimum: [330, 235], accepts: ['text/plain', 'image/png'], chromeMode: 'integrated',
    component: lazy(() => import('../desktop/files-window')),
  },
  notes: {
    id: 'notes', name: 'Notes', category: 'productivity', instances: 'single', version: '1.0.0', optional: true,
    description: 'Write, search, and save notes to Files.', icon: NotebookPen,
    size: [655, 435], minimum: [310, 240], accepts: ['text/plain'], chromeMode: 'integrated',
    component: lazy(() => import('../apps/notes')),
  },
  editor: optionalApp({
    id: 'editor', name: 'Text Editor', category: 'productivity', icon: FileText,
    description: 'Open and edit virtual desktop documents.',
    component: lazy(() => import('../apps/text-editor')),
  }),
  calendar: optionalApp({
    id: 'calendar', name: 'Calendar', category: 'productivity', icon: CalendarDays,
    description: 'Create events on a monthly calendar.', chromeMode: 'integrated',
    component: lazy(() => import('../apps/calendar')),
  }),
  calculator: {
    id: 'calculator', name: 'Calculator', category: 'productivity', instances: 'single', version: '1.0.0', optional: true,
    description: 'Calculate with a keyboard or keypad and revisit results.', icon: Calculator,
    size: [300, 520], minimum: [280, 480], chromeMode: 'integrated', nonResizable: true,
    component: lazy(() => import('../apps/calculator')),
  },
  clock: optionalApp({
    id: 'clock', name: 'Clock', category: 'productivity', icon: Clock,
    description: 'Check world time, time an activity, or set a countdown.',
    component: lazy(() => import('../apps/clock')),
  }),
  todo: optionalApp({
    id: 'todo', name: 'To-Do', category: 'productivity', icon: CheckSquare,
    description: 'Track tasks, due dates, and completion.',
    component: lazy(() => import('../apps/todo')),
  }),
  pdf: optionalApp({
    id: 'pdf', name: 'PDF Viewer', category: 'productivity', diagramCategory: 'media', icon: FileText,
    description: 'Preview and download PDFs using browser controls.',
    component: lazy(() => import('../apps/pdf-viewer')),
  }),
  photos: optionalApp({
    id: 'photos', name: 'Photos', category: 'media', icon: Image,
    description: 'Browse local photos, zoom, and rotate.',
    component: lazy(() => import('../apps/photos')),
  }),
  music: optionalApp({
    id: 'music', name: 'Music', category: 'media', icon: Music2,
    description: 'Play a queue of local audio files.',
    size: [980, 660], chromeMode: 'integrated',
    component: lazy(() => import('../apps/media-player').then((module) => ({ default: module.Music }))),
  }),
  video: optionalApp({
    id: 'video', name: 'Video Player', category: 'media', icon: Video,
    description: 'Play local videos with native playback controls.',
    component: lazy(() => import('../apps/media-player').then((module) => ({ default: module.VideoPlayer }))),
  }),
  screenshots: optionalApp({
    id: 'screenshots', name: 'Screenshot Tool', category: 'media', icon: Camera,
    description: 'Capture a browser-selected tab, window, or screen.',
    component: lazy(() => import('../apps/screenshot')),
  }),
  paint: optionalApp({
    id: 'paint', name: 'Paint', category: 'media', icon: Brush,
    description: 'Draw on a canvas and export PNG images.',
    component: lazy(() => import('../apps/paint')),
  }),
  browser: optionalApp({
    id: 'browser', name: 'Browser', category: 'internet', icon: Globe,
    description: 'Open web addresses and keep bookmarks and history.',
    size: [1060, 700], chromeMode: 'integrated',
    component: lazy(() => import('../apps/browser')),
  }),
  weather: optionalApp({
    id: 'weather', name: 'Weather', category: 'internet', icon: CloudSun,
    description: 'Read local temperature using browser location.',
    component: lazy(() => import('../apps/weather')),
  }),
  mail: optionalApp({
    id: 'mail', name: 'Mail', category: 'internet', icon: Mail,
    description: 'Compose and organize local email drafts.',
    component: lazy(() => import('../apps/mail')),
  }),
  contacts: optionalApp({
    id: 'contacts', name: 'Contacts', category: 'internet', icon: Contact,
    description: 'Manage and search a local address book.',
    size: [840, 600], chromeMode: 'integrated',
    component: lazy(() => import('../apps/contacts')),
  }),
  linkedin: optionalApp({
    id: 'linkedin', name: 'LinkedIn', category: 'internet', icon: Linkedin,
    description: 'View your LinkedIn profile fields through approved OAuth access.',
    size: [680, 560], minimum: [360, 320], chromeMode: 'integrated',
    component: lazy(() => import('../apps/linkedin-app')),
  }),
  github: optionalApp({
    id: 'github', name: 'GitHub', category: 'internet', icon: Github,
    description: 'Explore GitHub profile, repositories, search, and authenticated actions.',
    size: [920, 650], minimum: [520, 420], chromeMode: 'integrated',
    component: lazy(() => import('../apps/github-app')),
  }),
};

export function isCoreApp(id: string): id is CoreAppId {
  return Object.hasOwn(applications, id);
}

export const applicationCatalog: Record<string, CatalogApp> = applications;
