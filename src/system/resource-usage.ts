import { useEffect, useState } from 'react';
import { useWindows, type AppWindow } from './windows';

export function simulatedUsage(entry: AppWindow, now: number) {
  const factor = (Math.sin(now / 3900 + entry.id * 3) + 1) / 2;
  return { cpu: entry.minimized ? 0 : Math.round(2 + factor * 13), ram: 24 + (entry.id % 7) * 9 };
}

export function useResourceHistory() {
  const [history, setHistory] = useState<{ cpu: number; ram: number; apps: number }[]>([]);
  useEffect(() => {
    function sample() {
      const windows = useWindows.getState().windows;
      const now = Date.now();
      const usage = windows.map((entry) => simulatedUsage(entry, now));
      setHistory((prior) => [...prior.slice(-29), {
        cpu: Math.min(100, usage.reduce((sum, value) => sum + value.cpu, 0)),
        ram: usage.reduce((sum, value) => sum + value.ram, 0),
        apps: windows.length,
      }]);
    }
    sample();
    const interval = window.setInterval(sample, 1000);
    return () => window.clearInterval(interval);
  }, []);
  return history;
}

export function useOriginStorage() {
  const [storage, setStorage] = useState<StorageEstimate>();
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let active = true;
    function refresh() {
      if (!navigator.storage?.estimate) { setUnavailable(true); return; }
      void navigator.storage.estimate().then((estimate) => {
        if (!active) return;
        setStorage(estimate);
        setUnavailable(false);
      }).catch(() => { if (active) setUnavailable(true); });
    }
    refresh();
    const interval = window.setInterval(refresh, 5000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);
  return unavailable ? 'Browser estimate unavailable' : storage?.usage === undefined || storage.quota === undefined
    ? 'Reading browser estimate…'
    : (storage.usage / 1024 / 1024).toFixed(2) + ' MB used / ' + (storage.quota / 1024 / 1024).toFixed(0) + ' MB quota';
}
