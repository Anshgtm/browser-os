'use client';

import { Bell, Grid2X2, Layers2, Search, SlidersVertical } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAppearance } from '../system/appearance';
import { loadLibrary } from '../system/file-library';
import { useDesktop } from '../system/desktop-state';
import { useNotices, useSystemPreferences } from '../system/preferences';
import { useWindows } from '../system/windows';
import { ApplicationLauncher } from './application-launcher';
import { AppearanceDialog, useCustomWallpaper } from './appearance-dialog';
import { ControlCenter, NotificationCenter } from './control-center';
import { DesktopWorkspace } from './desktop-workspace';
import { MissionControl } from './mission-control';
import { PauseScreen } from './pause-screen';
import { Spotlight } from './spotlight';
import { Taskbar } from './taskbar';
import { useDesktopSpotlightShortcut } from './thanas-desktop-events';
import { Desktop as ThanasDesktop } from './thanas-source/Desktop';
import { WindowArea } from './window-area';
import './thanas-shell.css';

type Panel = 'launcher' | 'appearance' | 'alerts' | 'controls' | 'mission' | 'spotlight' | 'pause';

export function Desktop() {
  const [panel, setPanel] = useState<Panel>();
  const dockSide = useDesktop((state) => state.dockSide);
  const wallpaper = useAppearance((state) => state.wallpaper);
  const { theme, accent, profile } = useSystemPreferences();
  const notices = useNotices((state) => state.notices);
  const activeSpace = useWindows((state) => state.activeSpace);
  const spaceName = useWindows((state) => state.spaces.find(({ id }) => id === state.activeSpace)?.name);
  const files = useWindows((state) => state.windows.find((entry) => entry.app === 'files'));
  const custom = useCustomWallpaper();
  const customBackground = wallpaper === 'custom' && custom.url
    ? { background: 'center / cover no-repeat url("' + custom.url + '")' } : undefined;
  const openAppearance = () => setPanel('appearance');
  const openSpotlight = useCallback(() => setPanel('spotlight'), []);
  useDesktopSpotlightShortcut(openSpotlight);
  const togglePanel = (next: Panel) => setPanel((current) => current === next ? undefined : next);

  useEffect(() => {
    void loadLibrary();
    void useAppearance.persist.rehydrate();
    void useDesktop.persist.rehydrate();
    void useSystemPreferences.persist.rehydrate();
    void useWindows.persist.rehydrate();

    function shortcut(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setPanel((current) => current === 'alerts' || current === 'controls' ? undefined : current);
      }
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (document.querySelector('[data-state="open"][role="dialog"]')) return;
      const manager = useWindows.getState();
      const localWindows = manager.windows.filter((entry) => entry.workspaceId === manager.activeSpace);
      const active = localWindows.filter((entry) => !entry.minimized).at(-1);
      const key = event.key.toLowerCase();
      if (event.code === 'Space') {
        event.preventDefault();
        setPanel('launcher');
      } else if (key === 'f' || key === 'm') {
        event.preventDefault();
        setPanel(key === 'f' ? 'spotlight' : 'mission');
      } else if (key === 'd') {
        event.preventDefault();
        manager.showDesktop();
      } else if (key === useSystemPreferences.getState().shortcutKey) {
        event.preventDefault();
        const next = localWindows.find((entry) => entry.id !== active?.id);
        if (next) manager.focus(next.id);
      } else if (active && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        manager.layout(active.id, event.key === 'ArrowLeft' ? 'left' : 'right');
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => {
    if (panel !== 'alerts' && panel !== 'controls') return;
    function outside(event: PointerEvent) {
      if (!(event.target as Element).closest('.desktop-notices, .system-actions')) setPanel(undefined);
    }
    window.addEventListener('pointerdown', outside);
    return () => window.removeEventListener('pointerdown', outside);
  }, [panel]);

  return (
    <DesktopWorkspace filesOpen={Boolean(files && !files.minimized && files.workspaceId === activeSpace)}
      showFiles={() => useWindows.getState().launch('files')}
      hideFiles={() => { if (files?.workspaceId === activeSpace) useWindows.getState().close(files.id); }}
      showAppearance={openAppearance}
      showLauncher={() => setPanel('launcher')}
      showMission={() => setPanel('mission')}
      pauseDesktop={() => setPanel('pause')}
      alerts={<>
        <button type="button" className="workspace-trigger" aria-label="Mission Control" title="Mission Control (Alt + Shift + M)"
          aria-haspopup="dialog" onClick={() => setPanel('mission')}><Layers2 size={15} /><span>{spaceName}</span></button>
        <button type="button" className="icon-button" aria-label="Open applications" title="Applications (Alt + Shift + Space)"
          aria-haspopup="dialog" aria-expanded={panel === 'launcher'} onClick={() => setPanel('launcher')}><Grid2X2 size={16} /></button>
        <button type="button" className="icon-button" aria-label="Open Spotlight" title="Spotlight (Alt + Shift + F)"
          aria-haspopup="dialog" onClick={openSpotlight}><Search size={16} /></button>
        <button type="button" className="icon-button desktop-notice-button" aria-label="System alerts" title={profile.trim() || 'Local user'}
          aria-expanded={panel === 'alerts'} onClick={() => togglePanel('alerts')}>
          <Bell size={16} aria-hidden="true" />{notices.length > 0 && <span aria-hidden="true" />}
        </button>
        <button type="button" className="icon-button" aria-label="Control Center" aria-expanded={panel === 'controls'}
          onClick={() => togglePanel('controls')}><SlidersVertical size={16} /></button>
      </>}
      renderShell={({ menuBar, desktopItems }) => (
        <ThanasDesktop wallpaper={wallpaper} dockSide={dockSide} theme={theme} accent={accent}
          background={customBackground} launchpadOpen={panel === 'launcher'} MenuBar={menuBar} desktopItems={desktopItems}
          windows={<WindowArea openAppearance={openAppearance} />}
          Spotlight={<Spotlight open={panel === 'spotlight'} onOpenChange={(open) => setPanel(open ? 'spotlight' : undefined)} openAppearance={openAppearance} />}
          Dock={<Taskbar menuOpen={panel === 'launcher'} openMenu={() => setPanel('launcher')} />}>
          <NotificationCenter open={panel === 'alerts'} />
          {panel === 'controls' && <ControlCenter openSettings={() => { setPanel(undefined); useWindows.getState().launch('settings'); }} />}
          <div className="sr-only" role="status">{notices.at(-1)?.message}</div>

          <ApplicationLauncher open={panel === 'launcher'} onOpenChange={(open) => setPanel(open ? 'launcher' : undefined)} />
          <MissionControl open={panel === 'mission'} onOpenChange={(open) => setPanel(open ? 'mission' : undefined)} />
          {panel === 'pause' && <PauseScreen onResume={() => setPanel(undefined)} />}
          <AppearanceDialog open={panel === 'appearance'} onOpenChange={(open) => setPanel(open ? 'appearance' : undefined)}
            customUrl={custom.url} setImage={custom.setImage} />
        </ThanasDesktop>
      )} />
  );
}