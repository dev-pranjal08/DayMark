import { Habit, HabitLogs, HabitUnitKind, TriggeredReminder } from '../types';
import { addDays, getDayInitial, getDayOfWeek, getLastNDates, minutesToHHMM, parseTimeToMinutes } from './dates';

export interface UnitPreset {
  kind: HabitUnitKind;
  label: string;
  unitLabel: string;
  defaultTarget: number;
  defaultStep: number;
  example: string;
}

export const UNIT_PRESETS: UnitPreset[] = [
  { kind: 'time', label: 'Minutes', unitLabel: 'min', defaultTarget: 30, defaultStep: 15, example: 'English study · 15–60 min' },
  { kind: 'time', label: 'Hours', unitLabel: 'hr', defaultTarget: 1, defaultStep: 0.5, example: 'Deep work · 1–3 hr' },
  { kind: 'pages', label: 'Pages', unitLabel: 'pages', defaultTarget: 15, defaultStep: 5, example: 'Read a book · 3–20 pages' },
  { kind: 'volume', label: 'Milliliters', unitLabel: 'ml', defaultTarget: 2000, defaultStep: 250, example: 'Drink water · 250 ml glass' },
  { kind: 'count', label: 'Glasses', unitLabel: 'glasses', defaultTarget: 8, defaultStep: 1, example: 'Hydration · 8 glasses' },
  { kind: 'volume', label: 'Liters', unitLabel: 'L', defaultTarget: 2.5, defaultStep: 0.25, example: 'Water intake · 2.5 L' },
  { kind: 'distance', label: 'Kilometers', unitLabel: 'km', defaultTarget: 5, defaultStep: 1, example: 'Walk or run · 5 km' },
  { kind: 'count', label: 'Sessions', unitLabel: 'sessions', defaultTarget: 2, defaultStep: 1, example: 'Meditation · 2 sessions' },
  { kind: 'count', label: 'Reps', unitLabel: 'reps', defaultTarget: 50, defaultStep: 10, example: 'Push-ups · 50 reps' },
  { kind: 'custom', label: 'Custom', unitLabel: 'units', defaultTarget: 10, defaultStep: 1, example: 'Any unit you choose' },
];

export function formatNumberCompact(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value - Math.round(value)) < 0.001) {
    return Math.round(value).toLocaleString('en-US');
  }
  return Number(value.toFixed(2)).toLocaleString('en-US');
}

export function formatHabitValue(value: number, unitLabel: string, unitKind?: HabitUnitKind): string {
  const safeVal = Math.max(0, value);
  const cleanUnit = unitLabel.trim();

  if (unitKind === 'time' && cleanUnit === 'min' && safeVal >= 60) {
    const h = Math.floor(safeVal / 60);
    const m = Math.round(safeVal % 60);
    return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
  }

  if (unitKind === 'volume' && cleanUnit === 'ml' && safeVal >= 1000) {
    const liters = safeVal / 1000;
    const formatted = Math.abs(liters - Math.round(liters)) < 0.001
      ? String(Math.round(liters))
      : liters.toFixed(2).replace(/0$/, '');
    return `${formatted} L`;
  }

  const singular =
    cleanUnit === 'pages' && safeVal === 1 ? 'page'
    : cleanUnit === 'glasses' && safeVal === 1 ? 'glass'
    : cleanUnit === 'sessions' && safeVal === 1 ? 'session'
    : cleanUnit === 'cups' && safeVal === 1 ? 'cup'
    : cleanUnit;

  return `${formatNumberCompact(safeVal)} ${singular}`;
}

export function getHabitProgressForDate(habit: Habit, logs: HabitLogs, dateKey: string): {
  value: number;
  target: number;
  ratio: number; // 0..1 capped
  percent: number; // 0..100+
  isComplete: boolean;
} {
  const raw = logs[habit.id]?.[dateKey] ?? 0;
  const value = Math.max(0, Number.isFinite(raw) ? raw : 0);
  const target = Math.max(0.01, habit.dailyTarget);
  const ratio = Math.min(1, value / target);
  const percent = Math.round((value / target) * 100);
  return {
    value,
    target,
    ratio,
    percent,
    isComplete: value >= target - 0.0001,
  };
}

export interface HabitStreakStats {
  currentStreak: number;
  bestStreak: number;
  completedLast7: number;
  completedLast30: number;
  completionRate14: number; // 0..100
  totalLoggedValue30: number;
  averageDaily30: number;
}

export function getHabitStreakStats(habit: Habit, logs: HabitLogs, asOfDateKey: string): HabitStreakStats {
  const habitLog = logs[habit.id] ?? {};
  const isDoneOn = (dateKey: string) => (habitLog[dateKey] ?? 0) >= habit.dailyTarget - 0.0001;

  // Current streak: count backwards from asOfDateKey; if today isn't done yet, allow streak ending yesterday
  let currentStreak = 0;
  let cursor = asOfDateKey;
  if (!isDoneOn(cursor)) {
    cursor = addDays(asOfDateKey, -1);
  }
  for (let i = 0; i < 365; i++) {
    if (isDoneOn(cursor)) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Best streak: scan chronological set of logged dates + trailing window
  const loggedDates = Object.keys(habitLog)
    .filter((d) => d <= asOfDateKey && isDoneOn(d))
    .sort();

  let bestStreak = 0;
  let running = 0;
  let prev: string | null = null;
  for (const d of loggedDates) {
    if (prev && addDays(prev, 1) === d) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prev = d;
  }

  const last7 = getLastNDates(asOfDateKey, 7);
  const last14 = getLastNDates(asOfDateKey, 14);
  const last30 = getLastNDates(asOfDateKey, 30);

  const completedLast7 = last7.filter(isDoneOn).length;
  const completedLast14 = last14.filter(isDoneOn).length;
  const completedLast30 = last30.filter(isDoneOn).length;

  const totalLoggedValue30 = last30.reduce((sum, d) => sum + Math.max(0, habitLog[d] ?? 0), 0);

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    completedLast7,
    completedLast30,
    completionRate14: Math.round((completedLast14 / 14) * 100),
    totalLoggedValue30,
    averageDaily30: Number((totalLoggedValue30 / 30).toFixed(2)),
  };
}

export function formatReminderDays(days: number[]): string {
  const unique = [...new Set(days)].sort((a, b) => a - b);
  if (unique.length === 7) return 'Every day';
  if (unique.length === 0) return 'Paused';
  const weekdays = [1, 2, 3, 4, 5];
  if (unique.length === 5 && weekdays.every((d) => unique.includes(d))) return 'Weekdays';
  const weekend = [0, 6];
  if (unique.length === 2 && weekend.every((d) => unique.includes(d))) return 'Weekends';
  // Order Mon..Sun for readability
  const ordered = unique.sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return ordered.map(getDayInitial).join(' ');
}

export function getDueReminders(
  habits: Habit[],
  logs: HabitLogs,
  nowDateKey: string,
  nowHHMM: string,
  dismissedKeys: Set<string>,
  snoozedMap: Record<string, string> = {}
): TriggeredReminder[] {
  const dow = getDayOfWeek(nowDateKey);
  const nowMinutes = parseTimeToMinutes(nowHHMM);
  const due: TriggeredReminder[] = [];

  for (const habit of habits) {
    if (habit.archived) continue;
    const progress = getHabitProgressForDate(habit, logs, nowDateKey);
    if (progress.isComplete) continue;

    for (const rem of habit.reminders) {
      if (!rem.enabled) continue;
      if (!rem.days.includes(dow)) continue;

      const key = `${habit.id}:${rem.id}:${nowDateKey}:${rem.time}`;
      if (dismissedKeys.has(key)) continue;

      const snoozeTarget = snoozedMap[key];
      if (snoozeTarget) {
        if (nowMinutes < parseTimeToMinutes(snoozeTarget)) continue;
      } else {
        const remMinutes = parseTimeToMinutes(rem.time);
        // Fire within a 1-minute window matching the scheduled time
        if (Math.abs(nowMinutes - remMinutes) > 1) continue;
      }

      due.push({
        key,
        habitId: habit.id,
        habitName: habit.name,
        reminderId: rem.id,
        time: rem.time,
        label: rem.label,
        stepAmount: habit.stepAmount,
        unitLabel: habit.unitLabel,
        currentValue: progress.value,
        dailyTarget: habit.dailyTarget,
        color: habit.color,
      });
    }
  }

  return due;
}

export function computeSnoozeTime(fromHHMM: string, addMinutes: number = 10): string {
  return minutesToHHMM(parseTimeToMinutes(fromHHMM) + addMinutes);
}

export function getNextUpcomingReminder(
  habits: Habit[],
  nowDateKey: string,
  nowHHMM: string
): { habitName: string; time: string; label?: string; color: string } | null {
  const dow = getDayOfWeek(nowDateKey);
  const nowMinutes = parseTimeToMinutes(nowHHMM);
  let best: { diff: number; habitName: string; time: string; label?: string; color: string } | null = null;

  for (const habit of habits) {
    if (habit.archived) continue;
    for (const rem of habit.reminders) {
      if (!rem.enabled || !rem.days.includes(dow)) continue;
      const diff = parseTimeToMinutes(rem.time) - nowMinutes;
      if (diff >= 0 && (!best || diff < best.diff)) {
        best = { diff, habitName: habit.name, time: rem.time, label: rem.label, color: habit.color };
      }
    }
  }

  return best ? { habitName: best.habitName, time: best.time, label: best.label, color: best.color } : null;
}
