import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, formatDuration, getBlockDurationMinutes, getWeekDates, parseTimeToMinutes } from './dates';
import {
  formatHabitValue,
  formatReminderDays,
  getDueReminders,
  getHabitProgressForDate,
  getHabitStreakStats,
} from './habits';
import {
  calculateCategoryBreakdown,
  calculateDailyScore,
  calculatePeakWindow,
  detectBlockOverlaps,
  generateProductivityTips,
} from './analytics';
import { createEmptyData, createSeedData, exportWorkRecordsCsv, validateImportedData } from './storage';
import { computeChecksum, escapeCsvCell, hashPin, sanitizeText, verifyPin } from './security';
import { getReadableInk } from './theme';
import { Habit, PlannerBlock } from '../types';

test('date helpers compute week ranges and durations accurately', () => {
  const week = getWeekDates('2026-12-22'); // Tuesday
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-12-21'); // Monday
  assert.equal(week[6], '2026-12-27'); // Sunday
  assert.equal(parseTimeToMinutes('09:45'), 585);
  assert.equal(getBlockDurationMinutes('09:30', '11:00'), 90);
  assert.equal(formatDuration(135), '2h 15m');
  assert.equal(formatDuration(45), '45m');
});

test('formatHabitValue handles time, pages, ml/L, and singular units', () => {
  assert.equal(formatHabitValue(45, 'min', 'time'), '45 min');
  assert.equal(formatHabitValue(75, 'min', 'time'), '1 hr 15 min');
  assert.equal(formatHabitValue(120, 'min', 'time'), '2 hr');
  assert.equal(formatHabitValue(1, 'pages', 'pages'), '1 page');
  assert.equal(formatHabitValue(15, 'pages', 'pages'), '15 pages');
  assert.equal(formatHabitValue(500, 'ml', 'volume'), '500 ml');
  assert.equal(formatHabitValue(2500, 'ml', 'volume'), '2.5 L');
  assert.equal(formatHabitValue(1, 'glasses', 'count'), '1 glass');
  assert.equal(formatHabitValue(8, 'glasses', 'count'), '8 glasses');
});

test('habit streaks preserve active streak ending yesterday and compute best streak', () => {
  const habit: Habit = {
    id: 'h1',
    name: 'Read',
    category: 'Reading',
    unitKind: 'pages',
    unitLabel: 'pages',
    dailyTarget: 15,
    stepAmount: 5,
    color: '#FF9F0A',
    reminders: [],
    createdAt: '2026-12-01',
  };
  const today = '2026-12-22';
  const logs = {
    h1: {
      [addDays(today, -1)]: 20,
      [addDays(today, -2)]: 15,
      [addDays(today, -3)]: 18,
      // Gap at -4
      [addDays(today, -5)]: 15,
      [addDays(today, -6)]: 15,
      [addDays(today, -7)]: 15,
      [addDays(today, -8)]: 15,
    },
  };
  const stats = getHabitStreakStats(habit, logs, today);
  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.bestStreak, 4);

  const progress = getHabitProgressForDate(habit, logs, today);
  assert.equal(progress.value, 0);
  assert.equal(progress.isComplete, false);
});

test('multi-time habit reminders match day, time window, and ignore completed habits', () => {
  const today = '2026-12-22'; // Tuesday = 2
  const habits: Habit[] = [
    {
      id: 'h-water',
      name: 'Drink Water',
      category: 'Health',
      unitKind: 'volume',
      unitLabel: 'ml',
      dailyTarget: 2000,
      stepAmount: 250,
      color: '#64D2FF',
      reminders: [
        { id: 'r1', time: '09:00', days: [2], enabled: true, label: 'Morning' },
        { id: 'r2', time: '14:00', days: [2], enabled: true, label: 'Afternoon' },
        { id: 'r3', time: '18:00', days: [1], enabled: true, label: 'Monday only' },
      ],
      createdAt: '2026-12-01',
    },
  ];

  const dueMorning = getDueReminders(habits, { 'h-water': { [today]: 500 } }, today, '09:00', new Set());
  assert.equal(dueMorning.length, 1);
  assert.equal(dueMorning[0].reminderId, 'r1');

  const dueDismissed = getDueReminders(
    habits,
    { 'h-water': { [today]: 500 } },
    today,
    '09:00',
    new Set([dueMorning[0].key])
  );
  assert.equal(dueDismissed.length, 0);

  const dueComplete = getDueReminders(habits, { 'h-water': { [today]: 2000 } }, today, '14:00', new Set());
  assert.equal(dueComplete.length, 0);

  const dueWrongDay = getDueReminders(habits, {}, today, '18:00', new Set());
  assert.equal(dueWrongDay.length, 0);

  assert.equal(formatReminderDays([1, 2, 3, 4, 5]), 'Weekdays');
  assert.equal(formatReminderDays([0, 1, 2, 3, 4, 5, 6]), 'Every day');
  assert.equal(formatReminderDays([0, 6]), 'Weekends');
});

test('detectBlockOverlaps flags intersecting schedule blocks accurately', () => {
  const blocks: PlannerBlock[] = [
    { id: 'a', date: '2026-12-22', title: 'A', category: 'Work', startTime: '09:00', endTime: '10:30', completed: false },
    { id: 'b', date: '2026-12-22', title: 'B', category: 'Study', startTime: '10:00', endTime: '11:00', completed: false },
    { id: 'c', date: '2026-12-22', title: 'C', category: 'Health', startTime: '11:00', endTime: '12:00', completed: false },
  ];
  const overlaps = detectBlockOverlaps(blocks);
  assert.equal(overlaps.has('a'), true);
  assert.equal(overlaps.has('b'), true);
  assert.equal(overlaps.has('c'), false);
});

test('calculateDailyScore and tips return valid grounded metrics', () => {
  const today = '2026-12-22';
  const empty = createEmptyData();
  const emptyScore = calculateDailyScore(empty, today);
  assert.equal(emptyScore.totalScore, 0);
  assert.equal(emptyScore.label, 'No Activity');

  const seeded = createSeedData(today);
  const seededScore = calculateDailyScore(seeded, today);
  assert.ok(seededScore.totalScore > 0 && seededScore.totalScore <= 100);
  assert.equal(seededScore.focusMinutes, 120);

  const tips = generateProductivityTips(seeded, today);
  assert.ok(tips.length >= 1 && tips.length <= 4);

  const cats = calculateCategoryBreakdown(seeded.workRecords, new Set([today]));
  assert.equal(cats[0].category, 'Work');

  const peak = calculatePeakWindow(seeded.workRecords);
  assert.ok(peak.label !== null);
});

test('validateImportedData accepts valid backup JSON and rejects corrupt JSON', () => {
  const seeded = createSeedData('2026-12-22');
  const roundtrip = validateImportedData(JSON.stringify(seeded));
  assert.ok(roundtrip !== null);
  assert.equal(roundtrip?.habits.length, seeded.habits.length);
  assert.equal(validateImportedData('{broken'), null);
  assert.equal(validateImportedData('{"hello":"world"}'), null);
});

test('security helpers compute checksums, neutralize CSV formulas, and verify salted PINs', async () => {
  assert.equal(computeChecksum('abc'), computeChecksum('abc'));
  assert.notEqual(computeChecksum('abc'), computeChecksum('abd'));
  assert.equal(sanitizeText('Hello\u0000World'), 'HelloWorld');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('a,b'), '"a,b"');

  const h = await hashPin('4829', 'testsalt');
  assert.equal(await verifyPin('4829', 'testsalt', h), true);
  assert.equal(await verifyPin('0000', 'testsalt', h), false);

  const seeded = createSeedData('2026-12-22');
  const csv = exportWorkRecordsCsv(seeded);
  assert.ok(csv.startsWith('Date,Title,Category,Duration (min)'));
  assert.equal(getReadableInk('#FF9F0A'), '#0A0A0A');
  assert.equal(getReadableInk('#FF6B1A'), '#FFFFFF');
  assert.equal(getReadableInk('#0A84FF'), '#FFFFFF');
});
