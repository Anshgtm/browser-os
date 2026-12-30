/** Desktop event handling adapted from ThanasOS Desktop.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
import { useEffect, type MouseEvent } from 'react';

export function useDesktopSpotlightShortcut(openSpotlight: () => void) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      if (document.querySelector('[data-state="open"][role="dialog"]')) return;
      event.preventDefault();
      openSpotlight();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openSpotlight]);
}

export function openExternalDesktopLinks(event: MouseEvent<HTMLElement>) {
  const link = (event.target as Element)?.closest?.('a');
  if (!link || link.hasAttribute('download') || link.dataset.internal === 'true') return;
  const href = link.getAttribute('href') ?? '';
  if (!/^https?:\/\//i.test(href)) return;
  if (new URL(link.href).origin === window.location.origin) return;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}
