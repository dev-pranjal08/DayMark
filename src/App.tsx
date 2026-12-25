import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Plus, RotateCcw, Settings, Sun } from 'lucide-react';
import {
  AccentTheme,
  ActiveView,
  AppData,
  AppSettings,
  Habit,
  PlannerBlock,
  TaskItem,
  TriggeredReminder,
  WorkRecord,
} from './types';
import { formatDateHeading, getBlockDurationMinutes, getTodayKey, minutesToHHMM } from './utils/dates';
import { computeSnoozeTime, getDueReminders } from './utils/habits';
import { calculateDailyScore, generateProductivityTips } from './utils/analytics';
import {
  createEmptyData,
  createId,
  createSeedData,
  loadAppData,
  saveAppData,
  STORAGE_KEY,
} from './utils/storage';
import { playReminderChime } from './utils/audio';
import { MobileBottomNav, Sidebar } from './components/Sidebar';
import { WeekStrip } from './components/WeekStrip';
import { OverviewView } from './components/OverviewView';
import { TasksView } from './components/TasksView';
import { PlannerView } from './components/PlannerView';
import { HabitsView } from './components/HabitsView';
import { WorkLogView } from './components/WorkLogView';
import { AnalyticsView } from './components/AnalyticsView';
import { HabitModal } from './components/HabitModal';
import { QuickAddModal, QuickAddTab } from './components/QuickAddModal';
import { SettingsModal } from './components/SettingsModal';
import { ReminderToast } from './components/ReminderToast';
import { LockScreen } from './components/LockScreen';

const VIEW_TITLES: Record<ActiveView, string> = {
  overview: 'Home',
  tasks: 'My Tasks',
  planner: 'Daily Planner',
  habits: 'Habits',
  worklog: 'Work Log',
  analytics: 'Analytics',
};

function getCurrentHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

interface UndoState {
  label: string;
  snapshot: AppData;
}

export default function App() {
  const initialLoad = useMemo(() => loadAppData(), []);
  const [data, setData] = useState<AppData>(initialLoad.data);
  const [isLocked, setIsLocked] = useState<boolean>(Boolean(initialLoad.data.settings.pinLock?.enabled));
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const todayKey = useMemo(() => getTodayKey(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [nowHHMM, setNowHHMM] = useState<string>(() => getCurrentHHMM());

  const [quickAddTab, setQuickAddTab] = useState<QuickAddTab | null>(null);
  const [editingHabit, setEditingHabit] = useState<Habit | 'new' | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const [undoToast, setUndoToast] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const [noticeToast, setNoticeToast] = useState<string | null>(
    initialLoad.recoveredFromBackup ? 'Recovered your records from automatic backup.' : null
  );

  const [activeReminder, setActiveReminder] = useState<TriggeredReminder | null>(null);
  const dismissedRef = useRef<Set<string>>(new Set());
  const snoozedRef = useRef<Record<string, string>>({});

  // Sync themeMode (.dark on <html>) and accentTheme (data-accent on <html>)
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', data.settings.accentTheme || 'ember');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', data.settings.themeMode === 'dark' ? '#090705' : '#F5F2EE');
    }
  }, [data.settings.themeMode, data.settings.accentTheme]);

  // Persist every change with checksum + rolling backup
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Live cross-tab sync
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY && e.newValue) {
        const refreshed = loadAppData();
        setData(refreshed.data);
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Auto-hide backup recovery notice
  useEffect(() => {
    if (!noticeToast) return;
    const t = window.setTimeout(() => setNoticeToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [noticeToast]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (isLocked) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickAddTab('work');
      }
      if (e.key === 'Escape') {
        setQuickAddTab(null);
        setEditingHabit(null);
        setShowSettings(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLocked]);

  // Live habit reminder scheduler
  useEffect(() => {
    if (isLocked) return;
    const checkReminders = () => {
      const currentHHMM = getCurrentHHMM();
      setNowHHMM(currentHHMM);
      const liveToday = getTodayKey();
      const due = getDueReminders(
        data.habits,
        data.habitLogs,
        liveToday,
        currentHHMM,
        dismissedRef.current,
        snoozedRef.current
      );
      if (due.length > 0 && !activeReminder) {
        const next = due[0];
        setActiveReminder(next);
        if (data.settings.soundEnabled) playReminderChime();
        if (
          data.settings.browserNotificationsEnabled &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`Daymark · ${next.habitName}`, {
              body: `${next.label ? `${next.label} — ` : ''}Log +${next.stepAmount} ${next.unitLabel}`,
            });
          } catch {
            // Ignore sandboxed Notification errors
          }
        }
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 30_000);
    return () => window.clearInterval(timer);
  }, [isLocked, data.habits, data.habitLogs, data.settings.soundEnabled, data.settings.browserNotificationsEnabled, activeReminder]);

  const queueUndo = useCallback((label: string, snapshot: AppData) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast({ label, snapshot });
    undoTimerRef.current = window.setTimeout(() => setUndoToast(null), 5000);
  }, []);

  const selectedScore = useMemo(() => calculateDailyScore(data, selectedDate), [data, selectedDate]);
  const tips = useMemo(() => generateProductivityTips(data, selectedDate), [data, selectedDate]);

  const pendingTaskCount = useMemo(
    () => data.tasks.filter((t) => !t.completed && t.dueDate === selectedDate).length,
    [data.tasks, selectedDate]
  );

  const getScoreForDate = useCallback(
    (dk: string) => calculateDailyScore(data, dk).totalScore,
    [data]
  );

  // Handlers
  const handleAddWork = useCallback((record: Omit<WorkRecord, 'id' | 'createdAt'>) => {
    setData((prev) => ({
      ...prev,
      workRecords: [{ ...record, id: createId('wrk'), createdAt: Date.now() }, ...prev.workRecords],
    }));
  }, []);

  const handleUpdateWork = useCallback((recordId: string, patch: Partial<WorkRecord>) => {
    setData((prev) => ({
      ...prev,
      workRecords: prev.workRecords.map((r) => (r.id === recordId ? { ...r, ...patch } : r)),
    }));
  }, []);

  const handleDeleteWork = useCallback((recordId: string) => {
    setData((prev) => {
      queueUndo('Work record deleted', prev);
      return { ...prev, workRecords: prev.workRecords.filter((r) => r.id !== recordId) };
    });
  }, [queueUndo]);

  const handleAddTask = useCallback((task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => {
    setData((prev) => ({
      ...prev,
      tasks: [{ ...task, id: createId('tsk'), completed: false, createdAt: Date.now() }, ...prev.tasks],
    }));
  }, []);

  const handleUpdateTask = useCallback((taskId: string, patch: Partial<TaskItem>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    }));
  }, []);

  const handleToggleTask = useCallback((taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, completed: !t.completed, completedAt: !t.completed ? Date.now() : undefined }
          : t
      ),
    }));
  }, []);

  const handleDeleteTask = useCallback((taskId: string) => {
    setData((prev) => {
      queueUndo('Task deleted', prev);
      return { ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) };
    });
  }, [queueUndo]);

  const handleScheduleTask = useCallback(
    (task: TaskItem) => {
      const dur = task.estimatedMinutes ?? 45;
      const existing = data.plannerBlocks.filter((b) => b.date === selectedDate);
      const start = existing.length > 0 ? Math.min(21 * 60, 14 * 60 + existing.length * 30) : 15 * 60;
      const end = Math.min(23 * 60, start + dur);
      const block: PlannerBlock = {
        id: createId('blk'),
        date: selectedDate,
        title: task.title,
        category: task.category,
        startTime: minutesToHHMM(start),
        endTime: minutesToHHMM(end),
        completed: false,
        linkedTaskId: task.id,
      };
      setData((prev) => ({ ...prev, plannerBlocks: [...prev.plannerBlocks, block] }));
      setActiveView('planner');
    },
    [data.plannerBlocks, selectedDate]
  );

  const handleAddBlock = useCallback((block: Omit<PlannerBlock, 'id'>) => {
    setData((prev) => ({
      ...prev,
      plannerBlocks: [...prev.plannerBlocks, { ...block, id: createId('blk') }],
    }));
  }, []);

  const handleToggleBlock = useCallback((blockId: string, alsoLogWork: boolean = false) => {
    setData((prev) => {
      const target = prev.plannerBlocks.find((b) => b.id === blockId);
      if (!target) return prev;
      const nextCompleted = !target.completed;
      let workRecords = prev.workRecords;
      let loggedWorkId = target.loggedWorkId;

      if (nextCompleted && alsoLogWork && !loggedWorkId) {
        const dur = getBlockDurationMinutes(target.startTime, target.endTime) || 30;
        const newWork: WorkRecord = {
          id: createId('wrk'),
          date: target.date,
          title: target.title,
          category: target.category,
          durationMinutes: dur,
          startTime: target.startTime,
          endTime: target.endTime,
          focusRating: 4,
          notes: 'Auto-logged from completed Daily Planner block.',
          createdAt: Date.now(),
        };
        loggedWorkId = newWork.id;
        workRecords = [newWork, ...workRecords];
      }

      // Sync linked task completion seamlessly
      const tasks = target.linkedTaskId
        ? prev.tasks.map((t) =>
            t.id === target.linkedTaskId
              ? { ...t, completed: nextCompleted, completedAt: nextCompleted ? Date.now() : undefined }
              : t
          )
        : prev.tasks;

      return {
        ...prev,
        workRecords,
        tasks,
        plannerBlocks: prev.plannerBlocks.map((b) =>
          b.id === blockId ? { ...b, completed: nextCompleted, loggedWorkId } : b
        ),
      };
    });
  }, []);

  const handleDeleteBlock = useCallback((blockId: string) => {
    setData((prev) => {
      queueUndo('Planner block deleted', prev);
      return { ...prev, plannerBlocks: prev.plannerBlocks.filter((b) => b.id !== blockId) };
    });
  }, [queueUndo]);

  const handleSaveHabit = useCallback((saved: Habit) => {
    setData((prev) => {
      const exists = prev.habits.some((h) => h.id === saved.id);
      return {
        ...prev,
        habits: exists
          ? prev.habits.map((h) => (h.id === saved.id ? saved : h))
          : [...prev.habits, saved],
      };
    });
    setEditingHabit(null);
  }, []);

  const handleDeleteHabit = useCallback((habitId: string) => {
    setData((prev) => {
      queueUndo('Habit deleted', prev);
      const nextLogs = { ...prev.habitLogs };
      delete nextLogs[habitId];
      return {
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        habitLogs: nextLogs,
      };
    });
  }, [queueUndo]);

  const handleSetHabitValue = useCallback((habitId: string, dateKey: string, value: number) => {
    setData((prev) => ({
      ...prev,
      habitLogs: {
        ...prev.habitLogs,
        [habitId]: {
          ...(prev.habitLogs[habitId] ?? {}),
          [dateKey]: Math.max(0, value),
        },
      },
    }));
  }, []);

  const handleIncrementHabit = useCallback(
    (habit: Habit, delta: number) => {
      setData((prev) => {
        const current = prev.habitLogs[habit.id]?.[selectedDate] ?? 0;
        return {
          ...prev,
          habitLogs: {
            ...prev.habitLogs,
            [habit.id]: {
              ...(prev.habitLogs[habit.id] ?? {}),
              [selectedDate]: Number(Math.max(0, current + delta).toFixed(2)),
            },
          },
        };
      });
    },
    [selectedDate]
  );

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        themeMode: prev.settings.themeMode === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const handleSelectAccent = useCallback((accentTheme: AccentTheme) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, accentTheme } }));
  }, []);

  const handleTestReminder = useCallback(() => {
    const sample = data.habits.find((h) => !h.archived);
    if (!sample) return;
    setActiveReminder({
      key: `preview-${Date.now()}`,
      habitId: sample.id,
      habitName: sample.name,
      reminderId: 'preview',
      time: getCurrentHHMM(),
      label: sample.reminders[0]?.label || 'Scheduled check-in',
      stepAmount: sample.stepAmount,
      unitLabel: sample.unitLabel,
      currentValue: data.habitLogs[sample.id]?.[todayKey] ?? 0,
      dailyTarget: sample.dailyTarget,
      color: sample.color,
    });
    setShowSettings(false);
    if (data.settings.soundEnabled) playReminderChime();
  }, [data.habits, data.habitLogs, data.settings.soundEnabled, todayKey]);

  if (isLocked && data.settings.pinLock?.enabled) {
    return <LockScreen pinLock={data.settings.pinLock} onUnlock={() => setIsLocked(false)} />;
  }

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Desktop Sidebar */}
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenQuickAdd={() => setQuickAddTab('work')}
        onOpenSettings={() => setShowSettings(true)}
        pendingTaskCount={pendingTaskCount}
        themeMode={data.settings.themeMode}
        onToggleTheme={handleToggleTheme}
        accentTheme={data.settings.accentTheme}
        onSelectAccent={handleSelectAccent}
      />

      {/* Mobile Compact Header */}
      <header className="dm-glass sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4 lg:hidden">
        <span className="text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
          Daymark
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={`Switch to ${data.settings.themeMode === 'dark' ? 'light' : 'dark'} mode`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--hover-tint)]"
          >
            {data.settings.themeMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Open settings and security"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--hover-tint)]"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setQuickAddTab('work')}
            aria-label="Quick add entry"
            className="dm-subtle-btn flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} style={{ color: 'var(--accent)' }} />
            <span>Add</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="min-h-dvh px-4 pb-24 pt-5 sm:px-6 lg:ml-64 lg:px-10 lg:pb-12 lg:pt-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {formatDateHeading(selectedDate, todayKey)}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              {activeView !== 'worklog' ? (
                <button
                  type="button"
                  onClick={() => setActiveView('worklog')}
                  className="dm-subtle-btn h-9 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap"
                  style={{ color: 'var(--accent)' }}
                >
                  Work Log →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveView('overview')}
                  className="dm-subtle-btn h-9 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap"
                  style={{ color: 'var(--accent)' }}
                >
                  ← Home
                </button>
              )}
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={() => setQuickAddTab(activeView === 'tasks' ? 'task' : activeView === 'planner' ? 'block' : 'work')}
                className="dm-subtle-btn flex h-10 items-center gap-2 rounded-2xl px-4 text-xs font-semibold whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Log Entry</span>
              </button>
            </div>
          </div>

          {/* Invisible-Scrollbar Smooth Horizontal Date Strip */}
          <div className="dm-card rounded-[26px] px-2 py-2 sm:px-3">
            <WeekStrip
              selectedDate={selectedDate}
              todayKey={todayKey}
              onSelectDate={setSelectedDate}
              getDayScore={getScoreForDate}
            />
          </div>

          {/* Screens (remount key triggers smooth compositor fade-up) */}
          <div key={activeView}>
            {activeView === 'overview' && (
              <OverviewView
                data={data}
                selectedDate={selectedDate}
                todayKey={todayKey}
                nowHHMM={nowHHMM}
                score={selectedScore}
                tips={tips}
                onNavigate={setActiveView}
                onToggleTask={handleToggleTask}
                onToggleBlock={(id) => handleToggleBlock(id, true)}
                onIncrementHabit={handleIncrementHabit}
                onOpenQuickAdd={(tab) => setQuickAddTab(tab ?? 'work')}
              />
            )}

            {activeView === 'tasks' && (
              <TasksView
                tasks={data.tasks}
                selectedDate={selectedDate}
                onAddTask={handleAddTask}
                onUpdateTask={handleUpdateTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onScheduleTask={handleScheduleTask}
              />
            )}

            {activeView === 'planner' && (
              <PlannerView
                blocks={data.plannerBlocks}
                tasks={data.tasks}
                selectedDate={selectedDate}
                todayKey={todayKey}
                nowHHMM={nowHHMM}
                onAddBlock={handleAddBlock}
                onToggleBlock={handleToggleBlock}
                onDeleteBlock={handleDeleteBlock}
              />
            )}

            {activeView === 'habits' && (
              <HabitsView
                habits={data.habits}
                habitLogs={data.habitLogs}
                selectedDate={selectedDate}
                onCreateHabit={() => setEditingHabit('new')}
                onEditHabit={(habit) => setEditingHabit(habit)}
                onDeleteHabit={handleDeleteHabit}
                onSetHabitValue={handleSetHabitValue}
              />
            )}

            {activeView === 'worklog' && (
              <WorkLogView
                records={data.workRecords}
                selectedDate={selectedDate}
                onAddRecord={handleAddWork}
                onUpdateRecord={handleUpdateWork}
                onDeleteRecord={handleDeleteWork}
              />
            )}

            {activeView === 'analytics' && (
              <AnalyticsView
                data={data}
                selectedDate={selectedDate}
                todayScore={selectedScore}
                tips={tips}
                onNavigate={setActiveView}
              />
            )}
          </div>
        </div>
      </main>

      <MobileBottomNav activeView={activeView} onSelectView={setActiveView} />

      {/* Undo Delete Toast */}
      {undoToast && (
        <div
          role="status"
          className="animate-slide-down dm-glass fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[var(--border-strong)] px-4 py-2.5 shadow-xl lg:bottom-6"
        >
          <span className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
            {undoToast.label}
          </span>
          <button
            type="button"
            onClick={() => {
              setData(undoToast.snapshot);
              setUndoToast(null);
            }}
            className="flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-ink)] whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" />
            Undo
          </button>
        </div>
      )}

      {/* Backup recovery notice */}
      {noticeToast && (
        <div
          role="status"
          className="animate-slide-down dm-glass fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-2xl border border-[var(--border-strong)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-xl"
        >
          {noticeToast}
        </div>
      )}

      {/* Modals */}
      {quickAddTab && (
        <QuickAddModal
          initialTab={quickAddTab}
          selectedDate={selectedDate}
          onAddWork={handleAddWork}
          onAddTask={handleAddTask}
          onAddBlock={handleAddBlock}
          onClose={() => setQuickAddTab(null)}
        />
      )}

      {editingHabit && (
        <HabitModal
          habit={editingHabit === 'new' ? null : editingHabit}
          todayKey={todayKey}
          onSave={handleSaveHabit}
          onClose={() => setEditingHabit(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          data={data}
          onUpdateSettings={handleUpdateSettings}
          onImportData={(imported) => setData(imported)}
          onResetDemo={() => setData({ ...createSeedData(todayKey), settings: data.settings })}
          onClearAll={() => setData({ ...createEmptyData(), settings: data.settings })}
          onTestReminder={handleTestReminder}
          onLockNow={() => {
            setShowSettings(false);
            setIsLocked(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {activeReminder && (
        <ReminderToast
          reminder={activeReminder}
          onLogStep={(rem) => {
            const habit = data.habits.find((h) => h.id === rem.habitId);
            if (habit) {
              const curr = data.habitLogs[habit.id]?.[todayKey] ?? 0;
              handleSetHabitValue(habit.id, todayKey, Number((curr + habit.stepAmount).toFixed(2)));
            }
            dismissedRef.current.add(rem.key);
            setActiveReminder(null);
          }}
          onSnooze={(rem) => {
            snoozedRef.current[rem.key] = computeSnoozeTime(getCurrentHHMM(), 10);
            setActiveReminder(null);
          }}
          onDismiss={(rem) => {
            dismissedRef.current.add(rem.key);
            setActiveReminder(null);
          }}
        />
      )}
    </div>
  );
}
