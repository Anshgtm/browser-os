import { useMemo, useState, type ReactNode } from 'react';
import {
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAppStorage } from './app-storage';
import { useSystemPreferences } from '../system/preferences';

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
}

const AVATAR_GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-rose-500 to-orange-500',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-purple-600',
  'from-amber-500 to-red-500',
  'from-cyan-500 to-blue-600',
];

function avatarGradient(name: string) {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length];
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default function Contacts() {
  const [contacts, setContacts, unavailable] = useAppStorage<Contact[]>('strata-contacts', []);
  const theme = useSystemPreferences((state) => state.theme);
  const dark = theme === 'dark';

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Contact>({ id: '', name: '', email: '', phone: '' });

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts
      .filter(({ name, email, phone }) =>
        (name + ' ' + email + ' ' + phone).toLowerCase().includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, Contact[]>();
    for (const c of matches) {
      const ch = c.name.trim()[0]?.toUpperCase() ?? '#';
      const key = /[A-Z]/.test(ch) ? ch : '#';
      const arr = map.get(key) ?? [];
      arr.push(c);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [matches]);

  const selected = useMemo(
    () => contacts.find((c) => c.id === selectedId) ?? matches[0] ?? null,
    [contacts, selectedId, matches],
  );

  const startAdd = () => {
    setDraft({ id: '', name: '', email: '', phone: '' });
    setEditing(true);
  };

  const startEdit = (contact: Contact) => {
    setDraft(contact);
    setEditing(true);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = draft.name.trim();
    if (!trimmed) return;
    if (draft.id) {
      setContacts(contacts.map((entry) => (entry.id === draft.id ? { ...draft, name: trimmed } : entry)));
      setSelectedId(draft.id);
    } else {
      const id = crypto.randomUUID();
      setContacts([...contacts, { ...draft, id, name: trimmed }]);
      setSelectedId(id);
    }
    setDraft({ id: '', name: '', email: '', phone: '' });
    setEditing(false);
  };

  const handleDelete = (contact: Contact) => {
    setContacts(contacts.filter(({ id }) => id !== contact.id));
    if (selectedId === contact.id) setSelectedId(null);
    if (draft.id === contact.id) {
      setDraft({ id: '', name: '', email: '', phone: '' });
      setEditing(false);
    }
  };

  return (
    <div
      className={`h-full w-full flex overflow-hidden ${
        dark
          ? 'dark bg-[#141418] text-white'
          : 'bg-[#f5f5f7] text-neutral-900'
      }`}
    >
      {/* Left Alphabetical Sidebar (pt-11 clearance for traffic lights) */}
      <aside className="w-[236px] shrink-0 flex flex-col border-r border-black/10 dark:border-white/10 bg-white/75 dark:bg-neutral-900/75 backdrop-blur-2xl pt-11">
        <div className="px-3 pb-2 flex items-center justify-between">
          <div>
            <h1 className="text-[15px] font-bold leading-none">Contacts</h1>
            <span className="text-[10.5px] text-neutral-500 dark:text-neutral-400">
              {contacts.length} total
            </span>
          </div>
          <button
            type="button"
            onClick={startAdd}
            title="New contact"
            aria-label="New contact"
            className="w-7 h-7 rounded-lg flex items-center justify-center bg-blue-500/12 text-blue-600 dark:text-blue-400 hover:bg-blue-500 hover:text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 pb-2.5">
          <div className="flex items-center gap-2 px-2.5 h-8 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] ring-1 ring-black/[0.06] dark:ring-white/[0.08] focus-within:ring-2 focus-within:ring-blue-500/50">
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              aria-label="Search contacts"
              type="search"
              placeholder="Search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent outline-none text-[12.5px] min-w-0"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto thin-scrollbar px-2 pb-4">
          {grouped.length === 0 ? (
            <p className="px-2 py-8 text-center text-[12px] text-neutral-500 dark:text-neutral-400">
              {query ? 'No matching contacts.' : 'No contacts yet.'}
            </p>
          ) : (
            grouped.map(([letter, list]) => (
              <div key={letter} className="mb-2">
                <div className="px-2.5 py-0.5 text-[10.5px] font-semibold text-neutral-400 dark:text-neutral-500">
                  {letter}
                </div>
                <div className="space-y-0.5">
                  {list.map((contact) => {
                    const active = !editing && selected?.id === contact.id;
                    return (
                      <button
                        key={contact.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(contact.id);
                          setEditing(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                          active
                            ? 'bg-blue-500 text-white shadow-xs'
                            : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-semibold text-white bg-gradient-to-br ${
                            active ? 'from-white/30 to-white/15' : avatarGradient(contact.name)
                          }`}
                        >
                          {getInitials(contact.name)}
                        </span>
                        <span className="text-[13px] font-medium truncate">
                          {contact.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Right Liquid-Glass Detail Card Pane */}
      <main className="flex-1 relative overflow-y-auto thin-scrollbar">
        {/* Ambient backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: dark
              ? 'radial-gradient(circle at 70% 18%, rgba(56,189,248,0.18), transparent 45%), radial-gradient(circle at 25% 85%, rgba(168,85,247,0.16), transparent 45%)'
              : 'radial-gradient(circle at 70% 18%, rgba(56,189,248,0.16), transparent 45%), radial-gradient(circle at 25% 85%, rgba(251,191,36,0.12), transparent 45%)',
          }}
        />

        <div className="relative z-10 max-w-md mx-auto px-6 py-10">
          {unavailable && (
            <p role="alert" className="mb-4 text-[12px] px-3 py-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
              Changes are available for this session only.
            </p>
          )}

          {editing ? (
            <form
              onSubmit={handleSave}
              className="rounded-3xl p-6 bg-white/75 dark:bg-white/[0.06] backdrop-blur-2xl ring-1 ring-black/[0.08] dark:ring-white/[0.12] shadow-xl space-y-4"
            >
              <div className="flex flex-col items-center pb-2">
                <div
                  className={`w-20 h-20 rounded-full flex items-center justify-center text-[26px] font-bold text-white bg-gradient-to-br shadow-lg ring-2 ring-white/30 ${avatarGradient(
                    draft.name || 'New',
                  )}`}
                >
                  {draft.name.trim() ? getInitials(draft.name) : <UserPlus className="w-8 h-8" />}
                </div>
                <h2 className="mt-3 text-[18px] font-semibold">
                  {draft.id ? 'Edit Contact' : 'New Contact'}
                </h2>
              </div>

              <div className="space-y-3">
                <FieldInput
                  label="Contact name"
                  placeholder="Name"
                  required
                  value={draft.name}
                  onChange={(name) => setDraft({ ...draft, name })}
                />
                <FieldInput
                  label="Contact email"
                  type="email"
                  placeholder="Email"
                  value={draft.email}
                  onChange={(email) => setDraft({ ...draft, email })}
                />
                <FieldInput
                  label="Contact phone"
                  type="tel"
                  placeholder="Phone"
                  value={draft.phone}
                  onChange={(phone) => setDraft({ ...draft, phone })}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setDraft({ id: '', name: '', email: '', phone: '' });
                  }}
                  className="flex-1 py-2 rounded-full text-[13px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-full text-[13px] font-semibold bg-blue-500 text-white hover:bg-blue-600 shadow-sm transition-colors"
                >
                  {draft.id ? 'Save contact' : 'Add contact'}
                </button>
              </div>
            </form>
          ) : selected ? (
            <div className="flex flex-col items-center">
              {/* Large Avatar */}
              <div
                className={`w-28 h-28 rounded-full flex items-center justify-center text-[38px] font-bold text-white bg-gradient-to-br shadow-2xl ring-2 ring-white/30 ${avatarGradient(
                  selected.name,
                )}`}
              >
                {getInitials(selected.name)}
              </div>

              <h2 className="mt-4 text-[30px] font-bold tracking-tight leading-tight text-center">
                {selected.name}
              </h2>

              {/* Frosted Pill Action Buttons */}
              <div className="flex flex-wrap justify-center gap-3 mt-5">
                <ActionCircle
                  label="message"
                  href={selected.phone ? `sms:${selected.phone}` : undefined}
                  icon={<MessageSquare className="w-5 h-5" />}
                />
                <ActionCircle
                  label="call"
                  href={selected.phone ? `tel:${selected.phone}` : undefined}
                  icon={<Phone className="w-5 h-5" />}
                />
                <ActionCircle
                  label="mail"
                  href={selected.email ? `mailto:${selected.email}` : undefined}
                  icon={<Mail className="w-5 h-5" />}
                />
                <ActionCircle
                  label="edit"
                  onClick={() => startEdit(selected)}
                  icon={<Pencil className="w-4 h-4" />}
                />
                <ActionCircle
                  label={`Delete ${selected.name}`}
                  displayLabel="delete"
                  danger
                  onClick={() => handleDelete(selected)}
                  icon={<Trash2 className="w-4 h-4" />}
                />
              </div>

              {/* Glass Info Rows */}
              <div className="w-full mt-7 rounded-2xl bg-white/75 dark:bg-white/[0.06] backdrop-blur-2xl ring-1 ring-black/[0.08] dark:ring-white/[0.1] divide-y divide-black/[0.06] dark:divide-white/[0.08] shadow-lg overflow-hidden">
                <InfoRow
                  label="mobile"
                  value={selected.phone || 'Not added'}
                  href={selected.phone ? `tel:${selected.phone}` : undefined}
                  icon={<Phone className="w-4 h-4 text-amber-500 dark:text-yellow-400" />}
                />
                <InfoRow
                  label="email"
                  value={selected.email || 'Not added'}
                  href={selected.email ? `mailto:${selected.email}` : undefined}
                  icon={<Mail className="w-4 h-4 text-amber-500 dark:text-yellow-400" />}
                />
              </div>
            </div>
          ) : (
            <div className="py-16 flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-black/[0.05] dark:bg-white/[0.07] flex items-center justify-center mb-4">
                <UserPlus className="w-9 h-9 text-neutral-400" />
              </div>
              <h2 className="text-[19px] font-semibold">Your Address Book Is Empty</h2>
              <p className="text-[13px] text-neutral-500 dark:text-neutral-400 mt-1 mb-5 max-w-xs">
                Save names, phone numbers, and emails locally inside Strata.
              </p>
              <button
                type="button"
                onClick={startAdd}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[13px] font-semibold bg-blue-500 text-white hover:bg-blue-600 shadow-md transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add contact
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function ActionCircle({
  icon,
  label,
  displayLabel,
  href,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  displayLabel?: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  const cls = `flex flex-col items-center gap-1.5 group`;
  const circleCls = `w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-xl ring-1 transition-all active:scale-95 ${
    danger
      ? 'bg-red-500/12 text-red-500 ring-red-500/20 hover:bg-red-500 hover:text-white'
      : 'bg-white/70 dark:bg-white/[0.09] text-neutral-800 dark:text-white ring-black/[0.08] dark:ring-white/[0.14] hover:bg-blue-500 hover:text-white hover:ring-blue-500'
  }`;

  const text = (
    <span className="text-[10.5px] font-medium capitalize text-neutral-500 dark:text-neutral-400">
      {displayLabel ?? label}
    </span>
  );

  if (href) {
    return (
      <a href={href} aria-label={label} className={cls}>
        <span className={circleCls}>{icon}</span>
        {text}
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={label}
      className={`${cls} disabled:opacity-35 disabled:pointer-events-none`}
    >
      <span className={circleCls}>{icon}</span>
      {text}
    </button>
  );
}

function InfoRow({
  label,
  value,
  href,
  icon,
}: {
  label: string;
  value: string;
  href?: string;
  icon: ReactNode;
}) {
  const inner = (
    <div className="flex items-center gap-3 px-4 py-3.5 hover:bg-black/[0.02] dark:hover:bg-white/[0.04] transition-colors">
      <div className="flex-1 min-w-0">
        <div className="text-[11.5px] font-medium text-amber-600 dark:text-yellow-400 leading-tight mb-0.5">
          {label}
        </div>
        <div className="text-[15.5px] leading-tight truncate">{value}</div>
      </div>
      {icon}
    </div>
  );
  if (href) {
    return <a href={href}>{inner}</a>;
  }
  return inner;
}

function FieldInput({
  label,
  placeholder,
  value,
  onChange,
  type = 'text',
  required,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (next: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <input
      type={type}
      aria-label={label}
      placeholder={placeholder}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3.5 py-2.5 rounded-xl text-[13.5px] bg-black/[0.04] dark:bg-white/[0.07] ring-1 ring-black/[0.08] dark:ring-white/[0.1] outline-none focus:ring-2 focus:ring-blue-500/60"
    />
  );
}
