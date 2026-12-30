import { create } from 'zustand';
import { useWindows } from './windows';

export const useFileNavigation = create<{ request?: { id: string } }>(() => ({}));

export function revealDesktopFile(id: string) {
  useFileNavigation.setState({ request: { id } });
  useWindows.getState().launch('files');
}
