import { useState } from 'react';
import { useAppStorage } from './app-storage';
import { useLocalTime } from '../desktop/local-time';

interface EventEntry { id: string; title: string; date: string }

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export default function CalendarApp() {
  const [events, setEvents, unavailable] = useAppStorage<EventEntry[]>('strata-calendar', []);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState('');
  const [title, setTitle] = useState('');
  const now = useLocalTime();
  if (!now) return <p className="app-padding" role="status">Reading local date…</p>;
  const today = dateKey(now);
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const date = selected || today;
  const activeEvents = events.filter((event) => event.date === date);
  return <div className="app-padding">
    <div className="app-toolbar">
      <h2>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
      <button type="button" onClick={() => setOffset(offset - 1)}>Previous month</button>
      <button type="button" onClick={() => { setOffset(0); setSelected(today); }}>Today</button>
      <button type="button" onClick={() => setOffset(offset + 1)}>Next month</button>
    </div>
    <div className="calendar-grid">
      {Array.from({ length: 7 }, (_, index) => <span key={'day-' + index}>
        {new Date(2024, 0, 7 + index).toLocaleDateString(undefined, { weekday: 'short' })}</span>)}
      {Array.from({ length: month.getDay() }, (_, index) => <span key={'empty-' + index} />)}
      {Array.from({ length }, (_, index) => {
        const day = dateKey(new Date(month.getFullYear(), month.getMonth(), index + 1));
        const count = events.filter((event) => event.date === day).length;
        return <button key={day} type="button" aria-label={day + (count ? ' · ' + count + ' events' : '')}
          aria-current={day === today ? 'date' : undefined} aria-pressed={date === day} onClick={() => setSelected(day)}>
          {index + 1}{count > 0 && <small>{count}</small>}
        </button>;
      })}
    </div>
    <h3 className="metric-title">Events on {date}</h3>
    <form className="app-toolbar" onSubmit={(event) => {
      event.preventDefault();
      if (!title.trim()) return;
      setEvents([...events, { id: crypto.randomUUID(), title: title.trim(), date }]); setTitle('');
    }}>
      <input aria-label="Event title" placeholder="New event" value={title} required onChange={(event) => setTitle(event.target.value)} />
      <button type="submit">Add event</button>
    </form>
    <ul className="utility-list">{activeEvents.map((event) => <li key={event.id}><span>{event.title}</span>
      <button type="button" aria-label={'Delete ' + event.title} onClick={() => setEvents(events.filter(({ id }) => id !== event.id))}>Delete</button></li>)}</ul>
    {unavailable && <p role="alert">Changes are available for this session only.</p>}
  </div>;
}
