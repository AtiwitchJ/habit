// Badge / streak-milestone engine. Pure: same (habits, logs, today, awarded, now) => same result.
// Reverse engineered from Streaks, HabitStreak, Loop Habit Tracker, Everyday, Way of Life.
// Milestones at 1 / 3 / 7 / 21 / 30 / 100 / 365 days + total check-in + perfect week/month badges.
// No UI, no I/O, no browser globals. Safe under `node --experimental-strip-types`.

import { addDays, type LogicalDate } from './logical-date.ts';
import { evaluateStreak, isDue, type HabitRule, type LogRow, type Schedule } from './streak.ts';
import type { HabitRecord } from './repo.ts';
import { uuidv7 } from './ids.ts';

export type BadgeKind = 'streak' | 'total_checkins' | 'perfect_week' | 'perfect_month';

export interface BadgeDefinition {
  id: string; // e.g. 'streak_7'
  kind: BadgeKind;
  nameTh: string;
  nameEn: string;
  descriptionTh: string;
  descriptionEn: string;
  threshold: number; // days (streak) or count (total_checkins) required
  icon: string; // one emoji
  color: string; // hex, reused from HabitRecord.color palette
  xpBonus: number;
  goldBonus: number;
  oneTime: boolean; // awarded once per habit (true) or repeatable
}

export interface BadgeAward {
  id: string;
  habitId: string;
  badgeId: string;
  earnedAt: string; // ISO-8601
  streakAt: number; // streak value at the moment of earning
}

export interface BadgeProgress {
  habitId: string;
  habitName: string;
  currentStreak: number;
  totalCheckins: number;
  nextBadge?: BadgeDefinition;
  daysToNext: number;
  percent: number; // 0..100 toward the next badge
}

export interface BadgeResult {
  newlyAwarded: BadgeAward[];
  allAwarded: BadgeAward[]; // previously awarded merged with newlyAwarded
  progress: BadgeProgress[]; // per-habit progress toward next badge (for UI)
}

/** Catalog of milestone badges. Static, shared by every user. */
export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'streak_1',
    kind: 'streak',
    nameTh: 'วันแรก',
    nameEn: 'First Day',
    descriptionTh: 'เช็คอินนิสัยนี้วันแรกสำเร็จ',
    descriptionEn: 'Complete your first day on this habit',
    threshold: 1,
    icon: '✨',
    color: '#00BCD4',
    xpBonus: 10,
    goldBonus: 2,
    oneTime: true,
  },
  {
    id: 'streak_3',
    kind: 'streak',
    nameTh: 'ก้าวแรก',
    nameEn: 'First Steps',
    descriptionTh: 'รักษาสตรีคต่อเนื่องครบ 3 วัน',
    descriptionEn: 'Maintain a streak for 3 consecutive days',
    threshold: 3,
    icon: '🌱',
    color: '#8BC34A',
    xpBonus: 20,
    goldBonus: 5,
    oneTime: true,
  },
  {
    id: 'streak_7',
    kind: 'streak',
    nameTh: 'หนึ่งสัปดาห์',
    nameEn: 'One Week',
    descriptionTh: 'รักษาสตรีคต่อเนื่องครบ 7 วัน',
    descriptionEn: 'Maintain a streak for 7 consecutive days',
    threshold: 7,
    icon: '🔥',
    color: '#FF9800',
    xpBonus: 50,
    goldBonus: 10,
    oneTime: true,
  },
  {
    id: 'streak_21',
    kind: 'streak',
    nameTh: 'สร้างนิสัย',
    nameEn: 'Habit Formed',
    descriptionTh: 'รักษาสตรีคต่อเนื่องครบ 21 วัน',
    descriptionEn: 'Maintain a streak for 21 consecutive days',
    threshold: 21,
    icon: '💪',
    color: '#9C27B0',
    xpBonus: 100,
    goldBonus: 20,
    oneTime: true,
  },
  {
    id: 'streak_30',
    kind: 'streak',
    nameTh: 'หนึ่งเดือน',
    nameEn: 'One Month',
    descriptionTh: 'รักษาสตรีคต่อเนื่องครบ 30 วัน',
    descriptionEn: 'Maintain a streak for 30 consecutive days',
    threshold: 30,
    icon: '🏆',
    color: '#FF5722',
    xpBonus: 200,
    goldBonus: 50,
    oneTime: true,
  },
  {
    id: 'streak_100',
    kind: 'streak',
    nameTh: 'หนึ่งร้อยวัน',
    nameEn: 'Century',
    descriptionTh: 'รักษาสตรีคต่อเนื่องครบ 100 วัน',
    descriptionEn: 'Maintain a streak for 100 consecutive days',
    threshold: 100,
    icon: '💯',
    color: '#F44336',
    xpBonus: 1000,
    goldBonus: 200,
    oneTime: true,
  },
  {
    id: 'streak_365',
    kind: 'streak',
    nameTh: 'หนึ่งปี',
    nameEn: 'One Year',
    descriptionTh: 'รักษาสตรีคต่อเนื่องครบ 365 วัน',
    descriptionEn: 'Maintain a streak for 365 consecutive days',
    threshold: 365,
    icon: '👑',
    color: '#FFD700',
    xpBonus: 5000,
    goldBonus: 1000,
    oneTime: true,
  },
  {
    id: 'checkins_10',
    kind: 'total_checkins',
    nameTh: 'เช็คอิน 10 ครั้ง',
    nameEn: 'Ten Check-ins',
    descriptionTh: 'เช็คอินนิสัยนี้ครบ 10 ครั้ง',
    descriptionEn: 'Check in to this habit 10 times',
    threshold: 10,
    icon: '✅',
    color: '#4CAF50',
    xpBonus: 10,
    goldBonus: 3,
    oneTime: true,
  },
  {
    id: 'checkins_100',
    kind: 'total_checkins',
    nameTh: 'เช็คอิน 100 ครั้ง',
    nameEn: 'Hundred Check-ins',
    descriptionTh: 'เช็คอินนิสัยนี้ครบ 100 ครั้ง',
    descriptionEn: 'Check in to this habit 100 times',
    threshold: 100,
    icon: '🎖️',
    color: '#2196F3',
    xpBonus: 100,
    goldBonus: 25,
    oneTime: true,
  },
  {
    id: 'perfect_week',
    kind: 'perfect_week',
    nameTh: 'สัปดาห์สมบูรณ์แบบ',
    nameEn: 'Perfect Week',
    descriptionTh: 'ทำนิสัยครบทุกวันที่ถึงกำหนดตลอด 7 วันติดกันโดยไม่พลาด',
    descriptionEn: 'Complete every due day across a full 7-day window without missing',
    threshold: 7,
    icon: '🌟',
    color: '#FFC107',
    xpBonus: 75,
    goldBonus: 15,
    oneTime: true,
  },
  {
    id: 'perfect_month',
    kind: 'perfect_month',
    nameTh: 'เดือนสมบูรณ์แบบ',
    nameEn: 'Perfect Month',
    descriptionTh: 'ทำนิสัยครบทุกวันที่ถึงกำหนดตลอด 30 วันเต็มโดยไม่พลาด',
    descriptionEn: 'Complete every due day across a full 30-day window without missing',
    threshold: 30,
    icon: '💎',
    color: '#3F51B5',
    xpBonus: 300,
    goldBonus: 75,
    oneTime: true,
  },
];

/** Badge lookup by id. */
export function getBadgeDefinition(id: string): BadgeDefinition | undefined {
  return BADGE_CATALOG.find((b) => b.id === id);
}

/** Streak milestones sorted ascending, for progress UI. */
export const STREAK_MILESTONES = BADGE_CATALOG
  .filter((b) => b.kind === 'streak')
  .sort((a, b) => a.threshold - b.threshold);

/** Build a HabitRule from a HabitRecord so evaluateStreak can score it. */
export function ruleOf(habit: HabitRecord): HabitRule {
  return {
    startDate: habit.startDate,
    target: habit.target,
    schedule: habit.schedule as Schedule,
    quit: habit.quit,
  };
}

/** Count non-deleted 'complete' logs on or before `today`. */
function totalCheckinsBefore(logs: LogRow[], today: LogicalDate): number {
  let n = 0;
  for (const log of logs) {
    if (log.deletedAt) continue;
    if (log.kind !== 'complete') continue;
    if (log.logicalDate > today) continue;
    n += 1;
  }
  return n;
}

/** Already-awarded badge ids for a given habit (respects one-time badges). */
function awardedIdsFor(awarded: BadgeAward[], habitId: string): Set<string> {
  const set = new Set<string>();
  for (const a of awarded) {
    if (a.habitId === habitId) set.add(a.badgeId);
  }
  return set;
}

/** Next not-yet-awarded streak milestone for a habit's current streak. */
function nextStreakBadge(
  catalog: BadgeDefinition[],
  currentStreak: number,
  awardedIds: Set<string>,
): BadgeDefinition | undefined {
  let next: BadgeDefinition | undefined;
  for (const badge of catalog) {
    if (badge.kind !== 'streak') continue;
    if (awardedIds.has(badge.id)) continue;
    if (badge.threshold <= currentStreak) continue; // already reachable => should have been awarded
    if (!next || badge.threshold < next.threshold) next = badge;
  }
  return next;
}

/** Check whether every due day/period across the trailing `windowDays` (ending on `today`) was strictly completed. */
function isPerfectWindow(rule: HabitRule, logs: LogRow[], windowDays: number, today: LogicalDate): boolean {
  if (windowDays <= 0) return false;
  const windowStart = addDays(today, -(windowDays - 1));
  if (rule.startDate > windowStart) return false;

  const totals = new Map<LogicalDate, { value: number; relapsed: boolean }>();
  for (const log of logs) {
    if (log.deletedAt || log.logicalDate < windowStart || log.logicalDate > today) continue;
    const entry = totals.get(log.logicalDate) ?? { value: 0, relapsed: false };
    if (log.kind === 'complete') entry.value += log.value;
    else if (log.kind === 'relapse') entry.relapsed = true;
    totals.set(log.logicalDate, entry);
  }

  const isCompletedDay = (date: LogicalDate): boolean => {
    const entry = totals.get(date);
    if (rule.quit) return !entry?.relapsed;
    return (entry?.value ?? 0) >= rule.target;
  };

  const countCompleted = (from: LogicalDate, to: LogicalDate): number => {
    let count = 0;
    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (isCompletedDay(d)) count++;
    }
    return count;
  };

  const { schedule } = rule;
  if (schedule.type === 'times_per_week') {
    const weeks = Math.max(1, Math.floor(windowDays / 7));
    for (let w = 0; w < weeks; w++) {
      const end = addDays(today, -w * 7);
      const start = addDays(end, -6);
      if (countCompleted(start, end) < schedule.count) return false;
    }
    return true;
  }
  if (schedule.type === 'times_per_month') {
    const required = windowDays >= 30 ? schedule.count : Math.max(1, Math.ceil((windowDays / 30) * schedule.count));
    return countCompleted(windowStart, today) >= required;
  }
  if (schedule.type === 'times_per_year') {
    const required = Math.max(1, Math.ceil((windowDays / 365) * schedule.count));
    return countCompleted(windowStart, today) >= required;
  }

  let dueDays = 0;
  for (let d = windowStart; d <= today; d = addDays(d, 1)) {
    if (!isDue(schedule, d)) continue;
    dueDays++;
    if (!isCompletedDay(d)) return false;
  }
  return dueDays > 0;
}

/**
 * Evaluate which badges a user has newly earned.
 *
 * Pure domain logic. `getLogs` supplies logs per habit (repo or memory), `today` is the
 * logical date, `awarded` is the list of badges already earned (to avoid re-awarding
 * one-time badges), and `now` stamps earnedAt (default: current time).
 */
export function evaluateBadges({
  habits,
  getLogs,
  today,
  awarded,
  now = () => new Date(),
}: {
  habits: HabitRecord[];
  getLogs: (habitId: string) => LogRow[];
  today: LogicalDate;
  awarded: BadgeAward[];
  now?: () => Date;
}): BadgeResult {
  const newlyAwarded: BadgeAward[] = [];
  const progress: BadgeProgress[] = [];

  for (const habit of habits) {
    const rule = ruleOf(habit);
    const logs = getLogs(habit.id);
    const streak = evaluateStreak(rule, logs, today).current;
    const total = totalCheckinsBefore(logs, today);
    const awardedIds = awardedIdsFor(awarded, habit.id);

    // Streak milestones
    for (const badge of STREAK_MILESTONES) {
      if (awardedIds.has(badge.id)) continue;
      if (streak < badge.threshold) continue;
      newlyAwarded.push({
        id: uuidv7(now().getTime()),
        habitId: habit.id,
        badgeId: badge.id,
        earnedAt: now().toISOString(),
        streakAt: streak,
      });
      awardedIds.add(badge.id);
    }

    // Total check-in milestones
    for (const badge of BADGE_CATALOG) {
      if (badge.kind !== 'total_checkins') continue;
      if (awardedIds.has(badge.id)) continue;
      if (total < badge.threshold) continue;
      newlyAwarded.push({
        id: uuidv7(now().getTime()),
        habitId: habit.id,
        badgeId: badge.id,
        earnedAt: now().toISOString(),
        streakAt: streak,
      });
      awardedIds.add(badge.id);
    }

    // Perfect week / perfect month milestones
    for (const badge of BADGE_CATALOG) {
      if (badge.kind !== 'perfect_week' && badge.kind !== 'perfect_month') continue;
      if (awardedIds.has(badge.id)) continue;
      if (!isPerfectWindow(rule, logs, badge.threshold, today)) continue;
      newlyAwarded.push({
        id: uuidv7(now().getTime()),
        habitId: habit.id,
        badgeId: badge.id,
        earnedAt: now().toISOString(),
        streakAt: streak,
      });
      awardedIds.add(badge.id);
    }

    // Progress toward next streak badge (UI)
    const nextBadge = nextStreakBadge(STREAK_MILESTONES, streak, awardedIds);
    progress.push({
      habitId: habit.id,
      habitName: habit.name,
      currentStreak: streak,
      totalCheckins: total,
      nextBadge,
      daysToNext: nextBadge ? Math.max(0, nextBadge.threshold - streak) : 0,
      percent: nextBadge ? Math.min(100, Math.round((streak / nextBadge.threshold) * 100)) : 100,
    });
  }

  const allAwarded = [...awarded, ...newlyAwarded];
  return { newlyAwarded, allAwarded, progress };
}

/** Create a single badge award record (used by repo/transport layer when granting a badge). */
export function createBadgeAward({
  habitId,
  badgeId,
  streakAt,
  now = () => new Date(),
}: {
  habitId: string;
  badgeId: string;
  streakAt: number;
  now?: () => Date;
}): BadgeAward {
  const at = now();
  return {
    id: uuidv7(at.getTime()),
    habitId,
    badgeId,
    earnedAt: at.toISOString(),
    streakAt,
  };
}
