export type ActiveView = 'overview' | 'tasks' | 'planner' | 'habits' | 'worklog' | 'analytics';

export type Category = 'Study' | 'Work' | 'Health' | 'Reading' | 'Creative' | 'Personal';

export type Priority = 'high' | 'medium' | 'low';

export type ThemeMode = 'dark' | 'light';

export type AccentTheme = 'ember' | 'amber' | 'cobalt' | 'jade' | 'violet' | 'coral';

export type HabitUnitKind = 'time' | 'pages' | 'volume' | 'count' | 'distance' | 'custom';

export type HabitColor =
  | '#FF6B1A'
  | '#0A84FF'
  | '#30D158'
  | '#FF9F0A'
  | '#64D2FF'
  | '#8B5CF6'
  | '#5E5CE6'
  | '#F43F5E'
  | '#FF375F';

export interface WorkRecord {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: Category;
  durationMinutes: number;
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  focusRating: 1 | 2 | 3 | 4 | 5;
  notes: string;
  createdAt: number;
}

export interface TaskItem {
  id: string;
  title: string;
  category: Category;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: number;
  estimatedMinutes?: number;
  notes?: string;
  createdAt: number;
}

export interface PlannerBlock {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: Category;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  completed: boolean;
  linkedTaskId?: string;
  loggedWorkId?: string;
  notes?: string;
}

export interface HabitReminder {
  id: string;
  time: string; // HH:mm (24h)
  days: number[]; // 0=Sun .. 6=Sat
  enabled: boolean;
  label?: string;
}

export interface Habit {
  id: string;
  name: string;
  category: Category;
  unitKind: HabitUnitKind;
  unitLabel: string;
  dailyTarget: number;
  stepAmount: number;
  color: HabitColor;
  reminders: HabitReminder[];
  archived?: boolean;
  createdAt: string; // YYYY-MM-DD
}

export type HabitLogs = Record<string, Record<string, number>>;

export interface PinLockConfig {
  enabled: boolean;
  salt: string;
  hash: string; // Salted SHA-256 hex digest (never plaintext)
}

export interface AppSettings {
  dailyFocusGoalMinutes: number;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  displayName: string;
  themeMode: ThemeMode;
  accentTheme: AccentTheme;
  pinLock?: PinLockConfig;
}

export interface AppData {
  workRecords: WorkRecord[];
  tasks: TaskItem[];
  plannerBlocks: PlannerBlock[];
  habits: Habit[];
  habitLogs: HabitLogs;
  settings: AppSettings;
  version: number;
  updatedAt?: number;
}

export interface DailyScoreBreakdown {
  date: string;
  totalScore: number; // 0..100
  label: 'Peak Day' | 'Strong Day' | 'Steady Day' | 'Light Day' | 'No Activity';
  focusScore: number;
  tasksScore: number;
  plannerScore: number;
  habitsScore: number;
  focusMinutes: number;
  focusGoalMinutes: number;
  tasksCompleted: number;
  tasksTotal: number;
  blocksCompleted: number;
  blocksTotal: number;
  habitsMet: number;
  habitsTotal: number;
  avgFocusRating: number;
}

export interface ProductivityTip {
  id: string;
  title: string;
  detail: string;
  category: 'Focus' | 'Habits' | 'Planner' | 'Tasks' | 'Streak';
  impact: 'High' | 'Medium';
  targetView: ActiveView;
}

export interface TriggeredReminder {
  key: string;
  habitId: string;
  habitName: string;
  reminderId: string;
  time: string;
  label?: string;
  stepAmount: number;
  unitLabel: string;
  currentValue: number;
  dailyTarget: number;
  color: HabitColor;
}
