import {
  AccentTheme,
  AppData,
  Category,
  Habit,
  HabitColor,
  HabitLogs,
  HabitUnitKind,
  PlannerBlock,
  Priority,
  TaskItem,
  ThemeMode,
  WorkRecord,
} from '../types';
import { addDays, getTodayKey } from './dates';
import { computeChecksum, escapeCsvCell, isValidDateKey, isValidTimeHHMM, sanitizeNumber, sanitizeText } from './security';

export const STORAGE_KEY = 'daymark.app.v2';
const LEGACY_STORAGE_KEY = 'daymark.app.v1';
const BACKUP_STORAGE_KEY = 'daymark.backup.v2';

const VALID_CATEGORIES = new Set<Category>(['Study', 'Work', 'Health', 'Reading', 'Creative', 'Personal']);
const VALID_PRIORITIES = new Set<Priority>(['high', 'medium', 'low']);
const VALID_UNIT_KINDS = new Set<HabitUnitKind>(['time', 'pages', 'volume', 'count', 'distance', 'custom']);
const VALID_ACCENTS = new Set<AccentTheme>(['ember', 'amber', 'cobalt', 'jade', 'violet', 'coral']);
const VALID_THEMES = new Set<ThemeMode>(['dark', 'light']);

interface Envelope {
  checksum: string;
  savedAt: number;
  data: AppData;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyData(): AppData {
  return {
    workRecords: [],
    tasks: [],
    plannerBlocks: [],
    habits: [],
    habitLogs: {},
    settings: {
      dailyFocusGoalMinutes: 180,
      soundEnabled: true,
      browserNotificationsEnabled: false,
      displayName: 'Personal',
      themeMode: 'dark',
      accentTheme: 'ember',
    },
    version: 2,
    updatedAt: Date.now(),
  };
}

export function createSeedData(todayKey: string = getTodayKey()): AppData {
  const habits: Habit[] = [
    {
      id: 'hab-english',
      name: 'Study English',
      category: 'Study',
      unitKind: 'time',
      unitLabel: 'min',
      dailyTarget: 45,
      stepAmount: 15,
      color: '#FF6B1A',
      reminders: [
        { id: 'rem-eng-1', time: '07:30', days: [1, 2, 3, 4, 5], enabled: true, label: 'Morning vocabulary' },
        { id: 'rem-eng-2', time: '19:30', days: [0, 1, 2, 3, 4, 5, 6], enabled: true, label: 'Listening practice' },
      ],
      createdAt: addDays(todayKey, -21),
    },
    {
      id: 'hab-reading',
      name: 'Read a Book',
      category: 'Reading',
      unitKind: 'pages',
      unitLabel: 'pages',
      dailyTarget: 20,
      stepAmount: 5,
      color: '#FF9F0A',
      reminders: [
        { id: 'rem-read-1', time: '21:30', days: [0, 1, 2, 3, 4, 5, 6], enabled: true, label: 'Wind-down reading' },
      ],
      createdAt: addDays(todayKey, -21),
    },
    {
      id: 'hab-water',
      name: 'Drink Water',
      category: 'Health',
      unitKind: 'volume',
      unitLabel: 'ml',
      dailyTarget: 2500,
      stepAmount: 250,
      color: '#64D2FF',
      reminders: [
        { id: 'rem-water-1', time: '09:00', days: [0, 1, 2, 3, 4, 5, 6], enabled: true, label: 'Morning glass' },
        { id: 'rem-water-2', time: '13:00', days: [0, 1, 2, 3, 4, 5, 6], enabled: true, label: 'Midday refill' },
        { id: 'rem-water-3', time: '17:00', days: [0, 1, 2, 3, 4, 5, 6], enabled: true, label: 'Afternoon hydration' },
      ],
      createdAt: addDays(todayKey, -21),
    },
    {
      id: 'hab-walk',
      name: 'Brisk Walk',
      category: 'Health',
      unitKind: 'distance',
      unitLabel: 'km',
      dailyTarget: 4,
      stepAmount: 1,
      color: '#30D158',
      reminders: [
        { id: 'rem-walk-1', time: '18:00', days: [1, 2, 3, 4, 5, 6], enabled: true, label: 'Evening reset' },
      ],
      createdAt: addDays(todayKey, -18),
    },
  ];

  const englishSeries = [30, 45, 60, 45, 45, 30, 45, 60, 45, 15, 45, 45, 30, 45];
  const readingSeries = [15, 25, 20, 20, 10, 20, 30, 20, 20, 15, 20, 25, 15, 20];
  const waterSeries = [1750, 2500, 2500, 2750, 2500, 2250, 2500, 2500, 2000, 2500, 2250, 2500, 2500, 2000];
  const walkSeries = [2, 4, 5, 4, 3, 4, 0, 4, 4, 2, 3, 5, 4, 2];

  const habitLogs: HabitLogs = {
    'hab-english': {},
    'hab-reading': {},
    'hab-water': {},
    'hab-walk': {},
  };

  for (let offset = 0; offset < 14; offset++) {
    const dk = addDays(todayKey, -offset);
    habitLogs['hab-english'][dk] = englishSeries[offset];
    habitLogs['hab-reading'][dk] = readingSeries[offset];
    habitLogs['hab-water'][dk] = waterSeries[offset];
    habitLogs['hab-walk'][dk] = walkSeries[offset];
  }

  const workRecords: WorkRecord[] = [
    {
      id: 'wrk-t1',
      date: todayKey,
      title: 'Deep architecture & sprint planning',
      category: 'Work',
      durationMinutes: 65,
      startTime: '09:00',
      endTime: '10:05',
      focusRating: 5,
      notes: 'Mapped milestones for the next two weeks and cleared blockers.',
      createdAt: Date.now() - 1000 * 60 * 180,
    },
    {
      id: 'wrk-t2',
      date: todayKey,
      title: 'English grammar & speaking drill',
      category: 'Study',
      durationMinutes: 30,
      startTime: '07:35',
      endTime: '08:05',
      focusRating: 4,
      notes: 'Reviewed conditional clauses and shadowed 10 minutes of audio.',
      createdAt: Date.now() - 1000 * 60 * 260,
    },
    {
      id: 'wrk-t3',
      date: todayKey,
      title: 'Read Atomic Habits — Chapter 7',
      category: 'Reading',
      durationMinutes: 25,
      startTime: '12:30',
      endTime: '12:55',
      focusRating: 4,
      notes: 'Completed 15 pages and highlighted key environment-design ideas.',
      createdAt: Date.now() - 1000 * 60 * 90,
    },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].flatMap((offset, i) => {
      const dk = addDays(todayKey, -offset);
      const workMins = [95, 120, 75, 110, 60, 130, 50, 100, 85, 115, 70, 90, 80][i];
      const studyMins = [45, 60, 30, 45, 40, 50, 25, 45, 35, 60, 30, 45, 40][i];
      return [
        {
          id: `wrk-p-${offset}-a`,
          date: dk,
          title: [
            'Frontend component refactor',
            'Database schema review',
            'Weekly progress audit',
            'API integration sprint',
            'Client feedback notes',
            'Product prototype polish',
            'Weekend knowledge review',
            'System debugging session',
            'Design token cleanup',
            'Feature spec drafting',
            'Code review backlog',
            'Quarterly goal review',
            'Analytics query tuning',
          ][i],
          category: (i % 3 === 0 ? 'Work' : i % 3 === 1 ? 'Creative' : 'Work') as Category,
          durationMinutes: workMins,
          startTime: i % 2 === 0 ? '09:30' : '10:00',
          endTime: i % 2 === 0 ? '11:05' : '12:00',
          focusRating: (i % 4 === 0 ? 5 : i % 3 === 0 ? 3 : 4) as 1 | 2 | 3 | 4 | 5,
          notes: 'Steady deep focus block with notifications silenced.',
          createdAt: Date.now() - offset * 86400000,
        },
        {
          id: `wrk-p-${offset}-b`,
          date: dk,
          title: i % 2 === 0 ? 'English listening & notes' : 'Book reading & summary',
          category: (i % 2 === 0 ? 'Study' : 'Reading') as Category,
          durationMinutes: studyMins,
          startTime: i % 2 === 0 ? '07:45' : '20:45',
          endTime: i % 2 === 0 ? '08:30' : '21:30',
          focusRating: (i % 2 === 0 ? 4 : 5) as 1 | 2 | 3 | 4 | 5,
          notes: 'Consistent daily learning habit session.',
          createdAt: Date.now() - offset * 86400000 + 3600000,
        },
      ];
    }),
  ];

  const tasks: TaskItem[] = [
    {
      id: 'tsk-1',
      title: 'Finalize Q1 project roadmap summary',
      category: 'Work',
      priority: 'high',
      dueDate: todayKey,
      completed: false,
      estimatedMinutes: 45,
      notes: 'Include timeline milestones and dependency risks.',
      createdAt: Date.now() - 5000000,
    },
    {
      id: 'tsk-2',
      title: 'Complete 15 more min of English speaking',
      category: 'Study',
      priority: 'high',
      dueDate: todayKey,
      completed: false,
      estimatedMinutes: 15,
      createdAt: Date.now() - 4000000,
    },
    {
      id: 'tsk-3',
      title: 'Reply to mentor review email',
      category: 'Work',
      priority: 'medium',
      dueDate: todayKey,
      completed: true,
      completedAt: Date.now() - 1800000,
      estimatedMinutes: 15,
      createdAt: Date.now() - 6000000,
    },
    {
      id: 'tsk-4',
      title: 'Prepare tomorrow morning study cards',
      category: 'Study',
      priority: 'medium',
      dueDate: todayKey,
      completed: true,
      completedAt: Date.now() - 900000,
      estimatedMinutes: 20,
      createdAt: Date.now() - 5500000,
    },
    {
      id: 'tsk-5',
      title: 'Read 5 more pages before bed',
      category: 'Reading',
      priority: 'low',
      dueDate: todayKey,
      completed: false,
      estimatedMinutes: 15,
      createdAt: Date.now() - 3000000,
    },
    {
      id: 'tsk-6',
      title: 'Organize desk & weekly backups',
      category: 'Personal',
      priority: 'low',
      dueDate: addDays(todayKey, 1),
      completed: false,
      estimatedMinutes: 25,
      createdAt: Date.now() - 2000000,
    },
    ...[1, 2, 3, 4, 5, 6].flatMap((offset) => [
      {
        id: `tsk-h-${offset}-1`,
        title: `Completed priority sprint ${offset}`,
        category: 'Work' as const,
        priority: 'high' as const,
        dueDate: addDays(todayKey, -offset),
        completed: true,
        createdAt: Date.now() - offset * 86400000,
      },
      {
        id: `tsk-h-${offset}-2`,
        title: `Daily study checkpoint ${offset}`,
        category: 'Study' as const,
        priority: 'medium' as const,
        dueDate: addDays(todayKey, -offset),
        completed: offset !== 2,
        createdAt: Date.now() - offset * 86400000,
      },
    ]),
  ];

  const plannerBlocks: PlannerBlock[] = [
    {
      id: 'blk-1',
      date: todayKey,
      title: 'English vocabulary & listening',
      category: 'Study',
      startTime: '07:30',
      endTime: '08:15',
      completed: true,
    },
    {
      id: 'blk-2',
      date: todayKey,
      title: 'Architecture & sprint planning',
      category: 'Work',
      startTime: '09:00',
      endTime: '10:30',
      completed: true,
    },
    {
      id: 'blk-3',
      date: todayKey,
      title: 'Lunch & reading break',
      category: 'Reading',
      startTime: '12:30',
      endTime: '13:15',
      completed: true,
    },
    {
      id: 'blk-4',
      date: todayKey,
      title: 'Finalize Q1 roadmap summary',
      category: 'Work',
      startTime: '14:30',
      endTime: '15:30',
      completed: false,
      linkedTaskId: 'tsk-1',
    },
    {
      id: 'blk-5',
      date: todayKey,
      title: 'Evening brisk walk',
      category: 'Health',
      startTime: '18:00',
      endTime: '18:45',
      completed: false,
    },
    {
      id: 'blk-6',
      date: todayKey,
      title: 'Evening English practice & reading',
      category: 'Study',
      startTime: '20:30',
      endTime: '21:30',
      completed: false,
    },
    ...[1, 2, 3, 4, 5].flatMap((offset) => [
      {
        id: `blk-h-${offset}-1`,
        date: addDays(todayKey, -offset),
        title: 'Morning focus block',
        category: 'Work' as const,
        startTime: '09:00',
        endTime: '10:30',
        completed: true,
      },
      {
        id: `blk-h-${offset}-2`,
        date: addDays(todayKey, -offset),
        title: 'Afternoon review',
        category: 'Study' as const,
        startTime: '15:00',
        endTime: '16:00',
        completed: offset !== 3,
      },
    ]),
  ];

  return {
    workRecords,
    tasks,
    plannerBlocks,
    habits,
    habitLogs,
    settings: {
      dailyFocusGoalMinutes: 180,
      soundEnabled: true,
      browserNotificationsEnabled: false,
      displayName: 'Personal',
      themeMode: 'dark',
      accentTheme: 'ember',
    },
    version: 2,
    updatedAt: Date.now(),
  };
}

function sanitizeAppData(parsed: Partial<AppData>): AppData {
  const workRecords: WorkRecord[] = Array.isArray(parsed.workRecords)
    ? parsed.workRecords
        .filter((w) => w && typeof w === 'object' && isValidDateKey(w.date))
        .slice(0, 5000)
        .map((w) => ({
          id: sanitizeText(w.id, 64) || createId('wrk'),
          date: w.date,
          title: sanitizeText(w.title, 140) || 'Untitled session',
          category: VALID_CATEGORIES.has(w.category) ? w.category : 'Work',
          durationMinutes: Math.round(sanitizeNumber(w.durationMinutes, 30, 1, 720)),
          startTime: isValidTimeHHMM(w.startTime) ? w.startTime : undefined,
          endTime: isValidTimeHHMM(w.endTime) ? w.endTime : undefined,
          focusRating: Math.round(sanitizeNumber(w.focusRating, 4, 1, 5)) as 1 | 2 | 3 | 4 | 5,
          notes: sanitizeText(w.notes, 500),
          createdAt: sanitizeNumber(w.createdAt, Date.now(), 0, Number.MAX_SAFE_INTEGER),
        }))
    : [];

  const tasks: TaskItem[] = Array.isArray(parsed.tasks)
    ? parsed.tasks
        .filter((t) => t && typeof t === 'object' && isValidDateKey(t.dueDate))
        .slice(0, 5000)
        .map((t) => ({
          id: sanitizeText(t.id, 64) || createId('tsk'),
          title: sanitizeText(t.title, 140) || 'Untitled task',
          category: VALID_CATEGORIES.has(t.category) ? t.category : 'Work',
          priority: VALID_PRIORITIES.has(t.priority) ? t.priority : 'medium',
          dueDate: t.dueDate,
          completed: Boolean(t.completed),
          completedAt: typeof t.completedAt === 'number' ? t.completedAt : undefined,
          estimatedMinutes:
            t.estimatedMinutes !== undefined
              ? Math.round(sanitizeNumber(t.estimatedMinutes, 30, 1, 480))
              : undefined,
          notes: t.notes ? sanitizeText(t.notes, 400) : undefined,
          createdAt: sanitizeNumber(t.createdAt, Date.now(), 0, Number.MAX_SAFE_INTEGER),
        }))
    : [];

  const plannerBlocks: PlannerBlock[] = Array.isArray(parsed.plannerBlocks)
    ? parsed.plannerBlocks
        .filter((b) => b && typeof b === 'object' && isValidDateKey(b.date) && isValidTimeHHMM(b.startTime) && isValidTimeHHMM(b.endTime))
        .slice(0, 5000)
        .map((b) => ({
          id: sanitizeText(b.id, 64) || createId('blk'),
          date: b.date,
          title: sanitizeText(b.title, 120) || 'Planned block',
          category: VALID_CATEGORIES.has(b.category) ? b.category : 'Work',
          startTime: b.startTime,
          endTime: b.endTime,
          completed: Boolean(b.completed),
          linkedTaskId: b.linkedTaskId ? sanitizeText(b.linkedTaskId, 64) : undefined,
          loggedWorkId: b.loggedWorkId ? sanitizeText(b.loggedWorkId, 64) : undefined,
          notes: b.notes ? sanitizeText(b.notes, 400) : undefined,
        }))
    : [];

  const habits: Habit[] = Array.isArray(parsed.habits)
    ? parsed.habits
        .filter((h) => h && typeof h === 'object' && sanitizeText(h.name, 60))
        .slice(0, 100)
        .map((h) => ({
          id: sanitizeText(h.id, 64) || createId('hab'),
          name: sanitizeText(h.name, 60),
          category: VALID_CATEGORIES.has(h.category) ? h.category : 'Personal',
          unitKind: VALID_UNIT_KINDS.has(h.unitKind) ? h.unitKind : 'custom',
          unitLabel: sanitizeText(h.unitLabel, 20) || 'units',
          dailyTarget: sanitizeNumber(h.dailyTarget, 1, 0.1, 100000),
          stepAmount: sanitizeNumber(h.stepAmount, 1, 0.1, 100000),
          color: (typeof h.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(h.color) ? h.color : '#FF6B1A') as HabitColor,
          reminders: Array.isArray(h.reminders)
            ? h.reminders
                .filter((r) => r && typeof r === 'object' && isValidTimeHHMM(r.time))
                .slice(0, 12)
                .map((r) => ({
                  id: sanitizeText(r.id, 64) || createId('rem'),
                  time: r.time,
                  days: Array.isArray(r.days)
                    ? [...new Set(r.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))]
                    : [0, 1, 2, 3, 4, 5, 6],
                  enabled: Boolean(r.enabled),
                  label: r.label ? sanitizeText(r.label, 40) : undefined,
                }))
            : [],
          archived: Boolean(h.archived),
          createdAt: isValidDateKey(h.createdAt) ? h.createdAt : getTodayKey(),
        }))
    : [];

  const habitLogs: HabitLogs = {};
  if (parsed.habitLogs && typeof parsed.habitLogs === 'object') {
    for (const [habId, entries] of Object.entries(parsed.habitLogs)) {
      if (!entries || typeof entries !== 'object') continue;
      const safeHabId = sanitizeText(habId, 64);
      habitLogs[safeHabId] = {};
      for (const [dk, val] of Object.entries(entries)) {
        if (isValidDateKey(dk)) {
          habitLogs[safeHabId][dk] = sanitizeNumber(val, 0, 0, 1000000);
        }
      }
    }
  }

  const rawSettings = parsed.settings ?? ({} as Partial<AppData['settings']>);
  const pinLock =
    rawSettings.pinLock &&
    typeof rawSettings.pinLock === 'object' &&
    rawSettings.pinLock.enabled &&
    typeof rawSettings.pinLock.salt === 'string' &&
    typeof rawSettings.pinLock.hash === 'string'
      ? {
          enabled: true,
          salt: rawSettings.pinLock.salt.slice(0, 64),
          hash: rawSettings.pinLock.hash.slice(0, 128),
        }
      : undefined;

  return {
    workRecords,
    tasks,
    plannerBlocks,
    habits,
    habitLogs,
    settings: {
      dailyFocusGoalMinutes: Math.round(sanitizeNumber(rawSettings.dailyFocusGoalMinutes, 180, 30, 720)),
      soundEnabled: Boolean(rawSettings.soundEnabled ?? true),
      browserNotificationsEnabled: Boolean(rawSettings.browserNotificationsEnabled ?? false),
      displayName: sanitizeText(rawSettings.displayName, 40) || 'Personal',
      themeMode: VALID_THEMES.has(rawSettings.themeMode as ThemeMode) ? (rawSettings.themeMode as ThemeMode) : 'dark',
      accentTheme: VALID_ACCENTS.has(rawSettings.accentTheme as AccentTheme) ? (rawSettings.accentTheme as AccentTheme) : 'ember',
      pinLock,
    },
    version: 2,
    updatedAt: sanitizeNumber(parsed.updatedAt, Date.now(), 0, Number.MAX_SAFE_INTEGER),
  };
}

function readEnvelope(raw: string | null): AppData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Envelope>;
    if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.checksum !== 'string') {
      return null;
    }
    const serialized = JSON.stringify(parsed.data);
    if (computeChecksum(serialized) !== parsed.checksum) {
      return null;
    }
    return sanitizeAppData(parsed.data);
  } catch {
    return null;
  }
}

export function loadAppData(): { data: AppData; recoveredFromBackup: boolean } {
  try {
    const primary = readEnvelope(window.localStorage.getItem(STORAGE_KEY));
    if (primary) return { data: primary, recoveredFromBackup: false };

    // Attempt recovery from rolling backup snapshot
    const backup = readEnvelope(window.localStorage.getItem(BACKUP_STORAGE_KEY));
    if (backup) {
      saveAppData(backup);
      return { data: backup, recoveredFromBackup: true };
    }

    // Attempt seamless migration from v1
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as Partial<AppData>;
      if (legacyParsed && typeof legacyParsed === 'object' && Array.isArray(legacyParsed.habits)) {
        const migrated = sanitizeAppData(legacyParsed);
        saveAppData(migrated);
        return { data: migrated, recoveredFromBackup: false };
      }
    }

    const seed = createSeedData();
    saveAppData(seed);
    return { data: seed, recoveredFromBackup: false };
  } catch {
    return { data: createSeedData(), recoveredFromBackup: false };
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    const stamped: AppData = { ...data, version: 2, updatedAt: Date.now() };
    const serialized = JSON.stringify(stamped);
    const envelope: Envelope = {
      checksum: computeChecksum(serialized),
      savedAt: stamped.updatedAt ?? Date.now(),
      data: stamped,
    };
    const encoded = JSON.stringify(envelope);

    // Promote current valid primary to rolling backup before overwriting
    const prev = window.localStorage.getItem(STORAGE_KEY);
    if (prev && readEnvelope(prev)) {
      window.localStorage.setItem(BACKUP_STORAGE_KEY, prev);
    }

    window.localStorage.setItem(STORAGE_KEY, encoded);
    return true;
  } catch {
    return false;
  }
}

export function validateImportedData(rawJson: string): AppData | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<AppData & { data?: Partial<AppData> }>;
    const candidate = parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object'
      ? parsed.data
      : parsed;
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      !Array.isArray(candidate.workRecords) ||
      !Array.isArray(candidate.tasks) ||
      !Array.isArray(candidate.plannerBlocks) ||
      !Array.isArray(candidate.habits)
    ) {
      return null;
    }
    return sanitizeAppData(candidate);
  } catch {
    return null;
  }
}

export function exportWorkRecordsCsv(data: AppData): string {
  const header = ['Date', 'Title', 'Category', 'Duration (min)', 'Start Time', 'Focus Rating', 'Notes'].join(',');
  const rows = [...data.workRecords]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((r) =>
      [
        escapeCsvCell(r.date),
        escapeCsvCell(r.title),
        escapeCsvCell(r.category),
        escapeCsvCell(r.durationMinutes),
        escapeCsvCell(r.startTime ?? ''),
        escapeCsvCell(r.focusRating),
        escapeCsvCell(r.notes),
      ].join(',')
    );
  return [header, ...rows].join('\n');
}
