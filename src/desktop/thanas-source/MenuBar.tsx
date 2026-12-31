/**
 * Adapted from ThanasOS src/components/macos/MenuBar.tsx, commit 5a430db (MIT).
 * Uses exact ThanasOS dimensions (25px), frosted glass popovers, and react-icons glyphs.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { BatteryCharging, Check, Layers, Search, Zap } from 'lucide-react';
import { IoIosWifi } from 'react-icons/io';
import { IoBluetooth } from 'react-icons/io5';
import { useSystemPreferences } from '../../system/preferences';
import { requestBatteryBridge, subscribeToBatteryBridge } from '../../system/battery-bridge';
import { useOnline } from '../desktop-widgets';
import { useLocalTime } from '../local-time';
import { THANAS_CONTROL_CENTER_ICON, THANAS_TURTLE_LOGO } from '../thanas-assets';

export interface MenuBarProps<T extends string> {
  menus: readonly T[];
  activeMenu?: string;
  appName?: string;
  onMenu: (name: T, event: MouseEvent<HTMLElement>) => void;
  onCloseMenu?: () => void;
  onSpotlightClick?: () => void;
  onControlCenterClick?: () => void;
  onNotificationClick?: () => void;
  onOpenSettings?: () => void;
  controlCenterOpen?: boolean;
  notificationOpen?: boolean;
  noticeCount?: number;
  status?: ReactNode;
  onAppearance?: () => void;
}

const IOSBattery = ({ level, charging, lowPower }: { level: number | null; charging: boolean; lowPower?: boolean }) => {
  const pct = level === null ? 0 : Math.max(0, Math.min(100, level));
  const fillColor = lowPower ? '#FFD60A' : charging ? '#32C04E' : pct <= 20 ? '#FE0E09' : '#ffffff';
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      <div className="relative" style={{ width: 22, height: 13 }}>
        <div className="absolute inset-0 rounded-[4px] border border-white/70 box-border px-[1.15px] py-[1.4px]">
          <div className="h-full rounded-[1.75px]" style={{ width: `${pct}%`, background: fillColor }} />
        </div>
        <div
          className="absolute top-1/2 -translate-y-1/2"
          style={{ right: -2.5, width: 1.5, height: 5, background: 'rgba(255,255,255,0.7)', borderRadius: 1 }}
        />
        {charging && (
          <Zap
            fill="white"
            stroke="white"
            strokeWidth={1.8}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3"
          />
        )}
      </div>
    </div>
  );
};

const FrostedPanel = ({
  children,
  width = 260,
  offset = 8,
}: {
  children: ReactNode;
  width?: number;
  offset?: number;
}) => (
  <div
    className="fixed top-[29px] rounded-xl py-2.5 px-3 z-[220] text-white"
    style={{
      width: `min(${width}px, calc(100vw - 16px))`,
      right: offset,
      background: 'rgba(28,28,32,0.85)',
      backdropFilter: 'blur(28px) saturate(180%)',
      WebkitBackdropFilter: 'blur(28px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.12)',
      boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)',
      fontSize: '13px',
    }}
    onClick={(e) => e.stopPropagation()}
  >
    {children}
  </div>
);

const StatusBtn = ({
  onClick,
  active,
  title,
  ariaLabel,
  children,
  className = '',
}: {
  onClick?: () => void;
  active?: boolean;
  title?: string;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={ariaLabel ?? title}
    aria-expanded={active}
    className={`p-[5px] rounded transition-colors hover:bg-black/30 flex items-center justify-center ${active ? 'bg-black/40' : ''} ${className}`}
  >
    {children}
  </button>
);

export const MenuBar = <T extends string,>({
  menus,
  activeMenu,
  appName,
  onMenu,
  onCloseMenu,
  onSpotlightClick,
  onControlCenterClick,
  onNotificationClick,
  onOpenSettings,
  controlCenterOpen,
  notificationOpen,
  noticeCount = 0,
  status,
}: MenuBarProps<T>) => {
  const online = useOnline();
  const time = useLocalTime();
  const { wifi, bluetooth, lowPowerMode, showTurtleLogo, update } = useSystemPreferences();
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [batteryCharging, setBatteryCharging] = useState(false);
  const [batteryAvailable, setBatteryAvailable] = useState<boolean | null>(null);
  const [openStatus, setOpenStatus] = useState<'bt' | 'wifi' | 'battery' | null>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    type BatteryManager = EventTarget & { level: number; charging: boolean };
    type BraveNavigator = Navigator & {
      getBattery?: () => Promise<BatteryManager>;
      brave?: { isBrave?: () => Promise<boolean> };
    };
    const nav = navigator as BraveNavigator;
    const isBraveRuntime = Boolean(nav.brave) || /Brave\//i.test(nav.userAgent);
    let bridgeReceived = false;
    let browserReadingAvailable = false;
    let trustBrowserApi = !isBraveRuntime;
    let live = true;
    let battery: BatteryManager | undefined;
    let browserReady = false;
    let browserFallbackTimer: number | undefined;
    let unavailableTimer: number | undefined;

    const applyBrowserReading = () => {
      if (!live || !battery || bridgeReceived || !trustBrowserApi) return;
      const { level, charging } = battery;
      if (!Number.isFinite(level) || level < 0 || level > 1 || typeof charging !== 'boolean') return;
      browserReadingAvailable = true;
      if (!browserReady) {
        if (browserFallbackTimer === undefined) {
          browserFallbackTimer = window.setTimeout(() => {
            browserReady = true;
            browserFallbackTimer = undefined;
            applyBrowserReading();
          }, 1200);
        }
        return;
      }
      setBatteryLevel(Math.round(level * 100));
      setBatteryCharging(charging);
      setBatteryAvailable(true);
    };

    const stopBridge = subscribeToBatteryBridge(({ level, charging }) => {
      bridgeReceived = true;
      browserReady = false;
      if (browserFallbackTimer !== undefined) window.clearTimeout(browserFallbackTimer);
      setBatteryLevel(level);
      setBatteryCharging(charging);
      setBatteryAvailable(true);
    }, () => {
      if (!bridgeReceived && (!trustBrowserApi || !browserReadingAvailable)) setBatteryAvailable(false);
    });

    const batteryEvents = ['levelchange', 'chargingchange', 'chargingtimechange', 'dischargingtimechange'] as const;
    const readBrowserBattery = async () => {
      if (!nav.getBattery) return;
      try {
        const nextBattery = await nav.getBattery();
        if (!live) return;
        if (battery !== nextBattery) {
          batteryEvents.forEach((event) => battery?.removeEventListener(event, applyBrowserReading));
          battery = nextBattery;
          batteryEvents.forEach((event) => battery?.addEventListener(event, applyBrowserReading));
        }
        applyBrowserReading();
      } catch {
        // The native bridge remains available even when the browser API rejects.
      }
    };

    void readBrowserBattery();
    if (nav.brave?.isBrave) {
      void nav.brave.isBrave().then((isBrave) => {
        if (!live) return;
        trustBrowserApi = !isBrave;
        if (isBrave && !bridgeReceived) {
          if (browserFallbackTimer !== undefined) window.clearTimeout(browserFallbackTimer);
          setBatteryLevel(null);
          setBatteryCharging(false);
          setBatteryAvailable(false);
        } else if (!isBrave) applyBrowserReading();
      }).catch(() => undefined);
    }

    unavailableTimer = window.setTimeout(() => {
      if (!bridgeReceived && (!trustBrowserApi || !browserReadingAvailable)) setBatteryAvailable(false);
    }, 1800);

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      requestBatteryBridge();
      void readBrowserBattery();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      live = false;
      if (browserFallbackTimer !== undefined) window.clearTimeout(browserFallbackTimer);
      if (unavailableTimer !== undefined) window.clearTimeout(unavailableTimer);
      batteryEvents.forEach((event) => battery?.removeEventListener(event, applyBrowserReading));
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopBridge();
    };
  }, []);

  useEffect(() => {
    if (!openStatus) return;
    const onDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpenStatus(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenStatus(null);
    };
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openStatus]);

  const [system, ...groups] = menus;
  const formattedTime = time?.toLocaleTimeString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const batteryTitle = batteryLevel === null
    ? batteryAvailable === false ? 'No trusted battery source is available' : 'Reading device battery…'
    : `Battery ${batteryLevel}%${batteryCharging ? ', charging' : ''}`;

  const toggleStatus = (which: 'bt' | 'wifi' | 'battery') => {
    onCloseMenu?.();
    setOpenStatus((cur) => (cur === which ? null : which));
  };

  return (
    <header
      ref={barRef}
      className="system-bar thanas-menubar fixed top-0 left-0 right-0 flex items-center justify-between px-3 z-50 text-[12.4px] text-white select-none"
      style={{
        height: 25,
        background: 'rgba(20,20,25,0.45)',
        backdropFilter: 'blur(28px) saturate(180%)',
        WebkitBackdropFilter: 'blur(28px) saturate(180%)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      {/* Left menus */}
      <nav className="flex items-center gap-0.5 min-w-0" aria-label="System menu">
        <div
          className="relative"
          onMouseEnter={(event) => {
            if (activeMenu && activeMenu !== system) {
              setOpenStatus(null);
              onMenu(system, event);
            }
          }}
        >
          <button
            type="button"
            aria-haspopup="menu"
            aria-label={`${system} system menu`}
            aria-expanded={activeMenu === system}
            onClick={(event) => { setOpenStatus(null); onMenu(system, event); }}
            className={`px-2 py-0.5 rounded hover:bg-black/30 flex items-center gap-1.5 ${activeMenu === system ? 'bg-black/40' : ''}`}
          >
            {showTurtleLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={THANAS_TURTLE_LOGO} alt="" className="h-[18px] w-auto object-contain" />
            ) : (
              <Layers size={14} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>

        <span className="px-2 py-0.5 font-semibold text-[12.35px] whitespace-nowrap truncate max-w-[140px]">
          {appName || 'Finder'}
        </span>

        <div className="thanas-menu-groups flex items-center gap-0.5">
          {groups.map((label) => (
            <div
              key={label}
              className="relative"
              onMouseEnter={(event) => {
                if (activeMenu && activeMenu !== label) {
                  setOpenStatus(null);
                  onMenu(label, event);
                }
              }}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={activeMenu === label}
                onClick={(event) => { setOpenStatus(null); onMenu(label, event); }}
                className={`px-2.5 py-0.5 rounded hover:bg-black/30 whitespace-nowrap ${activeMenu === label ? 'bg-black/40' : ''}`}
              >
                {label}
              </button>
            </div>
          ))}
        </div>
      </nav>

      {/* Right status group: optional extra slot, Bluetooth, Wi-Fi, Battery, Search, Control Center, Clock */}
      <div className="system-actions flex items-center gap-[2px] relative shrink-0">
        {status}

        {/* Bluetooth */}
        <div className="relative thanas-status-optional">
          <StatusBtn onClick={() => toggleStatus('bt')} active={openStatus === 'bt'} title="Bluetooth">
            <IoBluetooth style={{ width: 14, height: 14, opacity: bluetooth ? 1 : 0.5 }} />
          </StatusBtn>
          {openStatus === 'bt' && (
            <FrostedPanel width={260}>
              <div className="font-semibold mb-1 flex items-center justify-between">
                <span>Bluetooth</span>
                <span className={`text-[11px] ${bluetooth ? 'text-[#32C14E]' : 'text-white/50'}`}>
                  {bluetooth ? 'On' : 'Off'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => update({ bluetooth: !bluetooth })}
                className="w-full text-left px-2 py-1.5 rounded hover:bg-black/40 text-[12.5px]"
              >
                {bluetooth ? 'Turn Bluetooth Off' : 'Turn Bluetooth On'}
              </button>
              <div className="h-px bg-white/10 my-1.5" />
              <div className="text-[11px] text-white/55 px-2 mb-1">Simulated Status</div>
              <div className="px-2 py-1 text-[12px] text-white/65">
                Browser apps cannot pair hardware Bluetooth devices directly.
              </div>
              {onOpenSettings && (
                <>
                  <div className="h-px bg-white/10 my-1.5" />
                  <button
                    type="button"
                    onClick={() => { setOpenStatus(null); onOpenSettings(); }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-black/40 text-[12.5px]"
                  >
                    System Settings…
                  </button>
                </>
              )}
            </FrostedPanel>
          )}
        </div>

        {/* Wi-Fi */}
        <div className="relative thanas-status-optional">
          <StatusBtn
            onClick={() => toggleStatus('wifi')}
            active={openStatus === 'wifi'}
            title={online === false ? 'Browser offline' : 'Browser online'}
            className={wifi && online !== false ? '' : 'opacity-60'}
          >
            <IoIosWifi style={{ width: 17, height: 17 }} />
          </StatusBtn>
          {openStatus === 'wifi' && (
            <FrostedPanel width={260}>
              <div className="font-semibold mb-1 flex items-center justify-between">
                <span>Wi-Fi</span>
                <span className={`text-[11px] ${wifi && online !== false ? 'text-[#32C14E]' : 'text-white/50'}`}>
                  {online === false ? 'Offline' : wifi ? 'Connected' : 'Off'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => update({ wifi: !wifi })}
                className="w-full text-left px-2 py-1.5 rounded hover:bg-black/40 text-[12.5px]"
              >
                {wifi ? 'Turn Wi-Fi Off' : 'Turn Wi-Fi On'}
              </button>
              <div className="h-px bg-white/10 my-1.5" />
              <div className="px-2 py-1 text-[12.5px] flex items-center justify-between rounded bg-white/5">
                <span className="flex items-center gap-1.5">
                  {online !== false && <Check className="w-3 h-3 text-[#32C14E]" />}
                  {online === false ? 'No Connection' : 'Browser Network'}
                </span>
                <IoIosWifi className="w-3.5 h-3.5 opacity-70" />
              </div>
              {onOpenSettings && (
                <>
                  <div className="h-px bg-white/10 my-1.5" />
                  <button
                    type="button"
                    onClick={() => { setOpenStatus(null); onOpenSettings(); }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-black/40 text-[12.5px]"
                  >
                    Network Settings…
                  </button>
                </>
              )}
            </FrostedPanel>
          )}
        </div>

        {/* Battery */}
        <div className="relative thanas-status-optional">
          <StatusBtn onClick={() => toggleStatus('battery')} active={openStatus === 'battery'} title={batteryTitle}>
            <IOSBattery level={batteryLevel} charging={batteryCharging} lowPower={lowPowerMode} />
            <span className="ml-1 text-[11px] tabular-nums" aria-hidden="true">
              {batteryLevel === null ? '—' : `${batteryLevel}%`}
            </span>
          </StatusBtn>
          {openStatus === 'battery' && (
            <FrostedPanel width={260}>
              <div className="flex items-center justify-between mb-2">
                <div className="font-semibold flex items-center gap-1.5">
                  Battery {batteryCharging && <BatteryCharging className="w-4 h-4" style={{ color: '#32C04E' }} />}
                </div>
                <div className="text-[12px] text-white/70">
                  {batteryLevel === null ? batteryAvailable === false ? 'Unavailable' : 'Reading…' : `${batteryLevel}%`}
                </div>
              </div>
              <div className="text-[12px] text-white/70 mb-2">
                {batteryAvailable === false
                  ? 'No trusted device battery source is available.'
                  : `Power Source: ${batteryCharging ? 'Power Adapter' : 'Battery'}`}
              </div>
              <div className="h-px bg-white/10 my-1.5" />
              <button
                type="button"
                onClick={() => update({ lowPowerMode: !lowPowerMode })}
                className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-black/40 text-[12.5px]"
              >
                <span>Low Power Mode</span>
                <span
                  className="relative inline-flex h-[18px] w-[30px] rounded-full transition-colors"
                  style={{ background: lowPowerMode ? '#34c759' : 'rgba(255,255,255,0.22)' }}
                >
                  <span
                    className="absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform"
                    style={{ left: 2, transform: lowPowerMode ? 'translateX(12px)' : 'translateX(0)' }}
                  />
                </span>
              </button>
            </FrostedPanel>
          )}
        </div>

        {/* Spotlight */}
        {onSpotlightClick && (
          <StatusBtn onClick={() => { setOpenStatus(null); onSpotlightClick(); }} title="Spotlight (⌘K)">
            <Search style={{ width: 13, height: 13 }} />
          </StatusBtn>
        )}

        {/* Control Center */}
        {onControlCenterClick && (
          <StatusBtn
            onClick={() => { setOpenStatus(null); onControlCenterClick(); }}
            active={controlCenterOpen}
            title="Control Center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={THANAS_CONTROL_CENTER_ICON}
              alt=""
              style={{ height: 13, width: 'auto', filter: 'brightness(0) invert(1)' }}
              className="object-contain"
            />
          </StatusBtn>
        )}

        {/* Clock / Notification Center */}
        <button
          type="button"
          onClick={() => { setOpenStatus(null); onNotificationClick?.(); }}
          aria-expanded={notificationOpen}
          aria-label="Notification Center"
          className={`px-2 py-0.5 rounded hover:bg-black/30 flex items-center gap-1.5 relative whitespace-nowrap ${notificationOpen ? 'bg-black/40' : ''}`}
        >
          <time dateTime={time?.toISOString()} style={{ fontWeight: 400 }}>
            {formattedTime ?? ''}
          </time>
          {noticeCount > 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff453a]" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
};
