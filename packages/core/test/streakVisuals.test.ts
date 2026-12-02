import { test } from 'node:test';
import assert from 'node:assert/strict';
import { type LogicalDate } from '../src/logical-date.ts';
import type { HabitRule, LogRow } from '../src/streak.ts';
import {
  computeProgressRing,
  computePunchCard,
  evaluateTwoDayRule,
} from '../src/streakVisuals.ts';

function dailyRule(startDate: LogicalDate): HabitRule {
  return { startDate, target: 1, schedule: { type: 'daily' } };
}

function logsOf(entries: Array<[LogicalDate, 'complete' | 'skip' | 'freeze' | 'relapse', number]>): LogRow[] {
  return entries.map(([date, kind, value]) => ({ logicalDate: date, kind, value }));
}

test('computeProgressRing: ทำครบทุกวันในช่วง => 100%, tier perfect', () => {
  const rule = dailyRule('2026-12-01');
  const logs = logsOf([
    ['2026-12-01', 'complete', 1],
    ['2026-12-02', 'complete', 1],
    ['2026-12-03', 'complete', 1],
  ]);
  const end: LogicalDate = '2026-12-03';
  const ring = computeProgressRing(rule, logs, '2026-12-01', end, end);
  assert.equal(ring.percentage, 100);
  assert.equal(ring.tier, 'perfect');
  assert.equal(ring.currentStreak, 3);
  assert.equal(ring.bestStreak, 3);
  assert.equal(ring.completionRate, 100);
});

test('computeProgressRing: tier boundaries at 0%, 50%, and 80% are inclusive', () => {
  const cases: Array<{
    to: LogicalDate;
    today: LogicalDate;
    logs: LogRow[];
    expectedRate: number;
    expectedTier: string;
  }> = [
    { to: '2026-12-01', today: '2026-12-02', logs: [], expectedRate: 0, expectedTier: 'slip_warning' },
    { to: '2026-12-02', today: '2026-12-03', logs: logsOf([['2026-12-01', 'complete', 1]]), expectedRate: 50, expectedTier: 'moderate' },
    { to: '2026-12-05', today: '2026-12-06', logs: logsOf([
      ['2026-12-01', 'complete', 1],
      ['2026-12-02', 'complete', 1],
      ['2026-12-03', 'complete', 1],
      ['2026-12-04', 'complete', 1],
    ]), expectedRate: 80, expectedTier: 'high' },
  ];

  for (const { to, today, logs, expectedRate, expectedTier } of cases) {
    const ring = computeProgressRing(dailyRule('2026-12-01'), logs, '2026-12-01', to, today);
    assert.equal(ring.completionRate, expectedRate);
    assert.equal(ring.tier, expectedTier);
  }
});

test('computeProgressRing: ไม่มีกำหนดทำในช่วงที่ส่ง => tier rest', () => {
  const rule: HabitRule = {
    startDate: '2026-12-01',
    target: 1,
    schedule: { type: 'weekdays', days: [1] }, // เฉพาะจันทร์
  };
  const logs: LogRow[] = [];
  const end: LogicalDate = '2026-12-02';
  const ring = computeProgressRing(rule, logs, '2026-12-02', end, end);
  assert.equal(ring.dueCount, 0);
  assert.equal(ring.tier, 'rest');
});

test('computePunchCard: ครบทั้ง 5 สถานะและ weekdays schedule', () => {
  const rule: HabitRule = {
    startDate: '2026-12-01',
    target: 1,
    schedule: { type: 'weekdays', days: [2, 3, 4, 5] }, // อังคาร-ศุกร์
  };
  const logs = logsOf([
    ['2026-12-01', 'complete', 1],
    // 2026-12-02 ไม่มี log = missed
    ['2026-12-03', 'skip', 0],
    ['2026-12-04', 'freeze', 0],
  ]);
  const end: LogicalDate = '2026-12-05'; // Saturday is not due
  const today: LogicalDate = '2026-12-06';
  const card = computePunchCard(rule, logs, '2026-12-01', end, today);
  assert.equal(card.cells.length, 5);
  assert.equal(card.cells[0].date, '2026-12-01');
  assert.equal(card.cells[0].kind, 'completed');
  assert.equal(card.cells[0].isDue, true);
  assert.equal(card.cells[1].date, '2026-12-02');
  assert.equal(card.cells[1].kind, 'missed');
  assert.equal(card.cells[2].date, '2026-12-03');
  assert.equal(card.cells[2].kind, 'skipped');
  assert.equal(card.cells[3].kind, 'frozen');
  assert.equal(card.cells[4].date, '2026-12-05');
  assert.equal(card.cells[4].kind, 'notDue');
  assert.equal(card.cells[4].isDue, false);
});

test('evaluateTwoDayRule: พลาดวันเดียว => สตรีคคงอยู่ grace ถูกใช้', () => {
  const rule = dailyRule('2026-12-01');
  const logs = logsOf([
    ['2026-12-01', 'complete', 1],
    ['2026-12-02', 'complete', 1],
    // 2026-12-03 ไม่มี log = พลาดครั้งแรก ใช้ grace
    ['2026-12-04', 'complete', 1],
  ]);
  const today: LogicalDate = '2026-12-04';
  const state = evaluateTwoDayRule(rule, logs, today);
  assert.equal(state.streak, 3);
  assert.equal(state.graceAvailable, false);
  assert.equal(state.forgivenDate, '2026-12-03');
});

test('evaluateTwoDayRule: พลาดสองวันติด => สตรีครีเซตเป็นศูนย์ สิทธิกลับมาใหม่', () => {
  const rule = dailyRule('2026-12-01');
  const logs = logsOf([
    ['2026-12-01', 'complete', 1],
    ['2026-12-02', 'complete', 1],
    // 2026-12-03 ไม่มี log = พลาดครั้งแรก ใช้ grace
    // 2026-12-04 ไม่มี log = พลาดครั้งที่สองติด รีเซต
  ]);
  const today: LogicalDate = '2026-12-04';
  const state = evaluateTwoDayRule(rule, logs, today);
  assert.equal(state.streak, 0);
  assert.equal(state.graceAvailable, true);
  assert.equal(state.forgivenDate, null);
});

test('evaluateTwoDayRule: วัน freeze/skip ไม่ถูกนับเป็นพลาด ไม่ใช้ grace', () => {
  const rule = dailyRule('2026-12-01');
  const logs = logsOf([
    ['2026-12-01', 'complete', 1],
    ['2026-12-02', 'freeze', 0],
    ['2026-12-03', 'skip', 0],
    ['2026-12-04', 'complete', 1],
  ]);
  const today: LogicalDate = '2026-12-04';
  const state = evaluateTwoDayRule(rule, logs, today);
  assert.equal(state.streak, 2);
  assert.equal(state.graceAvailable, true);
  assert.equal(state.forgivenDate, null);
});

test('evaluateTwoDayRule: ไม่เคยพลาด => grace ยังคงอยู่เต็ม', () => {
  const rule = dailyRule('2026-12-01');
  const logs = logsOf([
    ['2026-12-01', 'complete', 1],
    ['2026-12-02', 'complete', 1],
    ['2026-12-03', 'complete', 1],
  ]);
  const today: LogicalDate = '2026-12-03';
  const state = evaluateTwoDayRule(rule, logs, today);
  assert.equal(state.streak, 3);
  assert.equal(state.graceAvailable, true);
  assert.equal(state.forgivenDate, null);
});

test('computeProgressRing: quantitative habit นับสัดส่วนค่าที่บันทึกเทียบเป้า', () => {
  const rule: HabitRule = {
    startDate: '2026-12-01',
    target: 2000,
    schedule: { type: 'daily' },
  };
  const logs = logsOf([
    ['2026-12-01', 'complete', 1000], // 50% ของเป้า ไม่ถือว่าทำครบ
    ['2026-12-02', 'complete', 2000], // 100% ทำครบ
  ]);
  const end: LogicalDate = '2026-12-02';
  const ring = computeProgressRing(rule, logs, '2026-12-01', end, end);
  // completed 1 (12-02), missed 1 (12-01 ค่าต่ำกว่าเป้า) => 50%
  assert.equal(ring.completionRate, 50);
  assert.equal(ring.tier, 'moderate');
  const card = computePunchCard(rule, logs, '2026-12-01', end, end);
  assert.equal(card.cells[0].kind, 'missed');
  assert.equal(card.cells[0].value, 1000);
  assert.equal(card.cells[0].target, 2000);
});
