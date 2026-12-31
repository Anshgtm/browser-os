/**
 * Adapted from ThanasOS src/components/macos/Dock.tsx, commit 5a430db (MIT).
 * Preserves exact cosine magnification, dynamic layout width, bounce click animation,
 * liquid glass tray, separator + Trash icon, auto-hide zone, AND Strata drag-to-pin,
 * context menu, and multi-side dock positioning.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { applications, isCoreApp, type CoreAppId } from '../../system/applications';
import { useDesktop } from '../../system/desktop-state';
import { useWindows } from '../../system/windows';
import { CommandMenu, type MenuPosition } from '../command-menu';
import { ThanasAppIcon } from '../thanas-app-icon';
import { THANAS_LAUNCHPAD_ICON, THANAS_TRASH_ICON } from '../thanas-assets';

const DRAG_TYPE = 'application/x-strata-dock';

export const Dock = ({
  openMenu,
  menuOpen,
  onTrashClick,
}: {
  openMenu: () => void;
  menuOpen: boolean;
  onTrashClick?: () => void;
}) => {
  const { dockApps, dockSide, dockAutoHide, removedApps, update } = useDesktop();
  const windows = useWindows((state) => state.windows);
  const activeSpace = useWindows((state) => state.activeSpace);
  const active = windows.filter((entry) => !entry.minimized && entry.workspaceId === activeSpace).at(-1);

  const visibleApps: CoreAppId[] = [...new Set([...dockApps, ...windows.map((entry) => entry.app)])]
    .filter((id) => !removedApps.includes(id));

  // Place Launchpad right at index 1 (immediately after Finder/Files), matching ThanasOS screenshot
  type DockEntry = { kind: 'launchpad' } | { kind: 'app'; appId: CoreAppId };
  const finderIndex = visibleApps.indexOf('files');
  const dockEntries: DockEntry[] = visibleApps.map((appId) => ({ kind: 'app', appId }));
  dockEntries.splice(finderIndex >= 0 ? finderIndex + 1 : 0, 0, { kind: 'launchpad' });
  const itemCount = dockEntries.length;

  const [isDockVisible, setIsDockVisible] = useState(!dockAutoHide);
  const [mousePos, setMousePos] = useState<number | null>(null);
  const [currentScales, setCurrentScales] = useState<number[]>(() => Array(itemCount).fill(1));
  const [currentPositions, setCurrentPositions] = useState<number[]>([]);
  const [menu, setMenu] = useState<{ app: CoreAppId; position: MenuPosition }>();
  const [windowSwitcherOpen, setWindowSwitcherOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const dockRef = useRef<HTMLElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);
  const windowSwitcherReturnFocusRef = useRef<HTMLElement | null>(null);
  const iconRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rafRef = useRef<number | undefined>(undefined);
  const scalesRef = useRef<number[]>(Array(itemCount).fill(1));
  const positionsRef = useRef<number[]>([]);
  const lastMoveRef = useRef<number>(0);

  const isVertical = dockSide !== 'bottom';

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setIsDockVisible(!dockAutoHide);
  }, [dockAutoHide]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.code !== 'KeyW') return;
      const target = event.target;
      if (target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable="true"]')) return;
      if (!windowSwitcherOpen && document.querySelector('[data-state="open"][role="dialog"]')) return;
      event.preventDefault();
      event.stopPropagation();
      if (windowSwitcherOpen) {
        setWindowSwitcherOpen(false);
        windowSwitcherReturnFocusRef.current?.focus();
      } else {
        windowSwitcherReturnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setWindowSwitcherOpen(true);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [windowSwitcherOpen]);

  useEffect(() => {
    if (!windowSwitcherOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!dockRef.current?.contains(target) && !switcherRef.current?.contains(target)) setWindowSwitcherOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setWindowSwitcherOpen(false);
        windowSwitcherReturnFocusRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [windowSwitcherOpen]);

  useEffect(() => {
    if (!windowSwitcherOpen) return;
    const frame = window.requestAnimationFrame(() => {
      const firstWindow = switcherRef.current?.querySelector<HTMLButtonElement>('[data-window-row]');
      if (firstWindow) firstWindow.focus();
      else switcherRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [windowSwitcherOpen]);

  const getResponsiveConfig = useCallback(() => {
    if (typeof window === 'undefined') {
      return { baseSize: 54, maxScale: 1.55, effectWidth: 240 };
    }
    const smaller = Math.min(window.innerWidth, window.innerHeight);
    if (smaller < 480) {
      return { baseSize: Math.max(36, Math.round(smaller * 0.08)), maxScale: 1.35, effectWidth: smaller * 0.4 };
    }
    if (smaller < 768) {
      return { baseSize: Math.max(42, Math.round(smaller * 0.068)), maxScale: 1.45, effectWidth: smaller * 0.35 };
    }
    if (smaller < 1024) {
      return { baseSize: Math.max(48, Math.round(smaller * 0.058)), maxScale: 1.55, effectWidth: 240 };
    }
    // Scale gracefully when many apps are pinned so the dock never overflows viewport width
    const available = isVertical ? window.innerHeight - 140 : window.innerWidth - 140;
    const rawBase = Math.max(52, Math.min(62, Math.round(smaller * 0.058)));
    const maxFitting = Math.floor(available / ((itemCount + 1.5) * 1.18));
    const baseSize = Math.max(34, Math.min(rawBase, maxFitting || rawBase));
    return { baseSize, maxScale: 1.65, effectWidth: 280 };
  }, [isVertical, itemCount]);

  // Keep the first client render identical to SSR. The viewport-based size is
  // applied in the resize effect after hydration, so dock styles cannot drift.
  const [config, setConfig] = useState({ baseSize: 54, maxScale: 1.55, effectWidth: 240 });

  useEffect(() => {
    const sync = () => setConfig(getResponsiveConfig());
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [getResponsiveConfig]);

  const { baseSize, maxScale, effectWidth } = config;
  const minScale = 1.0;
  const baseSpacing = Math.max(6, Math.round(baseSize * 0.16));
  const padding = Math.max(7, Math.round(baseSize * 0.14));

  const calculatePositions = useCallback(
    (scales: number[]) => {
      let cursor = 0;
      return scales.map((scale) => {
        const scaled = baseSize * scale;
        const center = cursor + scaled / 2;
        cursor += scaled + baseSpacing;
        return center;
      });
    },
    [baseSize, baseSpacing],
  );

  const calculateTargets = useCallback(
    (pointer: number | null) => {
      if (pointer === null || reducedMotion) return Array(itemCount).fill(minScale) as number[];
      return Array.from({ length: itemCount }, (_, index) => {
        const center = index * (baseSize + baseSpacing) + baseSize / 2;
        const minX = pointer - effectWidth / 2;
        const maxX = pointer + effectWidth / 2;
        if (center < minX || center > maxX) return minScale;
        const theta = ((center - minX) / effectWidth) * 2 * Math.PI;
        const clamped = Math.min(Math.max(theta, 0), 2 * Math.PI);
        const factor = (1 - Math.cos(clamped)) / 2;
        return minScale + factor * (maxScale - minScale);
      });
    },
    [itemCount, baseSize, baseSpacing, effectWidth, maxScale, minScale, reducedMotion],
  );

  // Sync array length cleanly when apps are pinned/opened/closed
  useEffect(() => {
    const initialScales = Array(itemCount).fill(minScale);
    const initialPositions = calculatePositions(initialScales);
    scalesRef.current = initialScales;
    positionsRef.current = initialPositions;
    setCurrentScales(initialScales);
    setCurrentPositions(initialPositions);
  }, [itemCount, calculatePositions, minScale]);

  useEffect(() => {
    let activeRaf = true;
    const step = () => {
      if (!activeRaf) return;
      const targets = calculateTargets(mousePos);
      const targetPos = calculatePositions(targets);
      const lerp = reducedMotion ? 1 : mousePos !== null ? 0.22 : 0.14;

      let moving = false;
      const nextScales = scalesRef.current.map((cur, i) => {
        const tgt = targets[i] ?? minScale;
        const diff = tgt - cur;
        if (Math.abs(diff) > 0.004) moving = true;
        return Math.max(minScale, Math.min(maxScale, cur + diff * lerp));
      });
      const nextPositions = positionsRef.current.map((cur, i) => {
        const tgt = targetPos[i] ?? 0;
        const diff = tgt - cur;
        if (Math.abs(diff) > 0.15) moving = true;
        return cur + diff * lerp;
      });

      scalesRef.current = nextScales;
      positionsRef.current = nextPositions;
      setCurrentScales(nextScales);
      setCurrentPositions(nextPositions);

      if (moving) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);

    return () => {
      activeRaf = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [mousePos, calculateTargets, calculatePositions, maxScale, minScale, reducedMotion]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (reducedMotion || !dockRef.current) return;
      const now = performance.now();
      if (now - lastMoveRef.current < 14) return;
      lastMoveRef.current = now;
      const rect = dockRef.current.getBoundingClientRect();
      setMousePos(isVertical ? e.clientY - rect.top - padding : e.clientX - rect.left - padding);
    },
    [reducedMotion, isVertical, padding],
  );

  const bounce = (el: HTMLElement | null) => {
    if (!el || reducedMotion) return;
    const h = Math.max(-14, -baseSize * 0.22);
    el.style.transition = 'transform 150ms ease-out';
    el.style.transform = isVertical ? `translateX(${dockSide === 'left' ? -h : h}px)` : `translateY(${h}px)`;
    window.setTimeout(() => {
      el.style.transform = '';
      window.setTimeout(() => { el.style.transition = ''; }, 160);
    }, 150);
  };

  function pin(source: string, target?: CoreAppId) {
    if (!isCoreApp(source) || removedApps.includes(source) || source === target) return;
    const next = dockApps.filter((app) => app !== source);
    const index = target ? next.indexOf(target) : -1;
    next.splice(index < 0 ? next.length : index, 0, source);
    update({ dockApps: next });
  }

  const baseContentLength =
    currentPositions.length > 0
      ? Math.max(...currentPositions.map((pos, i) => pos + (baseSize * (currentScales[i] ?? 1)) / 2))
      : itemCount * (baseSize + baseSpacing) - baseSpacing;

  const separatorGap = Math.round(baseSpacing * 1.4);
  const separatorSize = 1;
  const trashSize = baseSize;
  const totalLength = baseContentLength + separatorGap + separatorSize + separatorGap + trashSize;

  const show = !dockAutoHide || isDockVisible || Boolean(menu) || menuOpen || windowSwitcherOpen;

  const containerPositionStyle: React.CSSProperties =
    dockSide === 'left'
      ? {
          left: 8,
          top: '50%',
          transform: `translateY(-50%) translateX(${show ? 0 : -110}%)`,
          width: baseSize + padding * 2,
          height: totalLength + padding * 2,
        }
      : dockSide === 'right'
        ? {
            right: 8,
            top: '50%',
            transform: `translateY(-50%) translateX(${show ? 0 : 110}%)`,
            width: baseSize + padding * 2,
            height: totalLength + padding * 2,
          }
        : {
            bottom: 8,
            left: '50%',
            transform: `translateX(-50%) translateY(${show ? 0 : 110}%)`,
            width: totalLength + padding * 2,
            height: baseSize + padding * 2,
          };

  const tooltipClass =
    dockSide === 'left'
      ? 'left-[calc(100%+12px)] top-1/2 -translate-y-1/2'
      : dockSide === 'right'
        ? 'right-[calc(100%+12px)] top-1/2 -translate-y-1/2'
        : 'bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2';

  const getItemStyle = (pos: number, scaled: number, z: number): React.CSSProperties =>
    dockSide === 'left'
      ? { top: pos - scaled / 2, left: 0, width: scaled, height: scaled, transformOrigin: 'left center', zIndex: z }
      : dockSide === 'right'
        ? { top: pos - scaled / 2, right: 0, width: scaled, height: scaled, transformOrigin: 'right center', zIndex: z }
        : { left: pos - scaled / 2, bottom: 0, width: scaled, height: scaled, transformOrigin: 'bottom center', zIndex: z };

  const getDotStyle = (): React.CSSProperties =>
    dockSide === 'left'
      ? { left: -5, top: '50%', transform: 'translateY(-50%)' }
      : dockSide === 'right'
        ? { right: -5, top: '50%', transform: 'translateY(-50%)' }
        : { bottom: -5, left: '50%', transform: 'translateX(-50%)' };

  return (
    <>
      {dockAutoHide && (
        <div
          aria-hidden="true"
          className={
            dockSide === 'left'
              ? 'fixed left-0 top-0 bottom-0 w-10 z-40'
              : dockSide === 'right'
                ? 'fixed right-0 top-0 bottom-0 w-10 z-40'
                : 'fixed bottom-0 left-0 right-0 h-16 z-40'
          }
          onMouseEnter={() => setIsDockVisible(true)}
        />
      )}

      <nav
        ref={dockRef}
        aria-label="Application dock"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setMousePos(null);
          if (dockAutoHide) setIsDockVisible(false);
        }}
        onDragOver={(e) => { if (e.dataTransfer.types.includes(DRAG_TYPE)) e.preventDefault(); }}
        onDrop={(e) => { e.preventDefault(); pin(e.dataTransfer.getData(DRAG_TYPE)); }}
        className={`fixed z-[70] backdrop-blur-macos-heavy select-none ${
          reducedMotion ? '' : 'transition-all duration-300 ease-out'
        } ${show ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        style={{
          ...containerPositionStyle,
          background: 'rgba(45, 45, 45, 0.28)',
          borderRadius: `${Math.max(14, Math.round(baseSize * 0.36))}px`,
          border: '1px solid rgba(255, 255, 255, 0.16)',
          boxShadow: `
            0 ${Math.max(4, Math.round(baseSize * 0.1))}px ${Math.max(16, Math.round(baseSize * 0.4))}px rgba(0,0,0,0.42),
            0 ${Math.max(2, Math.round(baseSize * 0.05))}px ${Math.max(8, Math.round(baseSize * 0.2))}px rgba(0,0,0,0.28),
            inset 0 1px 0 rgba(255,255,255,0.18),
            inset 0 -1px 0 rgba(0,0,0,0.2)
          `,
          padding,
          overflow: 'visible',
        }}
      >
        <div className="relative w-full h-full" style={{ overflow: 'visible' }}>
          {/* Dock items: Finder, Launchpad, then remaining pinned & open apps */}
          {dockEntries.map((entry, index) => {
            const scale = currentScales[index] ?? 1;
            const pos = currentPositions[index] ?? index * (baseSize + baseSpacing) + baseSize / 2;
            const scaled = baseSize * scale;

            if (entry.kind === 'launchpad') {
              return (
                <button
                  key="launchpad"
                  ref={(el) => { iconRefs.current[index] = el; }}
                  type="button"
                  aria-label="Open Launchpad"
                  aria-haspopup="dialog"
                  aria-expanded={menuOpen}
                  onClick={() => { bounce(iconRefs.current[index]); setWindowSwitcherOpen(false); openMenu(); }}
                  className="group absolute flex flex-col items-center justify-end focus:outline-none"
                  style={getItemStyle(pos, scaled, Math.round(scale * 10))}
                >
                  <span
                    className="flex items-center justify-center overflow-hidden"
                    style={{
                      width: scaled,
                      height: scaled,
                      borderRadius: Math.max(10, scaled * 0.225),
                      filter: `drop-shadow(0 ${scale > 1.2 ? 3 : 2}px ${scale > 1.2 ? 8 : 5}px rgba(0,0,0,${(0.3 + (scale - 1) * 0.2).toFixed(2)}))`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={THANAS_LAUNCHPAD_ICON} alt="" className="w-full h-full object-cover pointer-events-none" draggable={false} />
                  </span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute hidden group-hover:block group-focus-visible:block px-2.5 py-1 rounded-md text-[11.5px] font-medium whitespace-nowrap text-white ${tooltipClass}`}
                    style={{
                      background: 'rgba(28,28,32,0.88)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
                    }}
                  >
                    Launchpad
                  </span>
                </button>
              );
            }

            const appId = entry.appId;
            const app = applications[appId];
            const isOpen = windows.some((w) => w.app === appId && !w.minimized);
            const isMinimized = windows.some((w) => w.app === appId && w.minimized);

            return (
              <button
                key={appId}
                ref={(el) => { iconRefs.current[index] = el; }}
                type="button"
                draggable
                aria-label={app.name}
                aria-pressed={active?.app === appId}
                aria-haspopup="menu"
                onClick={() => {
                  bounce(iconRefs.current[index]);
                  setWindowSwitcherOpen(false);
                  const manager = useWindows.getState();
                  if (active?.app === appId) manager.minimize(active.id);
                  else manager.launch(appId);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setMenu({ app: appId, position: { x: e.clientX, y: e.clientY, above: dockSide === 'bottom' } });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                    e.preventDefault();
                    const r = e.currentTarget.getBoundingClientRect();
                    setMenu({ app: appId, position: { x: r.left, y: r.top, above: dockSide === 'bottom' } });
                  }
                }}
                onDragStart={(e) => {
                  setMousePos(null);
                  e.dataTransfer.setData(DRAG_TYPE, appId);
                  if (dockApps.includes(appId)) e.dataTransfer.setData('application/x-strata-dock-pinned', appId);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  pin(e.dataTransfer.getData(DRAG_TYPE), appId);
                }}
                className="group absolute flex flex-col items-center justify-end focus:outline-none"
                style={getItemStyle(pos, scaled, Math.round(scale * 10))}
              >
                <span
                  className="flex items-center justify-center"
                  style={{
                    width: scaled,
                    height: scaled,
                    filter: `drop-shadow(0 ${scale > 1.2 ? 3 : 2}px ${scale > 1.2 ? 8 : 5}px rgba(0,0,0,${(0.3 + (scale - 1) * 0.2).toFixed(2)}))`,
                  }}
                >
                  <ThanasAppIcon appId={appId} size={Math.round(scaled)} radius={Math.max(10, Math.round(scaled * 0.225))} />
                </span>

                {(isOpen || isMinimized) && (
                  <span
                    aria-hidden="true"
                    className="absolute w-1 h-1 rounded-full"
                    style={{
                      ...getDotStyle(),
                      background: isOpen ? '#ffffff' : 'rgba(255,255,255,0.45)',
                    }}
                  />
                )}

                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute hidden group-hover:block group-focus-visible:block px-2.5 py-1 rounded-md text-[11.5px] font-medium whitespace-nowrap text-white ${tooltipClass}`}
                  style={{
                    background: 'rgba(28,28,32,0.88)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
                  }}
                >
                  {app.name}
                </span>
              </button>
            );
          })}

          {/* Separator */}
          <div
            aria-hidden="true"
            className="absolute"
            style={
              isVertical
                ? {
                    top: baseContentLength + separatorGap,
                    left: baseSize * 0.1,
                    height: separatorSize,
                    width: baseSize * 0.8,
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: 1,
                  }
                : {
                    left: baseContentLength + separatorGap,
                    bottom: baseSize * 0.1,
                    width: separatorSize,
                    height: baseSize * 0.8,
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: 1,
                  }
            }
          />

          {/* Trash icon */}
          <button
            type="button"
            aria-label="Trash"
            onClick={() => (onTrashClick ? onTrashClick() : useWindows.getState().launch('files'))}
            className="group absolute flex items-center justify-center focus:outline-none"
            style={
              dockSide === 'left'
                ? { top: baseContentLength + separatorGap + separatorSize + separatorGap, left: 0, width: trashSize, height: trashSize }
                : dockSide === 'right'
                  ? { top: baseContentLength + separatorGap + separatorSize + separatorGap, right: 0, width: trashSize, height: trashSize }
                  : { left: baseContentLength + separatorGap + separatorSize + separatorGap, bottom: 0, width: trashSize, height: trashSize }
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={THANAS_TRASH_ICON}
              alt=""
              className="w-full h-full object-contain pointer-events-none"
              style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.35))' }}
              draggable={false}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute hidden group-hover:block group-focus-visible:block px-2.5 py-1 rounded-md text-[11.5px] font-medium whitespace-nowrap text-white ${tooltipClass}`}
              style={{
                background: 'rgba(28,28,32,0.88)',
                border: '1px solid rgba(255,255,255,0.14)',
                boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
              }}
            >
              Trash
            </span>
          </button>
        </div>
      </nav>

      {windowSwitcherOpen && (
        <section
          ref={switcherRef}
          id="strata-open-windows"
          role="dialog"
          aria-label="Open windows"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return;
            const buttons = switcherRef.current?.querySelectorAll<HTMLButtonElement>('[data-window-row]');
            if (!buttons?.length) return;
            const current = Array.from(buttons).indexOf(document.activeElement as HTMLButtonElement);
            const next = event.shiftKey
              ? current <= 0 ? buttons.length - 1 : current - 1
              : current < 0 || current === buttons.length - 1 ? 0 : current + 1;
            event.preventDefault();
            buttons[next].focus();
          }}
          className="fixed z-[90] overflow-hidden rounded-2xl text-white"
          style={{
            ...(
              dockSide === 'left'
                ? { left: baseSize + 34, top: '50%', transform: 'translateY(-50%)' }
                : dockSide === 'right'
                  ? { right: baseSize + 34, top: '50%', transform: 'translateY(-50%)' }
                  : { left: '50%', bottom: baseSize + 34, transform: 'translateX(-50%)' }
            ),
            width: 'min(390px, calc(100vw - 24px))',
            maxHeight: 'min(460px, calc(100vh - 100px))',
            background: 'rgba(28,28,32,0.88)',
            backdropFilter: 'blur(30px) saturate(180%)',
            WebkitBackdropFilter: 'blur(30px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 22px 65px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.1)',
          }}
        >
          <header className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <div>
              <h2 className="text-[13px] font-semibold">Open windows</h2>
              <p className="mt-0.5 text-[11px] text-white/55">Desktop {useWindows.getState().spaces.find((space) => space.id === activeSpace)?.name.replace('Desktop ', '') ?? '1'}</p>
            </div>
            <span className="text-[11px] tabular-nums text-white/55">{windows.filter((window) => window.workspaceId === activeSpace).length}</span>
          </header>
          <div className="overflow-y-auto p-2" style={{ maxHeight: 'min(390px, calc(100vh - 170px))' }}>
            {windows.filter((window) => window.workspaceId === activeSpace).length ? (
              windows.filter((window) => window.workspaceId === activeSpace).slice().reverse().map((window) => {
                const app = applications[window.app];
                const siblings = windows.filter((item) => item.app === window.app && item.workspaceId === activeSpace);
                const title = siblings.length > 1 ? `${app.name} · Window ${siblings.indexOf(window) + 1}` : app.name;
                return (
                  <button
                    key={window.id}
                    data-window-row
                    type="button"
                    onClick={() => {
                      useWindows.getState().focus(window.id);
                      setWindowSwitcherOpen(false);
                      windowSwitcherReturnFocusRef.current?.focus();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none"
                  >
                    <span className="shrink-0"><ThanasAppIcon appId={window.app} size={34} radius={8} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-medium">{title}</span>
                      <span className="block mt-0.5 text-[10px] text-white/55">{window.minimized ? 'Minimized' : window.id === active?.id ? 'Active' : 'Open'}</span>
                    </span>
                    <span className="text-white/45" aria-hidden="true">↗</span>
                  </button>
                );
              })
            ) : (
              <p className="px-3 py-6 text-center text-[12px] text-white/55">No open windows on this desktop.</p>
            )}
          </div>
        </section>
      )}

      {menu && (
        <CommandMenu
          position={menu.position}
          close={() => setMenu(undefined)}
          actions={[
            ...windows
              .filter((entry) => entry.app === menu.app)
              .map((entry) => ({
                label: (entry.minimized ? 'Restore ' : 'Switch to ') + applications[menu.app].name + (windows.filter((w) => w.app === menu.app).length > 1 ? ` #${entry.id}` : ''),
                run: () => useWindows.getState().focus(entry.id),
              })),
            { label: 'Open ' + applications[menu.app].name, run: () => useWindows.getState().launch(menu.app) },
            ...(applications[menu.app].instances === 'multiple'
              ? [{ label: 'New Window', run: () => useWindows.getState().launch(menu.app, true) }]
              : []),
            {
              label: 'Keep in Dock',
              checked: dockApps.includes(menu.app),
              run: () => {
                update({
                  dockApps: dockApps.includes(menu.app)
                    ? dockApps.filter((app) => app !== menu.app)
                    : [...dockApps, menu.app],
                });
              },
            },
          ]}
        />
      )}
    </>
  );
};
