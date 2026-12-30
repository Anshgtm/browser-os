/**
 * Adapted from ThanasOS src/components/macos/HelpModal.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { Keyboard, Layers, Search, Sliders } from 'lucide-react';
import { FrostedModal } from './FrostedModal';

export const HelpModal = ({
  open,
  onClose,
  onOpenShortcuts,
}: {
  open: boolean;
  onClose: () => void;
  onOpenShortcuts?: () => void;
}) => (
  <FrostedModal open={open} onClose={onClose} title="Strata Desktop Help" width={520}>
    <p className="text-sm text-white/80 leading-relaxed">
      Welcome to <span className="font-semibold">Strata Desktop</span> — powered by the ThanasOS
      desktop shell and interaction system. Launch apps from the magnifying Dock or full-screen
      Launchpad, or press <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-xs">⌘K</kbd> to
      open Spotlight.
    </p>

    <div className="mt-5 grid grid-cols-1 gap-2">
      <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5">
        <Search className="w-4 h-4 text-white/75 shrink-0" />
        <div className="text-xs text-white/80">
          <b className="text-white">Spotlight</b> — Search all 22 Strata apps, virtual desktop documents, and settings.
        </div>
      </div>
      <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5">
        <Layers className="w-4 h-4 text-white/75 shrink-0" />
        <div className="text-xs text-white/80">
          <b className="text-white">Mission Control</b> — Organize windows across multiple virtual desktops and snap layouts.
        </div>
      </div>
      <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5">
        <Sliders className="w-4 h-4 text-white/75 shrink-0" />
        <div className="text-xs text-white/80">
          <b className="text-white">Control Center</b> — Adjust display brightness, alert volume, theme, Wi-Fi, and Focus.
        </div>
      </div>
    </div>

    {onOpenShortcuts && (
      <button
        type="button"
        onClick={() => { onClose(); onOpenShortcuts(); }}
        className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm transition-colors"
      >
        <Keyboard className="w-4 h-4" />
        View Keyboard Shortcuts
      </button>
    )}

    <p className="mt-4 text-[11px] text-white/50">
      Shell UI adapted from ThanasOS (MIT, © Thanas R). Cursors credited to ful1e5/apple_cursor.
    </p>
  </FrostedModal>
);
