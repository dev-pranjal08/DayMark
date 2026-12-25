import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, Check, Circle, Plus, Trash2 } from 'lucide-react';
import { Category, PlannerBlock, TaskItem } from '../types';
import { ALL_CATEGORIES, CATEGORY_COLORS, detectBlockOverlaps } from '../utils/analytics';
import { formatDuration, formatTime12h, getBlockDurationMinutes, minutesToHHMM, parseTimeToMinutes } from '../utils/dates';

interface PlannerViewProps {
  blocks: PlannerBlock[];
  tasks: TaskItem[];
  selectedDate: string;
  todayKey: string;
  nowHHMM: string;
  onAddBlock: (block: Omit<PlannerBlock, 'id'>) => void;
  onToggleBlock: (blockId: string, alsoLogWork: boolean) => void;
  onDeleteBlock: (blockId: string) => void;
}

const TIMELINE_START_HOUR = 6;
const TIMELINE_END_HOUR = 23;
const HOUR_HEIGHT = 64;

export function PlannerView({
  blocks,
  tasks,
  selectedDate,
  todayKey,
  nowHHMM,
  onAddBlock,
  onToggleBlock,
  onDeleteBlock,
}: PlannerViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Work');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('15:00');
  const [logOnComplete, setLogOnComplete] = useState(true);
  const [error, setError] = useState('');

  const dayBlocks = useMemo(
    () =>
      blocks
        .filter((b) => b.date === selectedDate)
        .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)),
    [blocks, selectedDate]
  );

  const overlappingIds = useMemo(() => detectBlockOverlaps(dayBlocks), [dayBlocks]);

  // Highlight next incomplete block in full accent gradient (echoes Image 2 "Software Testing" block!)
  const spotlightBlockId = useMemo(() => {
    const firstOpen = dayBlocks.find((b) => !b.completed);
    return firstOpen?.id ?? null;
  }, [dayBlocks]);

  const unscheduledTasks = useMemo(() => {
    const linked = new Set(dayBlocks.map((b) => b.linkedTaskId).filter(Boolean));
    return tasks.filter((t) => t.dueDate === selectedDate && !t.completed && !linked.has(t.id));
  }, [tasks, dayBlocks, selectedDate]);

  const totalPlannedMinutes = dayBlocks.reduce(
    (s, b) => s + getBlockDurationMinutes(b.startTime, b.endTime),
    0
  );
  const completedCount = dayBlocks.filter((b) => b.completed).length;

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) {
      setError('Enter what you plan to work on.');
      return;
    }
    const startM = parseTimeToMinutes(startTime);
    const endM = parseTimeToMinutes(endTime);
    if (endM <= startM) {
      setError('End time must be after start time.');
      return;
    }
    setError('');
    onAddBlock({
      date: selectedDate,
      title: clean.slice(0, 120),
      category,
      startTime,
      endTime,
      completed: false,
    });
    setTitle('');
    const nextStart = Math.min(22 * 60, endM + 15);
    setStartTime(minutesToHHMM(nextStart));
    setEndTime(minutesToHHMM(Math.min(23 * 60 + 30, nextStart + 60)));
  }

  function handlePickSlot(hour: number) {
    setStartTime(minutesToHHMM(hour * 60));
    setEndTime(minutesToHHMM(Math.min(23 * 60 + 30, (hour + 1) * 60)));
    document.getElementById('planner-title-input')?.focus();
  }

  function handleImportTask(task: TaskItem) {
    setTitle(task.title);
    setCategory(task.category);
    const dur = task.estimatedMinutes ?? 45;
    const startM = parseTimeToMinutes(startTime);
    setEndTime(minutesToHHMM(Math.min(23 * 60 + 30, startM + dur)));
    document.getElementById('planner-title-input')?.focus();
  }

  const nowMinutes = parseTimeToMinutes(nowHHMM);
  const showNowLine =
    selectedDate === todayKey &&
    nowMinutes >= TIMELINE_START_HOUR * 60 &&
    nowMinutes <= TIMELINE_END_HOUR * 60;
  const nowOffsetPx = ((nowMinutes - TIMELINE_START_HOUR * 60) / 60) * HOUR_HEIGHT;

  const hours = Array.from(
    { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1 },
    (_, i) => TIMELINE_START_HOUR + i
  );

  return (
    <div className="animate-view-in space-y-6">
      {/* Add Time Block Form */}
      <form onSubmit={handleAdd} className="dm-card-glow rounded-[28px] p-5 sm:p-6">
        <div className="relative grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="planner-title-input" className="mb-1 block text-xs text-[var(--text-tertiary)]">Plan title</label>
            <input
              id="planner-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Study English speaking"
              className="dm-input h-11 w-full rounded-2xl px-4 text-sm"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="planner-category" className="mb-1 block text-xs text-[var(--text-tertiary)]">Category</label>
            <select
              id="planner-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="dm-input h-11 w-full rounded-2xl px-3 text-sm"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-4">
            <div>
              <label htmlFor="planner-start" className="mb-1 block text-xs text-[var(--text-tertiary)]">Start</label>
              <input
                id="planner-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="dm-input h-11 w-full rounded-2xl px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="planner-end" className="mb-1 block text-xs text-[var(--text-tertiary)]">End</label>
              <input
                id="planner-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="dm-input h-11 w-full rounded-2xl px-3 font-mono text-sm"
              />
            </div>
          </div>

          <div className="flex items-end lg:col-span-2">
            <button
              type="submit"
              className="dm-accent-btn flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold whitespace-nowrap"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Block</span>
            </button>
          </div>
        </div>

        <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2">
          {error ? (
            <p className="text-xs text-[var(--status-danger)]">{error}</p>
          ) : (
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {dayBlocks.length} blocks · {formatDuration(totalPlannedMinutes)} planned · {completedCount} completed
            </p>
          )}
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={logOnComplete}
              onChange={(e) => setLogOnComplete(e.target.checked)}
              className="h-3.5 w-3.5"
              style={{ accentColor: 'var(--accent)' }}
            />
            <span>Auto-record completed blocks in Work Log</span>
          </label>
        </div>
      </form>

      {overlappingIds.size > 0 && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 px-4 py-3 text-xs text-[var(--status-warning)]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            {overlappingIds.size} scheduled time blocks overlap. Adjust start or end times to avoid double-booking.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <section className="dm-card rounded-[28px] p-5 sm:p-6 xl:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Ongoing Timeline</h2>
            <span className="text-xs text-[var(--text-tertiary)]">Tap any hour to plan</span>
          </div>

          <div className="no-scrollbar relative overflow-x-auto pt-3">
            <div
              className="relative min-w-[300px]"
              style={{ height: `${(TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1) * HOUR_HEIGHT}px` }}
            >
              {hours.map((hour, idx) => (
                <button
                  key={hour}
                  type="button"
                  onClick={() => handlePickSlot(hour)}
                  aria-label={`Schedule at ${String(hour).padStart(2, '0')}:00`}
                  className="group absolute inset-x-0 flex items-start border-t border-[var(--border-subtle)] text-left transition-colors hover:bg-[var(--hover-tint)]"
                  style={{ top: `${idx * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
                >
                  <span className="w-16 shrink-0 -translate-y-2.5 pr-3 font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
                    {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                  </span>
                  <span className="mt-1 hidden text-[11px] text-[var(--text-tertiary)] opacity-0 group-hover:opacity-100 sm:inline">
                    + Plan at {String(hour).padStart(2, '0')}:00
                  </span>
                </button>
              ))}

              {/* Reference-style current time line with glowing ring node */}
              {showNowLine && (
                <div
                  className="pointer-events-none absolute left-14 right-0 z-20 flex items-center"
                  style={{ top: `${nowOffsetPx}px` }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-canvas)]"
                    style={{
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                  <div className="h-[1px] flex-1" style={{ backgroundColor: 'var(--accent)', opacity: 0.55 }} />
                </div>
              )}

              {/* Scheduled Blocks */}
              {dayBlocks.map((blk) => {
                const startM = parseTimeToMinutes(blk.startTime);
                const endM = parseTimeToMinutes(blk.endTime);
                const clampedStart = Math.max(TIMELINE_START_HOUR * 60, startM);
                const clampedEnd = Math.min((TIMELINE_END_HOUR + 1) * 60, Math.max(clampedStart + 30, endM));
                const topPx = ((clampedStart - TIMELINE_START_HOUR * 60) / 60) * HOUR_HEIGHT;
                const heightPx = Math.max(52, ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT - 3);
                const isOverlap = overlappingIds.has(blk.id);
                const isSpotlight = blk.id === spotlightBlockId && !isOverlap;
                const color = CATEGORY_COLORS[blk.category];

                return (
                  <div
                    key={blk.id}
                    className="absolute left-16 right-1 z-10 flex items-center justify-between gap-2 overflow-hidden rounded-2xl px-4 py-1.5 transition-all duration-200"
                    style={
                      isSpotlight
                        ? {
                            top: `${topPx + 1}px`,
                            height: `${heightPx}px`,
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-ink)',
                          }
                        : {
                            top: `${topPx + 1}px`,
                            height: `${heightPx}px`,
                            backgroundColor: 'var(--surface-2)',
                            border: `1px solid ${isOverlap ? 'var(--status-warning)' : blk.completed ? 'rgba(48,209,88,0.38)' : 'var(--border-subtle)'}`,
                          }
                    }
                  >
                    <button
                      type="button"
                      onClick={() => onToggleBlock(blk.id, logOnComplete)}
                      aria-label={`${blk.completed ? 'Mark incomplete' : 'Mark complete'} "${blk.title}"`}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      {blk.completed ? (
                        <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--status-success)' }} />
                      ) : (
                        <Circle
                          className="h-4 w-4 shrink-0"
                          style={{ color: isSpotlight ? 'currentColor' : color }}
                        />
                      )}
                      <div className="min-w-0 flex-1 leading-tight">
                        <p
                          className={`truncate text-sm font-semibold ${
                            blk.completed
                              ? 'text-[var(--text-tertiary)] line-through'
                              : isSpotlight
                                ? ''
                                : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {blk.title}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-[11px] tabular-nums ${
                            isSpotlight ? 'opacity-85' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {formatTime12h(blk.startTime)} – {formatTime12h(blk.endTime)} · {blk.category}
                          {isOverlap ? ' · Overlap' : isSpotlight ? ' · Up next' : ''}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBlock(blk.id)}
                      aria-label={`Delete block "${blk.title}"`}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isSpotlight
                          ? 'opacity-80 hover:bg-black/15 hover:opacity-100'
                          : 'text-[var(--text-tertiary)] hover:bg-[var(--status-danger)]/15 hover:text-[var(--status-danger)]'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="dm-card rounded-[28px] p-5 sm:p-6 xl:sticky xl:top-6 xl:col-span-4">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">Unscheduled Tasks</h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Tap a task to load it into the planner form
          </p>

          {unscheduledTasks.length === 0 ? (
            <div className="mt-4 border-t border-[var(--border-subtle)] py-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">All tasks for this day are scheduled or completed.</p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[var(--border-subtle)]">
              {unscheduledTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleImportTask(task)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 py-3 text-left transition-opacity hover:opacity-80"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">{task.title}</p>
                    <p className="text-xs text-[var(--text-tertiary)]">
                      {task.category} · {task.priority}
                      {task.estimatedMinutes ? ` · ${formatDuration(task.estimatedMinutes)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                    Plan
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
