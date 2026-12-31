'use client';

import { useSyncExternalStore } from 'react';

export interface HourForecast {
  time: string;
  temperature: number;
  code: number;
  isDay: number;
}

export interface LocationWeatherSnapshot {
  status: 'idle' | 'requesting' | 'loading' | 'ready' | 'error';
  tracking: boolean;
  locationName: string;
  latitude: number | null;
  longitude: number | null;
  temperature: number | null;
  code: number | null;
  isDay: number;
  high: number | null;
  low: number | null;
  hours: HourForecast[];
  updatedAt: number | null;
  error: string;
}

const initialSnapshot: LocationWeatherSnapshot = {
  status: 'idle', tracking: false, locationName: '', latitude: null, longitude: null,
  temperature: null, code: null, isDay: 1, high: null, low: null, hours: [],
  updatedAt: null, error: '',
};

let snapshot = initialSnapshot;
const listeners = new Set<() => void>();
let watchId: number | null = null;
let refreshTimer: ReturnType<typeof setInterval> | null = null;
let lastWeatherFetch = 0;
let requestVersion = 0;

function publish(update: Partial<LocationWeatherSnapshot>) {
  snapshot = { ...snapshot, ...update };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLocationWeather() {
  return useSyncExternalStore(subscribe, () => snapshot, () => initialSnapshot);
}

function placeName(data: Record<string, unknown>) {
  const city = [data.city, data.locality, data.principalSubdivision].find(
    (value): value is string => typeof value === 'string' && value.length > 0,
  );
  const region = typeof data.principalSubdivision === 'string' && data.principalSubdivision !== city
    ? data.principalSubdivision
    : '';
  const country = typeof data.countryName === 'string' ? data.countryName : '';
  return [city, region, country].filter(Boolean).filter((part, index, all) => all.indexOf(part) === index).slice(0, 2).join(', ');
}

async function resolvePlace(latitude: number, longitude: number, version: number) {
  try {
    const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));
    url.searchParams.set('localityLanguage', 'en');
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return;
    const data = await response.json() as Record<string, unknown>;
    if (version === requestVersion) {
      const name = placeName(data);
      if (name) publish({ locationName: name });
    }
  } catch {
    // Weather still works when reverse geocoding is unavailable.
  }
}

async function refreshWeather(latitude: number, longitude: number, version: number) {
  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', latitude.toFixed(3));
    url.searchParams.set('longitude', longitude.toFixed(3));
    url.searchParams.set('current', 'temperature_2m,is_day,weather_code');
    url.searchParams.set('hourly', 'temperature_2m,weather_code,is_day');
    url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min');
    url.searchParams.set('timezone', 'auto');
    url.searchParams.set('forecast_days', '1');
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Weather service unavailable');
    const data = await response.json();
    if (version !== requestVersion) return;
    const hourly = data.hourly;
    const now = new Date();
    let start = hourly.time.findIndex((time: string) => new Date(time) >= now);
    if (start < 0) start = 0;
    const hours: HourForecast[] = hourly.time.slice(start, start + 6).map((time: string, offset: number) => ({
      time,
      temperature: Math.round(hourly.temperature_2m[start + offset]),
      code: hourly.weather_code[start + offset],
      isDay: hourly.is_day[start + offset],
    }));
    lastWeatherFetch = Date.now();
    publish({
      status: 'ready', error: '',
      temperature: Math.round(data.current.temperature_2m),
      code: data.current.weather_code,
      isDay: data.current.is_day,
      high: Math.round(data.daily.temperature_2m_max[0]),
      low: Math.round(data.daily.temperature_2m_min[0]),
      hours,
      updatedAt: lastWeatherFetch,
    });
  } catch {
    if (version === requestVersion) publish({ status: snapshot.temperature === null ? 'error' : 'ready', error: 'Weather is temporarily unavailable.' });
  }
}

function handlePosition(position: GeolocationPosition) {
  const latitude = position.coords.latitude;
  const longitude = position.coords.longitude;
  const moved = snapshot.latitude === null || snapshot.longitude === null ||
    Math.abs(snapshot.latitude - latitude) + Math.abs(snapshot.longitude - longitude) > 0.01;
  publish({ status: snapshot.temperature === null ? 'loading' : 'ready', latitude, longitude, error: '' });
  if (moved || Date.now() - lastWeatherFetch > 15 * 60 * 1000) {
    const version = requestVersion;
    void refreshWeather(latitude, longitude, version);
    void resolvePlace(latitude, longitude, version);
  }
}

export function startLocationTracking() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    publish({ status: 'error', tracking: false, error: 'Location is not available in this browser.' });
    return;
  }
  if (watchId !== null) return;
  requestVersion += 1;
  lastWeatherFetch = 0;
  publish({ status: 'requesting', tracking: true, error: '', locationName: '' });
  watchId = navigator.geolocation.watchPosition(
    handlePosition,
    (error) => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      watchId = null;
      if (refreshTimer) clearInterval(refreshTimer);
      refreshTimer = null;
      const message = error.code === error.PERMISSION_DENIED
        ? 'Location access was denied. Allow it in your browser settings to continue.'
        : error.code === error.TIMEOUT
          ? 'Could not get a location fix. Try again.'
          : 'Location is unavailable right now. Try again.';
      publish({ status: 'error', tracking: false, error: message });
    },
    { enableHighAccuracy: false, maximumAge: 5 * 60 * 1000, timeout: 20 * 1000 },
  );
  refreshTimer = setInterval(() => {
    if (snapshot.latitude !== null && snapshot.longitude !== null) {
      void refreshWeather(snapshot.latitude, snapshot.longitude, requestVersion);
    }
  }, 15 * 60 * 1000);
}

export function stopLocationTracking() {
  requestVersion += 1;
  if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId);
  }
  if (refreshTimer) clearInterval(refreshTimer);
  watchId = null;
  refreshTimer = null;
  publish({ tracking: false, status: snapshot.temperature === null ? 'idle' : 'ready' });
}
