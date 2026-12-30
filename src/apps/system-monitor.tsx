import { useOriginStorage, useResourceHistory } from '../system/resource-usage';
import { useWindows } from '../system/windows';
import { UsageChart } from './usage-chart';

export default function SystemMonitor() {
  const history = useResourceHistory();
  const storage = useOriginStorage();
  const open = useWindows((state) => state.windows.length);
  const current = history.at(-1);
  return <div className="app-padding">
    <p className="app-hint">CPU and RAM represent a simulation of Strata activity. Storage is the browser estimate for this site.</p>
    <dl className="metrics-list">
      <div><dt>Simulated CPU</dt><dd>{current?.cpu ?? 0}%</dd></div>
      <div><dt>Simulated RAM</dt><dd>{current?.ram ?? 0} MB</dd></div>
      <div><dt>App windows</dt><dd>{open}</dd></div>
      <div><dt>Browser storage</dt><dd>{storage}</dd></div>
    </dl>
    <h3 className="metric-title">CPU over 30 samples</h3>
    <UsageChart values={history.map(({ cpu }) => cpu)} label="Simulated CPU history" max={100} />
    <h3 className="metric-title">RAM over 30 samples</h3>
    <UsageChart values={history.map(({ ram }) => ram)} label="Simulated RAM history" max={128} />
    <h3 className="metric-title">App window history</h3>
    <UsageChart values={history.map(({ apps }) => apps)} label="App window count history" max={4} />
  </div>;
}
