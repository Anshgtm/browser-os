import { Maximize2, Minus, Square, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Component, Suspense, type ReactNode, useEffect, useRef, useState, type PointerEvent } from 'react';
import { applications, type AppProps } from '../system/applications';
import type { Bounds } from '../system/contracts';
import { useWindows, type AppWindow } from '../system/windows';

type Area = { width: number; height: number };

class AppErrorBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    return this.state.failed
      ? <p className="app-padding" role="alert">{this.props.name} could not open. Close its window and try again.</p>
      : this.props.children;
  }
}

function resolveBounds(entry: AppWindow, area: Area): Bounds {
  if (entry.layout === 'maximized') return { x: 0, y: 0, ...area };
  if (entry.layout !== 'floating') {
    const width = area.width / 2;
    return { x: entry.layout === 'right' ? width : 0, y: 0, width, height: area.height };
  }
  const width = Math.min(entry.bounds.width, area.width);
  const height = Math.min(entry.bounds.height, area.height);
  return {
    width, height,
    x: Math.min(Math.max(0, entry.bounds.x), area.width - width),
    y: Math.min(Math.max(0, entry.bounds.y), area.height - height),
  };
}

function WindowFrame({ entry, area, focused, appProps }: {
  entry: AppWindow; area: Area; focused: boolean; appProps: AppProps;
}) {
  const app = applications[entry.app];
  const state = useWindows.getState();
  const reduceMotion = useReducedMotion();
  const bounds = resolveBounds(entry, area);
  const gesture = useRef<{ x: number; y: number; bounds: Bounds; resize: boolean } | null>(null);

  function start(event: PointerEvent<HTMLElement>, resize = false) {
    if (event.button !== 0 || entry.layout !== 'floating' || (event.target as HTMLElement).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { x: event.clientX, y: event.clientY, bounds, resize };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const initial = gesture.current;
    if (!initial) return;
    const x = event.clientX - initial.x;
    const y = event.clientY - initial.y;
    const origin = initial.bounds;
    if (initial.resize) {
      state.move(entry.id, {
        ...origin,
        width: Math.min(area.width - origin.x, Math.max(Math.min(app.minimum[0], area.width), origin.width + x)),
        height: Math.min(area.height - origin.y, Math.max(Math.min(app.minimum[1], area.height), origin.height + y)),
      });
    } else {
      state.move(entry.id, {
        ...origin,
        x: Math.min(area.width - origin.width, Math.max(0, origin.x + x)),
        y: Math.min(area.height - origin.height, Math.max(0, origin.y + y)),
      });
    }
  }

  function stop(event: PointerEvent<HTMLElement>) {
    const initial = gesture.current;
    gesture.current = null;
    if (!initial || initial.resize || event.type !== 'pointerup' || Math.abs(event.clientX - initial.x) < 8) return;
    const areaRect = event.currentTarget.closest('.window-area')?.getBoundingClientRect();
    if (!areaRect) return;
    if (event.clientX <= areaRect.left + 14) state.layout(entry.id, 'left');
    else if (event.clientX >= areaRect.right - 14) state.layout(entry.id, 'right');
  }

  function toggleMaximize() { state.layout(entry.id, entry.layout === 'maximized' ? 'floating' : 'maximized'); }
  const Icon = app.icon;
  const Content = app.component;

  return <motion.section className="app-window" aria-label={app.name} data-focused={focused} data-layout={entry.layout}
    hidden={entry.minimized} style={{ left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height }}
    onPointerDown={() => { if (!focused) state.focus(entry.id); }}
    initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.14 }}>
    <header className="title-strip" onPointerDown={(event) => start(event)} onPointerMove={move}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={() => { gesture.current = null; }}
      onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest('button')) toggleMaximize(); }}>
      <span><Icon size={16} aria-hidden="true" />{app.name}</span>
      <div className="window-controls">
        <button type="button" className="icon-button" aria-label={'Minimize ' + app.name} onClick={() => state.minimize(entry.id)}><Minus size={16} /></button>
        <button type="button" className="icon-button"
          aria-label={(entry.layout === 'maximized' ? 'Restore ' : 'Maximize ') + app.name} onClick={toggleMaximize}>
          {entry.layout === 'maximized' ? <Square size={13} /> : <Maximize2 size={14} />}
        </button>
        <button type="button" className="icon-button" aria-label={'Close ' + app.name} onClick={() => state.close(entry.id)}><X size={17} /></button>
      </div>
    </header>
    <div className="app-window-body">
      <AppErrorBoundary name={app.name}>
        <Suspense fallback={<p className="app-padding" role="status">Opening {app.name}…</p>}><Content {...appProps} /></Suspense>
      </AppErrorBoundary>
    </div>
    {entry.layout === 'floating' && <div className="window-resize" aria-hidden="true"
      onPointerDown={(event) => start(event, true)} onPointerMove={move}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={() => { gesture.current = null; }} />}
  </motion.section>;
}

export function WindowArea(props: AppProps) {
  const windows = useWindows((state) => state.windows);
  const active = windows.filter((entry) => !entry.minimized).at(-1)?.id;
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
    {area && windows.map((entry) => <WindowFrame key={entry.id} entry={entry} area={area} focused={entry.id === active} appProps={props} />)}
  </div>;
}
