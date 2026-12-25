import { useState } from 'react';
import { Bell, Flame, Minus, Pencil, Plus, Trash2, TrendingUp } from 'lucide-react';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Habit, HabitLogs } from '../types';
import { formatShortDate, formatTime12h, getLastNDates } from '../utils/dates';
import {
  formatHabitValue,
  formatReminderDays,
  getHabitProgressForDate,
  getHabitStreakStats,
} from '../utils/habits';
import { getReadableInk } from '../utils/theme';

interface HabitsViewProps {
  habits: Habit[];
  habitLogs: HabitLogs;
  selectedDate: string;
  onCreateHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (habitId: string) => void;
  onSetHabitValue: (habitId: string, dateKey: string, value: number) => void;
}

export function HabitsView({
  habits,
  habitLogs,
  selectedDate,
  onCreateHabit,
  onEditHabit,
  onDeleteHabit,
  onSetHabitValue,
}: HabitsViewProps) {
  const [expandedHabitId, setExpandedHabitId] = useState<string | null>(null);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});

  const activeHabits = habits.filter((h) => !h.archived);
  const last7 = getLastNDates(selectedDate, 7);
  const last14 = getLastNDates(selectedDate, 14);

  const metTodayCount = activeHabits.filter(
    (h) => getHabitProgressForDate(h, habitLogs, selectedDate).isComplete
  ).length;
  const bestActiveStreak = activeHabits.reduce(
    (max, h) => Math.max(max, getHabitStreakStats(h, habitLogs, selectedDate).currentStreak),
    0
  );
  const totalActiveReminders = activeHabits.reduce(
    (sum, h) => sum + h.reminders.filter((r) => r.enabled).length,
    0
  );

  function handleCustomSubmit(habit: Habit) {
    const raw = customInputs[habit.id];
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onSetHabitValue(habit.id, selectedDate, Number(parsed.toFixed(2)));
    setCustomInputs((prev) => ({ ...prev, [habit.id]: '' }));
  }

  return (
    <div className="animate-view-in space-y-6">
      <div className="dm-card-glow flex flex-col gap-4 rounded-[28px] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="relative flex flex-wrap items-center gap-x-8 gap-y-3">
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Met Today</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums" style={{ color: 'var(--status-success)' }}>
              {metTodayCount}/{activeHabits.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Top Current Streak</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
              {bestActiveStreak}d
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Scheduled Reminders</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums">
              {totalActiveReminders}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCreateHabit}
          className="dm-accent-btn relative flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold whitespace-nowrap"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span>New Habit</span>
        </button>
      </div>

      {activeHabits.length === 0 ? (
        <div className="dm-card rounded-[28px] px-6 py-14 text-center">
          <p className="text-base font-medium text-[var(--text-primary)]">No habits created yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-secondary)]">
            Customize every habit with its own unit — track English study in minutes, books in pages, or water intake in ml or glasses — and schedule multiple daily reminders.
          </p>
          <button
            type="button"
            onClick={onCreateHabit}
            className="dm-accent-btn mt-5 inline-flex h-10 items-center gap-2 rounded-2xl px-5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Create Your First Habit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {activeHabits.map((habit) => {
            const prog = getHabitProgressForDate(habit, habitLogs, selectedDate);
            const stats = getHabitStreakStats(habit, habitLogs, selectedDate);
            const isExpanded = expandedHabitId === habit.id;
            const enabledReminders = habit.reminders.filter((r) => r.enabled);
            const chartData = last14.map((d) => ({
              label: formatShortDate(d).split(' ')[1],
              fullDate: formatShortDate(d),
              value: habitLogs[habit.id]?.[d] ?? 0,
            }));
            const btnBg = prog.isComplete ? '#30D158' : habit.color;
            const btnInk = getReadableInk(btnBg);

            return (
              <article key={habit.id} className="dm-card-glow-soft flex flex-col rounded-[28px] p-5 sm:p-6">
                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--text-tertiary)]">
                      {habit.category} · Target {formatHabitValue(habit.dailyTarget, habit.unitLabel, habit.unitKind)}/day
                    </p>
                    <h3 className="mt-0.5 truncate text-lg font-semibold text-[var(--text-primary)]">
                      {habit.name}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setExpandedHabitId(isExpanded ? null : habit.id)}
                      aria-expanded={isExpanded}
                      aria-label={`Toggle 14-day progress chart for ${habit.name}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                        isExpanded
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <TrendingUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      aria-label={`Edit habit ${habit.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Delete habit ${habit.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-tertiary)] transition-colors hover:bg-[var(--status-danger)]/15 hover:text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="relative mt-4 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                    {formatHabitValue(prog.value, habit.unitLabel, habit.unitKind)}
                  </span>
                  <span
                    className="font-mono text-xs font-semibold tabular-nums"
                    style={{ color: prog.isComplete ? 'var(--status-success)' : 'var(--text-secondary)' }}
                  >
                    {prog.isComplete ? 'Goal Complete' : `${prog.percent}% of goal`}
                  </span>
                </div>
                <div className="relative mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bar-track)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, prog.ratio * 100)}%`,
                      backgroundColor: prog.isComplete ? 'var(--status-success)' : habit.color,
                    }}
                  />
                </div>

                <div className="relative mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSetHabitValue(
                        habit.id,
                        selectedDate,
                        Math.max(0, Number((prog.value - habit.stepAmount).toFixed(2)))
                      )
                    }
                    aria-label={`Subtract ${habit.stepAmount} ${habit.unitLabel} from ${habit.name}`}
                    className="dm-subtle-btn flex h-10 w-10 items-center justify-center rounded-xl"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSetHabitValue(
                        habit.id,
                        selectedDate,
                        Number((prog.value + habit.stepAmount).toFixed(2))
                      )
                    }
                    aria-label={`Add ${habit.stepAmount} ${habit.unitLabel} to ${habit.name}`}
                    className="flex h-10 items-center gap-1 rounded-xl px-4 font-mono text-xs font-semibold transition-transform tabular-nums hover:opacity-90 active:scale-[0.97]"
                    style={{ backgroundColor: btnBg, color: btnInk }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{habit.stepAmount} {habit.unitLabel}</span>
                  </button>

                  <div className="ml-auto flex items-center gap-1.5">
                    <label htmlFor={`custom-val-${habit.id}`} className="sr-only">
                      Set exact {habit.unitLabel} for {habit.name}
                    </label>
                    <input
                      id={`custom-val-${habit.id}`}
                      type="number"
                      step="any"
                      min="0"
                      placeholder={`Set ${habit.unitLabel}`}
                      value={customInputs[habit.id] ?? ''}
                      onChange={(e) => setCustomInputs((prev) => ({ ...prev, [habit.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCustomSubmit(habit);
                      }}
                      className="dm-input h-10 w-28 rounded-xl px-3 font-mono text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleCustomSubmit(habit)}
                      className="dm-subtle-btn h-10 rounded-xl px-3 text-xs font-medium"
                    >
                      Set
                    </button>
                  </div>
                </div>

                <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] tabular-nums">
                      <Flame className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      {stats.currentStreak}d streak
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Best {stats.bestStreak}d</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{stats.completionRate14}% (14d)</span>
                  </div>

                  <div className="flex items-center gap-1.5" aria-label="Last 7 days completion">
                    {last7.map((dk) => {
                      const done = getHabitProgressForDate(habit, habitLogs, dk).isComplete;
                      const partial = (habitLogs[habit.id]?.[dk] ?? 0) > 0 && !done;
                      return (
                        <span
                          key={dk}
                          title={`${formatShortDate(dk)}: ${formatHabitValue(habitLogs[habit.id]?.[dk] ?? 0, habit.unitLabel, habit.unitKind)}`}
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: done
                              ? 'var(--status-success)'
                              : partial
                                ? `${habit.color}88`
                                : 'var(--bar-track)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="relative mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-tertiary)]">
                  <Bell className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                  {enabledReminders.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      className="font-medium hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      Add reminder times
                    </button>
                  ) : (
                    enabledReminders.map((rem, idx) => (
                      <span key={rem.id} className="tabular-nums">
                        {idx > 0 && <span className="mr-2">·</span>}
                        <span className="font-mono text-[var(--text-secondary)]">{formatTime12h(rem.time)}</span>{' '}
                        <span>({formatReminderDays(rem.days)})</span>
                      </span>
                    ))
                  )}
                </div>

                {isExpanded && (
                  <div className="relative mt-4 border-t border-[var(--border-subtle)] pt-4">
                    <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                      14-Day Progress ({habit.unitLabel})
                    </p>
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                          <XAxis
                            dataKey="label"
                            tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            cursor={{ fill: 'var(--hover-tint)' }}
                            contentStyle={{
                              backgroundColor: 'var(--surface-1)',
                              border: '1px solid var(--border-strong)',
                              borderRadius: '12px',
                              fontSize: '12px',
                              color: 'var(--text-primary)',
                            }}
                            labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate ?? ''}
                            formatter={(val) => [
                              formatHabitValue(Number(val ?? 0), habit.unitLabel, habit.unitKind),
                              habit.name,
                            ]}
                          />
                          <ReferenceLine y={habit.dailyTarget} stroke="var(--status-success)" strokeDasharray="3 3" strokeOpacity={0.75} />
                          <Bar dataKey="value" fill={habit.color} radius={[5, 5, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
