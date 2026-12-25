import { FormEvent, useMemo, useState } from 'react';
import { CalendarPlus, Check, Clock, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Category, Priority, TaskItem } from '../types';
import { ALL_CATEGORIES, CATEGORY_COLORS } from '../utils/analytics';
import { formatDuration, formatShortDate } from '../utils/dates';

interface TasksViewProps {
  tasks: TaskItem[];
  selectedDate: string;
  onAddTask: (task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => void;
  onUpdateTask: (taskId: string, patch: Partial<TaskItem>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onScheduleTask: (task: TaskItem) => void;
}

type StatusFilter = 'active' | 'completed' | 'all';
type ScopeFilter = 'selected' | 'all_dates';

export function TasksView({
  tasks,
  selectedDate,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onScheduleTask,
}: TasksViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Work');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState(selectedDate);
  const [estimatedMinutes, setEstimatedMinutes] = useState('30');
  const [formError, setFormError] = useState('');

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('selected');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const filteredTasks = useMemo(() => {
    const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
    return tasks
      .filter((t) => (scopeFilter === 'all_dates' ? true : t.dueDate === selectedDate))
      .filter((t) => {
        if (statusFilter === 'active') return !t.completed;
        if (statusFilter === 'completed') return t.completed;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
        if (priorityRank[a.priority] !== priorityRank[b.priority]) {
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        return b.createdAt - a.createdAt;
      });
  }, [tasks, scopeFilter, selectedDate, statusFilter]);

  const scopedTasks = useMemo(
    () => (scopeFilter === 'all_dates' ? tasks : tasks.filter((t) => t.dueDate === selectedDate)),
    [tasks, scopeFilter, selectedDate]
  );
  const completedCount = scopedTasks.filter((t) => t.completed).length;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) {
      setFormError('Enter a task title first.');
      return;
    }
    setFormError('');
    const est = Number(estimatedMinutes);
    onAddTask({
      title: clean.slice(0, 140),
      category,
      priority,
      dueDate: scopeFilter === 'selected' ? selectedDate : dueDate || selectedDate,
      estimatedMinutes: Number.isFinite(est) && est > 0 ? Math.min(480, Math.round(est)) : undefined,
    });
    setTitle('');
  }

  function commitEdit(taskId: string) {
    const clean = editTitle.trim();
    if (clean) {
      onUpdateTask(taskId, { title: clean.slice(0, 140) });
    }
    setEditingId(null);
  }

  return (
    <div className="animate-view-in space-y-6">
      {/* Add Task Bar */}
      <form onSubmit={handleSubmit} className="dm-card-glow rounded-[28px] p-5 sm:p-6">
        <div className="relative flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <label htmlFor="task-title-input" className="sr-only">New task title</label>
              <input
                id="task-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Add a task to your to-do list..."
                className="dm-input h-12 w-full rounded-2xl px-4 text-sm"
              />
            </div>
            <button
              type="submit"
              className="dm-accent-btn flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-semibold whitespace-nowrap"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add Task</span>
            </button>
          </div>

          {formError && <p className="text-xs text-[var(--status-danger)]">{formError}</p>}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="task-category" className="mb-1 block text-xs text-[var(--text-tertiary)]">Category</label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="dm-input h-10 w-full rounded-xl px-3 text-xs"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-priority" className="mb-1 block text-xs text-[var(--text-tertiary)]">Priority</label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="dm-input h-10 w-full rounded-xl px-3 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label htmlFor="task-estimate" className="mb-1 block text-xs text-[var(--text-tertiary)]">Est. minutes</label>
              <input
                id="task-estimate"
                type="number"
                min={5}
                max={480}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="dm-input h-10 w-full rounded-xl px-3 font-mono text-xs tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="task-date" className="mb-1 block text-xs text-[var(--text-tertiary)]">Due date</label>
              <input
                id="task-date"
                type="date"
                value={scopeFilter === 'selected' ? selectedDate : dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={scopeFilter === 'selected'}
                className="dm-input h-10 w-full rounded-xl px-3 font-mono text-xs disabled:opacity-60"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Segmented Status Filter (adapted from Image 1 "My Task" In process / Completed!) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="dm-card grid flex-1 grid-cols-3 rounded-2xl p-1 sm:max-w-sm">
          {([
            { id: 'all', label: 'All' },
            { id: 'active', label: 'In Process' },
            { id: 'completed', label: 'Completed' },
          ] as const).map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'text-[var(--accent-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent)',
                      }
                    : undefined
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            {completedCount}/{scopedTasks.length} completed
          </span>
          <div className="dm-card flex items-center rounded-2xl p-1">
            {(['selected', 'all_dates'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScopeFilter(s)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  scopeFilter === s
                    ? 'bg-[var(--surface-2)] text-[var(--text-primary)]'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s === 'selected' ? 'This Day' : 'All Dates'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task Cards (warm frosted rows with inline progress bar, adapted from Image 1) */}
      {filteredTasks.length === 0 ? (
        <div className="dm-card rounded-[28px] py-14 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {statusFilter === 'completed'
              ? 'No completed tasks yet.'
              : 'No tasks match this filter. Add one above to get started.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredTasks.map((task) => {
            const isEditing = editingId === task.id;
            const barPct = task.completed ? 100 : task.priority === 'high' ? 65 : task.priority === 'medium' ? 40 : 22;

            return (
              <article
                key={task.id}
                className="dm-card-glow-soft flex flex-col justify-between gap-3 rounded-[24px] p-5"
              >
                <div className="relative flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`${task.completed ? 'Uncheck' : 'Check'} "${task.title}"`}
                    aria-pressed={task.completed}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-[var(--hover-tint)]"
                  >
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full border transition-colors"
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
                  </button>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(task.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          aria-label="Edit task title"
                          className="dm-input h-9 flex-1 rounded-xl px-3 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => commitEdit(task.id)}
                          aria-label="Save task edit"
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
                        <p
                          className={`text-[15px] leading-snug ${
                            task.completed
                              ? 'text-[var(--text-tertiary)] line-through'
                              : 'font-semibold text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-secondary)]">
                          <span style={{ color: CATEGORY_COLORS[task.category] }}>{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                          {task.estimatedMinutes && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Clock className="h-3 w-3" />
                                {formatDuration(task.estimatedMinutes)}
                              </span>
                            </>
                          )}
                          {scopeFilter === 'all_dates' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{formatShortDate(task.dueDate)}</span>
                            </>
                          )}
                        </p>
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(task.id);
                          setEditTitle(task.title);
                        }}
                        aria-label={`Edit task "${task.title}"`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--hover-tint)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => onScheduleTask(task)}
                          title="Add to Daily Planner"
                          aria-label={`Schedule "${task.title}" in daily planner`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--hover-tint)] hover:text-[var(--accent)]"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete task "${task.title}"`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--status-danger)]/15 hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Reference-inspired bottom status progress line */}
                <div className="relative flex items-center gap-3 pl-13">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bar-track)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: task.completed
                          ? 'var(--status-success)'
                          : 'var(--accent)',
                      }}
                    />
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                    {task.completed ? '100%' : task.priority === 'high' ? 'Priority' : 'Open'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
