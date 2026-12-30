import * as Dialog from '@radix-ui/react-dialog';
import { Layers2, Plus, X } from 'lucide-react';
import { applications } from '../system/applications';
import { useWindows } from '../system/windows';

const windowDragType = 'application/x-strata-window';

export function MissionControl({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const manager = useWindows();
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay launcher-overlay" />
      <Dialog.Content className="launcher-dialog mission-dialog">
        <header className="launcher-header">
          <Dialog.Title><Layers2 size={19} aria-hidden="true" />Mission Control</Dialog.Title>
          <Dialog.Close className="launcher-close" aria-label="Close Mission Control"><X size={19} /></Dialog.Close>
        </header>
        <Dialog.Description className="sr-only">Switch desktops, select a window, or move a window to another desktop.</Dialog.Description>
        <div className="launcher-content">
          <div className="spaces-toolbar"><h3>Virtual desktops</h3><button type="button" onClick={manager.addSpace}><Plus size={15} />New desktop</button></div>
          <div className="spaces-grid">{manager.spaces.map((space) => {
            const windows = manager.windows.filter((entry) => entry.workspaceId === space.id);
            return <section key={space.id} className="space-card" data-active={manager.activeSpace === space.id}
              onDragOver={(event) => { if (event.dataTransfer.types.includes(windowDragType)) event.preventDefault(); }}
              onDrop={(event) => {
                const id = Number(event.dataTransfer.getData(windowDragType));
                if (id) { event.preventDefault(); manager.sendToSpace(id, space.id); }
              }}>
              <div className="space-heading">
                <input aria-label={'Rename ' + space.name} defaultValue={space.name}
                  onBlur={(event) => { const name = event.currentTarget.value.trim(); if (name) manager.renameSpace(space.id, name); else event.currentTarget.value = space.name; }}
                  onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} maxLength={40} />
                <button type="button" aria-label={'Remove ' + space.name} disabled={manager.spaces.length === 1} onClick={() => manager.removeSpace(space.id)}><X size={15} /></button>
              </div>
              <button className="space-switch" type="button" aria-pressed={manager.activeSpace === space.id}
                onClick={() => { manager.switchSpace(space.id); onOpenChange(false); }}>Switch to {space.name}</button>
              {windows.length ? <ul className="space-windows">{windows.map((entry) => {
                const app = applications[entry.app];
                return <li key={entry.id} draggable onDragStart={(event) => event.dataTransfer.setData(windowDragType, String(entry.id))}>
                  <button type="button" className="space-window" onClick={() => { manager.focus(entry.id); onOpenChange(false); }}>
                    <span className="space-window-preview" data-layout={entry.layout}><app.icon size={19} aria-hidden="true" /></span>
                    <strong>{app.name}</strong><small>{entry.minimized ? 'Minimized' : entry.layout === 'floating' ? 'Open' : 'Snapped'}</small>
                  </button>
                  {manager.spaces.length > 1 && <select aria-label={'Move ' + app.name + ' to desktop'} value={entry.workspaceId}
                    onChange={(event) => manager.sendToSpace(entry.id, event.target.value)}>
                    {manager.spaces.map((destination) => <option key={destination.id} value={destination.id}>{destination.name}</option>)}
                  </select>}
                </li>;
              })}</ul> : <p className="space-empty">No open windows</p>}
            </section>;
          })}</div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
