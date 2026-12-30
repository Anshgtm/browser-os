'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAppearance } from '../system/appearance';
import { useDesktop } from '../system/desktop-state';
import { loadLibrary } from '../system/file-library';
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
import { HelloIntro } from './thanas-source/HelloIntro';
import { HelpModal } from './thanas-source/HelpModal';
import { RestartScreen } from './thanas-source/RestartScreen';
import { ShortcutsModal } from './thanas-source/ShortcutsModal';
import { SleepScreen } from './thanas-source/SleepScreen';
import { WindowArea } from './window-area';
import './thanas-shell.css';

type Panel = 'launcher' | 'appearance' | 'alerts' | 'controls' | 'mission' | 'spotlight' | 'pause' | 'shortcuts' | 'help';
const VISITED_KEY = 'strata-thanas-visited-v1';

export function Desktop() {
  const [panel, setPanel] = useState<Panel>();
  const [launchpadClosing, setLaunchpadClosing] = useState(false);
  const [showHello, setShowHello] = useState(false);
  const [relocking, setRelocking] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [restarting, setRestarting] = useState(false);

  const dockSide = useDesktop((state) => state.dockSide);
  const wallpaper = useAppearance((state) => state.wallpaper);
  const { theme, accent, brightness, showTurtleLogo } = useSystemPreferences();
  const notices = useNotices((state) => state.notices);
  const activeSpace = useWindows((state) => state.activeSpace);
  const files = useWindows((state) => state.windows.find((entry) => entry.app === 'files'));
  const custom = useCustomWallpaper();
  const customBackground = wallpaper === 'custom' && custom.url
    ? { background: `center / cover no-repeat url("${custom.url}")` }
    : undefined;

  const openAppearance = () => setPanel('appearance');
  const openSpotlight = useCallback(() => setPanel('spotlight'), []);
  const togglePanel = useCallback((next: Panel) => {
    setPanel((current) => (current === next ? undefined : next));
  }, []);
  const lockScreen = useCallback(() => {
    setRelocking(true);
    setPanel('pause');
    window.setTimeout(() => setRelocking(false), 750);
  }, []);

  useDesktopSpotlightShortcut(openSpotlight);

  // Sync Tailwind `.dark` class and mobile cursor detection class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const syncMobile = () => {
      const mobile = window.innerWidth < 768 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      document.documentElement.classList.toggle('is-mobile', mobile);
    };
    syncMobile();
    window.addEventListener('resize', syncMobile);
    return () => window.removeEventListener('resize', syncMobile);
  }, []);

  // Rehydrate persisted Zustand stores + trigger once-per-session HelloIntro & LockScreen
  useEffect(() => {
    void loadLibrary();
    void useAppearance.persist.rehydrate();
    void useDesktop.persist.rehydrate();
    void useSystemPreferences.persist.rehydrate();
    void useWindows.persist.rehydrate();

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!sessionStorage.getItem(VISITED_KEY)) {
      if (!prefersReduced) setShowHello(true);
      setPanel('pause');
      sessionStorage.setItem(VISITED_KEY, '1');
    }

    function shortcut(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setPanel((current) =>
          current === 'alerts' || current === 'controls' || current === 'shortcuts' || current === 'help'
            ? undefined
            : current,
        );
      }
      // Ctrl + Cmd + Q to lock screen (matches ThanasOS)
      if (event.ctrlKey && event.metaKey && event.key.toLowerCase() === 'q') {
        event.preventDefault();
        lockScreen();
        return;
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
  }, [lockScreen]);

  const handleRestart = () => {
    setPanel(undefined);
    setRestarting(true);
  };

  return (
    <DesktopWorkspace
      filesOpen={Boolean(files && !files.minimized && files.workspaceId === activeSpace)}
      showFiles={() => useWindows.getState().launch('files')}
      hideFiles={() => { if (files?.workspaceId === activeSpace) useWindows.getState().close(files.id); }}
      showAppearance={openAppearance}
      showLauncher={() => setPanel('launcher')}
      showMission={() => setPanel('mission')}
      pauseDesktop={lockScreen}
      sleepDesktop={() => { setPanel(undefined); setSleeping(true); }}
      restartDesktop={handleRestart}
      showShortcuts={() => setPanel('shortcuts')}
      showHelp={() => setPanel('help')}
      onSpotlight={openSpotlight}
      onControlCenter={() => togglePanel('controls')}
      onNotifications={() => togglePanel('alerts')}
      onOpenSettings={() => { setPanel(undefined); useWindows.getState().launch('settings'); }}
      controlCenterOpen={panel === 'controls'}
      notificationOpen={panel === 'alerts'}
      noticeCount={notices.length}
      renderShell={({ menuBar, desktopItems }) => (
        <ThanasDesktop
          wallpaper={wallpaper}
          dockSide={dockSide}
          theme={theme}
          accent={accent}
          brightness={brightness}
          background={customBackground}
          launchpadOpen={panel === 'launcher' && !launchpadClosing}
          MenuBar={menuBar}
          desktopItems={desktopItems}
          windows={<WindowArea openAppearance={openAppearance} />}
          Spotlight={
            <Spotlight
              open={panel === 'spotlight'}
              onOpenChange={(open) => setPanel(open ? 'spotlight' : undefined)}
              openAppearance={openAppearance}
              openLauncher={() => setPanel('launcher')}
            />
          }
          Dock={
            <Taskbar
              menuOpen={panel === 'launcher'}
              openMenu={() => setPanel((cur) => (cur === 'launcher' ? undefined : 'launcher'))}
            />
          }
        >
          <NotificationCenter open={panel === 'alerts'} onClose={() => setPanel((c) => (c === 'alerts' ? undefined : c))} />
          <ControlCenter
            open={panel === 'controls'}
            onClose={() => setPanel((c) => (c === 'controls' ? undefined : c))}
            openSettings={() => { setPanel(undefined); useWindows.getState().launch('settings'); }}
            openMission={() => setPanel('mission')}
          />
          <div className="sr-only" role="status">{notices.at(-1)?.message}</div>

          <ApplicationLauncher
            open={panel === 'launcher'}
            onOpenChange={(open) => setPanel(open ? 'launcher' : undefined)}
            onClosingChange={setLaunchpadClosing}
          />
          <MissionControl open={panel === 'mission'} onOpenChange={(open) => setPanel(open ? 'mission' : undefined)} />
          <AppearanceDialog
            open={panel === 'appearance'}
            onOpenChange={(open) => setPanel(open ? 'appearance' : undefined)}
            customUrl={custom.url}
            setImage={custom.setImage}
          />
          <ShortcutsModal open={panel === 'shortcuts'} onClose={() => setPanel(undefined)} />
          <HelpModal
            open={panel === 'help'}
            onClose={() => setPanel(undefined)}
            onOpenShortcuts={() => setPanel('shortcuts')}
          />

          {panel === 'pause' && (
            <PauseScreen
              enterFromTop={relocking}
              onResume={() => setPanel(undefined)}
            />
          )}
          {sleeping && <SleepScreen onWake={() => setSleeping(false)} />}
          {restarting && (
            <RestartScreen
              showTurtleLogo={showTurtleLogo}
              onDone={() => {
                setRestarting(false);
                setPanel('pause');
              }}
            />
          )}
          {showHello && <HelloIntro onDone={() => setShowHello(false)} />}
        </ThanasDesktop>
      )}
    />
  );
}
