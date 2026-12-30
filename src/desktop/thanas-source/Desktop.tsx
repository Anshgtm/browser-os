/**
 * Adapted from ThanasOS src/components/macos/Desktop.tsx, commit 5a430db (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { THANAS_WALLPAPERS, WALLPAPER_URL_MAP } from '../thanas-assets';
import { openExternalDesktopLinks } from '../thanas-desktop-events';

interface DesktopProps {
  wallpaper: string;
  dockSide: string;
  theme: string;
  accent: string;
  brightness?: number;
  background?: CSSProperties;
  launchpadOpen: boolean;
  MenuBar: ReactNode;
  desktopItems: ReactNode;
  windows: ReactNode;
  Spotlight: ReactNode;
  Dock: ReactNode;
  children: ReactNode;
}

const PRELOAD_WALLPAPERS = [
  ...THANAS_WALLPAPERS.filter((w) => w.src).map((w) => w.src!),
  '/ridgeline.png',
  '/indigo.png',
  '/golden.png',
];

export const Desktop = ({
  wallpaper,
  dockSide,
  theme,
  accent,
  brightness = 90,
  background,
  launchpadOpen,
  MenuBar,
  desktopItems,
  windows,
  Spotlight,
  Dock,
  children,
}: DesktopProps) => {
  useEffect(() => {
    PRELOAD_WALLPAPERS.forEach((src) => {
      const img = new Image();
      img.src = src;
      img.decoding = 'async';
    });
  }, []);

  const mappedUrl = WALLPAPER_URL_MAP[wallpaper];
  const wallpaperStyle: CSSProperties = mappedUrl
    ? {
        backgroundImage: `url("${mappedUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
      }
    : {
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        ...background,
      };

  const brightnessValue = 0.5 + (Math.max(10, Math.min(100, brightness)) / 100) * 0.55;

  return (
    <main
      className="desktop thanas-desktop-root"
      data-wallpaper={wallpaper}
      data-dock-side={dockSide}
      data-theme={theme}
      data-accent={accent}
      onClickCapture={openExternalDesktopLinks}
    >
      {/* Wallpaper background layer so brightness filter dims wallpaper without hiding crisp overlays */}
      <div
        className="desktop-wallpaper-layer fixed inset-0 pointer-events-none"
        data-wallpaper={wallpaper}
        aria-hidden="true"
        style={{
          ...wallpaperStyle,
          imageRendering: 'auto',
          backfaceVisibility: 'hidden',
          transform: 'translateZ(0)',
          filter: `brightness(${brightnessValue.toFixed(3)})`,
          zIndex: 0,
        }}
      />

      <div className="thanas-desktop-stage">
        <div className={`menubar-slide ${launchpadOpen ? 'menubar-slide-up' : ''}`}>
          {MenuBar}
        </div>

        <div className="thanas-desktop-content">
          {desktopItems}
          {windows}
        </div>

        {Spotlight}
        {Dock}
      </div>
      {children}
    </main>
  );
};
