import { useState } from 'react';
import { useAppStorage } from './app-storage';

interface Task { id: string; title: string; due: string; done: boolean }

export default function Todo() {
  const [tasks, setTasks, unavailable] = useAppStorage<Task[]>('strata-todo', []);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const completed = tasks.filter((task) => task.done).length;
  return <div className="app-padding">
    <form className="app-toolbar" onSubmit={(event) => {
      event.preventDefault();
      if (!title.trim()) return;
      setTasks([...tasks, { id: crypto.randomUUID(), title: title.trim(), due, done: false }]); setTitle(''); setDue('');
    }}>
      <input aria-label="Task name" placeholder="New task" value={title} required onChange={(event) => setTitle(event.target.value)} />
      <input type="date" aria-label="Due date" value={due} onChange={(event) => setDue(event.target.value)} />
      <button type="submit">Add task</button>
    </form>
    <p className="app-hint">{completed} of {tasks.length} completed</p>
    {tasks.length > 0 && <progress aria-label="Task progress" value={completed} max={tasks.length} />}
    <ul className="utility-list">{tasks.map((task) => <li key={task.id}>
      <label><input type="checkbox" checked={task.done}
        onChange={() => setTasks(tasks.map((entry) => entry.id === task.id ? { ...entry, done: !entry.done } : entry))} /> {task.title}</label>
      {task.due && <time dateTime={task.due}>{task.due}</time>}
      <button type="button" aria-label={'Delete ' + task.title} onClick={() => setTasks(tasks.filter(({ id }) => id !== task.id))}>Delete</button>
    </li>)}</ul>
    {unavailable && <p role="alert">Changes are available for this session only.</p>}
  </div>;
}
