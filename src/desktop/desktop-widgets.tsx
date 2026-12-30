'use client';

import { useEffect, useState } from 'react';
import { useDesktop } from '../system/desktop-state';
import { CalendarWidget } from './widgets/CalendarWidget';
import { StatsWidget } from './widgets/StatsWidget';
import { UtilityClockWidget } from './widgets/UtilityClockWidget';
import { WeatherWidget } from './widgets/WeatherWidget';

export { WeatherWidget as Weather } from './widgets/WeatherWidget';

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

export function DesktopWidgets() {
  const widgets = useDesktop((state) => state.widgets);
  if (!widgets.length) return null;

  const showWeather = widgets.includes('weather');
  const showCalendar = widgets.includes('calendar');
  const showSystem = widgets.includes('system');

  return (
    <aside className="thanas-widgets-stack" aria-label="Desktop widgets">
      {showWeather && <WeatherWidget />}
      {showCalendar && (
        <div className="flex flex-wrap gap-3 items-start">
          <UtilityClockWidget size={172} />
          <CalendarWidget />
        </div>
      )}
      {showSystem && <StatsWidget />}
    </aside>
  );
}
