import { applications } from '../system/applications';
import { useWindows } from '../system/windows';

export { MenuBar as ThanasMenuBar } from './thanas-source/MenuBar';

export function useFocusedApplication() {
  const focusedWindow = useWindows((state) => state.windows.filter((entry) =>
    entry.workspaceId === state.activeSpace && !entry.minimized).at(-1));
  return { focusedWindow, focusedApp: focusedWindow ? applications[focusedWindow.app] : undefined };
}

