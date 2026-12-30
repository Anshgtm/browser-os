import { useEffect, useRef, type PointerEvent } from 'react';

/**
 * Cosine magnification adapted from ThanasOS's Dock.tsx (MIT), commit
 * 5a430db1abf4c4545c88c717b9eaebb1d789a0ae.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
function magnify(distance: number, effectWidth: number, maxScale: number) {
  if (distance >= effectWidth / 2) return 1;

  const theta = ((distance + effectWidth / 2) / effectWidth) * 2 * Math.PI;
  const scaleFactor = (1 - Math.cos(theta)) / 2;
  return 1 + scaleFactor * (maxScale - 1);
}

export function useDockMagnification(side: 'bottom' | 'left' | 'right') {
  const frame = useRef<number | null>(null);
  const point = useRef({ x: 0, y: 0 });

  function cancelFrame() {
    if (frame.current === null) return;
    cancelAnimationFrame(frame.current);
    frame.current = null;
  }

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  function resetMagnification(dock: HTMLElement) {
    cancelFrame();
    dock.querySelectorAll<HTMLElement>('.dock-app').forEach((item) => item.style.removeProperty('--dock-scale'));
  }

  function trackPointer(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch' || event.buttons !== 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    point.current = { x: event.clientX, y: event.clientY };
    if (frame.current !== null) return;
    const dock = event.currentTarget;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const { x, y } = point.current;
      const effectWidth = Math.min(250, window.innerWidth / 2);
      const maxScale = window.innerWidth < 600 ? 1.22 : 1.34;
      const vertical = side !== 'bottom';
      // Measure the stable hit area so the transformed icon never shifts the hover target.
      const measurements = [...dock.querySelectorAll<HTMLElement>('.dock-app')].map((item) => {
        const { left, top, height, width } = item.getBoundingClientRect();
        const horizontalDistance = left + width / 2 - x;
        const verticalDistance = top + height / 2 - y;
        const distance = Math.hypot(horizontalDistance * (vertical ? 2 : 1), verticalDistance * (vertical ? 1 : 2));
        return { item, scale: magnify(distance, effectWidth, maxScale) };
      });

      for (const { item, scale } of measurements) item.style.setProperty('--dock-scale', scale.toFixed(3));
    });
  }

  return { trackPointer, resetMagnification };
}
