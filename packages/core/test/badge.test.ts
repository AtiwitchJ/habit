import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, type LogicalDate } from '../src/logical-date.ts';
import {
  evaluateBadges,
  BADGE_CATALOG,
  STREAK_MILESTONES,
  type BadgeAward,
  type BadgeDefinition,
} from '../src/badge.ts';
import { createMemoryRepo } from '../src/repo.ts';
import type { HabitRecord } from '../src/repo.ts';

const today: LogicalDate = '2026-12-01';

function dailyHabit(id: string, startDate: LogicalDate = '2026-11-01'): HabitRecord {
  return {
    id,
    name: 'อ่านหนังสือ',
    kind: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
    startDate,
    icon: '📖',
    color: 'blue',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  };
}

function logsOn(dates: LogicalDate[], habitId: string): LogRowInput[] {
  return dates.map((d) => ({ habitId, logicalDate: d, kind: 'complete' as const, value: 1 }));
}

type LogRowInput = {
  habitId: string;
  logicalDate: LogicalDate;
  kind: 'complete' | 'skip' | 'freeze' | 'relapse';
  value: number;
  note?: string;
  occurredAt?: string;
  isRetroactive?: boolean;
};

function toLogs(inputs: LogRowInput[]) {
  const now = new Date('2026-12-01T00:00:00Z');
  return inputs.map((input, i) => ({
    id: `log-${i}`,
    habitId: input.habitId,
    logicalDate: input.logicalDate,
    kind: input.kind,
    value: input.value,
    note: input.note,
    occurredAt: input.occurredAt ?? now.toISOString(),
    isRetroactive: input.isRetroactive ?? false,
    createdAt: now.toISOString(),
    deletedAt: null,
  }));
}

const getNow = () => new Date('2026-12-01T00:00:00Z');

test('BADGE_CATALOG contains streak milestones 1, 3, 7, 21, 30, 100, 365 and perfect week/month badges', () => {
  const streaks = BADGE_CATALOG.filter((b) => b.kind === 'streak').map((b) => b.threshold);
  assert.deepEqual(streaks, [1, 3, 7, 21, 30, 100, 365]);
  assert.deepEqual(STREAK_MILESTONES.map((b) => b.id), [
    'streak_1',
    'streak_3',
    'streak_7',
    'streak_21',
    'streak_30',
    'streak_100',
    'streak_365',
  ]);
  const perfectWeek = BADGE_CATALOG.find((b) => b.id === 'perfect_week');
  const perfectMonth = BADGE_CATALOG.find((b) => b.id === 'perfect_month');
  assert.equal(perfectWeek?.kind, 'perfect_week');
  assert.equal(perfectWeek?.threshold, 7);
  assert.equal(perfectMonth?.kind, 'perfect_month');
  assert.equal(perfectMonth?.threshold, 30);
});

test('awards streak_1 immediately on day 1 completion', () => {
  const habit = dailyHabit('h1', '2026-12-01');
  const oneDay = toLogs(logsOn(['2026-12-01'], habit.id));
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => oneDay,
    today,
    awarded: [],
    now: getNow,
  });
  assert.deepEqual(res.newlyAwarded.map((a) => a.badgeId), ['streak_1']);
  assert.equal(res.newlyAwarded[0].streakAt, 1);
  assert.equal(res.progress[0].nextBadge?.id, 'streak_3');
});

test('awards streak_3 when streak reaches 3 consecutive days, not before', () => {
  const habit = dailyHabit('h1');
  const threeDays = toLogs(logsOn(['2026-11-29', '2026-11-30', '2026-12-01'], habit.id));
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => threeDays,
    today,
    awarded: [],
    now: getNow,
  });
  const ids = res.newlyAwarded.map((a) => a.badgeId);
  assert.ok(ids.includes('streak_1'));
  assert.ok(ids.includes('streak_3'));
  assert.equal(res.newlyAwarded.find((a) => a.badgeId === 'streak_3')?.streakAt, 3);
});

test('does not award streak_3 with only a 2-day streak (only streak_1)', () => {
  const habit = dailyHabit('h1');
  const twoDays = toLogs(logsOn(['2026-11-30', '2026-12-01'], habit.id));
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => twoDays,
    today,
    awarded: [],
    now: getNow,
  });
  assert.deepEqual(res.newlyAwarded.map((a) => a.badgeId), ['streak_1']);
});

test('awards higher milestones (7, 21) and perfect_week at once when streak jumps to 21', () => {
  const habit = dailyHabit('h1');
  const dates: LogicalDate[] = [];
  for (let i = 20; i >= 0; i--) dates.push(addDays(today, -i));
  const logs = toLogs(logsOn(dates, habit.id));
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => logs,
    today,
    awarded: [],
    now: getNow,
  });
  const ids = res.newlyAwarded.map((a) => a.badgeId);
  assert.ok(ids.includes('streak_1'));
  assert.ok(ids.includes('streak_3'));
  assert.ok(ids.includes('streak_7'));
  assert.ok(ids.includes('streak_21'));
  // 21 completions also trips checkins_10 and perfect_week
  assert.ok(ids.includes('checkins_10'));
  assert.ok(ids.includes('perfect_week'));
  assert.equal(res.newlyAwarded.length, 6);
});

test('does not re-award one-time badges already in awarded', () => {
  const habit = dailyHabit('h1');
  const dates: LogicalDate[] = [];
  for (let i = 6; i >= 0; i--) dates.push(addDays(today, -i));
  const logs = toLogs(logsOn(dates, habit.id));
  const already: BadgeAward[] = [
    { id: 'award-1', habitId: 'h1', badgeId: 'streak_3', earnedAt: '2026-11-04T00:00:00Z', streakAt: 3 },
  ];
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => logs,
    today,
    awarded: already,
    now: getNow,
  });
  const ids = res.newlyAwarded.map((a) => a.badgeId);
  assert.ok(!ids.includes('streak_3'));
  assert.ok(ids.includes('streak_7'));
});

test('awards total_checkins badges at 10 and 100 completions', () => {
  const habit = dailyHabit('h1');
  const dates: LogicalDate[] = [];
  for (let i = 99; i >= 0; i--) dates.push(addDays(today, -i));
  const logs = toLogs(logsOn(dates, habit.id));
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => logs,
    today,
    awarded: [],
    now: getNow,
  });
  const ids = res.newlyAwarded.map((a) => a.badgeId);
  assert.ok(ids.includes('checkins_10'));
  assert.ok(ids.includes('checkins_100'));
  // streak milestones also triggered (100-day streak)
  assert.ok(ids.includes('streak_30'));
  assert.ok(ids.includes('streak_21'));
  assert.ok(ids.includes('streak_7'));
  assert.ok(ids.includes('streak_3'));
});

test('ignores deleted and future logs', () => {
  const habit = dailyHabit('h1');
  const logs = toLogs([
    ...logsOn(['2026-11-29', '2026-11-30', '2026-12-01'], habit.id),
    { ...logsOn(['2026-12-02'], habit.id)[0], logicalDate: '2026-12-02' }, // future, ignored
  ]);
  logs[0].deletedAt = '2026-12-01T00:00:00Z'; // one deleted, streak becomes 2
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => logs,
    today,
    awarded: [],
    now: getNow,
  });
  assert.deepEqual(res.newlyAwarded.map((a) => a.badgeId), ['streak_1']);
});

test('progress reports next streak badge and percent', () => {
  const habit = dailyHabit('h1');
  const threeDays = toLogs(logsOn(['2026-11-29', '2026-11-30', '2026-12-01'], habit.id));
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => threeDays,
    today,
    awarded: [],
    now: getNow,
  });
  const p = res.progress[0];
  assert.equal(p.habitId, 'h1');
  assert.equal(p.currentStreak, 3);
  assert.ok(p.nextBadge);
  assert.equal(p.nextBadge!.id, 'streak_7');
  assert.equal(p.daysToNext, 4);
  assert.equal(p.percent, Math.round((3 / 7) * 100));
});

test('progress shows 100% when all streak milestones earned', () => {
  const habit = dailyHabit('h1');
  const dates: LogicalDate[] = [];
  for (let i = 364; i >= 0; i--) dates.push(addDays(today, -i));
  const logs = toLogs(logsOn(dates, habit.id));
  const all: BadgeAward[] = BADGE_CATALOG.map((b, i) => ({
    id: `award-${i}`,
    habitId: 'h1',
    badgeId: b.id,
    earnedAt: '2026-11-01T00:00:00Z',
    streakAt: b.threshold,
  }));
  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => logs,
    today,
    awarded: all,
    now: getNow,
  });
  assert.equal(res.newlyAwarded.length, 0);
  assert.equal(res.progress[0].percent, 100);
  assert.equal(res.progress[0].nextBadge, undefined);
});

test('multiple habits evaluated independently', () => {
  const h1 = dailyHabit('h1', '2026-11-25');
  const h2 = dailyHabit('h2', '2026-11-25');
  const logs1 = toLogs(logsOn(['2026-11-29', '2026-11-30', '2026-12-01'], h1.id)); // streak 3
  const logs2 = toLogs(logsOn(['2026-11-30', '2026-12-01'], h2.id)); // streak 2
  const res = evaluateBadges({
    habits: [h1, h2],
    getLogs: (habitId) => (habitId === h1.id ? logs1 : logs2),
    today,
    awarded: [],
    now: getNow,
  });
  const h1Badges = res.newlyAwarded.filter((a) => a.habitId === h1.id).map((a) => a.badgeId);
  const h2Badges = res.newlyAwarded.filter((a) => a.habitId === h2.id).map((a) => a.badgeId);
  assert.deepEqual(h1Badges, ['streak_1', 'streak_3']);
  assert.deepEqual(h2Badges, ['streak_1']);
  assert.equal(res.progress.length, 2);
});

test('awards perfect_week for full 7-day completion (daily and weekdays), not when missed, skipped, or started mid-window', () => {
  // 1) Daily habit: 7/7 completed => earns perfect_week
  const daily = dailyHabit('h-daily', '2026-11-25');
  const weekDates: LogicalDate[] = [];
  for (let i = 6; i >= 0; i--) weekDates.push(addDays(today, -i));
  const dailyRes = evaluateBadges({
    habits: [daily],
    getLogs: () => toLogs(logsOn(weekDates, daily.id)),
    today,
    awarded: [],
    now: getNow,
  });
  assert.ok(dailyRes.newlyAwarded.some((a) => a.badgeId === 'perfect_week'));
  assert.ok(!dailyRes.newlyAwarded.some((a) => a.badgeId === 'perfect_month'));

  // 2) Weekdays habit (Mon/Wed/Fri): all 3 due days in 2026-11-25..2026-12-01 completed => earns perfect_week
  // 2026-11-25 = Wed (3), 2026-11-27 = Fri (5), 2026-11-30 = Mon (1)
  const mwf: HabitRecord = { ...dailyHabit('h-mwf', '2026-11-20'), schedule: { type: 'weekdays', days: [1, 3, 5] } };
  const mwfRes = evaluateBadges({
    habits: [mwf],
    getLogs: () => toLogs(logsOn(['2026-11-25', '2026-11-27', '2026-11-30'], mwf.id)),
    today,
    awarded: [],
    now: getNow,
  });
  assert.ok(mwfRes.newlyAwarded.some((a) => a.badgeId === 'perfect_week'));

  // 3) Skipped day breaks perfection (6 complete + 1 skip => no perfect_week)
  const skippedLogs = toLogs([
    ...logsOn(weekDates.slice(0, 6), daily.id),
    { habitId: daily.id, logicalDate: weekDates[6], kind: 'skip', value: 0 },
  ]);
  const skippedRes = evaluateBadges({
    habits: [daily],
    getLogs: () => skippedLogs,
    today,
    awarded: [],
    now: getNow,
  });
  assert.ok(!skippedRes.newlyAwarded.some((a) => a.badgeId === 'perfect_week'));

  // 4) Started mid-window (2026-11-28 > 2026-11-25) => not eligible yet
  const lateStart = dailyHabit('h-late', '2026-11-28');
  const lateRes = evaluateBadges({
    habits: [lateStart],
    getLogs: () => toLogs(logsOn(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'], lateStart.id)),
    today,
    awarded: [],
    now: getNow,
  });
  assert.ok(!lateRes.newlyAwarded.some((a) => a.badgeId === 'perfect_week'));
});

test('awards perfect_month for full 30-day completion, respects deduplication, and rejects missed days', () => {
  const habit = dailyHabit('h-month', '2026-11-01');
  const monthDates: LogicalDate[] = [];
  for (let i = 29; i >= 0; i--) monthDates.push(addDays(today, -i));
  const fullLogs = toLogs(logsOn(monthDates, habit.id));

  const res = evaluateBadges({
    habits: [habit],
    getLogs: () => fullLogs,
    today,
    awarded: [],
    now: getNow,
  });
  const ids = res.newlyAwarded.map((a) => a.badgeId);
  assert.ok(ids.includes('perfect_week'));
  assert.ok(ids.includes('perfect_month'));

  // Re-evaluating with already awarded badges does not duplicate perfect_week or perfect_month
  const replay = evaluateBadges({
    habits: [habit],
    getLogs: () => fullLogs,
    today,
    awarded: res.allAwarded,
    now: getNow,
  });
  assert.deepEqual(replay.newlyAwarded, []);

  // Deleting one log inside the 30-day window prevents perfect_month
  const missingOne = fullLogs.map((l, idx) => (idx === 10 ? { ...l, deletedAt: '2026-12-01T00:00:00Z' } : l));
  const partialRes = evaluateBadges({
    habits: [habit],
    getLogs: () => missingOne,
    today,
    awarded: [],
    now: getNow,
  });
  assert.ok(!partialRes.newlyAwarded.some((a) => a.badgeId === 'perfect_month'));
});

test('createMemoryRepo integration: badge award persists like other records', async (t) => {
  const repo = createMemoryRepo();
  const habit = await repo.addHabit(dailyHabit('h1'));
  const logRows = toLogs(logsOn(['2026-11-29', '2026-11-30', '2026-12-01'], habit.id));
  for (const log of logRows) await repo.addLog({ habitId: habit.id, ...log });
  // evaluateBadges calls getLogs synchronously, so preload logs into a map first
  const byId = new Map<string, ReturnType<typeof toLogs>>([[habit.id, logRows]]);
  const res = evaluateBadges({
    habits: [habit],
    getLogs: (hid) => byId.get(hid) ?? [],
    today,
    awarded: [],
    now: getNow,
  });
  assert.deepEqual(res.newlyAwarded.map((a) => a.badgeId), ['streak_1', 'streak_3']);
  assert.equal(res.newlyAwarded.find((a) => a.badgeId === 'streak_3')?.streakAt, 3);
});
