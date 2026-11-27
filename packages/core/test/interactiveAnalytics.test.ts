import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMaturityLevel,
  computeWeekdayVulnerability,
  evaluateStreakLedger,
  computeEverydayBoard,
  computeDailyMomentumIndex,
} from '../src/interactiveAnalytics.ts';
import type { HabitRecord, LogRecord } from '../src/repo.ts';
import type { HabitRule, LogRow } from '../src/streak.ts';

test('getMaturityLevel assigns progressive 5-tier maturity accurately', () => {
  assert.equal(getMaturityLevel(0), 0);
  assert.equal(getMaturityLevel(-1), 0);
  assert.equal(getMaturityLevel(1), 1);
  assert.equal(getMaturityLevel(2), 1);
  assert.equal(getMaturityLevel(3), 2);
  assert.equal(getMaturityLevel(6), 2);
  assert.equal(getMaturityLevel(7), 3);
  assert.equal(getMaturityLevel(20), 3);
  assert.equal(getMaturityLevel(21), 4);
  assert.equal(getMaturityLevel(65), 4);
  assert.equal(getMaturityLevel(66), 5);
  assert.equal(getMaturityLevel(120), 5);
});

test('computeWeekdayVulnerability detects friction points and ignores excused days', () => {
  const rule: HabitRule = {
    startDate: '2026-11-01',
    target: 1,
    schedule: { type: 'daily' },
  };

  // November 2026 dates:
  // 2026-11-05 (Thu), 2026-11-12 (Thu), 2026-11-19 (Thu), 2026-11-26 (Thu)
  // Simulate complete on all days EXCEPT Thursdays where 3 Thursdays are missed and 1 is completed
  const logs: LogRow[] = [
    // Completed Thursday
    { logicalDate: '2026-11-05', kind: 'complete', value: 1 },
    // Missed Thursdays: 2026-11-12, 2026-11-19, 2026-11-26 (no complete logs)
    // Completed other days
    { logicalDate: '2026-11-02', kind: 'complete', value: 1 }, // Mon
    { logicalDate: '2026-11-09', kind: 'complete', value: 1 }, // Mon
    { logicalDate: '2026-11-16', kind: 'complete', value: 1 }, // Mon
    { logicalDate: '2026-11-23', kind: 'complete', value: 1 }, // Mon
    // Excused Wednesday
    { logicalDate: '2026-11-04', kind: 'freeze', value: 0 }, // Wed excused
  ];

  const stats = computeWeekdayVulnerability(rule, logs, '2026-11-01', '2026-11-26');
  assert.equal(stats.length, 7);

  // Thursday is weekday 4
  const thu = stats.find((s) => s.weekday === 4);
  assert.ok(thu);
  assert.equal(thu.nameEn, 'Thu');
  assert.equal(thu.nameTh, 'พฤหัสฯ');
  assert.equal(thu.dueCount, 4);
  assert.equal(thu.doneCount, 1);
  assert.equal(thu.successRate, 25);
  assert.equal(thu.isVulnerable, true);
  assert.match(thu.insight, /จุดเปราะบาง/);

  // Wednesday is weekday 3: had 1 excused day out of 4 Wednesdays, so dueCount is 3 (not 4)
  const wed = stats.find((s) => s.weekday === 3);
  assert.ok(wed);
  assert.equal(wed.excusedCount, 1);
  assert.equal(wed.dueCount, 3);
});

test('evaluateStreakLedger correctly tracks top historical runs, current run, and rebound speed', () => {
  const rule: HabitRule = {
    startDate: '2026-11-01',
    target: 1,
    schedule: { type: 'daily' },
  };

  // Run 1: Nov 1 to Nov 5 (5 days)
  // Lapse: Nov 6
  // Run 2: Nov 7 to Nov 16 (10 days) with an Ice Bridge (freeze) on Nov 11
  // Lapse: Nov 17
  // Run 3: Nov 18 to Nov 20 (3 days, ongoing current)
  const logs: LogRow[] = [
    // Run 1
    { logicalDate: '2026-11-01', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-02', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-03', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-04', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-05', kind: 'complete', value: 1 },
    // Run 2
    { logicalDate: '2026-11-07', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-08', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-09', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-10', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-11', kind: 'freeze', value: 0 }, // Ice bridge
    { logicalDate: '2026-11-12', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-13', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-14', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-15', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-16', kind: 'complete', value: 1 },
    // Run 3 (current)
    { logicalDate: '2026-11-18', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-19', kind: 'complete', value: 1 },
    { logicalDate: '2026-11-20', kind: 'complete', value: 1 },
  ];

  const ledger = evaluateStreakLedger(rule, logs, '2026-11-20');
  assert.equal(ledger.currentStreak, 3);
  assert.equal(ledger.longestStreak, 9); // 9 completed days in Run 2 (Nov 11 was freeze, maintained run)
  assert.equal(ledger.topRuns.length, 3);

  // Ranked podium
  assert.equal(ledger.topRuns[0].rank, 1);
  assert.equal(ledger.topRuns[0].length, 9);
  assert.equal(ledger.topRuns[0].startDate, '2026-11-07');
  assert.equal(ledger.topRuns[0].endDate, '2026-11-16');
  assert.equal(ledger.topRuns[0].isCurrent, false);

  assert.equal(ledger.topRuns[1].rank, 2);
  assert.equal(ledger.topRuns[1].length, 5);
  assert.equal(ledger.topRuns[1].startDate, '2026-11-01');
  assert.equal(ledger.topRuns[1].endDate, '2026-11-05');

  assert.equal(ledger.topRuns[2].rank, 3);
  assert.equal(ledger.topRuns[2].length, 3);
  assert.equal(ledger.topRuns[2].isCurrent, true);

  assert.ok(ledger.averageStreak > 0);
  assert.ok(ledger.reboundDaysAverage >= 1);
});

test('computeEverydayBoard generates continuous multi-habit matrix with ice bridges and rolling maturity', () => {
  const habit1: HabitRecord = {
    id: 'h1',
    name: 'Morning Meditation',
    icon: '🧘',
    target: 1,
    schedule: { type: 'daily' },
    startDate: '2026-11-10',
    archivedAt: null,
    deletedAt: null,
    createdAt: '2026-11-10T00:00:00Z',
    updatedAt: '2026-11-10T00:00:00Z',
  };

  const habit2: HabitRecord = {
    id: 'h2',
    name: 'No Sugar',
    icon: '🍬',
    target: 1,
    quit: true,
    schedule: { type: 'daily' },
    startDate: '2026-11-10',
    archivedAt: null,
    deletedAt: null,
    createdAt: '2026-11-10T00:00:00Z',
    updatedAt: '2026-11-10T00:00:00Z',
  };

  const logsByHabit: Record<string, LogRecord[]> = {
    h1: [
      { id: 'l1', habitId: 'h1', logicalDate: '2026-11-10', occurredAt: '2026-11-10T08:00:00Z', kind: 'complete', value: 1, note: null, deletedAt: null },
      { id: 'l2', habitId: 'h1', logicalDate: '2026-11-11', occurredAt: '2026-11-11T08:00:00Z', kind: 'complete', value: 1, note: null, deletedAt: null },
      { id: 'l3', habitId: 'h1', logicalDate: '2026-11-12', occurredAt: '2026-11-12T08:00:00Z', kind: 'freeze', value: 0, note: 'Rest', deletedAt: null },
      { id: 'l4', habitId: 'h1', logicalDate: '2026-11-13', occurredAt: '2026-11-13T08:00:00Z', kind: 'complete', value: 1, note: null, deletedAt: null },
    ],
    h2: [
      { id: 'l5', habitId: 'h2', logicalDate: '2026-11-12', occurredAt: '2026-11-12T20:00:00Z', kind: 'relapse', value: 1, note: 'Soda', deletedAt: null },
    ],
  };

  const board = computeEverydayBoard([habit1, habit2], logsByHabit, '2026-11-10', '2026-11-14', '2026-11-14');
  assert.equal(board.dates.length, 5);
  assert.equal(board.rows.length, 2);

  // Habit 1 inspection
  const row1 = board.rows.find((r) => r.habit.id === 'h1');
  assert.ok(row1);
  assert.equal(row1.cells.length, 5);
  // Nov 10: complete, streak 1, level 1
  assert.equal(row1.cells[0].kind, 'complete');
  assert.equal(row1.cells[0].maturityLevel, 1);
  // Nov 11: complete, streak 2, level 1
  assert.equal(row1.cells[1].kind, 'complete');
  assert.equal(row1.cells[1].streakLengthAtDate, 2);
  // Nov 12: freeze (Ice Bridge)
  assert.equal(row1.cells[2].kind, 'freeze');
  // Nov 13: complete, streak 3, level 2
  assert.equal(row1.cells[3].kind, 'complete');
  assert.equal(row1.cells[3].streakLengthAtDate, 3);
  assert.equal(row1.cells[3].maturityLevel, 2);

  // Habit 2 inspection (Quit habit)
  const row2 = board.rows.find((r) => r.habit.id === 'h2');
  assert.ok(row2);
  // Nov 10: complete (no relapse)
  assert.equal(row2.cells[0].kind, 'complete');
  // Nov 12: relapse
  assert.equal(row2.cells[2].kind, 'relapse');
  assert.equal(row2.cells[2].streakLengthAtDate, 0);

  // Daily momentum check
  assert.ok(board.momentumByDate['2026-11-10'] >= 50);
});

test('computeDailyMomentumIndex calculates adherence tiers and trend direction', () => {
  const habit: HabitRecord = {
    id: 'h1',
    name: 'Hydration',
    icon: '💧',
    target: 2000,
    schedule: { type: 'daily' },
    startDate: '2026-11-01',
    archivedAt: null,
    deletedAt: null,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  };

  const logsByHabit: Record<string, LogRecord[]> = {
    h1: [
      { id: 'l1', habitId: 'h1', logicalDate: '2026-11-01', occurredAt: '2026-11-01T10:00:00Z', kind: 'complete', value: 2000, note: null, deletedAt: null },
      { id: 'l2', habitId: 'h1', logicalDate: '2026-11-02', occurredAt: '2026-11-02T10:00:00Z', kind: 'complete', value: 2000, note: null, deletedAt: null },
      { id: 'l3', habitId: 'h1', logicalDate: '2026-11-03', occurredAt: '2026-11-03T10:00:00Z', kind: 'complete', value: 1000, note: null, deletedAt: null }, // 50%
      { id: 'l4', habitId: 'h1', logicalDate: '2026-11-04', occurredAt: '2026-11-04T10:00:00Z', kind: 'complete', value: 2000, note: null, deletedAt: null },
      { id: 'l5', habitId: 'h1', logicalDate: '2026-11-05', occurredAt: '2026-11-05T10:00:00Z', kind: 'complete', value: 2000, note: null, deletedAt: null },
      { id: 'l6', habitId: 'h1', logicalDate: '2026-11-06', occurredAt: '2026-11-06T10:00:00Z', kind: 'complete', value: 2000, note: null, deletedAt: null },
    ],
  };

  const momentum = computeDailyMomentumIndex([habit], logsByHabit, '2026-11-01', '2026-11-06', '2026-11-06');
  assert.equal(momentum.days.length, 6);
  assert.equal(momentum.days[0].tier, 'perfect');
  assert.equal(momentum.days[1].tier, 'perfect');
  assert.equal(momentum.days[2].tier, 'slip_warning'); // value 1000 < target 2000 -> 0% done
  assert.equal(momentum.perfectDaysCount, 5);
  assert.ok(momentum.averageScore > 80);
});
