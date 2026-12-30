/**
 * Copied from ThanasOS src/components/macos/Window.tsx, commit 5a430db (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
import { Maximize2, Minus, Square, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { PointerEvent, ReactNode } from 'react';
import type { Bounds } from '../../system/contracts';
import type { WindowLayout } from '../../system/windows';
import { canDragWindow } from '../thanas-window-gestures';

interface WindowProps {
  name: string;
  bounds: Bounds;
  stack: number;
  layout: WindowLayout;
  isFocused: boolean;
  visible: boolean;
  reducedMotion: boolean | null;
  focusWindow: () => void;
  closeWindow: () => void;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  startDrag: (event: PointerEvent<HTMLElement>, edge?: string) => void;
  move: (event: PointerEvent<HTMLElement>) => void;
  stop: (apply?: boolean) => void;
  tools: ReactNode;
  children: ReactNode;
}

export const Window = ({
  name, bounds, stack, layout, isFocused, visible, reducedMotion,
  focusWindow, closeWindow, minimizeWindow, maximizeWindow, startDrag, move, stop, tools, children,
}: WindowProps) => {
  const windowControls = (
    <div className="window-controls">
      <button type="button" className="icon-button" onClick={closeWindow} aria-label={'Close ' + name}><X size={17} /></button>
      <button type="button" className="icon-button" onClick={minimizeWindow} aria-label={'Minimize ' + name}><Minus size={16} /></button>
      <button type="button" className="icon-button" onClick={maximizeWindow}
        aria-label={(layout === 'maximized' ? 'Restore ' : 'Maximize ') + name}>
        {layout === 'maximized' ? <Square size={13} /> : <Maximize2 size={14} />}
      </button>
    </div>
  );

  return (
    <motion.section className="app-window thanas-window" aria-label={name} data-focused={isFocused} data-layout={layout}
      hidden={!visible} style={{ left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height, zIndex: stack }}
      onPointerDown={focusWindow} onFocusCapture={focusWindow}
      initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.14 }}>
      <header className="title-strip" onPointerDown={(event) => startDrag(event)} onPointerMove={move}
        onPointerUp={() => stop(true)} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
        onDoubleClick={(event) => { if (canDragWindow(event.target)) maximizeWindow(); }}>
        {windowControls}
        <span className="thanas-window-title">{name}</span>
        <div className="thanas-window-tools">{tools}</div>
      </header>

      {/* Content */}
      <div className="app-window-body">{children}</div>
      {/* Resize Handles - All Edges */}
      {layout === 'floating' && (
        <>
          {/* Top */}
          <div
            className="window-resize" data-edge="n" aria-hidden="true" onPointerDown={(event) => startDrag(event, 'n')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
          {/* Bottom */}
          <div
            className="window-resize" data-edge="s" aria-hidden="true" onPointerDown={(event) => startDrag(event, 's')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
          {/* Left */}
          <div
            className="window-resize" data-edge="w" aria-hidden="true" onPointerDown={(event) => startDrag(event, 'w')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
          {/* Right */}
          <div
            className="window-resize" data-edge="e" aria-hidden="true" onPointerDown={(event) => startDrag(event, 'e')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
          {/* Top-left corner */}
          <div
            className="window-resize" data-edge="nw" aria-hidden="true" onPointerDown={(event) => startDrag(event, 'nw')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
          {/* Top-right corner */}
          <div
            className="window-resize" data-edge="ne" aria-hidden="true" onPointerDown={(event) => startDrag(event, 'ne')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
          {/* Bottom-left corner */}
          <div
            className="window-resize" data-edge="sw" aria-hidden="true" onPointerDown={(event) => startDrag(event, 'sw')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
          {/* Bottom-right corner */}
          <div
            className="window-resize" data-edge="se" aria-hidden="true" onPointerDown={(event) => startDrag(event, 'se')} onPointerMove={move} onPointerUp={() => stop()} onPointerCancel={() => stop()} onLostPointerCapture={() => stop()}
          />
        </>
      )}
    </motion.section>
  );
};
