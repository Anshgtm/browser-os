'use client';

import { Bell, Grid2X2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppearance } from '../system/appearance';
import { loadLibrary } from '../system/file-library';
import { useDesktop } from '../system/desktop-state';
import { useNotices, useSystemPreferences } from '../system/preferences';
import { useWindows } from '../system/windows';
import { ApplicationLauncher } from './application-launcher';
import { AppearanceDialog, useCustomWallpaper } from './appearance-dialog';
import { DesktopWorkspace } from './desktop-workspace';
import { Taskbar } from './taskbar';
import { WindowArea } from './window-area';

export function Desktop() {
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const dockSide = useDesktop((state) => state.dockSide);
  const wallpaper = useAppearance((state) => state.wallpaper);
  const { theme, accent, profile } = useSystemPreferences();
  const notices = useNotices((state) => state.notices);
  const files = useWindows((state) => state.windows.find((entry) => entry.app === 'files'));
  const custom = useCustomWallpaper();
  const customBackground = wallpaper === 'custom' && custom.url
    ? { background: 'center / cover no-repeat url("' + custom.url + '")' } : undefined;
  const openAppearance = () => setAppearanceOpen(true);

  useEffect(() => {
    void loadLibrary();
    void useAppearance.persist.rehydrate();
    void useDesktop.persist.rehydrate();
    void useSystemPreferences.persist.rehydrate();
    function shortcut(event: KeyboardEvent) {
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const manager = useWindows.getState();
      const active = manager.windows.filter((entry) => !entry.minimized).at(-1);
      if (event.code === 'Space') {
        event.preventDefault();
        setLauncherOpen(true);
      } else if (event.key.toLowerCase() === useSystemPreferences.getState().shortcutKey) {
        event.preventDefault();
        const next = manager.windows.find((entry) => entry.id !== active?.id);
        if (next) manager.focus(next.id);
      } else if (active && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        manager.layout(active.id, event.key === 'ArrowLeft' ? 'left' : 'right');
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  return (
    <main className="desktop" data-wallpaper={wallpaper} data-dock-side={dockSide} data-theme={theme} data-accent={accent} style={customBackground}>
      <DesktopWorkspace filesOpen={Boolean(files && !files.minimized)}
        showFiles={() => useWindows.getState().launch('files')}
        hideFiles={() => { if (files) useWindows.getState().close(files.id); }}
        showAppearance={openAppearance}
        showLauncher={() => setLauncherOpen(true)}
        alerts={<>
        <button type="button" className="icon-button" aria-label="Open applications" title="Applications (Alt + Shift + Space)"
          aria-haspopup="dialog" aria-expanded={launcherOpen} onClick={() => setLauncherOpen(true)}><Grid2X2 size={16} /></button>
        <button type="button" className="icon-button desktop-notice-button" aria-label="System alerts" title={profile.trim() || 'Local user'}
          aria-expanded={noticeOpen} onClick={() => setNoticeOpen(!noticeOpen)}>
          <Bell size={16} aria-hidden="true" />{notices.length > 0 && <span aria-hidden="true" />}
        </button></>} />

      <WindowArea openAppearance={openAppearance} />
      <Taskbar menuOpen={launcherOpen} openMenu={() => setLauncherOpen(true)} />

      {noticeOpen && <section className="desktop-notices" aria-label="System alerts">
        <h2>System alerts</h2>
        {notices.length ? <ul>{notices.map(({ id, message }, index) => <li key={id + '-' + index}>{message}</li>)}</ul> : <p>No system alerts.</p>}
        <button type="button" disabled={!notices.length} onClick={useNotices.getState().clear}>Clear alerts</button>
      </section>}
      <div className="sr-only" role="status">{notices.at(-1)?.message}</div>

      <ApplicationLauncher open={launcherOpen} onOpenChange={setLauncherOpen} />
      <AppearanceDialog open={appearanceOpen} onOpenChange={setAppearanceOpen} customUrl={custom.url} setImage={custom.setImage} />
    </main>
  );
}
