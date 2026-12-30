import { useState } from 'react';
import { useAppStorage } from './app-storage';

interface Draft { id: string; to: string; subject: string; body: string }

export default function Mail() {
  const [drafts, setDrafts, unavailable] = useAppStorage<Draft[]>('strata-mail-drafts', []);
  const [draft, setDraft] = useState<Draft>({ id: '', to: '', subject: '', body: '' });
  return <div className="app-padding">
    <p className="app-hint">Local draft mode. No mail account is connected.</p>
    <form className="utility-form" onSubmit={(event) => {
      event.preventDefault();
      if (draft.id) setDrafts(drafts.map((entry) => entry.id === draft.id ? draft : entry));
      else {
        const next = { ...draft, id: crypto.randomUUID() };
        setDrafts([next, ...drafts]); setDraft(next);
      }
    }}>
      <input type="email" aria-label="Recipient" placeholder="To" value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
      <input aria-label="Subject" placeholder="Subject" value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} />
      <textarea aria-label="Message" placeholder="Write a message…" value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
      <div className="app-toolbar">
        <button type="submit" disabled={!draft.to.trim() && !draft.subject.trim() && !draft.body.trim()}>Save draft</button>
        <button type="button" onClick={() => setDraft({ id: '', to: '', subject: '', body: '' })}>New draft</button>
      </div>
    </form>
    <ul className="utility-list" aria-label="Saved drafts">{drafts.map((entry) => <li key={entry.id}>
      <button type="button" onClick={() => setDraft(entry)}>{entry.subject || '(No subject)'}</button>
      <button type="button" aria-label={'Delete draft ' + (entry.subject || '(No subject)')} onClick={() => {
        setDrafts(drafts.filter(({ id }) => id !== entry.id));
        if (draft.id === entry.id) setDraft({ id: '', to: '', subject: '', body: '' });
      }}>Delete</button>
    </li>)}</ul>
    {unavailable && <p role="alert">Drafts could not be saved to this browser.</p>}
  </div>;
}
