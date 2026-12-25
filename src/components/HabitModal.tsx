import { FormEvent, useState } from 'react';
import { Bell, Plus, Trash2, X } from 'lucide-react';
import { Category, Habit, HabitColor, HabitReminder, HabitUnitKind } from '../types';
import { ALL_CATEGORIES } from '../utils/analytics';
import { getDayInitial } from '../utils/dates';
import { UNIT_PRESETS } from '../utils/habits';
import { createId } from '../utils/storage';

const HABIT_COLORS: { value: HabitColor; label: string }[] = [
  { value: '#FF6B1A', label: 'Ember' },
  { value: '#FF9F0A', label: 'Amber' },
  { value: '#0A84FF', label: 'Blue' },
  { value: '#30D158', label: 'Green' },
  { value: '#64D2FF', label: 'Teal' },
  { value: '#8B5CF6', label: 'Violet' },
  { value: '#F43F5E', label: 'Coral' },
];

const ORDERED_DAYS = [1, 2, 3, 4, 5, 6, 0];

interface HabitModalProps {
  habit: Habit | null;
  todayKey: string;
  onSave: (habit: Habit) => void;
  onClose: () => void;
}

export function HabitModal({ habit, todayKey, onSave, onClose }: HabitModalProps) {
  const [name, setName] = useState(habit?.name ?? '');
  const [category, setCategory] = useState<Category>(habit?.category ?? 'Study');
  const [unitKind, setUnitKind] = useState<HabitUnitKind>(habit?.unitKind ?? 'time');
  const [unitLabel, setUnitLabel] = useState(habit?.unitLabel ?? 'min');
  const [dailyTarget, setDailyTarget] = useState(String(habit?.dailyTarget ?? 30));
  const [stepAmount, setStepAmount] = useState(String(habit?.stepAmount ?? 15));
  const [color, setColor] = useState<HabitColor>(habit?.color ?? '#FF6B1A');
  const [reminders, setReminders] = useState<HabitReminder[]>(
    habit?.reminders ?? [
      { id: createId('rem'), time: '09:00', days: [0, 1, 2, 3, 4, 5, 6], enabled: true, label: '' },
    ]
  );
  const [error, setError] = useState('');

  function applyPreset(presetIdx: number) {
    const preset = UNIT_PRESETS[presetIdx];
    setUnitKind(preset.kind);
    setUnitLabel(preset.unitLabel);
    setDailyTarget(String(preset.defaultTarget));
    setStepAmount(String(preset.defaultStep));
  }

  function addReminder() {
    setReminders((prev) => [
      ...prev,
      {
        id: createId('rem'),
        time: prev.length === 0 ? '09:00' : prev.length === 1 ? '15:00' : '20:00',
        days: [0, 1, 2, 3, 4, 5, 6],
        enabled: true,
        label: '',
      },
    ]);
  }

  function updateReminder(id: string, patch: Partial<HabitReminder>) {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function toggleReminderDay(id: string, day: number) {
    setReminders((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const exists = r.days.includes(day);
        const days = exists ? r.days.filter((d) => d !== day) : [...r.days, day];
        return { ...r, days };
      })
    );
  }

  function removeReminder(id: string) {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanUnit = unitLabel.trim();
    const targetNum = Number(dailyTarget);
    const stepNum = Number(stepAmount);

    if (!cleanName) {
      setError('Give your habit a name.');
      return;
    }
    if (!cleanUnit) {
      setError('Specify a unit (e.g., min, pages, ml, glasses).');
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      setError('Daily target must be greater than 0.');
      return;
    }
    if (!Number.isFinite(stepNum) || stepNum <= 0) {
      setError('Quick log step must be greater than 0.');
      return;
    }

    setError('');
    onSave({
      id: habit?.id ?? createId('hab'),
      name: cleanName.slice(0, 60),
      category,
      unitKind,
      unitLabel: cleanUnit.slice(0, 20),
      dailyTarget: Number(targetNum.toFixed(2)),
      stepAmount: Number(stepNum.toFixed(2)),
      color,
      reminders: reminders.map((r) => ({ ...r, label: r.label?.trim().slice(0, 40) })),
      createdAt: habit?.createdAt ?? todayKey,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div className="animate-sheet-up flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-[var(--border-strong)] bg-[var(--surface-1)] sm:rounded-[28px]">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <h2 id="habit-modal-title" className="text-lg font-semibold text-[var(--text-primary)]">
            {habit ? 'Edit Habit' : 'New Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close habit modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <p role="alert" className="rounded-xl bg-[var(--status-danger)]/15 px-3.5 py-2.5 text-xs text-[var(--status-danger)]">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="habit-name" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Habit Name
              </label>
              <input
                id="habit-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Study English, Read Book, Drink Water"
                className="dm-input h-11 w-full rounded-2xl px-4 text-sm"
              />
            </div>
            <div>
              <label htmlFor="habit-category" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <select
                id="habit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="dm-input h-11 w-full rounded-2xl px-3 text-sm"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Tracking Unit Preset</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {UNIT_PRESETS.map((preset, idx) => {
                const selected = unitLabel === preset.unitLabel && unitKind === preset.kind;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(idx)}
                    className={`rounded-xl px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'dm-subtle-btn'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="habit-unit-label" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Unit
              </label>
              <input
                id="habit-unit-label"
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="min, pages, ml"
                className="dm-input h-11 w-full rounded-2xl px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="habit-target" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Daily Goal
              </label>
              <input
                id="habit-target"
                type="number"
                step="any"
                min="0.1"
                value={dailyTarget}
                onChange={(e) => setDailyTarget(e.target.value)}
                className="dm-input h-11 w-full rounded-2xl px-3 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="habit-step" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Quick Step (+)
              </label>
              <input
                id="habit-step"
                type="number"
                step="any"
                min="0.1"
                value={stepAmount}
                onChange={(e) => setStepAmount(e.target.value)}
                className="dm-input h-11 w-full rounded-2xl px-3 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Habit Accent Color</p>
            <div className="flex flex-wrap items-center gap-3">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  aria-label={`Select ${c.label} accent color`}
                  aria-pressed={color === c.value}
                  className={`h-8 w-8 rounded-full transition-transform ${
                    color === c.value
                      ? 'scale-110 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--surface-1)]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span className="text-sm font-medium text-[var(--text-primary)]">Reminders</span>
              </div>
              <button
                type="button"
                onClick={addReminder}
                className="dm-subtle-btn flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Time
              </button>
            </div>

            {reminders.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)]">
                No reminders configured. Add one or multiple times per day.
              </p>
            ) : (
              <div className="space-y-3">
                {reminders.map((rem) => (
                  <div key={rem.id} className="space-y-2.5 rounded-2xl bg-[var(--surface-2)] p-3.5">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="time"
                        aria-label="Reminder time"
                        value={rem.time}
                        onChange={(e) => updateReminder(rem.id, { time: e.target.value })}
                        className="dm-input h-9 rounded-lg px-2.5 font-mono text-xs"
                      />
                      <input
                        type="text"
                        aria-label="Reminder label"
                        value={rem.label ?? ''}
                        onChange={(e) => updateReminder(rem.id, { label: e.target.value })}
                        placeholder="Label (optional)"
                        className="dm-input h-9 min-w-0 flex-1 rounded-lg px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => updateReminder(rem.id, { enabled: !rem.enabled })}
                        aria-label={`${rem.enabled ? 'Disable' : 'Enable'} reminder at ${rem.time}`}
                        aria-pressed={rem.enabled}
                        className="h-8 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap"
                        style={
                          rem.enabled
                            ? { backgroundColor: 'rgba(48,209,88,0.18)', color: 'var(--status-success)' }
                            : { backgroundColor: 'var(--surface-3)', color: 'var(--text-tertiary)' }
                        }
                      >
                        {rem.enabled ? 'On' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeReminder(rem.id)}
                        aria-label={`Remove reminder at ${rem.time}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--status-danger)]/15 hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {ORDERED_DAYS.map((day) => {
                        const active = rem.days.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleReminderDay(rem.id, day)}
                            aria-label={`Toggle day ${getDayInitial(day)}`}
                            aria-pressed={active}
                            className={`h-7 w-7 rounded-lg text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                                : 'bg-[var(--surface-1)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {getDayInitial(day)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
            <button type="button" onClick={onClose} className="dm-subtle-btn h-10 rounded-2xl px-5 text-sm font-medium">
              Cancel
            </button>
            <button type="submit" className="dm-accent-btn h-10 rounded-2xl px-6 text-sm font-semibold">
              {habit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
