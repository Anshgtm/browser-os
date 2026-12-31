/**
 * Adapted from ThanasOS src/components/macos/ShortcutsModal.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { FrostedModal } from './FrostedModal';

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: '⌘ K', action: 'Open Spotlight Search' },
  { keys: 'Alt + Shift + F', action: 'Open Spotlight Search (alternate)' },
  { keys: 'Alt + Shift + Space', action: 'Open Launchpad / Applications' },
  { keys: 'Alt + Shift + M', action: 'Open Mission Control' },
  { keys: 'Alt + Shift + W', action: 'Open Window Switcher (Tab to move, Enter to activate)' },
  { keys: 'Alt + Shift + D', action: 'Show / Restore Desktop' },
  { keys: 'Alt + Shift + ← / →', action: 'Snap Active Window Left / Right' },
  { keys: 'Ctrl + ⌘ + Q', action: 'Lock Screen' },
  { keys: 'Esc', action: 'Close Spotlight / Launchpad / Overlay' },
];

export const ShortcutsModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => (
  <FrostedModal open={open} onClose={onClose} title="Keyboard Shortcuts" width={520}>
    <div className="grid grid-cols-1 gap-2">
      {SHORTCUTS.map((s) => (
        <div key={s.keys} className="flex items-center justify-between rounded-xl px-3 py-2 bg-white/5">
          <span className="text-sm text-white/85">{s.action}</span>
          <kbd className="font-mono text-xs px-2 py-1 rounded-md bg-white/10 border border-white/15">{s.keys}</kbd>
        </div>
      ))}
    </div>
    <p className="mt-4 text-xs text-white/50">Tip: Cmd on macOS · Ctrl on Windows/Linux.</p>
  </FrostedModal>
);
