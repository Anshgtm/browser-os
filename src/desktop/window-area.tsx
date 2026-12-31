import { LayoutGrid } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { Component, Suspense, type ReactNode, useEffect, useRef, useState, type PointerEvent } from 'react';
import { applications, type AppProps } from '../system/applications';
import { Window } from './thanas-source/Window';
import { canDragWindow, dragWindowBounds, resizeWindowBounds } from './thanas-window-gestures';
import type { Bounds } from '../system/contracts';
import { useWindows, type AppWindow, type WindowLayout } from '../system/windows';

type Area = { width: number; height: number };
const layouts = {
  left: 'Left half', right: 'Right half',
  'top-left': 'Top left', 'top-right': 'Top right', 'bottom-left': 'Bottom left', 'bottom-right': 'Bottom right',
  maximized: 'Maximize', vertical: 'Maximize vertically', floating: 'Restore floating',
} satisfies Record<WindowLayout, string>;

class AppErrorBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    return this.state.failed
      ? <p className="app-padding" role="alert">{this.props.name} could not open. Close its window and try again.</p>
      : this.props.children;
  }
}

function resolveBounds(entry: AppWindow, area: Area, layout = entry.layout): Bounds {
  if (layout === 'maximized') return { x: 0, y: 0, ...area };
  if (layout === 'vertical') {
    const width = Math.min(entry.bounds.width, area.width);
    return { x: Math.min(Math.max(0, entry.bounds.x), area.width - width), y: 0, width, height: area.height };
  }
  if (layout !== 'floating') {
    const width = area.width / 2;
    const quarter = layout.includes('-');
    const height = quarter ? area.height / 2 : area.height;
    return { x: layout.endsWith('right') ? width : 0, y: layout.startsWith('bottom') ? height : 0, width, height };
  }
  const width = Math.min(entry.bounds.width, area.width);
  const height = Math.min(entry.bounds.height, area.height);
  return {
    width, height,
    x: Math.min(Math.max(0, entry.bounds.x), area.width - width),
    y: Math.min(Math.max(0, entry.bounds.y), area.height - height),
  };
}

function layoutAt(x: number, y: number, rect: DOMRect): WindowLayout | undefined {
  const nearLeft = x <= rect.left + 18;
  const nearRight = x >= rect.right - 18;
  if (nearLeft || nearRight) {
    if (y <= rect.top + 45) return nearLeft ? 'top-left' : 'top-right';
    if (y >= rect.bottom - 45) return nearLeft ? 'bottom-left' : 'bottom-right';
    return nearLeft ? 'left' : 'right';
  }
  if (y <= rect.top + 12) return 'maximized';
}

/** Window.tsx title/control/content structure adapted from ThanasOS (MIT). Copyright (c) 2026 Thanas R. */
function WindowFrame({ entry, area, focused, visible, stack, appProps }: {
  entry: AppWindow; area: Area; focused: boolean; visible: boolean; stack: number; appProps: AppProps;
}) {
  const app = applications[entry.app];
  const state = useWindows.getState();
  const reduceMotion = useReducedMotion();
  const bounds = resolveBounds(entry, area);
  const gesture = useRef<{ x: number; y: number; bounds: Bounds; edge: string; preview?: WindowLayout } | null>(null);
  const [preview, setPreview] = useState<WindowLayout>();
  const [layoutOpen, setLayoutOpen] = useState(false);

  function start(event: PointerEvent<HTMLElement>, edge = '') {
    if (event.button !== 0 || entry.layout !== 'floating' || (edge && app.nonResizable) || !canDragWindow(event.target)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { x: event.clientX, y: event.clientY, bounds, edge };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const initial = gesture.current;
    if (!initial) return;
    const dx = event.clientX - initial.x;
    const dy = event.clientY - initial.y;
    const origin = initial.bounds;
    if (initial.edge) {
      if (app.nonResizable) return;
      state.move(entry.id, resizeWindowBounds(origin, area, app.minimum, initial.edge, dx, dy));
      return;
    }
    if (Math.hypot(dx, dy) < 5) return;
    const rect = event.currentTarget.closest('.window-area')?.getBoundingClientRect();
    const candidate = rect ? layoutAt(event.clientX, event.clientY, rect) : undefined;
    initial.preview = app.noMaximize && candidate === 'maximized' ? undefined : candidate;
    setPreview(initial.preview);
    state.move(entry.id, dragWindowBounds(origin, area, dx, dy));
  }

  function stop(apply = false) {
    const target = gesture.current?.preview;
    gesture.current = null;
    setPreview(undefined);
    if (apply && target) state.layout(entry.id, target);
  }

  function toggleMaximize() {
    if (app.noMaximize) return;
    state.layout(entry.id, entry.layout === 'maximized' ? 'floating' : 'maximized');
  }
  const Icon = app.icon;
  const Content = app.component;
  const target = preview && resolveBounds(entry, area, preview);
  const showFullTools = (app.chromeMode ?? 'default') === 'default';

  return <>
    {target && visible && <div className="window-snap-preview" aria-hidden="true"
      style={{ left: target.x, top: target.y, width: target.width, height: target.height, zIndex: stack - 1 }} />}
    <Window name={app.name} bounds={bounds} stack={stack} layout={entry.layout} isFocused={focused}
      visible={visible} reducedMotion={reduceMotion}
      chromeMode={app.chromeMode} chromeColor={app.chromeColor}
      nonResizable={app.nonResizable} noMaximize={app.noMaximize}
      focusWindow={() => { if (!focused) state.focus(entry.id); }}
      closeWindow={() => state.close(entry.id)} minimizeWindow={() => state.minimize(entry.id)}
      maximizeWindow={toggleMaximize} startDrag={start} move={move} stop={stop} tools={<>
          {!app.noMaximize && (
            <div className="layout-picker" data-open={layoutOpen ? 'true' : undefined} onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setLayoutOpen(false);
            }} onKeyDown={(event) => { if (event.key === 'Escape') setLayoutOpen(false); }}>
              <button type="button" className="icon-button" aria-label={'Layouts for ' + app.name} aria-expanded={layoutOpen} onClick={() => setLayoutOpen(!layoutOpen)}><LayoutGrid size={15} /></button>
              {layoutOpen && <div className="window-layout-menu" role="group" aria-label="Snap layouts">
                {(Object.entries(layouts) as [WindowLayout, string][]).map(([layout, label]) =>
                  <button type="button" key={layout} aria-pressed={entry.layout === layout}
                    onClick={() => { state.layout(entry.id, layout); setLayoutOpen(false); }}>{label}</button>)}
              </div>}
            </div>
          )}
          {showFullTools && <Icon size={16} aria-hidden="true" />}
      </>}>
      <AppErrorBoundary name={app.name}>
        <Suspense fallback={<p className="app-padding app-loading" role="status">Opening {app.name}…</p>}><Content {...appProps} /></Suspense>
      </AppErrorBoundary>
    </Window>
  </>;
}

export function WindowArea(props: AppProps) {
  const windows = useWindows((state) => state.windows);
  const activeSpace = useWindows((state) => state.activeSpace);
  const active = windows.filter((entry) => !entry.minimized && entry.workspaceId === activeSpace).at(-1)?.id;
  const element = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<Area>();
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const observer = new ResizeObserver(([{ contentRect }]) => setArea({ width: contentRect.width, height: contentRect.height }));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div ref={element} className="window-area">
    {area && [...windows].sort((first, second) => first.id - second.id).map((entry) =>
      <WindowFrame key={entry.id} entry={entry} area={area} focused={entry.id === active}
        visible={!entry.minimized && entry.workspaceId === activeSpace} stack={windows.indexOf(entry) * 2 + 2} appProps={props} />)}
  </div>;
}
