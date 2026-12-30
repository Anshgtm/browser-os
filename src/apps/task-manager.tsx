import { useEffect, useState } from 'react';
import { applications } from '../system/applications';
import { useNotices } from '../system/preferences';
import { simulatedUsage, useResourceHistory } from '../system/resource-usage';
import { useWindows } from '../system/windows';
import { UsageChart } from './usage-chart';

export default function TaskManager() {
  const windows = useWindows((state) => state.windows);
  const close = useWindows((state) => state.close);
  const focus = useWindows((state) => state.focus);
  const history = useResourceHistory();
  const [selected, setSelected] = useState<number>();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const entry = windows.find(({ id }) => id === selected);

  return <div className="app-padding">
    <div className="app-toolbar">
      <h2>{windows.length} running {windows.length === 1 ? 'app window' : 'app windows'}</h2>
      <button type="button" disabled={!entry} onClick={() => entry && focus(entry.id)}>Switch to</button>
      <button type="button" disabled={!entry} onClick={() => {
        if (!entry) return;
        close(entry.id);
        useNotices.getState().publish(applications[entry.app].name + ' ended.');
      }}>End task</button>
    </div>
    <p className="app-hint">CPU and RAM are simulated. Minimized windows keep their app state.</p>
    <div className="app-table-scroll"><table className="app-table">
      <thead><tr><th>App</th><th>PID</th><th>Status</th><th>CPU</th><th>RAM</th><th>Uptime</th></tr></thead>
      <tbody>{windows.map((item) => {
        const usage = simulatedUsage(item, now);
        return <tr key={item.id} data-selected={selected === item.id}>
          <td><button type="button" aria-pressed={selected === item.id} aria-label={'Select ' + applications[item.app].name + ' process ' + item.id}
            onClick={() => setSelected(item.id)}>{applications[item.app].name}</button></td>
          <td>{item.id}</td><td>{item.minimized ? 'Minimized' : 'Open'}</td>
          <td>{usage.cpu}%</td><td>{usage.ram} MB</td><td>{Math.max(0, Math.floor((now - item.openedAt) / 1000))}s</td>
        </tr>;
      })}</tbody>
    </table></div>
    <h3 className="metric-title">Simulated total CPU</h3>
    <UsageChart label="Recent simulated CPU usage" values={history.map(({ cpu }) => cpu)} max={100} />
  </div>;
}
