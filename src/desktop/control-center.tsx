import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocalTime } from './local-time';
import { Bell, BellOff, Moon, Sun, Volume2, Wifi, WifiOff } from 'lucide-react';
import { useNotices, useSystemPreferences } from '../system/preferences';
import { useOnline } from './desktop-widgets';

export function ControlCenter({ openSettings }: { openSettings: () => void }) {
  const online = useOnline();
  const { theme, notify, volume, update } = useSystemPreferences();
  return <section className="desktop-notices control-center" aria-label="Control Center">
    <h2>Control Center</h2>
    <div className="control-network">
      {online ? <Wifi size={18} aria-hidden="true" /> : <WifiOff size={18} aria-hidden="true" />}
      <span>{online === undefined ? 'Checking connection' : online ? 'Browser online' : 'Browser offline'}</span>
    </div>
    <div className="control-toggles">
      <button type="button" aria-pressed={theme === 'dark'} onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })}>
        {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}Dark mode
      </button>
      <button type="button" aria-pressed={!notify} onClick={() => update({ notify: !notify })}>
        {notify ? <Bell size={16} /> : <BellOff size={16} />} Do not disturb
      </button>
    </div>
    <label className="control-volume"><Volume2 size={17} aria-hidden="true" /><span>Alert volume</span>
      <input type="range" min={0} max={100} value={volume} onChange={(event) => update({ volume: Number(event.target.value) })} />
      <output>{volume}%</output>
    </label>
    <button type="button" onClick={openSettings}>Open Settings</button>
  </section>;
}

/** Transition and clock presentation adapted from ThanasOS NotificationCenter.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
export function NotificationCenter({ open }: { open: boolean }) {
  const { notices, clear, dismiss } = useNotices();
  const reduce = useReducedMotion();
  const now = useLocalTime();
  return <AnimatePresence>
    {open && <motion.section key="notifications" className="desktop-notices strata-notification-center" aria-label="System alerts"
      initial={reduce ? false : { opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduce ? undefined : { opacity: 0, x: 20 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }}>
      <h2>Notification Center</h2>
      <div className="notification-clock">
        <span>{now?.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        <time dateTime={now?.toISOString()}>{now?.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</time>
      </div>
      {notices.length ? <ul>{notices.map(({ id, message }) => <li key={id}>
        <span>{message}</span><button type="button" aria-label={'Dismiss ' + message} onClick={() => dismiss(id)}>×</button>
      </li>)}</ul> : <p>No system alerts.</p>}
      <button type="button" disabled={!notices.length} onClick={clear}>Clear alerts</button>
    </motion.section>}
  </AnimatePresence>;
}
