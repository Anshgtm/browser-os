import { Weather } from '../desktop/desktop-widgets';

export default function WeatherApp() {
  return <div className="app-padding weather-app">
    <p className="app-hint">Allow location access when prompted to see the current temperature for your area.</p>
    <Weather />
  </div>;
}
