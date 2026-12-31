/** Desktop event handling adapted from ThanasOS Desktop.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
import type { MouseEvent } from 'react';

export function openExternalDesktopLinks(event: MouseEvent<HTMLElement>) {
  const link = (event.target as Element)?.closest?.('a');
  if (!link || link.hasAttribute('download') || link.dataset.internal === 'true') return;
  const href = link.getAttribute('href') ?? '';
  if (!/^https?:\/\//i.test(href)) return;
  if (new URL(link.href).origin === window.location.origin) return;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}
