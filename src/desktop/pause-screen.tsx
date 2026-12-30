/**
 * Adapted from ThanasOS src/components/macos/LockScreen.tsx (MIT).
 * Preserves exact wallpaper, 140px light clock, date, frosted Enter button,
 * and smooth top-down slide enter/exit transition.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocalTime } from './local-time';
import { THANAS_LOCK_WALLPAPER } from './thanas-assets';

export function PauseScreen({
  onResume,
  enterFromTop = false,
  wallpaperUrl,
}: {
  onResume: () => void;
  enterFromTop?: boolean;
  wallpaperUrl?: string;
}) {
  const now = useLocalTime();
  const reduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);

  const time = now?.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false });
  const date = now?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const bgUrl = wallpaperUrl || THANAS_LOCK_WALLPAPER;

  const unlock = () => {
    if (exiting) return;
    if (reduced) {
      onResume();
      return;
    }
    setExiting(true);
    window.setTimeout(onResume, 700);
  };

  return (
    <motion.section
      role="dialog"
      aria-modal="true"
      aria-label="Lock screen"
      className="fixed inset-0 z-[9998] select-none cursor-pointer overflow-hidden"
      initial={reduced ? false : { y: enterFromTop ? '-100%' : 0 }}
      animate={{ y: exiting ? '-100%' : 0 }}
      transition={{ duration: reduced ? 0 : 0.7, ease: [0.7, 0, 0.3, 1] }}
      onClick={unlock}
      style={{ backgroundColor: '#000' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={bgUrl}
        alt=""
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        draggable={false}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.38) 100%)',
        }}
      />
      <div className="relative z-10 h-full w-full flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-start pt-[14vh] text-white pointer-events-none">
          <div className="text-[18px] tracking-wide opacity-95 font-normal">{date}</div>
          <time
            dateTime={now?.toISOString()}
            className="text-[clamp(72px,14vw,140px)] leading-none mt-1 tracking-tight font-light"
          >
            {time}
          </time>
        </div>
        <div className="pb-20 flex flex-col items-center gap-3">
          <motion.button
            type="button"
            onClick={(e) => { e.stopPropagation(); unlock(); }}
            className="px-12 h-12 rounded-full text-white text-[14px] font-medium"
            style={{
              background: 'rgba(255,255,255,0.18)',
              border: '1px solid rgba(255,255,255,0.28)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
            }}
            whileHover={reduced ? undefined : { scale: 1.04, backgroundColor: 'rgba(255,255,255,0.26)' }}
            whileTap={reduced ? undefined : { scale: 0.97 }}
          >
            Enter
          </motion.button>
          <span className="text-[11px] text-white/55 tracking-wide">Strata Desktop · Click anywhere to unlock</span>
        </div>
      </div>
    </motion.section>
  );
}
