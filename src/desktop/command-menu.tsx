import { useEffect, useRef } from 'react';

export interface MenuAction {
  label: string;
  run: () => void;
  disabled?: boolean;
  checked?: boolean;
}

export interface MenuPosition {
  x: number;
  y: number;
  above?: boolean;
}

export function CommandMenu({ position, actions, close }: {
  position: MenuPosition;
  actions: MenuAction[];
  close: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; }, [close]);

  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    element.style.left = Math.max(6, Math.min(position.x, innerWidth - width - 6)) + 'px';
    element.style.top = Math.max(6, Math.min(position.y - (position.above ? height : 0), innerHeight - height - 6)) + 'px';
    element.querySelector<HTMLButtonElement>('button:enabled')?.focus();
    function outside(event: PointerEvent) {
      if (!element?.contains(event.target as Node)) closeRef.current();
    }
    function onResize() { closeRef.current(); }
    window.addEventListener('pointerdown', outside);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', onResize);
      if (element.contains(document.activeElement) && previous?.isConnected) previous.focus();
    };
  }, [position]);

  return (
    <div ref={panel} className="command-menu" role="menu" aria-label="Commands"
      onKeyDown={(event) => {
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
        if (event.key === 'Escape' || event.key === 'Tab') {
          if (event.key === 'Escape') event.preventDefault();
          close();
        } else if (buttons.length && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
          const offset = event.key === 'ArrowDown' ? 1 : -1;
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
            (current + offset + buttons.length) % buttons.length;
          buttons[next].focus();
        }
      }}>
      {actions.map(({ label, run, disabled, checked }) => (
        <button key={label} type="button" role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
          aria-checked={checked} disabled={disabled} onClick={() => { close(); run(); }}>
          <span>{label}</span>{checked && <span aria-hidden="true">✓</span>}
        </button>
      ))}
    </div>
  );
}
