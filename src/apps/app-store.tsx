import { useState } from 'react';
import { applicationCatalog, applicationCategories, applications, isCoreApp } from '../system/applications';
import { setAppInstalled } from '../system/app-installation';
import { useDesktop } from '../system/desktop-state';
import { useWindows } from '../system/windows';

export default function AppStore() {
  const removed = useDesktop((state) => state.removedApps);
  const [query, setQuery] = useState('');
  const entries = Object.entries(applicationCatalog).filter(([, app]) => (app.name + ' ' + applicationCategories[app.category]).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="app-padding app-store">
    <div className="app-toolbar"><input type="search" aria-label="Search App Store" placeholder="Search apps" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
    {!entries.length && <p role="status">No matching apps.</p>}
    <ul>{entries.map(([id, app]) => {
      const runnable = isCoreApp(id);
      const installed = runnable && !removed.includes(id);
      return <li key={id}>
        <span className="launcher-app-icon" data-category={app.category}><app.icon size={19} aria-hidden="true" /></span>
        <div><strong>{app.name}</strong><p>{app.description}</p></div>
        {runnable ? <>
          <button type="button" aria-label={(installed ? 'Open ' : 'Install ') + app.name}
            onClick={() => installed ? useWindows.getState().launch(id) : setAppInstalled(id, true)}>{installed ? 'Open' : 'Install'}</button>
          {installed && applications[id].optional && <button type="button" aria-label={'Uninstall ' + app.name}
            onClick={() => setAppInstalled(id, false)}>Uninstall</button>}
        </> : <small>Planned</small>}
      </li>;
    })}</ul>
  </div>;
}
