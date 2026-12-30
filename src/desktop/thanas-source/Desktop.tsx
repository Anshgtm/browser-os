/**
 * Copied from ThanasOS src/components/macos/Desktop.tsx, commit 5a430db (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { openExternalDesktopLinks } from '../thanas-desktop-events';

interface DesktopProps {
  wallpaper: string;
  dockSide: string;
  theme: string;
  accent: string;
  background?: CSSProperties;
  launchpadOpen: boolean;
  MenuBar: ReactNode;
  desktopItems: ReactNode;
  windows: ReactNode;
  Spotlight: ReactNode;
  Dock: ReactNode;
  children: ReactNode;
}

// Source assets are supplied by Strata's existing wallpaper picker.
const wallpapers = ['/ridgeline.png', '/indigo.png', '/golden.png'];

export const Desktop = ({
  wallpaper, dockSide, theme, accent, background, launchpadOpen,
  MenuBar, desktopItems, windows, Spotlight, Dock, children,
}: DesktopProps) => {
  useEffect(() => {
    Object.values(wallpapers).forEach((src) => {
      const img = new Image();
      img.src = src;
      img.decoding = 'async';
    });
  }, []);

  return (
    <main
      className="desktop"
      data-wallpaper={wallpaper}
      data-dock-side={dockSide}
      data-theme={theme}
      data-accent={accent}
      style={{
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        imageRendering: 'auto',
        ...background,
      }}
      onClickCapture={openExternalDesktopLinks}
    >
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
