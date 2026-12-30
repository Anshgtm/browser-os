import { useState } from 'react';
import { applications, isCoreApp, type AppProps } from '../system/applications';
import { useDesktop } from '../system/desktop-state';
import { previewAlert, useNotices, useSystemPreferences } from '../system/preferences';
import { useOriginStorage } from '../system/resource-usage';
import { useWindows } from '../system/windows';

export default function Settings({ openAppearance }: AppProps) {
  const preferences = useSystemPreferences();
  const desktop = useDesktop();
  const storage = useOriginStorage();
  const noticeCount = useNotices((state) => state.notices.length);
  const [audioError, setAudioError] = useState(false);
  const recent = useWindows((state) => state.recent);
  return <div className="app-padding settings-app">
    <section>
      <h2>Appearance and display</h2>
      <label>Theme <select aria-label="Theme" value={preferences.theme} onChange={(event) => preferences.update({ theme: event.target.value === 'dark' ? 'dark' : 'light' })}>
        <option value="light">Light</option><option value="dark">Dark</option>
      </select></label>
      <label>Accent <select aria-label="Accent" value={preferences.accent} onChange={(event) => {
        const accent = event.target.value;
        if (accent === 'red' || accent === 'blue' || accent === 'green') preferences.update({ accent });
      }}><option value="red">Vermilion</option><option value="blue">Blue</option><option value="green">Green</option></select></label>
      <label>Icon size <select aria-label="Icon size" value={desktop.iconSize} onChange={(event) => {
        const size = event.target.value;
        if (size === 'small' || size === 'medium' || size === 'large') desktop.update({ iconSize: size });
      }}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label>
      <button type="button" onClick={openAppearance}>Choose wallpaper…</button>
    </section>
    <section>
      <h2>Dock</h2>
      <label>Position <select aria-label="Dock position" value={desktop.dockSide} onChange={(event) => {
        const side = event.target.value;
        if (side === 'bottom' || side === 'left' || side === 'right') desktop.update({ dockSide: side });
      }}><option value="bottom">Bottom</option><option value="left">Left</option><option value="right">Right</option></select></label>
      <label><input type="checkbox" checked={desktop.dockAutoHide} onChange={(event) => desktop.update({ dockAutoHide: event.target.checked })} /> Auto-hide</label>
    </section>
    <section>
      <h2>Alerts and sound</h2>
      <label><input type="checkbox" checked={preferences.notify} onChange={(event) => preferences.update({ notify: event.target.checked })} /> Show system alerts</label>
      <label>Strata alert volume <input type="range" min="0" max="100" value={preferences.volume}
        onChange={(event) => preferences.update({ volume: Number(event.target.value) })} /> {preferences.volume}%</label>
      <button type="button" onClick={() => {
        setAudioError(false);
        void previewAlert(preferences.volume).catch(() => setAudioError(true));
      }}>Preview alert</button>
      {audioError && <p role="alert">Audio is unavailable in this browser.</p>}
      <button type="button" disabled={!noticeCount} onClick={useNotices.getState().clear}>Clear alerts ({noticeCount})</button>
    </section>
    <section>
      <h2>Keyboard</h2>
      <label>Switch apps <select aria-label="Switch apps shortcut" value={preferences.shortcutKey} onChange={(event) => preferences.update({ shortcutKey: event.target.value === 'j' ? 'j' : 'k' })}>
        <option value="k">Alt + Shift + K</option><option value="j">Alt + Shift + J</option>
      </select></label>
    </section>
    <section>
      <h2>Applications</h2>
      {recent.length > 0 && <p className='app-hint'>Recent: {recent.filter((app) => !desktop.removedApps.includes(app)).map((app) => applications[app].name).join(', ')}</p>}
      <ul className="settings-apps">{Object.entries(applications).filter(([id]) => isCoreApp(id) && !desktop.removedApps.includes(id)).map(([id, app]) => {
        const pinned = isCoreApp(id) && desktop.dockApps.includes(id);
        return <li key={id}><app.icon size={15} aria-hidden="true" /><span>{app.name}</span>
          <button type="button" onClick={() => { if (isCoreApp(id)) useWindows.getState().launch(id); }}>Open</button>
          <button type="button" aria-label={(pinned ? 'Unpin ' : 'Pin ') + app.name} onClick={() => {
            if (isCoreApp(id)) desktop.update({ dockApps: pinned ? desktop.dockApps.filter((value) => value !== id) : [...desktop.dockApps, id] });
          }}>{pinned ? 'Unpin' : 'Pin'}</button>
        </li>;
      })}</ul>
    </section>
    <section>
      <h2>Storage and profile</h2>
      <p>{storage}</p>
      <label>Display name <input value={preferences.profile} maxLength={50} onChange={(event) => preferences.update({ profile: event.target.value })} /></label>
      <p>Strata Desktop · Core system</p>
    </section>
  </div>;
}
