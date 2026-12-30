/** Window drag and edge resize calculations adapted from ThanasOS Window.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
import type { Bounds } from '../system/contracts';

type Area = { width: number; height: number };
const interactive = 'button,a,input,select,textarea,label,[role="button"],[role="link"],[role="tab"],[contenteditable="true"]';

export function canDragWindow(target: EventTarget | null) {
  return target instanceof HTMLElement && !target.closest(interactive);
}

export function dragWindowBounds(bounds: Bounds, area: Area, deltaX: number, deltaY: number): Bounds {
  const newX = Math.max(0, Math.min(area.width - bounds.width, bounds.x + deltaX));
  const newY = Math.max(0, Math.min(area.height - bounds.height, bounds.y + deltaY));
  return { ...bounds, x: newX, y: newY };
}

export function resizeWindowBounds(start: Bounds, area: Area, minimum: readonly [number, number], direction: string, deltaX: number, deltaY: number): Bounds {
  let { x, y, width, height } = start;
  const right = start.x + start.width;
  const bottom = start.y + start.height;
  const minWidth = Math.min(minimum[0], start.width);
  const minHeight = Math.min(minimum[1], start.height);

  if (direction.includes('e')) {
    width = Math.min(area.width - start.x, Math.max(minWidth, start.width + deltaX));
  }
  if (direction.includes('w')) {
    x = Math.max(0, Math.min(right - minWidth, start.x + deltaX));
    width = right - x;
  }
  if (direction.includes('s')) {
    height = Math.min(area.height - start.y, Math.max(minHeight, start.height + deltaY));
  }
  if (direction.includes('n')) {
    y = Math.max(0, Math.min(bottom - minHeight, start.y + deltaY));
    height = bottom - y;
  }
  return { x, y, width, height };
}
