import { Weather } from '../desktop/desktop-widgets';

export default function WeatherApp() {
  return <div className="app-padding weather-app">
    <p className="app-hint">Choose “Use my location” to show your nearby place and local forecast. Coordinates are sent to BigDataCloud and Open-Meteo for those lookups. You can stop tracking at any time.</p>
    <Weather />
  </div>;
}
