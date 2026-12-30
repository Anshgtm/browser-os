import { applications, type CoreAppId } from './applications';
import { useDesktop } from './desktop-state';
import { useWindows } from './windows';

export function setAppInstalled(id: CoreAppId, installed: boolean) {
  if (!applications[id].optional) return;
  const desktop = useDesktop.getState();
  const removed = desktop.removedApps.filter((app) => app !== id);
  desktop.update(installed ? { removedApps: removed } : {
    removedApps: [...removed, id],
    dockApps: desktop.dockApps.filter((app) => app !== id),
  });
  if (!installed) {
    const manager = useWindows.getState();
    manager.windows.filter((window) => window.app === id).forEach((window) => manager.close(window.id));
  }
}
