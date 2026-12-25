import {
  ArrowRight,
  Bell,
  Check,
  Circle,
  Clock,
  Flame,
  Plus,
} from 'lucide-react';
import {
  ActiveView,
  AppData,
  DailyScoreBreakdown,
  Habit,
  ProductivityTip,
} from '../types';
import { formatDuration, formatTime12h, parseTimeToMinutes } from '../utils/dates';
import { formatHabitValue, getHabitProgressForDate, getHabitStreakStats, getNextUpcomingReminder } from '../utils/habits';
import { CATEGORY_COLORS } from '../utils/analytics';
import { ActivityRings } from './ActivityRings';

interface OverviewViewProps {
  data: AppData;
  selectedDate: string;
  todayKey: string;
  nowHHMM: string;
  score: DailyScoreBreakdown;
  tips: ProductivityTip[];
  onNavigate: (view: ActiveView) => void;
  onToggleTask: (taskId: string) => void;
  onToggleBlock: (blockId: string) => void;
  onIncrementHabit: (habit: Habit, delta: number) => void;
  onOpenQuickAdd: (initialTab?: 'work' | 'task' | 'block') => void;
}

export function OverviewView({
  data,
  selectedDate,
  todayKey,
  nowHHMM,
  score,
  tips,
  onNavigate,
  onToggleTask,
  onToggleBlock,
  onIncrementHabit,
  onOpenQuickAdd,
}: OverviewViewProps) {
  const activeHabits = data.habits.filter((h) => !h.archived);
  const dayTasks = data.tasks
    .filter((t) => t.dueDate === selectedDate)
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  const urgentTask = dayTasks.find((t) => !t.completed && t.priority === 'high') ?? dayTasks.find((t) => !t.completed);

  const dayBlocks = data.plannerBlocks
    .filter((b) => b.date === selectedDate)
    .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));

  const dayWork = data.workRecords
    .filter((w) => w.date === selectedDate)
    .sort((a, b) => b.createdAt - a.createdAt);

  const nextReminder = selectedDate === todayKey
    ? getNextUpcomingReminder(activeHabits, todayKey, nowHHMM)
    : null;

  const focusRatio = score.focusGoalMinutes > 0 ? score.focusMinutes / score.focusGoalMinutes : 0;
  const tasksRatio = score.tasksTotal > 0 ? score.tasksCompleted / score.tasksTotal : 0;
  const habitsRatio =
    score.habitsTotal > 0
      ? activeHabits.reduce((sum, h) => sum + getHabitProgressForDate(h, data.habitLogs, selectedDate).ratio, 0) /
        activeHabits.length
      : 0;

  return (
    <div className="animate-view-in space-y-6">
      {/* Top Hero Row: Bold Radial Ring + Reference-Inspired 2x2 Staggered Review Bento */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Radial Progress Hero Card */}
        <section className="dm-card-glow flex flex-col justify-between rounded-[28px] p-6 lg:col-span-6">
          <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-7">
            <ActivityRings
              focusRatio={focusRatio}
              tasksRatio={tasksRatio}
              habitsRatio={habitsRatio}
              score={score.totalScore}
              size={162}
            />

            <div className="text-center sm:text-left">
              <p className="text-xs font-medium text-[var(--text-tertiary)]">Daily Progress</p>
              <h2 className="mt-1 text-2xl font-bold text-[var(--text-primary)] sm:text-[28px]">
                {score.label}
              </h2>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[var(--text-secondary)]">
                {score.totalScore >= 75
                  ? 'Strong pace across focus, tasks, and habits today.'
                  : score.totalScore > 0
                    ? 'Keep going — finish one priority block or habit target to raise your score.'
                    : 'Start by adding a task, logging work, or checking off a habit.'}
              </p>

              {/* Inline status legend matching Image 1 */}
              <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)] sm:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--text-tertiary)]" />
                  To Do
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[var(--text-primary)]" />
                  In Progress
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                  Complete
                </span>
              </div>
            </div>
          </div>

          {/* Create Daily Task Quick Bar (matches Image 1) */}
          <div className="relative mt-6 flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Create Daily Task</h3>
              <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                {nextReminder
                  ? `Next reminder: ${nextReminder.habitName} at ${formatTime12h(nextReminder.time)}`
                  : 'Capture work, tasks, or planned time blocks quickly'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('task')}
              aria-label="Create daily task"
              className="dm-accent-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            >
              <Plus className="h-5 w-5" strokeWidth={2.5} />
            </button>
          </div>
        </section>

        {/* Staggered 2x2 Warm Glow Review Grid (matches Image 2's iconic Monthly Review cards) */}
        <section className="flex flex-col gap-3 lg:col-span-6">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Daily Review</h2>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:opacity-80 whitespace-nowrap"
            >
              <span>Full Report</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('worklog')}
              className="dm-card-glow-soft flex flex-col items-center justify-center rounded-[26px] px-4 py-6 text-center transition-transform duration-150 hover:scale-[1.015] active:scale-[0.98]"
            >
              <span className="relative font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums sm:text-4xl">
                {formatDuration(score.focusMinutes)}
              </span>
              <span className="relative mt-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Focus Logged
              </span>
              <span className="relative mt-0.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
                Goal {formatDuration(score.focusGoalMinutes)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="dm-card-glow-soft flex flex-col items-center justify-center rounded-[26px] px-4 py-6 text-center transition-transform duration-150 hover:scale-[1.015] active:scale-[0.98]"
            >
              <span className="relative font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums sm:text-4xl">
                {score.tasksCompleted}/{score.tasksTotal}
              </span>
              <span className="relative mt-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Tasks Done
              </span>
              <span className="relative mt-0.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
                {score.tasksTotal - score.tasksCompleted} remaining
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="dm-card-glow-soft flex flex-col items-center justify-center rounded-[26px] px-4 py-6 text-center transition-transform duration-150 hover:scale-[1.015] active:scale-[0.98]"
            >
              <span className="relative font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums sm:text-4xl">
                {score.habitsMet}/{score.habitsTotal}
              </span>
              <span className="relative mt-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Habits Met
              </span>
              <span className="relative mt-0.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
                {Math.round(habitsRatio * 100)}% avg goal
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="dm-card-glow-soft flex flex-col items-center justify-center rounded-[26px] px-4 py-6 text-center transition-transform duration-150 hover:scale-[1.015] active:scale-[0.98]"
            >
              <span className="relative font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums sm:text-4xl">
                {score.blocksCompleted}/{score.blocksTotal}
              </span>
              <span className="relative mt-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Plan Blocks
              </span>
              <span className="relative mt-0.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">
                {score.blocksTotal > 0 ? `${Math.round((score.blocksCompleted / score.blocksTotal) * 100)}% followed` : 'Unscheduled'}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Urgent Spotlight Card (matches Image 1 bottom "Urgent" warm glass card) */}
      {urgentTask && (
        <section className="dm-card-glow flex flex-col justify-between gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center sm:px-6">
          <div className="relative min-w-0">
            <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
              {urgentTask.priority === 'high' ? 'Urgent Focus' : 'Up Next'} · {urgentTask.category}
            </p>
            <h3 className="mt-1 truncate text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              {urgentTask.title}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
              {urgentTask.estimatedMinutes ? `${formatDuration(urgentTask.estimatedMinutes)} estimated` : 'Ready when you are'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleTask(urgentTask.id)}
            className="dm-subtle-btn relative flex h-10 shrink-0 items-center justify-center gap-2 rounded-2xl px-5 text-xs font-semibold whitespace-nowrap"
          >
            <Check className="h-4 w-4" strokeWidth={2.5} style={{ color: 'var(--accent)' }} />
            <span>Mark Complete</span>
          </button>
        </section>
      )}

      {/* Main 2-Column Content Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Habits + Work Log */}
        <div className="space-y-6 xl:col-span-7">
          <section className="dm-card rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-4 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Habits</h3>
                <p className="text-xs text-[var(--text-secondary)]">Custom units, quick check-ins & streaks</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:opacity-80 whitespace-nowrap shrink-0"
              >
                <span>Manage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {activeHabits.length === 0 ? (
              <div className="border-t border-[var(--border-subtle)] py-8 text-center">
                <p className="text-sm text-[var(--text-secondary)]">No habits yet. Track time, pages, ml, or glasses.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('habits')}
                  className="dm-subtle-btn mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-medium"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Habit
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {activeHabits.map((habit) => {
                  const prog = getHabitProgressForDate(habit, data.habitLogs, selectedDate);
                  const streak = getHabitStreakStats(habit, data.habitLogs, selectedDate);
                  const activeRems = habit.reminders.filter((r) => r.enabled).length;

                  return (
                    <div key={habit.id} className="flex items-center justify-between gap-4 py-4 first:pt-2 last:pb-1">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[15px] font-medium text-[var(--text-primary)]">
                            {habit.name}
                          </span>
                          <span className="shrink-0 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                            {formatHabitValue(prog.value, habit.unitLabel, habit.unitKind)} /{' '}
                            {formatHabitValue(prog.target, habit.unitLabel, habit.unitKind)}
                          </span>
                        </div>

                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bar-track)]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, prog.ratio * 100)}%`,
                              backgroundColor: prog.isComplete
                                ? 'var(--status-success)'
                                : habit.color,
                            }}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-tertiary)]">
                          <span className="inline-flex items-center gap-1 tabular-nums text-[var(--text-secondary)]">
                            <Flame className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                            {streak.currentStreak}d streak
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{prog.isComplete ? 'Goal met' : `${prog.percent}% today`}</span>
                          {activeRems > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Bell className="h-3 w-3" />
                                {activeRems}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onIncrementHabit(habit, habit.stepAmount)}
                        aria-label={`Log plus ${formatHabitValue(habit.stepAmount, habit.unitLabel, habit.unitKind)} for ${habit.name}`}
                        className="dm-subtle-btn flex h-11 min-w-[78px] shrink-0 items-center justify-center rounded-2xl px-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap"
                        style={
                          prog.isComplete
                            ? { color: 'var(--status-success)', borderColor: 'rgba(48,209,88,0.35)' }
                            : undefined
                        }
                      >
                        +{habit.stepAmount} {habit.unitLabel === 'pages' ? 'pg' : habit.unitLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="dm-card rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-4 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Work Record</h3>
                <p className="text-xs text-[var(--text-secondary)]">What you accomplished on this day</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenQuickAdd('work')}
                  className="dm-subtle-btn flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Log
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('worklog')}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:opacity-80 whitespace-nowrap shrink-0"
                >
                  <span>All</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {dayWork.length === 0 ? (
              <div className="border-t border-[var(--border-subtle)] py-8 text-center">
                <p className="text-sm text-[var(--text-secondary)]">No work logged for this day yet.</p>
                <button
                  type="button"
                  onClick={() => onOpenQuickAdd('work')}
                  className="dm-subtle-btn mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-medium"
                >
                  Log First Entry
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {dayWork.slice(0, 5).map((rec) => (
                  <div key={rec.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-2 last:pb-1">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">{rec.title}</p>
                      <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                        <span style={{ color: CATEGORY_COLORS[rec.category] }}>{rec.category}</span>
                        {rec.startTime && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">{formatTime12h(rec.startTime)}</span>
                          </>
                        )}
                        <span aria-hidden="true"> · </span>
                        <span>Focus {rec.focusRating}/5</span>
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatDuration(rec.durationMinutes)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: To-Do + Schedule + Progress Tip */}
        <div className="space-y-6 xl:col-span-5">
          <section className="dm-card rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-4 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">To-Do</h3>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {score.tasksCompleted} of {score.tasksTotal} checked
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenQuickAdd('task')}
                  className="dm-subtle-btn flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Task
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:opacity-80 whitespace-nowrap shrink-0"
                >
                  <span>All</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {dayTasks.length === 0 ? (
              <div className="border-t border-[var(--border-subtle)] py-7 text-center">
                <p className="text-sm text-[var(--text-secondary)]">Clear list for this date.</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {dayTasks.slice(0, 5).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`${task.completed ? 'Uncheck' : 'Check'} task "${task.title}"`}
                    className="flex min-h-[48px] w-full items-center gap-3 py-3 text-left transition-opacity hover:opacity-85 first:pt-2 last:pb-1"
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      style={{
                        borderColor: task.completed
                          ? 'var(--status-success)'
                          : task.priority === 'high'
                            ? 'var(--accent)'
                            : task.priority === 'medium'
                              ? 'var(--status-warning)'
                              : 'var(--border-strong)',
                        backgroundColor: task.completed ? 'var(--status-success)' : 'transparent',
                        color: '#0A0A0A',
                      }}
                    >
                      {task.completed && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm ${
                          task.completed
                            ? 'text-[var(--text-tertiary)] line-through'
                            : 'font-medium text-[var(--text-primary)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)]">
                        {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} · {task.category}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="dm-card rounded-[28px] p-6">
            <div className="flex items-center justify-between gap-4 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Schedule</h3>
                <p className="text-xs text-[var(--text-secondary)]">Time-blocked plan for the day</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:opacity-80 whitespace-nowrap shrink-0"
              >
                <span>Open Planner</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {dayBlocks.length === 0 ? (
              <div className="border-t border-[var(--border-subtle)] py-7 text-center">
                <p className="text-sm text-[var(--text-secondary)]">No blocks scheduled yet.</p>
                <button
                  type="button"
                  onClick={() => onOpenQuickAdd('block')}
                  className="dm-subtle-btn mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-medium"
                >
                  Schedule Block
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {dayBlocks.slice(0, 5).map((blk) => (
                  <div key={blk.id} className="flex items-center gap-3 py-3 first:pt-2 last:pb-1">
                    <span className="w-[56px] shrink-0 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                      {blk.startTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleBlock(blk.id)}
                      aria-label={`${blk.completed ? 'Mark incomplete' : 'Mark complete'} "${blk.title}"`}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      {blk.completed ? (
                        <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--status-success)' }} />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm ${
                            blk.completed
                              ? 'text-[var(--text-tertiary)] line-through'
                              : 'font-medium text-[var(--text-primary)]'
                          }`}
                        >
                          {blk.title}
                        </p>
                        <p className="text-xs text-[var(--text-tertiary)] tabular-nums">
                          {blk.category} · {blk.startTime}–{blk.endTime}
                        </p>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {tips.length > 0 && (
            <section className="dm-card-glow-soft rounded-[28px] p-6">
              <div className="relative flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  <Clock className="h-3.5 w-3.5" />
                  <span>Progress Tip · {tips[0].category}</span>
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                >
                  All Insights
                </button>
              </div>
              <h3 className="relative mt-2 text-base font-semibold text-[var(--text-primary)]">{tips[0].title}</h3>
              <p className="relative mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">{tips[0].detail}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
