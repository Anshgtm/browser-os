/**
 * Copied from ThanasOS src/components/macos/MenuBar.tsx, commit 5a430db (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
import { Battery, BatteryCharging, Layers, SlidersHorizontal, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { useOnline } from '../desktop-widgets';
import { useLocalTime } from '../local-time';

export interface MenuBarProps<T extends string> {
  menus: readonly T[];
  activeMenu?: string;
  appName?: string;
  onMenu: (name: T, event: MouseEvent<HTMLElement>) => void;
  status: ReactNode;
  onAppearance: () => void;
}

function SystemStatus() {
  const online = useOnline();
  const time = useLocalTime();
  const [batteryLevel, setBatteryLevel] = useState<number>();
  const [batteryCharging, setBatteryCharging] = useState(false);
  useEffect(() => {
    type BatteryManager = EventTarget & { level: number; charging: boolean };
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> };
    if (!nav.getBattery) return;
    let live = true;
    let battery: BatteryManager | undefined;
    const update = () => {
      if (!battery) return;
      setBatteryLevel(Math.round(battery.level * 100));
      setBatteryCharging(battery.charging);
    };
    void nav.getBattery().then((device) => {
      if (!live) return;
      battery = device;
      update();
      battery.addEventListener('levelchange', update);
      battery.addEventListener('chargingchange', update);
    }).catch(() => undefined);
    return () => {
      live = false;
      battery?.removeEventListener('levelchange', update);
      battery?.removeEventListener('chargingchange', update);
    };
  }, []);

  const batteryLabel = 'Battery ' + batteryLevel + '%' + (batteryCharging ? ', charging' : '');
  return <>
    {online !== undefined && <span className="connection-status" title={online ? 'Browser online' : 'Browser offline'} role="img" aria-label={online ? 'Browser online' : 'Browser offline'}>
      {online ? <Wifi size={15} /> : <WifiOff size={15} />}
    </span>}
    {batteryLevel !== undefined && <span className="connection-status" role="img" title={batteryLabel} aria-label={batteryLabel}>
      {batteryCharging ? <BatteryCharging size={17} /> : <Battery size={17} />}
    </span>}
    <time dateTime={time?.toISOString()}>
      <span className="system-date">{time?.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
      <span>{time?.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
    </time>
  </>;
}

export const MenuBar = <T extends string,>({ menus, activeMenu, appName, onMenu, status, onAppearance }: MenuBarProps<T>) => {
  const [system, ...groups] = menus;
  return (
    <header className="system-bar thanas-menubar">
      <nav className="system-menus" aria-label="System menu">
        <div className="relative">
          <button type="button" className="wordmark" aria-haspopup="menu" aria-expanded={activeMenu === system}
            onClick={(event) => onMenu(system, event)}><Layers size={16} aria-hidden="true" />{system}</button>
        </div>
        {appName && <span className="menu-focused-app" title={appName}>{appName}</span>}
          {groups.map((label) => (
            <div
              key={label}
              className="relative"
              onMouseEnter={(event) => { if (activeMenu && activeMenu !== label) onMenu(label, event); }}
            >
              <button
                type="button" aria-haspopup="menu" aria-expanded={activeMenu === label}
                onClick={(event) => onMenu(label, event)}
              >
                {label}
              </button>

            </div>
          ))}
      </nav>
      {/* Right status group */}
      <div className="system-actions">
        {status}
        <button type="button" className="icon-button" aria-label="Open appearance" onClick={onAppearance}><SlidersHorizontal size={16} /></button>
        <SystemStatus />
      </div>
    </header>
  );
};
