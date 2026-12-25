import { FormEvent, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Category, WorkRecord } from '../types';
import { ALL_CATEGORIES, CATEGORY_COLORS } from '../utils/analytics';
import { formatDuration, formatShortDate, formatTime12h } from '../utils/dates';

interface WorkLogViewProps {
  records: WorkRecord[];
  selectedDate: string;
  onAddRecord: (record: Omit<WorkRecord, 'id' | 'createdAt'>) => void;
  onUpdateRecord: (recordId: string, patch: Partial<WorkRecord>) => void;
  onDeleteRecord: (recordId: string) => void;
}

const DURATION_PRESETS = [15, 30, 45, 60, 90];

export function WorkLogView({
  records,
  selectedDate,
  onAddRecord,
  onUpdateRecord,
  onDeleteRecord,
}: WorkLogViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Work');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [startTime, setStartTime] = useState('09:30');
  const [focusRating, setFocusRating] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [notes, setNotes] = useState('');
  const [filterCategory, setFilterCategory] = useState<Category | 'All'>('All');
  const [scope, setScope] = useState<'day' | 'all'>('day');
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const filtered = useMemo(() => {
    return records
      .filter((r) => (scope === 'day' ? r.date === selectedDate : true))
      .filter((r) => (filterCategory === 'All' ? true : r.category === filterCategory))
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      });
  }, [records, scope, selectedDate, filterCategory]);

  const totalMinutes = filtered.reduce((s, r) => s + r.durationMinutes, 0);
  const avgFocus = filtered.length > 0
    ? (filtered.reduce((s, r) => s + r.focusRating, 0) / filtered.length).toFixed(1)
    : '0.0';

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    const mins = Number(durationMinutes);
    if (!clean) {
      setError('Describe what you worked on.');
      return;
    }
    if (!Number.isFinite(mins) || mins <= 0) {
      setError('Duration must be at least 1 minute.');
      return;
    }
    setError('');
    onAddRecord({
      date: selectedDate,
      title: clean.slice(0, 140),
      category,
      durationMinutes: Math.min(720, Math.round(mins)),
      startTime: startTime || undefined,
      focusRating,
      notes: notes.trim().slice(0, 400),
    });
    setTitle('');
    setNotes('');
  }

  function commitEdit(id: string) {
    const clean = editTitle.trim();
    if (clean) onUpdateRecord(id, { title: clean.slice(0, 140) });
    setEditingId(null);
  }

  return (
    <div className="animate-view-in space-y-6">
      <form onSubmit={handleSubmit} className="dm-card-glow space-y-4 rounded-[28px] p-5 sm:p-6">
        <div className="relative">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Record What You Did</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Logging for <span className="font-mono text-[var(--text-primary)]">{formatShortDate(selectedDate)}</span>
          </p>
        </div>

        <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label htmlFor="work-title" className="mb-1 block text-xs text-[var(--text-tertiary)]">Activity</label>
            <input
              id="work-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Finished chapter 4 notes & practice problems"
              className="dm-input h-11 w-full rounded-2xl px-4 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="work-category" className="mb-1 block text-xs text-[var(--text-tertiary)]">Category</label>
            <select
              id="work-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="dm-input h-11 w-full rounded-2xl px-3 text-sm"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="work-duration" className="mb-1 block text-xs text-[var(--text-tertiary)]">Minutes</label>
            <input
              id="work-duration"
              type="number"
              min={1}
              max={720}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="dm-input h-11 w-full rounded-2xl px-3 font-mono text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="work-start" className="mb-1 block text-xs text-[var(--text-tertiary)]">Start time</label>
            <input
              id="work-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="dm-input h-11 w-full rounded-2xl px-3 font-mono text-sm"
            />
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {DURATION_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDurationMinutes(String(m))}
                className={`h-8 rounded-xl px-2.5 font-mono text-xs font-medium transition-colors tabular-nums ${
                  Number(durationMinutes) === m
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'dm-subtle-btn'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-tertiary)]">Focus quality</span>
            <div className="flex items-center gap-1">
              {([1, 2, 3, 4, 5] as const).map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setFocusRating(rating)}
                  aria-label={`Focus rating ${rating} out of 5`}
                  aria-pressed={focusRating === rating}
                  className={`h-8 w-8 rounded-xl font-mono text-xs font-semibold transition-colors tabular-nums ${
                    focusRating === rating
                      ? 'bg-[var(--status-success)] text-[#0A0A0A]'
                      : 'dm-subtle-btn'
                  }`}
                >
                  {rating}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="relative flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            aria-label="Work notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes, takeaways, or outcomes..."
            className="dm-input h-10 flex-1 rounded-2xl px-4 text-sm"
          />
          <button
            type="submit"
            className="dm-accent-btn flex h-10 shrink-0 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span>Save Record</span>
          </button>
        </div>

        {error && <p className="relative text-xs text-[var(--status-danger)]">{error}</p>}
      </form>

      <section className="dm-card rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              {scope === 'day' ? `Records · ${formatShortDate(selectedDate)}` : 'Full History'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {filtered.length} entries · {formatDuration(totalMinutes)} total · Avg focus {avgFocus}/5
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-2xl bg-[var(--surface-2)] p-1">
              {(['day', 'all'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScope(s)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    scope === s
                      ? 'bg-[var(--surface-1)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {s === 'day' ? 'This Day' : 'All Dates'}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter work log by category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as Category | 'All')}
              className="dm-input h-9 rounded-xl px-3 text-xs"
            >
              <option value="All">All Categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="border-t border-[var(--border-subtle)] py-12 text-center">
            <p className="text-sm text-[var(--text-secondary)]">No work records found for this filter.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((rec) => {
              const isEditing = editingId === rec.id;
              return (
                <div key={rec.id} className="flex items-start justify-between gap-4 py-4 first:pt-2 last:pb-1">
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(rec.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="dm-input h-9 flex-1 rounded-xl px-3 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => commitEdit(rec.id)}
                          aria-label="Save record edit"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)]"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel edit"
                          className="dm-subtle-btn flex h-9 w-9 items-center justify-center rounded-xl"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-[var(--text-primary)] sm:text-[15px]">{rec.title}</p>
                        <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                          <span style={{ color: CATEGORY_COLORS[rec.category] }}>{rec.category}</span>
                          {scope === 'all' && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">{formatShortDate(rec.date)}</span>
                            </>
                          )}
                          {rec.startTime && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">{formatTime12h(rec.startTime)}</span>
                            </>
                          )}
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">Focus {rec.focusRating}/5</span>
                        </p>
                        {rec.notes && (
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{rec.notes}</p>
                        )}
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[var(--text-primary)] tabular-nums">
                        {formatDuration(rec.durationMinutes)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(rec.id);
                          setEditTitle(rec.title);
                        }}
                        aria-label={`Edit record "${rec.title}"`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        aria-label={`Delete record "${rec.title}"`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--status-danger)]/15 hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
