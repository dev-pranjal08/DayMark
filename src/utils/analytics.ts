import {
  AppData,
  Category,
  DailyScoreBreakdown,
  PlannerBlock,
  ProductivityTip,
  WorkRecord,
} from '../types';
import { formatShortDate, getLastNDates, parseTimeToMinutes } from './dates';
import { formatHabitValue, getHabitProgressForDate, getHabitStreakStats } from './habits';

export const ALL_CATEGORIES: Category[] = ['Study', 'Work', 'Health', 'Reading', 'Creative', 'Personal'];

export const CATEGORY_COLORS: Record<Category, string> = {
  Study: '#0A84FF',
  Work: '#5E5CE6',
  Health: '#30D158',
  Reading: '#FF9F0A',
  Creative: '#FF375F',
  Personal: '#64D2FF',
};

export function getScoreLabel(score: number, hasActivity: boolean): DailyScoreBreakdown['label'] {
  if (!hasActivity) return 'No Activity';
  if (score >= 85) return 'Peak Day';
  if (score >= 70) return 'Strong Day';
  if (score >= 45) return 'Steady Day';
  return 'Light Day';
}

/**
 * Computes a deterministic 0-100 productivity score from real user data:
 * - Focus time logged vs daily goal (30 pts)
 * - Tasks completed due that day (25 pts)
 * - Planner block adherence (20 pts)
 * - Habits completed meeting daily target (25 pts)
 */
export function calculateDailyScore(data: AppData, dateKey: string): DailyScoreBreakdown {
  const dayWork = data.workRecords.filter((w) => w.date === dateKey);
  const focusMinutes = dayWork.reduce((sum, w) => sum + Math.max(0, w.durationMinutes), 0);
  const focusGoalMinutes = Math.max(30, data.settings.dailyFocusGoalMinutes || 180);

  const avgFocusRating = dayWork.length > 0
    ? Number((dayWork.reduce((sum, w) => sum + w.focusRating, 0) / dayWork.length).toFixed(1))
    : 0;

  const dayTasks = data.tasks.filter((t) => t.dueDate === dateKey);
  const tasksTotal = dayTasks.length;
  const tasksCompleted = dayTasks.filter((t) => t.completed).length;

  const dayBlocks = data.plannerBlocks.filter((b) => b.date === dateKey);
  const blocksTotal = dayBlocks.length;
  const blocksCompleted = dayBlocks.filter((b) => b.completed).length;

  const activeHabits = data.habits.filter((h) => !h.archived);
  const habitsTotal = activeHabits.length;
  const habitsRatioSum = activeHabits.reduce(
    (sum, h) => sum + getHabitProgressForDate(h, data.habitLogs, dateKey).ratio,
    0
  );
  const habitsMet = activeHabits.filter(
    (h) => getHabitProgressForDate(h, data.habitLogs, dateKey).isComplete
  ).length;

  const hasActivity = focusMinutes > 0 || tasksCompleted > 0 || blocksCompleted > 0 || habitsRatioSum > 0;

  // Dynamic weighting so days without scheduled tasks or blocks aren't unfairly zeroed out
  const focusWeight = 30;
  const tasksWeight = tasksTotal > 0 ? 25 : 0;
  const plannerWeight = blocksTotal > 0 ? 20 : 0;
  const habitsWeight = habitsTotal > 0 ? 25 : 0;

  const rawFocus = Math.min(1, focusMinutes / focusGoalMinutes) * focusWeight;
  const rawTasks = tasksTotal > 0 ? (tasksCompleted / tasksTotal) * tasksWeight : 0;
  const rawPlanner = blocksTotal > 0 ? (blocksCompleted / blocksTotal) * plannerWeight : 0;
  const rawHabits = habitsTotal > 0 ? (habitsRatioSum / habitsTotal) * habitsWeight : 0;

  const activeWeightSum = focusWeight + tasksWeight + plannerWeight + habitsWeight;
  const normalizedScore = activeWeightSum > 0 && hasActivity
    ? Math.round(((rawFocus + rawTasks + rawPlanner + rawHabits) / activeWeightSum) * 100)
    : 0;

  return {
    date: dateKey,
    totalScore: Math.min(100, Math.max(0, normalizedScore)),
    label: getScoreLabel(normalizedScore, hasActivity),
    focusScore: Math.round(rawFocus),
    tasksScore: Math.round(rawTasks),
    plannerScore: Math.round(rawPlanner),
    habitsScore: Math.round(rawHabits),
    focusMinutes,
    focusGoalMinutes,
    tasksCompleted,
    tasksTotal,
    blocksCompleted,
    blocksTotal,
    habitsMet,
    habitsTotal,
    avgFocusRating,
  };
}

export interface TrendPoint {
  date: string;
  label: string;
  score: number;
  focusMinutes: number;
  habitsMet: number;
  tasksCompleted: number;
}

export function calculateTrendSeries(data: AppData, endDateKey: string, days: number): TrendPoint[] {
  return getLastNDates(endDateKey, days).map((date) => {
    const breakdown = calculateDailyScore(data, date);
    return {
      date,
      label: formatShortDate(date),
      score: breakdown.totalScore,
      focusMinutes: breakdown.focusMinutes,
      habitsMet: breakdown.habitsMet,
      tasksCompleted: breakdown.tasksCompleted,
    };
  });
}

export interface CategoryBreakdownItem {
  category: Category;
  minutes: number;
  hours: number;
  sharePercent: number;
  color: string;
}

export function calculateCategoryBreakdown(
  records: WorkRecord[],
  allowedDates: Set<string>
): CategoryBreakdownItem[] {
  const totals = new Map<Category, number>();
  for (const r of records) {
    if (!allowedDates.has(r.date)) continue;
    totals.set(r.category, (totals.get(r.category) ?? 0) + r.durationMinutes);
  }
  const grandTotal = [...totals.values()].reduce((s, v) => s + v, 0);
  return ALL_CATEGORIES
    .map((category) => {
      const minutes = totals.get(category) ?? 0;
      return {
        category,
        minutes,
        hours: Number((minutes / 60).toFixed(1)),
        sharePercent: grandTotal > 0 ? Math.round((minutes / grandTotal) * 100) : 0,
        color: CATEGORY_COLORS[category],
      };
    })
    .filter((item) => item.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
}

export function detectBlockOverlaps(blocks: PlannerBlock[]): Set<string> {
  const overlapping = new Set<string>();
  const sorted = [...blocks].sort(
    (a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
  );
  for (let i = 0; i < sorted.length; i++) {
    const startA = parseTimeToMinutes(sorted[i].startTime);
    const endA = parseTimeToMinutes(sorted[i].endTime);
    for (let j = i + 1; j < sorted.length; j++) {
      const startB = parseTimeToMinutes(sorted[j].startTime);
      const endB = parseTimeToMinutes(sorted[j].endTime);
      if (startB < endA && endB > startA) {
        overlapping.add(sorted[i].id);
        overlapping.add(sorted[j].id);
      }
    }
  }
  return overlapping;
}

export function calculatePeakWindow(records: WorkRecord[]): {
  label: 'Morning' | 'Afternoon' | 'Evening' | 'Night' | null;
  range: string;
  avgFocus: number;
} {
  const buckets = {
    Morning: { range: '5:00 AM – 12:00 PM', ratings: [] as number[], mins: 0 },
    Afternoon: { range: '12:00 PM – 5:00 PM', ratings: [] as number[], mins: 0 },
    Evening: { range: '5:00 PM – 9:00 PM', ratings: [] as number[], mins: 0 },
    Night: { range: '9:00 PM – 5:00 AM', ratings: [] as number[], mins: 0 },
  };

  for (const r of records) {
    if (!r.startTime) continue;
    const h = Math.floor(parseTimeToMinutes(r.startTime) / 60);
    const key: keyof typeof buckets =
      h >= 5 && h < 12 ? 'Morning'
      : h >= 12 && h < 17 ? 'Afternoon'
      : h >= 17 && h < 21 ? 'Evening'
      : 'Night';
    buckets[key].ratings.push(r.focusRating);
    buckets[key].mins += r.durationMinutes;
  }

  let bestKey: keyof typeof buckets | null = null;
  let bestScore = -1;
  for (const key of Object.keys(buckets) as (keyof typeof buckets)[]) {
    const b = buckets[key];
    if (b.ratings.length === 0) continue;
    const avg = b.ratings.reduce((s, v) => s + v, 0) / b.ratings.length;
    const weighted = avg * Math.log2(b.mins + 2);
    if (weighted > bestScore) {
      bestScore = weighted;
      bestKey = key;
    }
  }

  if (!bestKey) return { label: null, range: 'Log start times to discover', avgFocus: 0 };
  const chosen = buckets[bestKey];
  const avgFocus = Number((chosen.ratings.reduce((s, v) => s + v, 0) / chosen.ratings.length).toFixed(1));
  return { label: bestKey, range: chosen.range, avgFocus };
}

export function generateProductivityTips(data: AppData, todayKey: string): ProductivityTip[] {
  const tips: ProductivityTip[] = [];
  const todayScore = calculateDailyScore(data, todayKey);
  const last7 = getLastNDates(todayKey, 7);
  const avgScore7 = Math.round(
    last7.reduce((s, d) => s + calculateDailyScore(data, d).totalScore, 0) / last7.length
  );

  // 1. Streak protection tip
  const activeHabits = data.habits.filter((h) => !h.archived);
  const atRisk = activeHabits
    .map((h) => ({
      habit: h,
      progress: getHabitProgressForDate(h, data.habitLogs, todayKey),
      stats: getHabitStreakStats(h, data.habitLogs, todayKey),
    }))
    .filter((x) => !x.progress.isComplete && x.stats.currentStreak >= 2)
    .sort((a, b) => b.stats.currentStreak - a.stats.currentStreak);

  if (atRisk.length > 0) {
    const top = atRisk[0];
    const remaining = Math.max(0, top.habit.dailyTarget - top.progress.value);
    tips.push({
      id: `streak-${top.habit.id}`,
      title: `Protect your ${top.stats.currentStreak}-day streak on ${top.habit.name}`,
      detail: `You only need ${formatHabitValue(remaining, top.habit.unitLabel, top.habit.unitKind)} more today to keep it alive.`,
      category: 'Streak',
      impact: 'High',
      targetView: 'habits',
    });
  }

  // 2. Weakest habit completion rate in last 14 days
  const habitRates = activeHabits
    .map((h) => ({ habit: h, stats: getHabitStreakStats(h, data.habitLogs, todayKey) }))
    .sort((a, b) => a.stats.completionRate14 - b.stats.completionRate14);

  if (habitRates.length > 0 && habitRates[0].stats.completionRate14 < 65) {
    const weakest = habitRates[0];
    const remCount = weakest.habit.reminders.filter((r) => r.enabled).length;
    tips.push({
      id: `habit-low-${weakest.habit.id}`,
      title: `Boost ${weakest.habit.name} consistency (${weakest.stats.completionRate14}% in 14d)`,
      detail: remCount === 0
        ? `Add a scheduled reminder or lower the daily target temporarily to rebuild momentum.`
        : `Try anchoring this habit right after a morning routine and logging smaller increments throughout the day.`,
      category: 'Habits',
      impact: 'High',
      targetView: 'habits',
    });
  }

  // 3. Focus gap vs daily goal
  if (todayScore.focusMinutes < todayScore.focusGoalMinutes * 0.65) {
    const gap = todayScore.focusGoalMinutes - todayScore.focusMinutes;
    tips.push({
      id: 'focus-gap',
      title: `Close the ${gap} min focus gap today`,
      detail: `Break the remaining ${gap} minutes into 2 focused blocks in the Planner to lift your daily score significantly.`,
      category: 'Focus',
      impact: 'High',
      targetView: 'worklog',
    });
  }

  // 4. Unfinished high-priority tasks
  const overdueHigh = data.tasks.filter(
    (t) => !t.completed && t.priority === 'high' && t.dueDate <= todayKey
  );
  if (overdueHigh.length > 0) {
    tips.push({
      id: 'high-priority-tasks',
      title: `Finish ${overdueHigh.length} high-priority ${overdueHigh.length === 1 ? 'task' : 'tasks'} first`,
      detail: `Start with "${overdueHigh[0].title}" before checking low-priority items to reduce open mental loops.`,
      category: 'Tasks',
      impact: 'High',
      targetView: 'tasks',
    });
  }

  // 5. Planner adherence / scheduling tip
  if (todayScore.blocksTotal === 0) {
    tips.push({
      id: 'plan-blocks',
      title: 'Time-block your top 3 priorities',
      detail: 'Days with at least 3 scheduled planner blocks convert intentions into logged work more reliably.',
      category: 'Planner',
      impact: 'Medium',
      targetView: 'planner',
    });
  } else if (todayScore.blocksCompleted / todayScore.blocksTotal < 0.6) {
    tips.push({
      id: 'planner-buffer',
      title: 'Leave 15-minute buffers between time blocks',
      detail: `You completed ${todayScore.blocksCompleted} of ${todayScore.blocksTotal} blocks today. Short recovery buffers prevent schedule drift.`,
      category: 'Planner',
      impact: 'Medium',
      targetView: 'planner',
    });
  }

  // 6. Peak focus window reinforcement
  const peak = calculatePeakWindow(data.workRecords);
  if (peak.label && peak.avgFocus >= 3.5) {
    tips.push({
      id: 'peak-window',
      title: `Protect your ${peak.label.toLowerCase()} deep-work window`,
      detail: `Your focus rating averages ${peak.avgFocus}/5 between ${peak.range}. Schedule demanding work or study there.`,
      category: 'Focus',
      impact: 'Medium',
      targetView: 'planner',
    });
  }

  // 7. Strong momentum feedback if score beats 7-day avg
  if (tips.length < 3 && todayScore.totalScore >= avgScore7 && todayScore.totalScore > 0) {
    tips.push({
      id: 'momentum',
      title: `You're outperforming your 7-day average (${avgScore7})`,
      detail: `Keep the streak rolling by logging a short evening review noting what made today click.`,
      category: 'Focus',
      impact: 'Medium',
      targetView: 'worklog',
    });
  }

  return tips.slice(0, 4);
}
