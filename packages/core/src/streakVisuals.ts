// Streak visualization engine: progress ring, calendar punch card, and 2-Day Rule.
// Pure: same (rule, logs, dates) always gives the same result.
// Reverse engineered from Streaks (Crunchy Bagel, Apple Design Award 2016),
// Habitify, Loop Habit Tracker, Way of Life.
// No UI, no I/O, no browser globals. Safe under `node --experimental-strip-types`.

import { addDays, isoWeekday, type LogicalDate } from './logical-date.ts';
import {
  aggregateHabitStatistics,
  type HabitStatistics,
} from './aggregateStatistics.ts';
import {
  evaluateStreak,
  isDue,
  type HabitRule,
  type LogRow,
} from './streak.ts';
import { getMaturityLevel, type StreakMaturityLevel } from './interactiveAnalytics.ts';

export type RingTier = 'perfect' | 'high' | 'moderate' | 'slip_warning' | 'rest';

export interface ProgressRingResult {
  habitId: string;
  from: LogicalDate;
  to: LogicalDate;
  /** 0..100 ความเต็มของวงล้อ = อัตราสำเร็จในช่วงเวลาที่กำหนด */
  percentage: number;
  currentStreak: number;
  bestStreak: number;
  completionRate: number; // 0..100
  dueCount: number;
  doneCount: number;
  tier: RingTier;
  /** ระดับความสุกงอมของสตรีคปัจจุบัน (0-5) ใช้เลือกสีวงล้อ */
  maturityLevel: StreakMaturityLevel;
}

export interface PunchCell {
  date: LogicalDate;
  kind: 'completed' | 'missed' | 'skipped' | 'frozen' | 'notDue';
  value: number;
  target: number;
  isDue: boolean;
}

export interface PunchCardResult {
  habitId: string;
  from: LogicalDate;
  to: LogicalDate;
  cells: PunchCell[];
}

export interface TwoDayRuleState {
  /** สตรีคภายใต้กลไก 2-Day Rule (ขาดครั้งเดียวให้อภัย ขาดสองวันติดถึงรีเซต) */
  streak: number;
  /** ยังเหลือสิทธิยกโทษการขาดอีกหนึ่งวันหรือไม่ */
  graceAvailable: boolean;
  /** วันที่ถูกยกโทษไปแล้ว (ถ้า graceAvailable = false) */
  forgivenDate: LogicalDate | null;
}

/** แปลงอัตราสำเร็จ 0..100 เป็นระดับทier ของวงล้อ */
function rateToTier(rate: number): RingTier {
  if (rate >= 100) return 'perfect';
  if (rate >= 80) return 'high';
  if (rate >= 50) return 'moderate';
  return 'slip_warning';
}

/** คำนวณผลลัพธ์สำหรับวาด progress ring วงกลมของนิสัยหนึ่งในช่วง [from, to] */
export function computeProgressRing(
  rule: HabitRule,
  logs: LogRow[],
  from: LogicalDate,
  to: LogicalDate,
  today: LogicalDate,
  habitId = '',
): ProgressRingResult {
  const stats = aggregateHabitStatistics(rule, logs, from, to, today, habitId);
  const streak = evaluateStreak(rule, logs, today);
  const percentage = stats.completionRate;
  return {
    habitId: stats.habitId,
    from: stats.from,
    to: stats.to,
    percentage,
    currentStreak: streak.current,
    bestStreak: streak.longest,
    completionRate: stats.completionRate,
    dueCount: stats.dueDays,
    doneCount: stats.completedDays,
    tier: stats.dueDays === 0 ? 'rest' : rateToTier(percentage),
    maturityLevel: getMaturityLevel(streak.current),
  };
}

/** คำนวณเซลล์ปฏิทิน punch card รายวัน สำหรับวาดจุดสีบนปฏิทินรายเดือน/รายปี */
export function computePunchCard(
  rule: HabitRule,
  logs: LogRow[],
  from: LogicalDate,
  to: LogicalDate,
  today: LogicalDate,
  habitId = '',
): PunchCardResult {
  const stats = aggregateHabitStatistics(rule, logs, from, to, today, habitId);
  const cells: PunchCell[] = stats.days.map((d) => ({
    date: d.date,
    kind: d.state,
    value: d.value,
    target: d.target,
    isDue: d.state !== 'notDue',
  }));
  return { habitId: stats.habitId, from: stats.from, to: stats.to, cells };
}

/** ประเมินสตรีคภายใต้กลไก 2-Day Rule ของ Streaks:
 *  พลาดวันเดียว -> สตรีคคงอยู่ (ใช้สิทธิยกโทษหนึ่งครั้ง) แต่ไม่เพิ่มสตรีค
 *  พลาดสองวันติดต่อกัน -> สตรีครีเซตเป็นศูนย์
 *  วันข้าม/ฟรีซ (skip/freeze) ไม่นับเป็นพลาด และไม่ใช้สิทธิยกโทษ
 */
export function evaluateTwoDayRule(
  rule: HabitRule,
  logs: LogRow[],
  today: LogicalDate,
): TwoDayRuleState {
  const logMap = new Map<LogicalDate, LogRow[]>();
  for (const log of logs) {
    if (log.deletedAt || log.logicalDate > today) continue;
    const arr = logMap.get(log.logicalDate) ?? [];
    arr.push(log);
    logMap.set(log.logicalDate, arr);
  }

  let streak = 0;
  let graceAvailable = true;
  let forgivenDate: LogicalDate | null = null;

  for (let d = rule.startDate; d <= today; d = addDays(d, 1)) {
    if (!isDue(rule.schedule, d)) continue;

    const dayLogs = logMap.get(d) ?? [];
    const isExcused = dayLogs.some((l) => l.kind === 'skip' || l.kind === 'freeze');
    const totalVal = dayLogs
      .filter((l) => l.kind === 'complete')
      .reduce((sum, l) => sum + l.value, 0);
    const isDone = rule.quit
      ? !dayLogs.some((l) => l.kind === 'relapse')
      : totalVal >= rule.target;

    if (isDone) {
      streak++;
    } else if (isExcused) {
      // วันหยุดโดยเจตนา/ฟรีซ ไม่ขัดสตรีค ไม่ใช้สิทธิยกโทษ
      continue;
    } else {
      // พลาดจริง
      if (graceAvailable) {
        graceAvailable = false;
        forgivenDate = d;
        // สตรีคคงเดิม ไม่เพิ่ม ไม่รีเซต
      } else {
        streak = 0;
        graceAvailable = true;
        forgivenDate = null;
      }
    }
  }

  return { streak, graceAvailable, forgivenDate };
}

/** สรุปสถานะวงล้อหลายเส้นสำหรับหน้า Today/Stats แบบเห็นภาพรวมทีละนิสัย */
export interface HabitRingSummary {
  habitId: string;
  habitName: string;
  color: string;
  currentStreak: number;
  bestStreak: number;
  completionRate: number;
  tier: RingTier;
  maturityLevel: StreakMaturityLevel;
  graceAvailable: boolean;
}

export function computeHabitRingSummaries(
  habits: { id: string; name: string; color?: string }[],
  getLogs: (habitId: string) => LogRow[],
  getRule: (habitId: string) => HabitRule,
  today: LogicalDate,
  from: LogicalDate,
  to: LogicalDate,
): HabitRingSummary[] {
  return habits.map((habit) => {
    const rule = getRule(habit.id);
    const logs = getLogs(habit.id);
    const ring = computeProgressRing(rule, logs, from, to, today, habit.id);
    const twoDay = evaluateTwoDayRule(rule, logs, today);
    return {
      habitId: habit.id,
      habitName: habit.name,
      color: habit.color ?? '#3b82f6',
      currentStreak: ring.currentStreak,
      bestStreak: ring.bestStreak,
      completionRate: ring.completionRate,
      tier: ring.tier,
      maturityLevel: ring.maturityLevel,
      graceAvailable: twoDay.graceAvailable,
    };
  });
}
