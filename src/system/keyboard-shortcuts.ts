export type ShortcutCategory = 'System' | 'Desktop' | 'Window Management' | 'Applications' | 'Dock' | 'Browser' | 'Text Editing' | 'Media & Controls';

export interface ShortcutDefinition {
  id: string;
  action: string;
  description: string;
  category: ShortcutCategory;
  keys: readonly string[];
  allowInEditable?: boolean;
}

export const SYSTEM_SHORTCUTS: readonly ShortcutDefinition[] = [
  { id: 'spotlight', action: 'Open Spotlight', description: 'Search apps, files, and actions.', category: 'System', keys: ['Ctrl+Alt+Space'] },
  { id: 'show-desktop', action: 'Show or restore desktop', description: 'Minimize windows or restore the previous set.', category: 'Desktop', keys: ['Ctrl+Alt+D'] },
  { id: 'files', action: 'Open Files', description: 'Open or focus the Files app.', category: 'Applications', keys: ['Ctrl+Alt+E'] },
  { id: 'lock', action: 'Lock screen', description: 'Lock Strata.', category: 'System', keys: ['Ctrl+Alt+L'], allowInEditable: true },
  { id: 'mission-control', action: 'Open Mission Control', description: 'View desktops and their windows.', category: 'System', keys: ['Ctrl+Alt+M'] },
  { id: 'control-center', action: 'Open Control Center', description: 'View desktop controls.', category: 'System', keys: ['Ctrl+Alt+A'] },
  { id: 'notifications', action: 'Open Notification Center', description: 'View system notifications.', category: 'System', keys: ['Ctrl+Alt+N'] },
  { id: 'settings', action: 'Open Settings', description: 'Open system preferences.', category: 'System', keys: ['Ctrl+Alt+,'] },
  { id: 'shortcuts-help', action: 'Keyboard shortcuts help', description: 'Open this shortcut reference.', category: 'System', keys: ['Ctrl+Alt+/'] },
  { id: 'close-overlay', action: 'Close overlay', description: 'Dismiss the active Strata overlay.', category: 'System', keys: ['Ctrl+Alt+Escape'], allowInEditable: true },
  { id: 'restart', action: 'Restart Strata', description: 'Restart the browser desktop session.', category: 'System', keys: ['Ctrl+Alt+Shift+R'], allowInEditable: true },
  { id: 'sleep', action: 'Sleep', description: 'Show the sleep screen.', category: 'System', keys: ['Ctrl+Alt+Q'], allowInEditable: true },
  { id: 'screenshot', action: 'Open Screenshot Tool', description: 'Open Strata’s screenshot utility.', category: 'Applications', keys: ['Ctrl+Alt+S'] },
  { id: 'snap-left', action: 'Snap window left', description: 'Place the active window on the left.', category: 'Window Management', keys: ['Ctrl+Alt+ArrowLeft'] },
  { id: 'snap-right', action: 'Snap window right', description: 'Place the active window on the right.', category: 'Window Management', keys: ['Ctrl+Alt+ArrowRight'] },
  { id: 'maximize', action: 'Maximize window', description: 'Maximize the active window.', category: 'Window Management', keys: ['Ctrl+Alt+ArrowUp'] },
  { id: 'maximize-vertical', action: 'Maximize window vertically', description: 'Fill the desktop height while keeping the window width.', category: 'Window Management', keys: ['Ctrl+Alt+Shift+ArrowUp'] },
  { id: 'minimize', action: 'Minimize window', description: 'Minimize the active window.', category: 'Window Management', keys: ['Ctrl+Alt+ArrowDown'] },
  { id: 'restore-window', action: 'Restore active window size', description: 'Return a snapped or maximized window to floating size.', category: 'Window Management', keys: ['Ctrl+Alt+Shift+ArrowDown'] },
  { id: 'restore-windows', action: 'Restore minimized windows', description: 'Restore minimized windows on this desktop.', category: 'Window Management', keys: ['Ctrl+Alt+Shift+M'] },
  { id: 'close-window', action: 'Close active window', description: 'Close the frontmost Strata window.', category: 'Window Management', keys: ['Ctrl+Alt+W'] },
  { id: 'window-switcher', action: 'Window switcher', description: 'Tab through open windows, then press Enter to focus one.', category: 'Window Management', keys: ['Ctrl+Alt+Tab'] },
  { id: 'browser', action: 'Open Browser', description: 'Open or focus the Browser app.', category: 'Applications', keys: ['Ctrl+Alt+B'] },
  { id: 'terminal', action: 'Open Terminal', description: 'Open or focus Terminal.', category: 'Applications', keys: ['Ctrl+Alt+T'] },
  { id: 'launchpad', action: 'Open Launchpad', description: 'Show installed applications.', category: 'Dock', keys: ['Ctrl+Alt+O'] },
  { id: 'dock-focus', action: 'Focus Dock', description: 'Move keyboard focus to the first Dock item.', category: 'Dock', keys: ['Ctrl+Alt+F'] },
  { id: 'dock-visibility', action: 'Toggle Dock auto-hide', description: 'Toggle whether the Dock hides at the screen edge.', category: 'Dock', keys: ['Ctrl+Alt+Shift+D'] },
  { id: 'quit-app', action: 'Quit active app', description: 'Close the frontmost app window.', category: 'Dock', keys: ['Ctrl+Alt+Shift+Q'] },
  { id: 'hide-app', action: 'Hide active app', description: 'Minimize the frontmost app window.', category: 'Dock', keys: ['Ctrl+Alt+H'] },
  { id: 'hide-others', action: 'Hide other apps', description: 'Minimize all other windows on this desktop.', category: 'Dock', keys: ['Ctrl+Alt+Shift+H'] },
  { id: 'browser-new-tab', action: 'New browser tab', description: 'Open a tab in Strata Browser.', category: 'Browser', keys: ['Ctrl+Alt+Shift+T'], allowInEditable: true },
  { id: 'browser-close-tab', action: 'Close browser tab', description: 'Close the current Strata Browser tab.', category: 'Browser', keys: ['Ctrl+Alt+Shift+W'], allowInEditable: true },
  { id: 'browser-reopen-tab', action: 'Reopen closed tab', description: 'Restore the last closed Strata Browser tab.', category: 'Browser', keys: ['Ctrl+Alt+Shift+Y'], allowInEditable: true },
  { id: 'browser-next-tab', action: 'Next browser tab', description: 'Switch to the next Strata Browser tab.', category: 'Browser', keys: ['Ctrl+Alt+PageDown'], allowInEditable: true },
  { id: 'browser-previous-tab', action: 'Previous browser tab', description: 'Switch to the previous Strata Browser tab.', category: 'Browser', keys: ['Ctrl+Alt+PageUp'], allowInEditable: true },
  { id: 'browser-address', action: 'Focus address bar', description: 'Focus the Strata Browser address field.', category: 'Browser', keys: ['Ctrl+Alt+Shift+L'], allowInEditable: true },
  { id: 'browser-reload', action: 'Reload page', description: 'Reload the current internal browser page.', category: 'Browser', keys: ['Ctrl+Alt+F5'], allowInEditable: true },
  { id: 'browser-back', action: 'Go back', description: 'Go back in the active tab history.', category: 'Browser', keys: ['Ctrl+Alt+Shift+ArrowLeft'], allowInEditable: true },
  { id: 'browser-forward', action: 'Go forward', description: 'Go forward in the active tab history.', category: 'Browser', keys: ['Ctrl+Alt+Shift+ArrowRight'], allowInEditable: true },
  { id: 'browser-bookmark', action: 'Toggle bookmark', description: 'Bookmark or unbookmark the current page.', category: 'Browser', keys: ['Ctrl+Alt+Shift+D'], allowInEditable: true },
  ...Array.from({ length: 9 }, (_, index) => ({
    id: `browser-tab-${index + 1}`,
    action: `Switch to browser tab ${index + 1}`,
    description: 'Select a tab in the active Strata Browser window.',
    category: 'Browser' as const,
    keys: [`Ctrl+Alt+${index + 1}`],
    allowInEditable: true,
  })),
  { id: 'theme-toggle', action: 'Toggle light/dark appearance', description: 'Switch the Strata theme.', category: 'Media & Controls', keys: ['Ctrl+Alt+V'] },
  { id: 'bluetooth-toggle', action: 'Toggle Bluetooth', description: 'Toggle Strata Bluetooth status.', category: 'Media & Controls', keys: ['Ctrl+Alt+Shift+B'] },
  { id: 'wifi-toggle', action: 'Toggle Wi-Fi', description: 'Toggle Strata Wi-Fi status.', category: 'Media & Controls', keys: ['Ctrl+Alt+Shift+I'] },
  { id: 'wallpaper-next', action: 'Next wallpaper', description: 'Cycle to the next available desktop wallpaper.', category: 'Media & Controls', keys: ['Ctrl+Alt+Shift+P'] },
  { id: 'media-play-pause', action: 'Play or pause', description: 'Toggle playback in the Strata Music app.', category: 'Media & Controls', keys: ['Ctrl+Alt+Shift+Space'], allowInEditable: true },
  { id: 'media-next', action: 'Next track', description: 'Skip to the next queued track.', category: 'Media & Controls', keys: ['Ctrl+Alt+Shift+PageDown'], allowInEditable: true },
  { id: 'media-previous', action: 'Previous track', description: 'Go to the previous queued track.', category: 'Media & Controls', keys: ['Ctrl+Alt+Shift+PageUp'], allowInEditable: true },
  { id: 'volume-up', action: 'Volume up', description: 'Raise Strata media and alert volume.', category: 'Media & Controls', keys: ['Ctrl+Alt+Equal'], allowInEditable: true },
  { id: 'volume-down', action: 'Volume down', description: 'Lower Strata media and alert volume.', category: 'Media & Controls', keys: ['Ctrl+Alt+Minus'], allowInEditable: true },
  { id: 'volume-mute', action: 'Mute or unmute', description: 'Toggle Strata media and alert volume.', category: 'Media & Controls', keys: ['Ctrl+Alt+Shift+U'], allowInEditable: true },
];

const normalizeKey = (key: string) => {
  if (key === ' ') return 'Space';
  if (key === ',') return ',';
  if (key === '/') return '/';
  if (key.startsWith('Arrow')) return key;
  return key.length === 1 ? key.toUpperCase() : key;
};

export function shortcutFromEvent(event: KeyboardEvent): string {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push('Ctrl');
  if (event.metaKey) parts.push('Meta');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  const physicalKey = event.code.startsWith('Digit')
    ? event.code.slice('Digit'.length)
    : event.code === 'Slash'
      ? '/'
      : event.code === 'Comma'
        ? ','
        : event.code === 'Space'
          ? 'Space'
          : event.key;
  parts.push(normalizeKey(physicalKey));
  return parts.join('+');
}

export function shortcutMatches(event: KeyboardEvent, shortcut: string): boolean {
  return shortcutFromEvent(event) === shortcut;
}

export function isTextEditingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || Boolean(target.closest('input, textarea, select, [role="textbox"], [contenteditable="true"]'));
}

export function shortcutLabel(shortcut: string): string {
  return shortcut.split('+').map((key) => key === 'Meta' ? 'Win' : key).join(' + ');
}
