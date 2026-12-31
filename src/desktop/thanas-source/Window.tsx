/**
 * Adapted from ThanasOS src/components/macos/Window.tsx, commit 5a430db (MIT).
 * Preserves authentic macOS traffic lights, rounded-2xl frosted chrome, animations,
 * and Strata's pointer-capture, bounds clamping, 8-edge resize & snap layout picker.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { Minus, Square, X } from 'lucide-react';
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
  chromeMode?: 'default' | 'transparent' | 'integrated';
  chromeColor?: string;
  nonResizable?: boolean;
  noMaximize?: boolean;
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
  name,
  bounds,
  stack,
  layout,
  isFocused,
  visible,
  reducedMotion,
  chromeMode = 'default',
  chromeColor,
  nonResizable = false,
  noMaximize = false,
  focusWindow,
  closeWindow,
  minimizeWindow,
  maximizeWindow,
  startDrag,
  move,
  stop,
  tools,
  children,
}: WindowProps) => {
  const isIntegrated = chromeMode === 'integrated';
  const isTransparent = chromeMode === 'transparent';

  const trafficLights = (
    <div
      className="flex items-center gap-2 shrink-0"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={closeWindow}
        aria-label={`Close ${name}`}
        className={`w-3 h-3 rounded-full flex items-center justify-center group focus:outline-none ${reducedMotion ? '' : 'transition-transform hover:scale-110'}`}
        style={{ background: isFocused ? '#FF5F57' : '#555558' }}
      >
        <X className="w-2 h-2 text-[#6e0000] opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={3} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={minimizeWindow}
        aria-label={`Minimize ${name}`}
        className={`w-3 h-3 rounded-full flex items-center justify-center group focus:outline-none ${reducedMotion ? '' : 'transition-transform hover:scale-110'}`}
        style={{ background: isFocused ? '#FFBD2E' : '#555558' }}
      >
        <Minus className="w-2 h-2 text-[#6b3c00] opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={3} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => { if (!noMaximize) maximizeWindow(); }}
        disabled={noMaximize}
        aria-label={noMaximize ? `Maximize disabled for ${name}` : `${layout === 'maximized' ? 'Restore' : 'Maximize'} ${name}`}
        className={`w-3 h-3 rounded-full flex items-center justify-center group focus:outline-none ${noMaximize ? 'cursor-default opacity-60' : reducedMotion ? '' : 'transition-transform hover:scale-110'}`}
        style={{ background: isFocused && !noMaximize ? '#28C840' : '#555558' }}
      >
        {!noMaximize && (
          <Square className="w-[6px] h-[6px] text-[#004d0c] opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={2.5} aria-hidden="true" />
        )}
      </button>
    </div>
  );

  return (
    <motion.section
      className="app-window thanas-window backdrop-blur-macos-heavy"
      aria-label={name}
      data-focused={isFocused}
      data-layout={layout}
      data-chrome={chromeMode}
      hidden={!visible}
      style={{
        position: layout === 'maximized' ? 'fixed' : 'absolute',
        left: layout === 'maximized' ? 0 : bounds.x,
        top: layout === 'maximized' ? 0 : bounds.y,
        width: layout === 'maximized' ? '100vw' : bounds.width,
        height: layout === 'maximized' ? '100dvh' : bounds.height,
        zIndex: stack,
        borderRadius: layout === 'maximized' ? 0 : 16,
        ...(isTransparent && chromeColor ? { background: chromeColor } : undefined),
      }}
      onPointerDown={(event) => {
        focusWindow();
        if (isIntegrated) {
          const rect = event.currentTarget.getBoundingClientRect();
          if (event.clientY - rect.top <= 30 && canDragWindow(event.target)) {
            startDrag(event);
          }
        }
      }}
      onPointerMove={isIntegrated ? move : undefined}
      onPointerUp={isIntegrated ? () => stop(true) : undefined}
      onPointerCancel={isIntegrated ? () => stop() : undefined}
      onLostPointerCapture={isIntegrated ? () => stop() : undefined}
      onDoubleClick={isIntegrated ? (event) => {
        if (noMaximize) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientY - rect.top <= 30 && canDragWindow(event.target)) {
          maximizeWindow();
        }
      } : undefined}
      onFocusCapture={focusWindow}
      initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {isIntegrated ? (
        <>
          <div className="thanas-traffic-floating" onPointerDown={(e) => e.stopPropagation()}>
            {trafficLights}
          </div>
          {!noMaximize && <div className="thanas-window-tools-floating">{tools}</div>}
          <div className="thanas-integrated-drag" aria-hidden="true" />
        </>
      ) : (
        <header
          className="title-strip"
          style={isTransparent ? { background: chromeColor ?? 'transparent', borderBottomColor: 'transparent' } : undefined}
          onPointerDown={(event) => startDrag(event)}
          onPointerMove={move}
          onPointerUp={() => stop(true)}
          onPointerCancel={() => stop()}
          onLostPointerCapture={() => stop()}
          onDoubleClick={(event) => { if (!noMaximize && canDragWindow(event.target)) maximizeWindow(); }}
        >
          <div className="thanas-traffic-slot">{trafficLights}</div>
          {!isTransparent && <span className="thanas-window-title">{name}</span>}
          <div className="thanas-window-tools">{tools}</div>
        </header>
      )}

      <div
        className="app-window-body"
        style={isTransparent && chromeColor ? { background: chromeColor } : undefined}
      >
        {children}
      </div>

      {/* 8-edge resize handles */}
      {layout === 'floating' && !nonResizable && (
        <>
          {(['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'] as const).map((edge) => (
            <div
              key={edge}
              className="window-resize"
              data-edge={edge}
              aria-hidden="true"
              onPointerDown={(event) => {
                event.stopPropagation();
                focusWindow();
                startDrag(event, edge);
              }}
              onPointerMove={move}
              onPointerUp={() => stop()}
              onPointerCancel={() => stop()}
              onLostPointerCapture={() => stop()}
            />
          ))}
        </>
      )}
    </motion.section>
  );
};
