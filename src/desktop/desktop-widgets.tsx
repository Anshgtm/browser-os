import { CalendarDays, ChevronLeft, ChevronRight, CloudSun, Monitor, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDesktop } from '../system/desktop-state';
import { useLocalTime } from './local-time';

export function useOnline() {
  const [online, setOnline] = useState<boolean>();
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

export function Weather() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  function requestWeather() {
    if (!navigator.geolocation) {
      setMessage('Location is unavailable.');
      return;
    }
    setBusy(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const params = new URLSearchParams({
          latitude: coords.latitude.toFixed(2),
          longitude: coords.longitude.toFixed(2),
          current: 'temperature_2m',
        });
        const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error('Weather unavailable');
        const data = await response.json();
        if (typeof data.current?.temperature_2m !== 'number') throw new Error('Missing temperature');
        setMessage(Math.round(data.current.temperature_2m) + ' °C');
      } catch {
        setMessage('Weather unavailable. Try again.');
      } finally {
        setBusy(false);
      }
    }, () => {
      setMessage('Location unavailable or denied.');
      setBusy(false);
    }, { timeout: 10000 });
  }

  return <section className="desktop-widget">
    <h2><CloudSun size={15} /> Weather</h2>
    {message && <p role="status">{message}</p>}
    <button type="button" disabled={busy} onClick={requestWeather}>{busy ? 'Loading…' : 'Update local weather'}</button>
    <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
  </section>;
}

function Calendar({ now }: { now: Date }) {
  const [offset, setOffset] = useState(0);
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const length = new Date(year, monthIndex + 1, 0).getDate();
  const firstDay = month.getDay();
  const sameMonth = year === now.getFullYear() && monthIndex === now.getMonth();

  return <section className="desktop-widget">
    <h2><CalendarDays size={15} /> Calendar</h2>
    <strong>{now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</strong>
    <div className="widget-month">
      <button type="button" aria-label="Previous month" onClick={() => setOffset(offset - 1)}><ChevronLeft size={14} /></button>
      <span aria-live="polite">{month.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
      <button type="button" aria-label="Next month" onClick={() => setOffset(offset + 1)}><ChevronRight size={14} /></button>
    </div>
    <div className="widget-days" aria-label="Days of the month">
      {Array.from({ length: 7 }, (_, index) => {
        const day = new Date(2024, 0, 7 + index);
        return <span key={'weekday-' + index} title={day.toLocaleDateString(undefined, { weekday: 'long' })}>
          {day.toLocaleDateString(undefined, { weekday: 'narrow' })}
        </span>;
      })}
      {Array.from({ length: firstDay }, (_, index) => <span key={'space-' + index} aria-hidden="true" />)}
      {Array.from({ length }, (_, index) => (
        <span key={index} aria-current={sameMonth && index + 1 === now.getDate() ? 'date' : undefined}>{index + 1}</span>
      ))}
    </div>
  </section>;
}

export function DesktopWidgets() {
  const widgets = useDesktop((state) => state.widgets);
  const now = useLocalTime();
  const online = useOnline();
  const [display, setDisplay] = useState('');
  useEffect(() => {
    const update = () => setDisplay(innerWidth + ' × ' + innerHeight);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (!widgets.length) return null;
  return <aside className="desktop-widgets" aria-label="Desktop widgets">
    {widgets.map((widget) => {
      if (widget === 'weather') return <Weather key={widget} />;
      if (widget === 'calendar') return now ? <Calendar key={widget} now={now} /> : null;
      return <section key={widget} className="desktop-widget">
        <h2><Monitor size={15} /> System</h2>
        <p>{display} viewport</p>
        <p>{online ? <Wifi size={13} /> : <WifiOff size={13} />} {online ? 'Browser online' : 'Browser offline'}</p>
      </section>;
    })}
  </aside>;
}
