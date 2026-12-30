'use client';

import { useEffect } from 'react';
import { useDesktop } from '../system/desktop-state';
import { Activity, Globe, Layers, LayoutGrid, NotebookPen, Palette } from 'lucide-react';
import { applicationCatalog, applicationCategories, isCoreApp, type AppCategory } from '../system/applications';

const categoryIcons = { system: Activity, productivity: NotebookPen, media: Palette, internet: Globe };

export function EcosystemDiagram({ removed }: { removed?: readonly string[] }) {
  const persisted = useDesktop((state) => state.removedApps);
  const standalone = removed === undefined;
  useEffect(() => { if (standalone) void useDesktop.persist.rehydrate(); }, [standalone]);
  const uninstalled = removed ?? persisted;
  const entries = Object.entries(applicationCatalog);
  return <figure className="ecosystem-diagram" aria-label="Strata application ecosystem">
    <div className="ecosystem-trunk">
      <div className="ecosystem-root"><Layers size={21} aria-hidden="true" /><strong>Strata OS</strong></div>
      <span className="ecosystem-stem" aria-hidden="true" />
      <div className="ecosystem-hub"><LayoutGrid size={17} aria-hidden="true" />Application ecosystem</div>
      <span className="ecosystem-stem" aria-hidden="true" />
    </div>
    <div className="ecosystem-branches">
      {(Object.keys(applicationCategories) as AppCategory[]).map((category) => {
        const Icon = categoryIcons[category];
        return <section className="ecosystem-branch" data-category={category} key={category} aria-label={applicationCategories[category]}>
          <h2><Icon size={16} aria-hidden="true" />{applicationCategories[category]}</h2>
          <ul>{entries.filter(([, app]) => (app.diagramCategory ?? app.category) === category).sort(([, first], [, second]) => Number(Boolean(first.diagramCategory)) - Number(Boolean(second.diagramCategory))).map(([id, app]) => {
            const status = !isCoreApp(id) ? 'Planned' : uninstalled.includes(id) ? 'Available' : 'Installed';
            return <li key={id} data-status={status}>
              <app.icon size={15} aria-hidden="true" />
              <span>{id === 'files' ? 'File Manager' : app.name}</span>
              <small>{status}</small>
            </li>;
          })}</ul>
        </section>;
      })}
    </div>
  </figure>;
}
