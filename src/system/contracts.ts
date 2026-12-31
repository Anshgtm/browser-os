export type AppId =
  | 'files' | 'terminal' | 'browser' | 'notes' | 'calculator'
  | 'calendar' | 'settings' | 'editor' | 'image-viewer' | 'tasks' | 'task-manager' | 'system-monitor' | 'app-store'
  | 'clock' | 'todo' | 'pdf' | 'photos' | 'music' | 'video' | 'screenshots' | 'paint' | 'weather' | 'mail' | 'contacts' | 'linkedin' | 'github';

export interface LaunchOptions {
  fileId?: string;
  workspaceId?: string;
}

export interface Application {
  id: AppId;
  name: string;
  category: 'system' | 'productivity' | 'utilities';
  instances: 'single' | 'multiple';
  accepts?: readonly string[];
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowState {
  id: string;
  appId: AppId;
  workspaceId: string;
  bounds: Bounds;
  restoreBounds?: Bounds;
  mode: 'normal' | 'minimized' | 'maximized' | 'snapped';
}

export interface Workspace {
  id: string;
  name: string;
  windowOrder: readonly string[];
  focusedWindowId?: string;
}

interface EntryMetadata {
  id: string;
  parentId: string | null;
  name: string;
  modifiedAt: number;
}

export type FileEntry = EntryMetadata & (
  | { kind: 'directory' }
  | { kind: 'file'; mediaType: string; size: number }
);

export interface Filesystem {
  list(directoryId: string): Promise<FileEntry[]>;
  read(fileId: string): Promise<Blob>;
  createDirectory(parentId: string, name: string): Promise<FileEntry>;
  write(parentId: string, name: string, data: Blob): Promise<FileEntry>;
  remove(id: string): Promise<void>;
  rename(id: string, name: string): Promise<void>;
  move(id: string, parentId: string): Promise<void>;
  copy(id: string, parentId: string): Promise<FileEntry>;
}

export interface SystemServices {
  files: Filesystem;
  launch(id: AppId, options?: LaunchOptions): void;
  notify(message: { title: string; detail?: string }): void;
}
