/**
 * Adapted from ThanasOS src/components/widgets/BengaluruWeatherWidget.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { MapPin, LocateFixed } from 'lucide-react';
import { useLocationWeather, startLocationTracking, stopLocationTracking } from '../../system/location-weather';
import { IoCloudySharp, IoPartlySunny, IoSunny, IoRainy, IoThunderstorm } from 'react-icons/io5';
import {
  BsFillMoonStarsFill,
  BsFillSunsetFill,
  BsFillSunriseFill,
  BsFillCloudMoonFill,
  BsCloudDrizzleFill,
  BsCloudLightningFill,
  BsCloudLightningRainFill,
} from 'react-icons/bs';
import { FaCloudSunRain, FaCloudMoonRain } from 'react-icons/fa6';

interface CurrentWeather {
  temp: number;
  weather_code: number;
  is_day: number;
  high: number;
  low: number;
}

const conditionLabel = (code: number, isDay: number) => {
  if (code === 0) return isDay ? 'Sunny' : 'Clear';
  if (code <= 2) return 'Partly Cloudy';
  if (code === 3) return 'Cloudy';
  if (code <= 49) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow Showers';
  return 'Thunderstorm';
};

const WeatherGlyph = ({
  code,
  isDay,
  size = 22,
  sunset,
  sunrise,
}: {
  code: number;
  isDay: number;
  size?: number;
  sunset?: boolean;
  sunrise?: boolean;
}) => {
  const props = { size, style: { color: '#ffffff' } };
  if (sunrise) return <BsFillSunriseFill {...props} />;
  if (sunset) return <BsFillSunsetFill {...props} />;
  if (code === 0) return isDay ? <IoSunny {...props} /> : <BsFillMoonStarsFill {...props} />;
  if (code <= 2) return isDay ? <IoPartlySunny {...props} /> : <BsFillCloudMoonFill {...props} />;
  if (code === 3 || code <= 49) return <IoCloudySharp {...props} />;
  if (code <= 57) return <BsCloudDrizzleFill {...props} />;
  if (code <= 67 || (code >= 80 && code <= 82)) return isDay ? <FaCloudSunRain {...props} /> : <FaCloudMoonRain {...props} />;
  if (code === 95) return <IoThunderstorm {...props} />;
  if (code === 96 || code === 99) return <BsCloudLightningRainFill {...props} />;
  if (code <= 99) return <BsCloudLightningFill {...props} />;
  return <IoRainy {...props} />;
};

export const WeatherWidget = ({ className = '' }: { className?: string }) => {
  const weather = useLocationWeather();
  const current: CurrentWeather | null = weather.temperature === null || weather.code === null ? null : {
    temp: weather.temperature,
    weather_code: weather.code,
    is_day: weather.isDay,
    high: weather.high ?? weather.temperature,
    low: weather.low ?? weather.temperature,
  };
  const hours = weather.hours.map((hour) => {
    const date = new Date(hour.time);
    const hourValue = date.getHours();
    return {
      hour: `${(hourValue % 12) || 12}${hourValue >= 12 ? 'PM' : 'AM'}`,
      temp: hour.temperature,
      code: hour.code,
      is_day: hour.isDay,
    };
  });

  return (
    <div
      className={`rounded-3xl overflow-hidden liquid-glass-card text-white pointer-events-auto ${className}`}
      style={{ width: 356, maxWidth: '100%' }}
    >
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[14px] flex items-center gap-1.5" style={{ fontWeight: 500, letterSpacing: '0.01em' }}>
              <MapPin size={14} aria-hidden="true" />
              {weather.locationName || 'Weather near you'}
            </div>
            <div
              className="leading-none mt-1"
              style={{ fontSize: 38, fontWeight: 400, letterSpacing: '-0.02em' }}
            >
              {current ? `${current.temp}°` : '—'}
            </div>
          </div>

          <div className="text-right flex flex-col items-end gap-0.5">
            {current && <WeatherGlyph code={current.weather_code} isDay={current.is_day} size={22} />}
            {current ? (
              <>
                <div className="text-[13px]" style={{ fontWeight: 400, letterSpacing: '0.01em' }}>
                  {conditionLabel(current.weather_code, current.is_day)}
                </div>
                <div className="text-[12px] text-white/75" style={{ fontWeight: 300 }}>
                  H:{current.high}° L:{current.low}°
                </div>
              </>
            ) : weather.status === 'requesting' || weather.status === 'loading' ? (
              <div className="text-[11px] text-white/70">Finding your location…</div>
            ) : null}
          </div>
        </div>

        {weather.status !== 'ready' && !current && (
          <div className="mt-3 rounded-2xl border border-white/15 bg-white/10 p-3">
            <p className="text-[12px] text-white/80 mb-2">
              {weather.error || 'Your coordinates are used for place-name and weather lookups. Tracking can be stopped at any time.'}
            </p>
            <button
              type="button"
              onClick={startLocationTracking}
              disabled={weather.status === 'requesting' || weather.status === 'loading'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3 py-2 text-[12px] hover:bg-white/30 disabled:opacity-60"
            >
              <LocateFixed size={14} aria-hidden="true" />
              {weather.status === 'requesting' || weather.status === 'loading' ? 'Finding location…' : 'Use my location'}
            </button>
          </div>
        )}

        {current && (
          <div className="mt-2 flex items-center justify-between text-[10px] text-white/65">
            <span>{weather.tracking ? 'Location tracking on' : 'Location tracking paused'}</span>
            {weather.tracking ? (
              <button type="button" onClick={stopLocationTracking} className="underline underline-offset-2 hover:text-white">
                Stop tracking
              </button>
            ) : (
              <button type="button" onClick={startLocationTracking} className="underline underline-offset-2 hover:text-white">
                Resume
              </button>
            )}
          </div>
        )}

        {hours.length > 0 && (
          <div className="grid grid-cols-6 gap-1 mt-2">
            {hours.map((h, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <div className="text-[11px] text-white/80" style={{ fontWeight: 400 }}>
                  {h.hour}
                </div>
                <WeatherGlyph code={h.code} isDay={h.is_day} size={20} />
                <div className="text-[13px]" style={{ fontWeight: 500 }}>
                  {h.temp}°
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
