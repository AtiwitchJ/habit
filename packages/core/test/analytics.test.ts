import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDailyMomentumIndex,
  computeEverydayBoard,
  computeWeekdayVulnerability,
  evaluateStreakLedger,
  habitAnalyticsSummary,
} from '../src/interactiveAnalytics.ts';
import type { HabitRecord, LogRecord } from '../src/repo.ts';
import type { HabitRule, LogRow } from '../src/streak.ts';
import { addDays, type LogicalDate } from '../src/logical-date.ts';

const mkHabit = (over: Partial<HabitRecord> = {}): HabitRecord => ({
  id: 'h1',
  name: 'Read',
  kind: 'boolean',
  target: 1,
  schedule: { type: 'daily' },
  startDate: '2026-11-01',
  icon: '📖',
  color: 'blue',
  archivedAt: null,
  pinnedAt: null,
  deletedAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...over,
});

const mkLog = (
  logicalDate: LogicalDate,
  over: Partial<LogRecord> = {},
): LogRecord => ({
  id: `log-${logicalDate}-${over.kind ?? 'complete'}`,
  habitId: 'h1',
  logicalDate,
  kind: 'complete',
  value: 1,
  occurredAt: `${logicalDate}T08:00:00.000Z`,
  isRetroactive: false,
  createdAt: `${logicalDate}T08:00:00.000Z`,
  deletedAt: null,
  ...over,
});

test('habitAnalyticsSummary returns momentumTier, trendDirection, topVulnerableWeekday, and streakLedger', () => {
  const habit = mkHabit({ startDate: '2026-11-01' });
  const logs: LogRecord[] = [];
  // 2026-11-01..2026-11-28 (4 full weeks): miss every Monday (Nov 2, 9, 16, 23), complete all other days
  for (let d: LogicalDate = '2026-11-01'; d <= '2026-11-28'; d = addDays(d, 1)) {
    if (d === '2026-11-02' || d === '2026-11-09' || d === '2026-11-16' || d === '2026-11-23') continue;
    logs.push(mkLog(d));
  }

  const summary = habitAnalyticsSummary(habit, logs, '2026-11-01', '2026-11-28', '2026-11-28');
  assert.equal(summary.habitId, 'h1');
  assert.equal(summary.momentumTier, 'high'); // 24/28 = 86%
  assert.equal(summary.averageScore, 86);
  assert.equal(summary.perfectDaysCount, 24);
  assert.equal(summary.trendDirection, 'stable');
  assert.ok(summary.topVulnerableWeekday);
  assert.equal(summary.topVulnerableWeekday.weekday, 1); // Monday
  assert.equal(summary.topVulnerableWeekday.isVulnerable, true);
  assert.equal(summary.topVulnerableWeekday.successRate, 0);
  assert.match(summary.topVulnerableWeekday.insight, /จันทร์/);
  assert.equal(summary.streakLedger.currentStreak, 5); // Nov 24..28
  assert.equal(summary.streakLedger.longestStreak, 6); // Tue..Sun runs
  assert.ok(summary.streakLedger.topRuns.length >= 3);
  assert.equal(summary.streakLedger.reboundDaysAverage, 1);
});

test('habitAnalyticsSummary detects improving and declining trends and positive non-vulnerable weekday insight', () => {
  const habit = mkHabit({ startDate: '2026-11-01' });

  // Improving: first 7 days missed, next 7 days all completed
  const improvingLogs: LogRecord[] = [];
  for (let d: LogicalDate = '2026-11-08'; d <= '2026-11-14'; d = addDays(d, 1)) {
    improvingLogs.push(mkLog(d));
  }
  const imp = habitAnalyticsSummary(habit, improvingLogs, '2026-11-01', '2026-11-14', '2026-11-14');
  assert.equal(imp.trendDirection, 'improving');
  assert.equal(imp.momentumTier, 'moderate'); // 50%

  // Declining: first 7 days completed, next 7 days missed
  const decliningLogs: LogRecord[] = [];
  for (let d: LogicalDate = '2026-11-01'; d <= '2026-11-07'; d = addDays(d, 1)) {
    decliningLogs.push(mkLog(d));
  }
  const dec = habitAnalyticsSummary(habit, decliningLogs, '2026-11-01', '2026-11-14', '2026-11-14');
  assert.equal(dec.trendDirection, 'declining');
  assert.equal(dec.streakLedger.currentStreak, 0);

  // Perfect streak -> perfect tier and positive insight (isVulnerable = false)
  const perfectLogs: LogRecord[] = [];
  for (let d: LogicalDate = '2026-11-01'; d <= '2026-11-10'; d = addDays(d, 1)) {
    perfectLogs.push(mkLog(d));
  }
  const perf = habitAnalyticsSummary(habit, perfectLogs, '2026-11-01', '2026-11-10', '2026-11-10');
  assert.equal(perf.momentumTier, 'perfect');
  assert.equal(perf.averageScore, 100);
  assert.ok(perf.topVulnerableWeekday);
  assert.equal(perf.topVulnerableWeekday.isVulnerable, false);
  assert.match(perf.topVulnerableWeekday.insight, /แข็งแกร่งมาก/);
});

test('habitAnalyticsSummary returns rest tier and null topVulnerableWeekday when no due days exist, and ignores deleted/future logs', () => {
  const futureHabit = mkHabit({ startDate: '2026-12-01' });
  const rest = habitAnalyticsSummary(futureHabit, [], '2026-11-01', '2026-11-10', '2026-11-10');
  assert.equal(rest.momentumTier, 'rest');
  assert.equal(rest.topVulnerableWeekday, null);
  assert.equal(rest.streakLedger.currentStreak, 0);

  const habit = mkHabit({ startDate: '2026-11-01' });
  const logs = [
    mkLog('2026-11-01'),
    mkLog('2026-11-02', { deletedAt: '2026-11-02T12:00:00.000Z' }),
    mkLog('2026-11-05'), // future relative to today = 2026-11-03
  ];
  const bounded = habitAnalyticsSummary(habit, logs, '2026-11-01', '2026-11-10', '2026-11-03');
  assert.equal(bounded.to, '2026-11-03');
  assert.equal(bounded.momentumTier, 'slip_warning'); // 1/3 = 33%
  assert.equal(bounded.averageScore, 33);
  assert.equal(bounded.streakLedger.longestStreak, 1);
});

test('computeDailyMomentumIndex handles rest days, excused skip/freeze, and slip_warning tier', () => {
  const mwf = mkHabit({ id: 'h-mwf', schedule: { type: 'weekdays', days: [1, 3, 5] }, startDate: '2026-11-02' });
  // 2026-11-02 = Mon (due), 2026-11-03 = Tue (rest), 2026-11-04 = Wed (due, skip), 2026-11-06 = Fri (due, missed)
  const logsByHabit = {
    'h-mwf': [
      mkLog('2026-11-02', { habitId: 'h-mwf' }),
      mkLog('2026-11-04', { habitId: 'h-mwf', kind: 'skip', value: 0 }),
    ],
  };
  const m = computeDailyMomentumIndex([mwf], logsByHabit, '2026-11-02', '2026-11-06', '2026-11-06');
  assert.equal(m.days[0].tier, 'perfect'); // Mon done
  assert.equal(m.days[1].tier, 'rest');    // Tue not due
  assert.equal(m.days[2].tier, 'perfect'); // Wed skipped -> excused counts as done in daily momentum
  assert.equal(m.days[3].tier, 'rest');    // Thu not due
  assert.equal(m.days[4].tier, 'slip_warning'); // Fri missed
  assert.equal(m.perfectDaysCount, 2);
  assert.equal(m.averageScore, 67);
});

test('computeWeekdayVulnerability ignores deleted/future logs and scores quit habit relapses', () => {
  const quitRule: HabitRule = { startDate: '2026-11-01', target: 1, schedule: { type: 'daily' }, quit: true };
  // Relapse on 3 Sundays (Nov 1, 8, 15); deleted relapse on Nov 22 should not count
  const logs: LogRow[] = [
    { logicalDate: '2026-11-01', kind: 'relapse', value: 0 },
    { logicalDate: '2026-11-08', kind: 'relapse', value: 0 },
    { logicalDate: '2026-11-15', kind: 'relapse', value: 0 },
    { logicalDate: '2026-11-22', kind: 'relapse', value: 0, deletedAt: '2026-11-22T12:00:00Z' },
    { logicalDate: '2026-11-29', kind: 'relapse', value: 0 }, // future relative to Nov 22
  ];
  const stats = computeWeekdayVulnerability(quitRule, logs, '2026-11-01', '2026-11-22');
  const sun = stats.find((s) => s.weekday === 7)!;
  assert.equal(sun.dueCount, 4);
  assert.equal(sun.doneCount, 1); // Nov 22 clean because relapse deleted
  assert.equal(sun.successRate, 25);
  assert.equal(sun.isVulnerable, true);
});

test('evaluateStreakLedger keeps active streak open when today is not yet logged and handles empty logs', () => {
  const rule: HabitRule = { startDate: '2026-11-01', target: 1, schedule: { type: 'daily' } };
  const empty = evaluateStreakLedger(rule, [], '2026-11-05');
  assert.equal(empty.currentStreak, 0);
  assert.equal(empty.longestStreak, 0);
  assert.deepEqual(empty.topRuns, []);

  // Done Nov 1..3; today is Nov 4 (not logged yet) -> current streak still 3
  const openToday = evaluateStreakLedger(
    rule,
    [
      { logicalDate: '2026-11-01', kind: 'complete', value: 1 },
      { logicalDate: '2026-11-02', kind: 'complete', value: 1 },
      { logicalDate: '2026-11-03', kind: 'complete', value: 1 },
    ],
    '2026-11-04',
  );
  assert.equal(openToday.currentStreak, 3);
  assert.equal(openToday.topRuns[0].isCurrent, true);
});

test('computeEverydayBoard excludes deleted habits and ignores deleted logs', () => {
  const live = mkHabit({ id: 'live', startDate: '2026-11-01' });
  const deleted = mkHabit({ id: 'del', startDate: '2026-11-01', deletedAt: '2026-11-02T00:00:00.000Z' });
  const board = computeEverydayBoard(
    [live, deleted],
    {
      live: [
        mkLog('2026-11-01', { habitId: 'live' }),
        mkLog('2026-11-02', { habitId: 'live', deletedAt: '2026-11-02T10:00:00.000Z' }),
      ],
      del: [mkLog('2026-11-01', { habitId: 'del' })],
    },
    '2026-11-01',
    '2026-11-02',
    '2026-11-02',
  );
  assert.equal(board.rows.length, 1);
  assert.equal(board.rows[0].habit.id, 'live');
  assert.equal(board.rows[0].cells[0].kind, 'complete');
  assert.equal(board.rows[0].cells[1].kind, 'empty');
});
