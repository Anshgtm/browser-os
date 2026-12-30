import { useState } from 'react';
import { useAppStorage } from './app-storage';

interface Contact { id: string; name: string; email: string; phone: string }

export default function Contacts() {
  const [contacts, setContacts, unavailable] = useAppStorage<Contact[]>('strata-contacts', []);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Contact>({ id: '', name: '', email: '', phone: '' });
  const matches = contacts.filter(({ name, email, phone }) => (name + ' ' + email + ' ' + phone).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="app-padding">
    <form className="utility-form" onSubmit={(event) => {
      event.preventDefault();
      if (!draft.name.trim()) return;
      setContacts(draft.id ? contacts.map((entry) => entry.id === draft.id ? draft : entry) : [...contacts, { ...draft, id: crypto.randomUUID() }]);
      setDraft({ id: '', name: '', email: '', phone: '' });
    }}>
      <input aria-label="Contact name" placeholder="Name" required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
      <input aria-label="Contact email" type="email" placeholder="Email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
      <input aria-label="Contact phone" type="tel" placeholder="Phone" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
      <button type="submit">{draft.id ? 'Save contact' : 'Add contact'}</button>
    </form>
    <div className="app-toolbar"><input aria-label="Search contacts" type="search" placeholder="Search contacts" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
    <ul className="utility-list">{matches.map((contact) => <li key={contact.id}>
      <span><strong>{contact.name}</strong><br />{[contact.email, contact.phone].filter(Boolean).join(' · ')}</span>
      <button type="button" onClick={() => setDraft(contact)}>Edit</button>
      <button type="button" aria-label={'Delete ' + contact.name} onClick={() => {
        setContacts(contacts.filter(({ id }) => id !== contact.id));
        if (draft.id === contact.id) setDraft({ id: '', name: '', email: '', phone: '' });
      }}>Delete</button>
    </li>)}</ul>
    {!matches.length && <p className="app-hint">{query ? 'No matching contacts.' : 'No contacts yet.'}</p>}
    {unavailable && <p role="alert">Changes are available for this session only.</p>}
  </div>;
}
