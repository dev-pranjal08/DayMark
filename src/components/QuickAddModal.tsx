import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { Category, PlannerBlock, Priority, TaskItem, WorkRecord } from '../types';
import { ALL_CATEGORIES } from '../utils/analytics';
import { parseTimeToMinutes } from '../utils/dates';

export type QuickAddTab = 'work' | 'task' | 'block';

interface QuickAddModalProps {
  initialTab: QuickAddTab;
  selectedDate: string;
  onAddWork: (record: Omit<WorkRecord, 'id' | 'createdAt'>) => void;
  onAddTask: (task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => void;
  onAddBlock: (block: Omit<PlannerBlock, 'id'>) => void;
  onClose: () => void;
}

export function QuickAddModal({
  initialTab,
  selectedDate,
  onAddWork,
  onAddTask,
  onAddBlock,
  onClose,
}: QuickAddModalProps) {
  const [tab, setTab] = useState<QuickAddTab>(initialTab);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Work');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [priority, setPriority] = useState<Priority>('medium');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('15:00');
  const [focusRating, setFocusRating] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) {
      setError('Enter a title before saving.');
      return;
    }

    if (tab === 'work') {
      const mins = Number(durationMinutes);
      if (!Number.isFinite(mins) || mins <= 0) {
        setError('Duration must be greater than 0 minutes.');
        return;
      }
      onAddWork({
        date: selectedDate,
        title: clean.slice(0, 140),
        category,
        durationMinutes: Math.min(720, Math.round(mins)),
        startTime,
        focusRating,
        notes: notes.trim().slice(0, 300),
      });
    } else if (tab === 'task') {
      const est = Number(durationMinutes);
      onAddTask({
        title: clean.slice(0, 140),
        category,
        priority,
        dueDate: selectedDate,
        estimatedMinutes: Number.isFinite(est) && est > 0 ? Math.min(480, Math.round(est)) : undefined,
        notes: notes.trim().slice(0, 300) || undefined,
      });
    } else {
      if (parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime)) {
        setError('End time must be after start time.');
        return;
      }
      onAddBlock({
        date: selectedDate,
        title: clean.slice(0, 120),
        category,
        startTime,
        endTime,
        completed: false,
      });
    }

    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
    >
      <div className="animate-sheet-up w-full max-w-md overflow-hidden rounded-t-[28px] border border-[var(--border-strong)] bg-[var(--surface-1)] sm:rounded-[28px]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <h2 id="quick-add-title" className="text-lg font-semibold text-[var(--text-primary)]">
            Create Entry
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick add"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-3 rounded-2xl bg-[var(--surface-2)] p-1">
            {([
              { id: 'work', label: 'Work Log' },
              { id: 'task', label: 'To-Do' },
              { id: 'block', label: 'Plan Block' },
            ] as const).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setError('');
                  }}
                  className={`rounded-xl py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    active ? 'text-[var(--accent-ink)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: 'var(--accent)' }
                      : undefined
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {error && <p className="text-xs text-[var(--status-danger)]">{error}</p>}

          <div>
            <label htmlFor="quick-title" className="mb-1.5 block text-xs text-[var(--text-secondary)]">
              {tab === 'work' ? 'What did you complete?' : tab === 'task' ? 'Task' : 'Planned activity'}
            </label>
            <input
              id="quick-title"
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                tab === 'work'
                  ? 'e.g., Reviewed lecture notes'
                  : tab === 'task'
                    ? 'e.g., Send project update'
                    : 'e.g., Reading session'
              }
              className="dm-input h-11 w-full rounded-2xl px-4 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="quick-cat" className="mb-1.5 block text-xs text-[var(--text-secondary)]">Category</label>
              <select
                id="quick-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="dm-input h-10 w-full rounded-xl px-3 text-sm"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {tab === 'task' ? (
              <div>
                <label htmlFor="quick-priority" className="mb-1.5 block text-xs text-[var(--text-secondary)]">Priority</label>
                <select
                  id="quick-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="dm-input h-10 w-full rounded-xl px-3 text-sm"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="quick-dur" className="mb-1.5 block text-xs text-[var(--text-secondary)]">Minutes</label>
                <input
                  id="quick-dur"
                  type="number"
                  min={5}
                  max={720}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="dm-input h-10 w-full rounded-xl px-3 font-mono text-sm tabular-nums"
                />
              </div>
            )}
          </div>

          {tab === 'block' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="quick-start" className="mb-1.5 block text-xs text-[var(--text-secondary)]">Start time</label>
                <input
                  id="quick-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="dm-input h-10 w-full rounded-xl px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="quick-end" className="mb-1.5 block text-xs text-[var(--text-secondary)]">End time</label>
                <input
                  id="quick-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="dm-input h-10 w-full rounded-xl px-3 font-mono text-sm"
                />
              </div>
            </div>
          )}

          {tab === 'work' && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Focus quality</span>
              <div className="flex gap-1.5">
                {([1, 2, 3, 4, 5] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFocusRating(r)}
                    className={`h-8 w-8 rounded-xl font-mono text-xs font-semibold tabular-nums ${
                      focusRating === r ? 'bg-[var(--status-success)] text-[#0A0A0A]' : 'dm-subtle-btn'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab !== 'block' && (
            <input
              type="text"
              aria-label="Optional notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              className="dm-input h-10 w-full rounded-2xl px-4 text-sm"
            />
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="dm-subtle-btn h-10 rounded-2xl px-4 text-sm font-medium">
              Cancel
            </button>
            <button type="submit" className="dm-accent-btn h-10 rounded-2xl px-6 text-sm font-semibold">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
