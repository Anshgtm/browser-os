import { useEffect, useState } from 'react';
import { useLocalTime } from '../desktop/local-time';

export default function Clock() {
  const now = useLocalTime();
  const [zone, setZone] = useState('UTC');
  const [start, setStart] = useState<number>();
  const [elapsed, setElapsed] = useState(0);
  const [tick, setTick] = useState(0);
  const [seconds, setSeconds] = useState(60);
  const [deadline, setDeadline] = useState<number>();
  useEffect(() => {
    if (start === undefined && deadline === undefined) return;
    const timer = window.setInterval(() => setTick(Date.now()), 150);
    return () => window.clearInterval(timer);
  }, [start, deadline]);
  const remaining = deadline === undefined ? seconds : Math.max(0, Math.ceil((deadline - tick) / 1000));
  return <div className="app-padding clock-app">
    <h2>Local time</h2><output>{now?.toLocaleTimeString()}</output>
    <label>World clock <select value={zone} onChange={(event) => setZone(event.target.value)}>
      {['UTC', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney'].map((value) => <option key={value}>{value}</option>)}
    </select></label>
    <output>{now?.toLocaleTimeString(undefined, { timeZone: zone })}</output>
    <h2>Stopwatch</h2><output>{((elapsed + (start === undefined ? 0 : tick - start)) / 1000).toFixed(1)} s</output>
    <div className="app-toolbar">
      <button type="button" onClick={() => {
        if (start === undefined) { const time = Date.now(); setTick(time); setStart(time); }
        else { setElapsed(elapsed + Date.now() - start); setStart(undefined); }
      }}>{start === undefined ? 'Start stopwatch' : 'Pause stopwatch'}</button>
      <button type="button" onClick={() => { setElapsed(0); setStart(undefined); }}>Reset</button>
    </div>
    <h2>Timer</h2>
    <label>Seconds <input type="number" min="1" max="86400" disabled={deadline !== undefined && remaining > 0} value={seconds}
      onChange={(event) => setSeconds(Number(event.target.value))} /></label>
    <output aria-live="polite">{remaining}s</output>
    <div className="app-toolbar">
      <button type="button" disabled={seconds < 1 || seconds > 86400} onClick={() => {
        const time = Date.now(); setTick(time); setDeadline(time + seconds * 1000);
      }}>Start timer</button>
      <button type="button" disabled={deadline === undefined} onClick={() => setDeadline(undefined)}>Clear</button>
    </div>
    {deadline !== undefined && remaining === 0 && <p role="status">Timer complete.</p>}
  </div>;
}
