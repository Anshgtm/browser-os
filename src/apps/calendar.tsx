'use client';

import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, List, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { AppProps } from '../system/applications';
import { useLocalTime } from '../desktop/local-time';
import { useAppStorage } from './app-storage';

interface EventEntry {
  id: string;
  title: string;
  date: string;
}

type View = 'month' | 'list';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MINI_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function dateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export default function CalendarApp(_props?: AppProps) {
  const [events, setEvents, unavailable] = useAppStorage<EventEntry[]>('strata-calendar', []);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState('');
  const [view, setView] = useState<View>('month');
  const [creating, setCreating] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDate, setDraftDate] = useState('');
  const [inlineTitle, setInlineTitle] = useState('');
  const [activeEvent, setActiveEvent] = useState<EventEntry | null>(null);
  const now = useLocalTime();

  const today = now ? dateKey(now) : '';
  const activeDate = selected || today;

  const month = useMemo(() => {
    const base = now ?? new Date();
    return new Date(base.getFullYear(), base.getMonth() + offset, 1);
  }, [now, offset]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventEntry[]>();
    for (const event of events) {
      const list = map.get(event.date);
      if (list) list.push(event);
      else map.set(event.date, [event]);
    }
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const year = month.getFullYear();
    const m = month.getMonth();
    const firstDay = new Date(year, m, 1).getDay();
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const prevMonthDays = new Date(year, m, 0).getDate();
    const out: { date: Date; key: string; inMonth: boolean }[] = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = new Date(year, m - 1, prevMonthDays - i);
      out.push({ date: d, key: dateKey(d), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, m, d);
      out.push({ date: dt, key: dateKey(dt), inMonth: true });
    }
    let nextDay = 1;
    while (out.length < 42) {
      const dt = new Date(year, m + 1, nextDay++);
      out.push({ date: dt, key: dateKey(dt), inMonth: false });
    }
    return out;
  }, [month]);

  const monthEvents = useMemo(() => {
    const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-`;
    return events
      .filter((event) => event.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  }, [events, month]);

  if (!now) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-white dark:bg-[#1c1c1e] text-[13px] text-neutral-500 dark:text-neutral-400" role="status">
        Reading local date…
      </div>
    );
  }

  const selectedDayEvents = eventsByDate.get(activeDate) ?? [];

  function openCreate(date?: string) {
    setDraftTitle('');
    setDraftDate(date || activeDate);
    setCreating(true);
  }

  function addEvent(title: string, date: string) {
    const trimmed = title.trim();
    if (!trimmed || !date) return;
    setEvents([...events, { id: crypto.randomUUID(), title: trimmed, date }]);
  }

  function deleteEvent(id: string) {
    setEvents(events.filter((entry) => entry.id !== id));
    if (activeEvent?.id === id) setActiveEvent(null);
  }

  function goToday() {
    setOffset(0);
    setSelected(today);
  }

  const selectedDateObj = parseDateKey(activeDate);

  return (
    <div
      className="relative h-full w-full flex overflow-hidden select-none bg-white dark:bg-[#1c1c1e] text-neutral-900 dark:text-neutral-100"
      style={{ fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
    >
      {/* Left sidebar — mini calendar + today / selected day summary */}
      <aside className="hidden sm:flex w-56 shrink-0 flex-col border-r border-black/10 dark:border-white/8 bg-[#f4f3ef]/90 dark:bg-[#1f1e21]/95 backdrop-blur-xl pt-11 px-3 pb-3 overflow-y-auto thin-scrollbar">
        {/* Today Hero */}
        <div className="mb-4 px-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#ff453a]">
            {now.toLocaleDateString(undefined, { weekday: 'long' })}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[34px] font-light leading-tight tracking-tight text-neutral-900 dark:text-white tabular-nums">
              {now.getDate()}
            </span>
            <span className="text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
              {now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </span>
          </div>
        </div>

        {/* Mini Calendar */}
        <div className="mb-4 rounded-xl border border-black/[0.06] dark:border-white/[0.06] bg-white/70 dark:bg-white/[0.04] p-2.5">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-[12px] font-semibold text-neutral-800 dark:text-white/90">
              {month.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setOffset(offset - 1)}
                aria-label="Previous month"
                className="flex h-5 w-5 items-center justify-center rounded text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/10"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOffset(offset + 1)}
                aria-label="Next month"
                className="flex h-5 w-5 items-center justify-center rounded text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/10"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-y-0.5 text-center">
            {MINI_WEEKDAYS.map((wd, i) => (
              <span key={i} className="text-[9.5px] font-medium text-neutral-400 dark:text-neutral-500 py-0.5">
                {wd}
              </span>
            ))}
            {cells.map((c) => {
              const isToday = c.key === today;
              const isSelected = c.key === activeDate;
              const hasEvent = eventsByDate.has(c.key);
              return (
                <button
                  key={`mini-${c.key}`}
                  type="button"
                  onClick={() => {
                    setSelected(c.key);
                    const diffMonths = (c.date.getFullYear() - now.getFullYear()) * 12 + (c.date.getMonth() - now.getMonth());
                    if (diffMonths !== offset) setOffset(diffMonths);
                  }}
                  className={`relative mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[10.5px] tabular-nums transition-colors ${
                    isToday
                      ? 'bg-[#ff453a] text-white font-semibold'
                      : isSelected
                        ? 'bg-black/15 dark:bg-white/20 text-neutral-900 dark:text-white font-semibold'
                        : c.inMonth
                          ? 'text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.06] dark:hover:bg-white/10'
                          : 'text-neutral-400/60 dark:text-neutral-600'
                  }`}
                >
                  {c.date.getDate()}
                  {hasEvent && !isToday && (
                    <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#ff453a]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="flex-1 flex flex-col min-h-0 px-0.5">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 truncate">
              {activeDate === today
                ? 'Today'
                : selectedDateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </h3>
            <span className="text-[10.5px] text-neutral-400 dark:text-neutral-500">
              {selectedDayEvents.length}
            </span>
          </div>

          <ul className="space-y-1 flex-1 overflow-y-auto thin-scrollbar pr-0.5">
            {selectedDayEvents.map((event) => (
              <li
                key={event.id}
                className="group flex items-center gap-1.5 rounded-lg border-l-2 border-[#ff453a] bg-[#ff453a]/10 dark:bg-[#ff453a]/15 px-2 py-1.5 text-[12px]"
              >
                <button
                  type="button"
                  onClick={() => setActiveEvent(event)}
                  className="flex-1 text-left truncate font-medium text-neutral-800 dark:text-neutral-100"
                >
                  {event.title}
                </button>
                <button
                  type="button"
                  aria-label={'Delete ' + event.title}
                  onClick={() => deleteEvent(event.id)}
                  className="opacity-60 hover:opacity-100 text-neutral-500 hover:text-[#ff453a] transition-opacity"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </li>
            ))}
            {selectedDayEvents.length === 0 && (
              <li className="text-[11.5px] text-neutral-400 dark:text-neutral-500 py-2">No events scheduled</li>
            )}
          </ul>

          {/* Quick inline add */}
          <form
            className="mt-2 flex items-center gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              addEvent(inlineTitle, activeDate);
              setInlineTitle('');
            }}
          >
            <input
              aria-label="Quick add event"
              placeholder="Add event…"
              value={inlineTitle}
              onChange={(event) => setInlineTitle(event.target.value)}
              className="flex-1 min-w-0 h-7 rounded-md border border-black/10 dark:border-white/10 bg-white/80 dark:bg-black/25 px-2 text-[11.5px] outline-none focus:border-[#ff453a]"
            />
            <button
              type="submit"
              aria-label="Add event"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#ff453a] text-white hover:brightness-110 transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </aside>

      {/* Main Month / List pane */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Header toolbar */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-black/10 dark:border-white/8 bg-[#f8f7f3]/85 dark:bg-[#242426]/85 backdrop-blur-xl pl-[76px] sm:pl-4 pr-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[17px] font-semibold tracking-tight text-neutral-900 dark:text-white truncate">
              {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Month/List switcher */}
            <div className="hidden md:flex items-center gap-0.5 rounded-lg bg-black/[0.06] dark:bg-white/[0.07] p-0.5">
              <button
                type="button"
                onClick={() => setView('month')}
                className={`flex h-6 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium transition-colors ${
                  view === 'month'
                    ? 'bg-white dark:bg-white/20 text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-white'
                }`}
              >
                <CalendarIcon className="h-3 w-3" /> Month
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={`flex h-6 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium transition-colors ${
                  view === 'list'
                    ? 'bg-white dark:bg-white/20 text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-white'
                }`}
              >
                <List className="h-3 w-3" /> List
              </button>
            </div>

            {/* Prev / Today / Next */}
            <div className="flex items-center rounded-lg border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.05] overflow-hidden">
              <button
                type="button"
                onClick={() => setOffset(offset - 1)}
                aria-label="Previous month"
                className="flex h-7 w-7 items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="h-7 px-2.5 border-x border-black/10 dark:border-white/10 text-[12px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/10 transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setOffset(offset + 1)}
                aria-label="Next month"
                className="flex h-7 w-7 items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/10 transition-colors"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => openCreate(activeDate)}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#ff453a] hover:bg-[#ff5a50] px-2.5 text-[12px] font-medium text-white shadow-xs transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">New Event</span>
            </button>
          </div>
        </header>

        {unavailable && (
          <div role="alert" className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-[11.5px] text-amber-800 dark:text-amber-200">
            Changes are available for this session only.
          </div>
        )}

        {/* Main view */}
        {view === 'month' ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="grid grid-cols-7 border-b border-black/10 dark:border-white/8 shrink-0">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="px-2.5 py-1.5 text-right text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                >
                  {wd}
                </div>
              ))}
            </div>
            <div className="flex-1 grid grid-cols-7 grid-rows-6 min-h-0">
              {cells.map((c) => {
                const isToday = c.key === today;
                const isSelected = c.key === activeDate;
                const dayEvents = eventsByDate.get(c.key) ?? [];
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-label={c.key + (dayEvents.length ? ` · ${dayEvents.length} events` : '')}
                    aria-current={isToday ? 'date' : undefined}
                    aria-pressed={isSelected}
                    onClick={() => setSelected(c.key)}
                    onDoubleClick={() => openCreate(c.key)}
                    className={`relative flex flex-col items-stretch text-left p-1.5 border-r border-b border-black/[0.07] dark:border-white/[0.06] overflow-hidden min-h-0 transition-colors ${
                      !c.inMonth
                        ? 'bg-neutral-100/70 dark:bg-[#171719]'
                        : isSelected
                          ? 'bg-[#ff453a]/[0.08] dark:bg-[#ff453a]/[0.12]'
                          : 'bg-white dark:bg-[#1c1c1e] hover:bg-black/[0.025] dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex justify-end mb-1">
                      <span
                        className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11.5px] tabular-nums leading-none ${
                          isToday
                            ? 'bg-[#ff453a] text-white font-bold'
                            : c.inMonth
                              ? 'text-neutral-800 dark:text-neutral-200 font-medium'
                              : 'text-neutral-400 dark:text-neutral-600'
                        }`}
                      >
                        {c.date.getDate()}
                      </span>
                    </div>
                    <div className="space-y-0.5 overflow-hidden">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <div
                          key={ev.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveEvent(ev);
                          }}
                          className="truncate rounded px-1.5 py-[1px] text-[10.5px] font-medium border-l-2 border-[#ff453a] bg-[#ff453a]/15 text-[#c8231a] dark:bg-[#ff453a]/25 dark:text-white hover:brightness-110 transition-all"
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="px-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 thin-scrollbar">
            {monthEvents.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <CalendarIcon className="h-8 w-8 text-neutral-300 dark:text-neutral-600" />
                <p className="text-[13px] text-neutral-500 dark:text-neutral-400">
                  No events in {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}.
                </p>
                <button
                  type="button"
                  onClick={() => openCreate(activeDate)}
                  className="mt-1 inline-flex items-center gap-1 rounded-lg bg-[#ff453a] px-3 py-1.5 text-[12px] font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Event
                </button>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {monthEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-center gap-3 rounded-xl border border-black/[0.07] dark:border-white/[0.08] bg-neutral-50/70 dark:bg-white/[0.04] px-3.5 py-2.5"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#ff453a]" />
                    <span className="w-24 shrink-0 text-[12px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {parseDateKey(ev.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', weekday: 'short' })}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveEvent(ev)}
                      className="flex-1 text-left text-[13px] font-medium text-neutral-900 dark:text-white truncate"
                    >
                      {ev.title}
                    </button>
                    <button
                      type="button"
                      aria-label={'Delete ' + ev.title}
                      onClick={() => deleteEvent(ev.id)}
                      className="rounded-md p-1 text-neutral-400 hover:bg-red-500/10 hover:text-[#ff453a] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Create Event Modal */}
      <AnimatePresence>
        {creating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setCreating(false)}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => {
                e.preventDefault();
                if (!draftTitle.trim()) return;
                addEvent(draftTitle, draftDate);
                setSelected(draftDate);
                setCreating(false);
              }}
              className="w-full max-w-sm rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#2a2a2e] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff453a]" />
                  <h3 className="text-[15px] font-semibold">New Event</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  aria-label="Close modal"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 hover:bg-black/[0.06] dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
                Title
              </label>
              <input
                autoFocus
                required
                aria-label="Event title"
                placeholder="Design review, dentist, flight…"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full h-9 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#1c1c1e] px-3 text-[13px] outline-none focus:border-[#ff453a]"
              />

              <label className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mt-3.5 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                aria-label="Event date"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                className="w-full h-9 rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#1c1c1e] px-3 text-[13px] outline-none focus:border-[#ff453a]"
              />

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="h-8 rounded-lg border border-black/10 dark:border-white/15 px-3 text-[12.5px] font-medium hover:bg-black/[0.04] dark:hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-8 rounded-lg bg-[#ff453a] hover:bg-[#ff5a50] px-4 text-[12.5px] font-medium text-white"
                >
                  Add Event
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Event Detail Modal */}
      <AnimatePresence>
        {activeEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setActiveEvent(null)}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#2a2a2e] p-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#ff453a]" />
                  <h3 className="text-[15px] font-semibold truncate">{activeEvent.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveEvent(null)}
                  aria-label="Close event details"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-neutral-500 hover:bg-black/[0.06] dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[13px] text-neutral-500 dark:text-neutral-400">
                {parseDateKey(activeEvent.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => deleteEvent(activeEvent.id)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-500/30 px-3 text-[12.5px] font-medium text-[#ff453a] hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
                <button
                  type="button"
                  onClick={() => setActiveEvent(null)}
                  className="h-8 rounded-lg bg-[#ff453a] px-4 text-[12.5px] font-medium text-white"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
