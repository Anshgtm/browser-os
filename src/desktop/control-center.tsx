/**
 * Adapted from ThanasOS ControlCenter.tsx & NotificationCenter.tsx (MIT).
 * Preserves exact liquid-glass design, pill sliders, react-icons glyphs & spring transitions.
 * Wired to Strata's real Zustand stores (useSystemPreferences, useNotices, useWindows).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Airplay, Bell, Layers2, Moon, Music2, Pause, X } from 'lucide-react';
import { HiSun } from 'react-icons/hi';
import { CgDarkMode } from 'react-icons/cg';
import { IoBluetooth, IoPlay, IoPlayBack, IoPlayForward, IoVolumeMedium } from 'react-icons/io5';
import { IoIosWifi } from 'react-icons/io';
import { useNotices, useSystemPreferences } from '../system/preferences';
import { useWindows } from '../system/windows';
import { useOnline } from './desktop-widgets';
import { useLocalTime } from './local-time';
import { THANAS_ALBUM_COVER } from './thanas-assets';

const AirdropSvg = ({ className = '' }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" className={className} fill="none" aria-hidden="true">
    <path
      fill="currentColor"
      d="M8 2.667a5.333 5.333 0 0 0-2.385 10.105.667.667 0 0 1-.598 1.192A6.667 6.667 0 0 1 1.333 8C1.333 4.318 4.318 1.333 8 1.333s6.667 2.985 6.667 6.667a6.667 6.667 0 0 1-3.684 5.964.667.667 0 1 1-.597-1.192A5.333 5.333 0 0 0 8 2.667Zm0 2.666a2.667 2.667 0 0 0-1.193 5.053.667.667 0 0 1-.596 1.192 4 4 0 1 1 3.579 0 .667.667 0 0 1-.597-1.192A2.667 2.667 0 0 0 8 5.333ZM6.667 8a1.333 1.333 0 1 1 2.666 0 1.333 1.333 0 0 1-2.666 0Z"
    />
  </svg>
);

const ConnRow = ({
  active,
  onClick,
  icon,
  label,
  sub,
}: {
  active?: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  sub: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className="flex items-center gap-2.5 px-1.5 py-1 rounded-xl transition-colors text-left hover:bg-black/25 w-full"
  >
    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 transition-colors ${active ? 'bg-blue-500' : 'bg-white/15'}`}>
      {icon}
    </div>
    <div className="leading-tight min-w-0">
      <div className="text-[12.5px] font-semibold truncate">{label}</div>
      <div className="text-[10.5px] text-white/55 truncate">{sub}</div>
    </div>
  </button>
);

const SquareTile = ({
  active,
  onClick,
  icon,
  label,
  accent,
}: {
  active?: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  accent: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className="rounded-2xl bg-white/10 hover:bg-black/25 transition-colors p-2 flex flex-col items-center justify-center aspect-square min-h-[68px]"
  >
    <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${active ? accent : 'bg-white/15'}`}>
      {icon}
    </div>
    <div className="text-[11px] font-semibold mt-1 text-center leading-tight">{label}</div>
  </button>
);

const SliderModule = ({
  label,
  value,
  min = 0,
  onChange,
  icon,
  trailing,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (v: number) => void;
  icon: ReactNode;
  trailing?: ReactNode;
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const clamp = (n: number) => Math.max(min, Math.min(100, n));

  const updateFromX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    onChange(clamp(Math.round(p * 100)));
  };

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => updateFromX(e.clientX);
    const onUp = () => setDragging(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  const pct = Math.max(0, Math.min(100, value));

  return (
    <div className="rounded-2xl bg-white/10 px-3 pt-2.5 pb-3 mt-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12.5px] font-semibold">{label}</span>
        <span className="text-[10.5px] text-white/55 tabular-nums">{pct}%</span>
      </div>
      <div className="flex items-center gap-2 min-h-[30px]">
        <div
          ref={trackRef}
          role="slider"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={100}
          aria-valuenow={pct}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(clamp(pct + 5));
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(clamp(pct - 5));
          }}
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            setDragging(true);
            updateFromX(e.clientX);
          }}
          className="relative flex-1 h-7 rounded-full cursor-pointer select-none overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.18)' }}
        >
          <div
            className="absolute top-0 bottom-0 left-0 rounded-full"
            style={{
              width: `calc(${pct}% + 10px)`,
              maxWidth: '100%',
              background: '#ffffff',
              boxShadow: '0 0 0 1px rgba(0,0,0,0.05)',
            }}
          />
          <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
            {icon}
          </div>
        </div>
        {trailing}
      </div>
    </div>
  );
};

export function ControlCenter({
  open,
  onClose,
  openSettings,
  openMission,
}: {
  open: boolean;
  onClose: () => void;
  openSettings: () => void;
  openMission?: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const online = useOnline();
  const reduce = useReducedMotion();
  const { theme, notify, volume, brightness, wifi, bluetooth, airdrop, focus, update } = useSystemPreferences();
  const [airplayOn, setAirplayOn] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as Element).closest?.('.thanas-menubar')) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const isDark = theme === 'dark';

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          ref={ref}
          key="control-center"
          aria-label="Control Center"
          initial={reduce ? false : { opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? undefined : { opacity: 0, y: -10, scale: 0.96 }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
          className="fixed top-[32px] right-3 z-[300] rounded-3xl p-3 text-white select-none"
          style={{
            width: 'min(360px, calc(100vw - 16px))',
            background: 'rgba(28,28,32,0.58)',
            backdropFilter: 'blur(40px) saturate(180%)',
            WebkitBackdropFilter: 'blur(40px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 20px 60px -10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.1)',
          }}
        >
          <div className="grid grid-cols-2 gap-2 mb-2">
            {/* LEFT: connectivity stack */}
            <div className="rounded-2xl bg-white/10 p-2.5 flex flex-col gap-1.5">
              <ConnRow
                active={wifi && online !== false}
                onClick={() => update({ wifi: !wifi })}
                icon={<IoIosWifi className="w-[22px] h-[22px]" />}
                label="Wi-Fi"
                sub={online === false ? 'Offline' : wifi ? 'Connected' : 'Off'}
              />
              <ConnRow
                active={bluetooth}
                onClick={() => update({ bluetooth: !bluetooth })}
                icon={<IoBluetooth className="w-[20px] h-[20px]" />}
                label="Bluetooth"
                sub={bluetooth ? 'On' : 'Off'}
              />
              <ConnRow
                active={airdrop}
                onClick={() => update({ airdrop: !airdrop })}
                icon={<AirdropSvg className="w-[20px] h-[20px]" />}
                label="AirDrop"
                sub={airdrop ? 'Contacts' : 'Off'}
              />
            </div>

            {/* RIGHT: Focus + two square tiles */}
            <div className="grid grid-rows-[auto_auto] gap-2">
              <button
                type="button"
                aria-pressed={focus || !notify}
                onClick={() => update({ focus: !focus, notify: focus })}
                className="rounded-2xl bg-white/10 hover:bg-black/20 transition-colors px-3 py-2 flex items-center gap-3 text-left min-h-[76px]"
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${focus || !notify ? 'bg-violet-500' : 'bg-white/15'}`}>
                  <Moon className="w-4 h-4" />
                </div>
                <div className="leading-tight">
                  <div className="text-[12.5px] font-semibold">Focus</div>
                  <div className="text-[10.5px] text-white/55">{focus || !notify ? 'Do Not Disturb' : 'Off'}</div>
                </div>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <SquareTile
                  active={false}
                  onClick={() => { onClose(); openMission?.(); }}
                  icon={<Layers2 className="w-4 h-4" />}
                  label="Spaces"
                  accent="bg-blue-500"
                />
                <SquareTile
                  active={!isDark}
                  onClick={() => update({ theme: isDark ? 'light' : 'dark' })}
                  icon={<CgDarkMode className="w-4 h-4" />}
                  label={isDark ? 'Dark' : 'Light'}
                  accent="bg-amber-500"
                />
              </div>
            </div>
          </div>

          <SliderModule
            label="Display"
            min={20}
            value={brightness}
            onChange={(v) => update({ brightness: v })}
            icon={<HiSun className="w-[15px] h-[15px] text-neutral-700 opacity-60" />}
          />

          <SliderModule
            label="Sound"
            value={volume}
            onChange={(v) => update({ volume: v })}
            icon={<IoVolumeMedium className="w-[16px] h-[16px] text-neutral-700 opacity-60" />}
            trailing={
              <button
                type="button"
                aria-label="Toggle AirPlay output"
                aria-pressed={airplayOn}
                onClick={() => setAirplayOn((v) => !v)}
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors"
                style={{
                  background: airplayOn ? '#3b82f6' : 'rgba(255,255,255,0.15)',
                  color: '#fff',
                }}
              >
                <Airplay className="w-4 h-4" />
              </button>
            }
          />

          {/* Now Playing card (links into Strata Music app) */}
          <div className="rounded-2xl bg-white/10 p-3 mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => { onClose(); useWindows.getState().launch('music'); }}
              className="w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-white/10 flex items-center justify-center"
              aria-label="Open Music app"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={THANAS_ALBUM_COVER} alt="" className="w-full h-full object-cover" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-[12.5px] font-semibold truncate">Music</div>
              <div className="text-[11px] text-white/65 truncate flex items-center gap-1">
                <Music2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                {playing ? 'Ready to play in Music' : 'Not Playing'}
              </div>
            </div>
            <button type="button" onClick={() => { onClose(); useWindows.getState().launch('music'); }} className="p-1.5 rounded-full hover:bg-white/15" aria-label="Previous track">
              <IoPlayBack className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setPlaying((p) => !p)} className="p-1.5 rounded-full hover:bg-white/15" aria-label={playing ? 'Pause' : 'Play'}>
              {playing ? <Pause className="w-4 h-4" fill="white" /> : <IoPlay className="w-4 h-4" />}
            </button>
            <button type="button" onClick={() => { onClose(); useWindows.getState().launch('music'); }} className="p-1.5 rounded-full hover:bg-white/15" aria-label="Next track">
              <IoPlayForward className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => { onClose(); openSettings(); }}
              className="text-[12px] text-white/80 hover:text-white px-2.5 py-1 rounded-lg hover:bg-white/10 transition-colors"
            >
              System Settings…
            </button>
            <button
              type="button"
              onClick={() => update({ notify: !notify, focus: notify })}
              className="text-[11.5px] text-white/65 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 flex items-center gap-1 transition-colors"
            >
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              {notify ? 'Alerts On' : 'Muted'}
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

export function NotificationCenter({ open, onClose }: { open: boolean; onClose?: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const { notices, clear, dismiss } = useNotices();
  const reduce = useReducedMotion();
  const now = useLocalTime();

  useEffect(() => {
    if (!open || !onClose) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as Element).closest?.('.thanas-menubar')) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          ref={ref}
          key="notifications"
          aria-label="Notification Center"
          initial={reduce ? false : { opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: 20 }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }}
          className="fixed top-[32px] right-3 z-[300] rounded-2xl p-4 text-white overflow-y-auto thin-scrollbar"
          style={{
            width: 'min(340px, calc(100vw - 16px))',
            maxHeight: '85vh',
            background: 'rgba(28,28,32,0.62)',
            backdropFilter: 'blur(40px) saturate(180%)',
            WebkitBackdropFilter: 'blur(40px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 20px 60px -10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
        >
          <div className="text-center mb-4">
            <div className="text-[12px] text-white/70">
              {now?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
            <time dateTime={now?.toISOString()} className="block text-[44px] font-light leading-none mt-1 tracking-tight">
              {now?.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
            </time>
          </div>

          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">Notifications</h2>
            <button
              type="button"
              disabled={!notices.length}
              onClick={clear}
              className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40 transition-colors"
            >
              Clear All
            </button>
          </div>

          {notices.length > 0 ? (
            <ul className="space-y-2">
              {notices.map(({ id, message }) => (
                <li
                  key={id}
                  className="rounded-xl p-3 flex items-start justify-between gap-2"
                  style={{ background: 'rgba(255,255,255,0.09)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wide text-white/55">Strata</div>
                    <div className="text-[12.5px] mt-0.5 leading-snug break-words">{message}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Dismiss ${message}`}
                    onClick={() => dismiss(id)}
                    className="p-1 rounded-full hover:bg-white/15 shrink-0 text-white/60 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div
              className="rounded-xl p-4 text-center text-[12.5px] text-white/55"
              style={{ background: 'rgba(255,255,255,0.06)' }}
            >
              No new notifications
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
