'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppearance } from '../system/appearance';
import { useDesktop } from '../system/desktop-state';
import { loadLibrary } from '../system/file-library';
import { useNotices, useSystemPreferences } from '../system/preferences';
import { useWindows } from '../system/windows';
import { isTextEditingTarget, shortcutMatches, SYSTEM_SHORTCUTS } from '../system/keyboard-shortcuts';
import { ApplicationLauncher } from './application-launcher';
import { AppearanceDialog, useCustomWallpaper } from './appearance-dialog';
import { ControlCenter, NotificationCenter } from './control-center';
import { DesktopWorkspace } from './desktop-workspace';
import { MissionControl } from './mission-control';
import { PauseScreen } from './pause-screen';
import { Spotlight } from './spotlight';
import { Taskbar } from './taskbar';
import { Desktop as ThanasDesktop } from './thanas-source/Desktop';
import { HelloIntro } from './thanas-source/HelloIntro';
import { HelpModal } from './thanas-source/HelpModal';
import { RestartScreen } from './thanas-source/RestartScreen';
import { ShortcutsModal } from './thanas-source/ShortcutsModal';
import { SleepScreen } from './thanas-source/SleepScreen';
import { WindowArea } from './window-area';
import { THANAS_WALLPAPERS } from './thanas-assets';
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
  const [windowSwitcherOpen, setWindowSwitcherOpen] = useState(false);
  const windowSwitcherReturnFocus = useRef<HTMLElement | null>(null);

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
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const connected = url.searchParams.get('socialConnected');
    const error = url.searchParams.get('socialError');
    if (connected !== 'github' && !error?.startsWith('github-')) return;
    useWindows.getState().launch('github');
    if (error) useNotices.getState().publish('GitHub sign-in failed. Please try again.');
    url.searchParams.delete('socialConnected');
    url.searchParams.delete('socialError');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, []);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;
      if (event.key === 'Escape') {
        if (windowSwitcherOpen) {
          event.preventDefault();
          setWindowSwitcherOpen(false);
          windowSwitcherReturnFocus.current?.focus();
        } else if (panel) {
          event.preventDefault();
          setPanel(undefined);
        }
        return;
      }

      const prefs = useSystemPreferences.getState();
      const manager = useWindows.getState();
      const localWindows = manager.windows.filter((entry) => entry.workspaceId === manager.activeSpace);
      const active = localWindows.filter((entry) => !entry.minimized).at(-1);
      const definitions = [...SYSTEM_SHORTCUTS].sort((a, b) => {
        const order = { System: 0, Desktop: 1, Browser: 2, 'Window Management': 3, Applications: 4, Dock: 5, 'Media & Controls': 6, 'Text Editing': 7 };
        return order[a.category] - order[b.category];
      });

      for (const definition of definitions) {
        if (prefs.disabledShortcuts.includes(definition.id)) continue;
        if (definition.category === 'Browser' && active?.app !== 'browser') continue;
        if (isTextEditingTarget(event.target) && !definition.allowInEditable) continue;
        const bindings = prefs.shortcutBindings[definition.id]
          ? [prefs.shortcutBindings[definition.id]]
          : definition.keys;
        if (!bindings.some((binding) => shortcutMatches(event, binding))) continue;

        event.preventDefault();
        const openWindowSwitcher = () => {
          if (windowSwitcherOpen) {
            setWindowSwitcherOpen(false);
            windowSwitcherReturnFocus.current?.focus();
          } else {
            windowSwitcherReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            setWindowSwitcherOpen(true);
          }
        };
        switch (definition.id) {
          case 'spotlight': setPanel('spotlight'); break;
          case 'show-desktop': manager.showDesktop(); break;
          case 'files': manager.launch('files'); break;
          case 'lock': lockScreen(); break;
          case 'mission-control': setPanel('mission'); break;
          case 'control-center': setPanel('controls'); break;
          case 'notifications': setPanel('alerts'); break;
          case 'settings': setPanel(undefined); manager.launch('settings'); break;
          case 'shortcuts-help': setPanel('shortcuts'); break;
          case 'close-overlay': setPanel(undefined); setWindowSwitcherOpen(false); break;
          case 'restart': setPanel(undefined); setRestarting(true); break;
          case 'sleep': setPanel(undefined); setSleeping(true); break;
          case 'screenshot': manager.launch('screenshots'); break;
          case 'snap-left': if (active) manager.layout(active.id, 'left'); break;
          case 'snap-right': if (active) manager.layout(active.id, 'right'); break;
          case 'maximize': if (active) manager.layout(active.id, 'maximized'); break;
          case 'maximize-vertical': if (active) manager.layout(active.id, 'vertical'); break;
          case 'minimize': if (active) manager.minimize(active.id); break;
          case 'restore-window': if (active) manager.layout(active.id, 'floating'); break;
          case 'restore-windows': localWindows.filter((entry) => entry.minimized).forEach((entry) => manager.focus(entry.id)); break;
          case 'close-window': if (active) manager.close(active.id); break;
          case 'window-switcher': openWindowSwitcher(); break;
          case 'browser': manager.launch('browser'); break;
          case 'terminal': manager.launch('terminal'); break;
          case 'launchpad': setPanel('launcher'); break;
          case 'dock-focus': document.querySelector<HTMLButtonElement>('[aria-label="Application dock"] button')?.focus(); break;
          case 'dock-visibility': useDesktop.getState().update({ dockAutoHide: !useDesktop.getState().dockAutoHide }); break;
          case 'quit-app': if (active) manager.windows.filter((entry) => entry.app === active.app).forEach((entry) => manager.close(entry.id)); break;
          case 'hide-app': if (active) manager.windows.filter((entry) => entry.app === active.app && !entry.minimized).forEach((entry) => manager.minimize(entry.id)); break;
          case 'hide-others': if (active) localWindows.filter((entry) => entry.app !== active.app && !entry.minimized).forEach((entry) => manager.minimize(entry.id)); break;
          case 'theme-toggle': prefs.update({ theme: prefs.theme === 'dark' ? 'light' : 'dark' }); break;
          case 'bluetooth-toggle': prefs.update({ bluetooth: !prefs.bluetooth }); break;
          case 'wifi-toggle': prefs.update({ wifi: !prefs.wifi }); break;
          case 'wallpaper-next': {
            const current = useAppearance.getState().wallpaper;
            const choices = THANAS_WALLPAPERS.map((wallpaper) => wallpaper.id);
            const next = (choices.findIndex((wallpaper) => wallpaper === current) + 1) % choices.length;
            useAppearance.getState().setWallpaper(choices[next]);
            break;
          }
          case 'volume-up': prefs.update({ volume: Math.min(100, prefs.volume + 5) }); break;
          case 'volume-down': prefs.update({ volume: Math.max(0, prefs.volume - 5) }); break;
          case 'volume-mute': prefs.update({ volume: prefs.volume === 0 ? 65 : 0 }); break;
          case 'media-play-pause':
          case 'media-next':
          case 'media-previous':
            if (manager.windows.some((entry) => entry.app === 'music' && !entry.minimized)) {
              window.dispatchEvent(new CustomEvent('strata:media-shortcut', { detail: { id: definition.id } }));
            }
            break;
          default: {
            if (definition.category === 'Browser') {
              window.dispatchEvent(new CustomEvent('strata:browser-shortcut', { detail: { id: definition.id } }));
            }
          }
        }
        return;
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [lockScreen, panel, windowSwitcherOpen]);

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
              windowSwitcherOpen={windowSwitcherOpen}
              onWindowSwitcherOpenChange={setWindowSwitcherOpen}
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
