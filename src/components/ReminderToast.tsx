import { Bell, Check, Clock, X } from 'lucide-react';
import { TriggeredReminder } from '../types';
import { formatTime12h } from '../utils/dates';
import { formatHabitValue } from '../utils/habits';

interface ReminderToastProps {
  reminder: TriggeredReminder;
  onLogStep: (reminder: TriggeredReminder) => void;
  onSnooze: (reminder: TriggeredReminder) => void;
  onDismiss: (reminder: TriggeredReminder) => void;
}

export function ReminderToast({
  reminder,
  onLogStep,
  onSnooze,
  onDismiss,
}: ReminderToastProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="animate-slide-down dm-glass fixed left-1/2 top-4 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-[26px] border border-[var(--border-strong)] p-4 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${reminder.color}26`, color: reminder.color }}
        >
          <Bell className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs text-[var(--text-secondary)]">
            Habit Reminder · <span className="font-mono tabular-nums">{formatTime12h(reminder.time)}</span>
          </p>
          <h4 className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
            {reminder.habitName}
          </h4>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
            {reminder.label ? `${reminder.label} · ` : ''}
            {formatHabitValue(reminder.currentValue, reminder.unitLabel)} / {formatHabitValue(reminder.dailyTarget, reminder.unitLabel)}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLogStep(reminder)}
              className="flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#0A0A0A] hover:opacity-90 whitespace-nowrap"
              style={{ backgroundColor: 'var(--status-success)' }}
            >
              <Check className="h-3.5 w-3.5" />
              <span>Log +{reminder.stepAmount} {reminder.unitLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onSnooze(reminder)}
              className="dm-subtle-btn flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-medium whitespace-nowrap"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>10m</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDismiss(reminder)}
          aria-label="Dismiss reminder"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--text-tertiary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
