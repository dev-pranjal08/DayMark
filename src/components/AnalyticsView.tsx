import { useMemo, useState } from 'react';
import { ArrowRight, Flame, Lightbulb, Sparkles, Target } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActiveView, AppData, DailyScoreBreakdown, ProductivityTip } from '../types';
import {
  calculateCategoryBreakdown,
  calculateDailyScore,
  calculatePeakWindow,
  calculateTrendSeries,
} from '../utils/analytics';
import { formatDuration, formatShortDate, getLastNDates } from '../utils/dates';
import { formatHabitValue, getHabitStreakStats } from '../utils/habits';
import { getAccentOption } from '../utils/theme';

interface AnalyticsViewProps {
  data: AppData;
  selectedDate: string;
  todayScore: DailyScoreBreakdown;
  tips: ProductivityTip[];
  onNavigate: (view: ActiveView) => void;
}

export function AnalyticsView({
  data,
  selectedDate,
  todayScore,
  tips,
  onNavigate,
}: AnalyticsViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const activeHabits = data.habits.filter((h) => !h.archived);
  const [selectedHabitId, setSelectedHabitId] = useState<string>(activeHabits[0]?.id ?? '');

  const accent = getAccentOption(data.settings.accentTheme);
  const selectedHabit = activeHabits.find((h) => h.id === selectedHabitId) ?? activeHabits[0] ?? null;

  const trendData = useMemo(
    () => calculateTrendSeries(data, selectedDate, rangeDays),
    [data, selectedDate, rangeDays]
  );

  const rangeDatesSet = useMemo(() => new Set(getLastNDates(selectedDate, rangeDays)), [selectedDate, rangeDays]);

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(data.workRecords, rangeDatesSet),
    [data.workRecords, rangeDatesSet]
  );

  const peakWindow = useMemo(() => calculatePeakWindow(data.workRecords), [data.workRecords]);

  const avgScore = useMemo(() => {
    const active = trendData.filter((d) => d.score > 0);
    if (active.length === 0) return 0;
    return Math.round(active.reduce((s, d) => s + d.score, 0) / active.length);
  }, [trendData]);

  const totalRangeFocusMins = useMemo(
    () => trendData.reduce((s, d) => s + d.focusMinutes, 0),
    [trendData]
  );

  const heatmapDates = useMemo(() => getLastNDates(selectedDate, 28), [selectedDate]);
  const heatmapScores = useMemo(
    () => heatmapDates.map((dk) => ({ date: dk, score: calculateDailyScore(data, dk).totalScore })),
    [heatmapDates, data]
  );

  const habitChartData = useMemo(() => {
    if (!selectedHabit) return [];
    return getLastNDates(selectedDate, rangeDays).map((dk) => ({
      date: dk,
      label: formatShortDate(dk).split(' ')[1],
      fullDate: formatShortDate(dk),
      value: data.habitLogs[selectedHabit.id]?.[dk] ?? 0,
    }));
  }, [selectedHabit, selectedDate, rangeDays, data.habitLogs]);

  const selectedHabitStats = selectedHabit
    ? getHabitStreakStats(selectedHabit, data.habitLogs, selectedDate)
    : null;

  const factors = [
    {
      label: 'Focus Time',
      value: todayScore.focusScore,
      max: 30,
      color: accent.primary,
      meta: `${formatDuration(todayScore.focusMinutes)} / ${formatDuration(todayScore.focusGoalMinutes)}`,
    },
    {
      label: 'Tasks Completed',
      value: todayScore.tasksScore,
      max: 25,
      color: '#8B5CF6',
      meta: `${todayScore.tasksCompleted} of ${todayScore.tasksTotal}`,
    },
    {
      label: 'Habits Progress',
      value: todayScore.habitsScore,
      max: 25,
      color: '#30D158',
      meta: `${todayScore.habitsMet} of ${todayScore.habitsTotal} met`,
    },
    {
      label: 'Planner Followed',
      value: todayScore.plannerScore,
      max: 20,
      color: accent.end,
      meta: `${todayScore.blocksCompleted} of ${todayScore.blocksTotal} blocks`,
    },
  ];

  return (
    <div className="animate-view-in space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">Productivity Report</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Visual progress analysis grounded in your work logs, tasks, plans, and habits
          </p>
        </div>

        <div className="dm-card flex items-center self-start rounded-2xl p-1">
          {([7, 14, 30] as const).map((days) => {
            const active = rangeDays === days;
            return (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-semibold transition-all tabular-nums whitespace-nowrap ${
                  active ? 'text-[var(--accent-ink)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--accent)' }
                    : undefined
                }
              >
                {days}D
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="dm-card-glow-soft rounded-[26px] p-5">
          <p className="relative text-xs text-[var(--text-secondary)]">Day Score</p>
          <p className="relative mt-1 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
            {todayScore.totalScore}
            <span className="text-sm font-normal text-[var(--text-tertiary)]"> / 100</span>
          </p>
          <p className="relative mt-1 text-xs font-medium" style={{ color: 'var(--status-success)' }}>
            {todayScore.label}
          </p>
        </div>
        <div className="dm-card-glow-soft rounded-[26px] p-5">
          <p className="relative text-xs text-[var(--text-secondary)]">{rangeDays}-Day Average</p>
          <p className="relative mt-1 font-mono text-2xl font-bold tabular-nums" style={{ color: accent.primary }}>
            {avgScore}
          </p>
          <p className="relative mt-1 text-xs text-[var(--text-tertiary)] tabular-nums">
            {todayScore.totalScore >= avgScore ? '+' : ''}{todayScore.totalScore - avgScore} vs selected day
          </p>
        </div>
        <div className="dm-card-glow-soft rounded-[26px] p-5">
          <p className="relative text-xs text-[var(--text-secondary)]">Total Focus ({rangeDays}d)</p>
          <p className="relative mt-1 font-mono text-2xl font-bold text-[var(--text-primary)] tabular-nums">
            {formatDuration(totalRangeFocusMins)}
          </p>
          <p className="relative mt-1 text-xs text-[var(--text-tertiary)] tabular-nums">
            Avg {formatDuration(totalRangeFocusMins / rangeDays)}/day
          </p>
        </div>
        <div className="dm-card-glow-soft rounded-[26px] p-5">
          <p className="relative text-xs text-[var(--text-secondary)]">Peak Focus Window</p>
          <p className="relative mt-1 text-xl font-bold text-[var(--text-primary)]">
            {peakWindow.label ?? 'Building data'}
          </p>
          <p className="relative mt-1 truncate text-xs text-[var(--text-tertiary)] tabular-nums">
            {peakWindow.label ? `${peakWindow.range} · ${peakWindow.avgFocus}/5` : peakWindow.range}
          </p>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="dm-card flex flex-col rounded-[28px] p-5 sm:p-6 xl:col-span-8">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Productivity Score Trend</h3>
            <p className="text-xs text-[var(--text-tertiary)]">Combined score across focus, tasks, planner, and habits</p>
          </div>

          <div className="min-h-[280px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreFillDynamic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={accent.primary} stopOpacity={0.38} />
                    <stop offset="95%" stopColor={accent.primary} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : rangeDays === 14 ? 1 : 0}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: 'var(--text-tertiary)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface-1)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                  formatter={(value, name) => {
                    if (name === 'score') return [`${value} / 100`, 'Score'];
                    return [String(value), String(name)];
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke={accent.primary}
                  strokeWidth={2.5}
                  fill="url(#scoreFillDynamic)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dm-card rounded-[28px] p-5 sm:p-6 xl:col-span-4">
          <div className="mb-4 flex items-center gap-2">
            <Target className="h-4 w-4" style={{ color: accent.primary }} />
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Score Breakdown</h3>
          </div>
          <p className="mb-5 text-xs text-[var(--text-tertiary)]">
            How {formatShortDate(selectedDate)} earned {todayScore.totalScore} points
          </p>

          <div className="space-y-4">
            {factors.map((f) => (
              <div key={f.label}>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">{f.label}</span>
                  <span className="font-mono text-[var(--text-secondary)] tabular-nums">{f.meta}</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bar-track)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (f.value / f.max) * 100)}%`,
                      backgroundColor: f.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-secondary)]">28-Day Consistency</span>
              <span className="text-[var(--text-tertiary)]">Light → Peak</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5" aria-label="28-day productivity heatmap">
              {heatmapScores.map((cell) => {
                const bg =
                  cell.score >= 85
                    ? accent.primary
                    : cell.score >= 65
                      ? `${accent.primary}B8`
                      : cell.score >= 40
                        ? `${accent.primary}66`
                        : cell.score > 0
                          ? `${accent.primary}33`
                          : 'var(--bar-track)';
                return (
                  <div
                    key={cell.date}
                    title={`${formatShortDate(cell.date)}: ${cell.score}/100`}
                    className="aspect-square rounded-md transition-transform hover:scale-110"
                    style={{ backgroundColor: bg }}
                  />
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Category Distribution + Habit Progress Graph */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="dm-card rounded-[28px] p-5 sm:p-6 xl:col-span-5">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">Focus by Category</h3>
          <p className="mb-4 text-xs text-[var(--text-tertiary)]">Time logged over the last {rangeDays} days</p>

          {categoryBreakdown.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--text-tertiary)]">
              Log work sessions to see category distribution.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBreakdown}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="category"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={72}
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
                    formatter={(val) => [formatDuration(Number(val ?? 0)), 'Focus']}
                  />
                  <Bar dataKey="minutes" radius={[0, 7, 7, 0]} barSize={20}>
                    {categoryBreakdown.map((item) => (
                      <Cell key={item.category} fill={item.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="dm-card rounded-[28px] p-5 sm:p-6 xl:col-span-7">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">Habit Progress Graph</h3>
              <p className="text-xs text-[var(--text-tertiary)]">
                {selectedHabit && selectedHabitStats
                  ? `${formatHabitValue(selectedHabit.dailyTarget, selectedHabit.unitLabel, selectedHabit.unitKind)} daily target · ${selectedHabitStats.currentStreak}d current streak`
                  : 'Create habits to visualize streaks and volume'}
              </p>
            </div>

            {activeHabits.length > 0 && (
              <select
                aria-label="Select habit for progress chart"
                value={selectedHabit?.id ?? ''}
                onChange={(e) => setSelectedHabitId(e.target.value)}
                className="dm-input h-9 rounded-xl px-3 text-xs"
              >
                {activeHabits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.unitLabel})
                  </option>
                ))}
              </select>
            )}
          </div>

          {!selectedHabit ? (
            <div className="py-16 text-center text-sm text-[var(--text-tertiary)]">No active habits yet.</div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={habitChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval={rangeDays === 30 ? 3 : 0}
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
                      formatHabitValue(Number(val ?? 0), selectedHabit.unitLabel, selectedHabit.unitKind),
                      selectedHabit.name,
                    ]}
                  />
                  <ReferenceLine
                    y={selectedHabit.dailyTarget}
                    stroke="var(--status-success)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.75}
                  />
                  <Bar dataKey="value" fill={selectedHabit.color} radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Actionable Progress Tips */}
      <section className="dm-card rounded-[28px] p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Lightbulb className="h-4 w-4" style={{ color: accent.primary }} />
          <h3 className="text-base font-semibold text-[var(--text-primary)]">How to Increase Your Progress</h3>
        </div>

        {tips.length === 0 ? (
          <div className="flex items-center gap-2 py-4 text-sm text-[var(--text-secondary)]">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--status-success)' }} />
            <span>You are on a strong rhythm today. Keep logging consistently for sharper insights.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tips.map((tip) => (
              <div
                key={tip.id}
                className="flex flex-col justify-between rounded-2xl bg-[var(--surface-2)] p-4"
              >
                <div>
                  <p className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    {tip.category === 'Streak' ? (
                      <Flame className="h-3.5 w-3.5" style={{ color: accent.primary }} />
                    ) : null}
                    <span>{tip.category}</span>
                    <span aria-hidden="true">·</span>
                    <span style={{ color: tip.impact === 'High' ? accent.primary : 'var(--text-tertiary)' }}>
                      {tip.impact} impact
                    </span>
                  </p>
                  <h4 className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">{tip.title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{tip.detail}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(tip.targetView)}
                  className="mt-3 inline-flex items-center gap-1 self-start text-xs font-semibold hover:opacity-80"
                  style={{ color: accent.primary }}
                >
                  <span>Take action</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
