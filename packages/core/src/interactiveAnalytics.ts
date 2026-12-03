import { addDays, isoWeekday, type LogicalDate } from './logical-date.ts';
import type { HabitRecord, LogRecord } from './repo.ts';
import { isDue, type HabitRule, type LogRow } from './streak.ts';

export type StreakMaturityLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface BoardCell {
  date: LogicalDate;
  kind: 'empty' | 'complete' | 'freeze' | 'skip' | 'relapse';
  value: number;
  target: number;
  isDue: boolean;
  streakLengthAtDate: number;
  maturityLevel: StreakMaturityLevel;
}

export interface HabitChainRow {
  habit: HabitRecord;
  currentStreak: number;
  longestStreak: number;
  cells: BoardCell[];
}

export interface EverydayBoard {
  dates: LogicalDate[];
  rows: HabitChainRow[];
  momentumByDate: Record<LogicalDate, number>;
}

export interface WeekdayStat {
  weekday: number; // 1 (Mon) .. 7 (Sun)
  nameEn: string;
  nameTh: string;
  dueCount: number;
  doneCount: number;
  excusedCount: number;
  successRate: number; // 0 .. 100
  isVulnerable: boolean; // successRate < 60% and dueCount >= 3
  insight: string;
}

export interface StreakSpan {
  rank: number;
  length: number;
  startDate: LogicalDate;
  endDate: LogicalDate;
  isCurrent: boolean;
}

export interface StreakLedger {
  currentStreak: number;
  longestStreak: number;
  averageStreak: number;
  medianStreak: number;
  reboundDaysAverage: number;
  topRuns: StreakSpan[];
}

export type MomentumTier = 'perfect' | 'high' | 'moderate' | 'slip_warning' | 'rest';

export interface DailyMomentumDay {
  date: LogicalDate;
  dueCount: number;
  doneCount: number;
  rate: number; // 0 .. 100
  tier: MomentumTier;
}

export interface DailyMomentumSummary {
  days: DailyMomentumDay[];
  averageScore: number;
  perfectDaysCount: number;
  trendDirection: 'improving' | 'stable' | 'declining';
}

/**
 * Calculates maturity level 0..5 based on consecutive streak length.
 * Everyday App & behavioral momentum model:
 * Level 1: 1-2 days (Pale tint, nascent habit)
 * Level 2: 3-6 days (Medium tint, developing momentum)
 * Level 3: 7-20 days (Saturated, established behavior)
 * Level 4: 21-65 days (Deep vibrant, mastered routine)
 * Level 5: 66+ days (Jewel / Golden glow, identity-crystallized habit)
 */
export function getMaturityLevel(streak: number): StreakMaturityLevel {
  if (streak <= 0) return 0;
  if (streak <= 2) return 1;
  if (streak <= 6) return 2;
  if (streak <= 20) return 3;
  if (streak <= 65) return 4;
  return 5;
}

/**
 * Computes multi-habit continuous chain matrix for Everyday-style board.
 */
export function computeEverydayBoard(
  habits: HabitRecord[],
  logsByHabit: Record<string, LogRecord[]>,
  from: LogicalDate,
  to: LogicalDate,
  today: LogicalDate,
): EverydayBoard {
  const dates: LogicalDate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    dates.push(d);
  }

  const momentumByDate: Record<LogicalDate, number> = {};

  const rows: HabitChainRow[] = habits
    .filter((h) => !h.deletedAt)
    .map((habit) => {
      const logs = (logsByHabit[habit.id] ?? []).filter((l) => !l.deletedAt);
      const logMap = new Map<LogicalDate, LogRecord[]>();
      for (const log of logs) {
        const arr = logMap.get(log.logicalDate) ?? [];
        arr.push(log);
        logMap.set(log.logicalDate, arr);
      }

      // Compute rolling streak across historical timeline
      let rollingStreak = 0;
      const cells: BoardCell[] = [];

      for (const date of dates) {
        const dayLogs = logMap.get(date) ?? [];
        const due = isDue(habit.schedule, date) && date >= habit.startDate;
        const totalValue = dayLogs
          .filter((l) => l.kind === 'complete')
          .reduce((sum, l) => sum + l.value, 0);

        const hasFreeze = dayLogs.some((l) => l.kind === 'freeze' || l.kind === 'skip');
        const hasRelapse = dayLogs.some((l) => l.kind === 'relapse');
        const isDone = habit.quit ? !hasRelapse && date >= habit.startDate : totalValue >= habit.target;

        let kind: BoardCell['kind'] = 'empty';
        if (hasFreeze) {
          kind = 'freeze';
          // Ice Bridge maintains current streak without breaking or adding
        } else if (habit.quit && hasRelapse) {
          kind = 'relapse';
          rollingStreak = 0;
        } else if (isDone && (habit.quit || totalValue > 0)) {
          kind = 'complete';
          rollingStreak++;
        } else if (date < today && due) {
          rollingStreak = 0;
        }

        cells.push({
          date,
          kind,
          value: totalValue,
          target: habit.target,
          isDue: due,
          streakLengthAtDate: rollingStreak,
          maturityLevel: kind === 'complete' ? getMaturityLevel(rollingStreak) : 0,
        });
      }

      const activeLogs: LogRow[] = logs.map((l) => ({
        logicalDate: l.logicalDate,
        kind: l.kind,
        value: l.value,
      }));

      const finalLedger = evaluateStreakLedger(
        {
          startDate: habit.startDate,
          target: habit.target,
          schedule: habit.schedule,
          quit: habit.quit,
        },
        activeLogs,
        today,
      );

      return {
        habit,
        currentStreak: finalLedger.currentStreak,
        longestStreak: finalLedger.longestStreak,
        cells,
      };
    });

  // Calculate composite daily momentum across all habits
  for (const date of dates) {
    let dueCount = 0;
    let doneCount = 0;
    for (const row of rows) {
      const cell = row.cells.find((c) => c.date === date);
      if (cell && cell.isDue) {
        dueCount++;
        if (cell.kind === 'complete' || cell.kind === 'freeze') {
          doneCount++;
        }
      }
    }
    momentumByDate[date] = dueCount > 0 ? Math.round((doneCount / dueCount) * 100) : 100;
  }

  return { dates, rows, momentumByDate };
}

/**
 * Calculates Weekday Vulnerability metrics for a habit (Loop Habit Tracker statistical model).
 * Dissects adherence by ISO weekday (1=Mon ... 7=Sun) and flags systematic friction zones.
 */
export function computeWeekdayVulnerability(
  rule: HabitRule,
  logs: LogRow[],
  from: LogicalDate,
  today: LogicalDate,
): WeekdayStat[] {
  const weekdayNamesEn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekdayNamesTh = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ', 'ศุกร์', 'เสาร์', 'อาทิตย์'];

  const tally = Array.from({ length: 7 }, (_, i) => ({
    weekday: i + 1,
    nameEn: weekdayNamesEn[i],
    nameTh: weekdayNamesTh[i],
    dueCount: 0,
    doneCount: 0,
    excusedCount: 0,
  }));

  const logMap = new Map<LogicalDate, LogRow[]>();
  for (const log of logs) {
    if (log.deletedAt || log.logicalDate > today) continue;
    const arr = logMap.get(log.logicalDate) ?? [];
    arr.push(log);
    logMap.set(log.logicalDate, arr);
  }

  for (let d = from; d <= today; d = addDays(d, 1)) {
    if (d < rule.startDate) continue;
    if (!isDue(rule.schedule, d)) continue;

    const wIndex = isoWeekday(d) - 1;
    const dayLogs = logMap.get(d) ?? [];
    const isExcused = dayLogs.some((l) => l.kind === 'skip' || l.kind === 'freeze');

    if (isExcused) {
      tally[wIndex].excusedCount++;
      // Excused days do not count against vulnerability denominator
      continue;
    }

    tally[wIndex].dueCount++;
    const totalVal = dayLogs.filter((l) => l.kind === 'complete').reduce((s, l) => s + l.value, 0);
    const isDone = rule.quit ? !dayLogs.some((l) => l.kind === 'relapse') : totalVal >= rule.target;
    if (isDone) {
      tally[wIndex].doneCount++;
    }
  }

  return tally.map((t) => {
    const rate = t.dueCount > 0 ? Math.round((t.doneCount / t.dueCount) * 100) : 100;
    const isVulnerable = rate < 60 && t.dueCount >= 3;
    let insight = `ความสม่ำเสมอ ${rate}% (${t.doneCount}/${t.dueCount} ครั้ง)`;
    if (t.dueCount === 0) {
      insight = 'ไม่มีกำหนดทำในวันดังกล่าว';
    } else if (isVulnerable) {
      insight = `⚠️ จุดเปราะบาง: อัตราสำเร็จเพียง ${rate}% แนะนำปรับลดเป้าหรือเพิ่ม Anchor ในวัน${t.nameTh}`;
    } else if (rate >= 90) {
      insight = `🌟 แข็งแกร่งมาก: อัตราสำเร็จ ${rate}%`;
    }

    return {
      ...t,
      successRate: rate,
      isVulnerable,
      insight,
    };
  });
}

/**
 * Calculates historical streak runs ledger (Top K streaks) and rebound dynamics.
 * Supports exact date ranges, average streak length, median, and rebound latency.
 */
export function evaluateStreakLedger(
  rule: HabitRule,
  logs: LogRow[],
  today: LogicalDate,
  topLimit = 5,
): StreakLedger {
  const logMap = new Map<LogicalDate, LogRow[]>();
  for (const log of logs) {
    if (log.deletedAt || log.logicalDate > today) continue;
    const arr = logMap.get(log.logicalDate) ?? [];
    arr.push(log);
    logMap.set(log.logicalDate, arr);
  }

  const runs: StreakSpan[] = [];
  let inRun = false;
  let runStart: LogicalDate = rule.startDate;
  let runEnd: LogicalDate = rule.startDate;
  let runLength = 0;
  let lastLapseDate: LogicalDate | null = null;
  const reboundDelays: number[] = [];

  for (let d = rule.startDate; d <= today; d = addDays(d, 1)) {
    if (!isDue(rule.schedule, d)) continue;

    const dayLogs = logMap.get(d) ?? [];
    const isExcused = dayLogs.some((l) => l.kind === 'skip' || l.kind === 'freeze');
    const totalVal = dayLogs.filter((l) => l.kind === 'complete').reduce((s, l) => s + l.value, 0);
    const isDone = rule.quit ? !dayLogs.some((l) => l.kind === 'relapse') : totalVal >= rule.target;

    if (isDone) {
      if (!inRun) {
        inRun = true;
        runStart = d;
        runEnd = d;
        runLength = 1;
        if (lastLapseDate) {
          // Days elapsed from lapse until resumption
          const diffDays = Math.max(1, Math.round((new Date(d).getTime() - new Date(lastLapseDate).getTime()) / 86400000));
          reboundDelays.push(diffDays);
          lastLapseDate = null;
        }
      } else {
        runLength++;
        runEnd = d;
      }
    } else if (isExcused) {
      // Ice bridge preserves ongoing run without breaking
      continue;
    } else {
      // Missed / Lapsed
      if (d === today) {
        // Today is not yet decided/missed until day concludes
        break;
      }
      if (inRun) {
        runs.push({
          rank: 0,
          length: runLength,
          startDate: runStart,
          endDate: runEnd,
          isCurrent: false,
        });
        inRun = false;
        runLength = 0;
        lastLapseDate = d;
      }
    }
  }

  // Active open run ending at today or yesterday
  let currentStreak = 0;
  if (inRun) {
    currentStreak = runLength;
    runs.push({
      rank: 0,
      length: runLength,
      startDate: runStart,
      endDate: runEnd,
      isCurrent: true,
    });
  }

  // Sort descending by length
  const sortedRuns = [...runs].sort((a, b) => b.length - a.length);
  const topRuns = sortedRuns.slice(0, topLimit).map((run, idx) => ({
    ...run,
    rank: idx + 1,
  }));

  const longestStreak = topRuns[0]?.length ?? 0;
  const averageStreak =
    runs.length > 0
      ? Math.round((runs.reduce((acc, r) => acc + r.length, 0) / runs.length) * 10) / 10
      : 0;

  // Median streak calculation
  let medianStreak = 0;
  if (runs.length > 0) {
    const lengths = runs.map((r) => r.length).sort((a, b) => a - b);
    const mid = Math.floor(lengths.length / 2);
    medianStreak = lengths.length % 2 !== 0 ? lengths[mid] : (lengths[mid - 1] + lengths[mid]) / 2;
  }

  const reboundDaysAverage =
    reboundDelays.length > 0
      ? Math.round((reboundDelays.reduce((acc, v) => acc + v, 0) / reboundDelays.length) * 10) / 10
      : 1;

  return {
    currentStreak,
    longestStreak,
    averageStreak,
    medianStreak,
    reboundDaysAverage,
    topRuns,
  };
}

/**
 * Computes Daily Momentum Index across all habits (Way of Life model).
 * Categorizes each day into performance tiers:
 * - 100%: 'perfect' (🌟 Perfect Day)
 * - 80-99%: 'high'
 * - 50-79%: 'moderate'
 * - <50%: 'slip_warning'
 * - 0 due: 'rest'
 */
export function computeDailyMomentumIndex(
  habits: HabitRecord[],
  logsByHabit: Record<string, LogRecord[]>,
  from: LogicalDate,
  to: LogicalDate,
  _today: LogicalDate,
): DailyMomentumSummary {
  const activeHabits = habits.filter((h) => !h.deletedAt);
  const days: DailyMomentumDay[] = [];
  let perfectDaysCount = 0;
  let totalScoreSum = 0;
  let evaluatedDaysCount = 0;

  for (let d = from; d <= to; d = addDays(d, 1)) {
    let dueCount = 0;
    let doneCount = 0;

    for (const habit of activeHabits) {
      if (d < habit.startDate) continue;
      if (!isDue(habit.schedule, d)) continue;

      const logs = (logsByHabit[habit.id] ?? []).filter((l) => !l.deletedAt && l.logicalDate === d);
      const isExcused = logs.some((l) => l.kind === 'skip' || l.kind === 'freeze');
      if (isExcused) {
        // Excused days count toward adherence in daily momentum
        dueCount++;
        doneCount++;
        continue;
      }

      dueCount++;
      const val = logs.filter((l) => l.kind === 'complete').reduce((acc, l) => acc + l.value, 0);
      const isDone = habit.quit ? !logs.some((l) => l.kind === 'relapse') : val >= habit.target;
      if (isDone) {
        doneCount++;
      }
    }

    if (dueCount === 0) {
      days.push({
        date: d,
        dueCount: 0,
        doneCount: 0,
        rate: 100,
        tier: 'rest',
      });
      continue;
    }

    const rate = Math.round((doneCount / dueCount) * 100);
    totalScoreSum += rate;
    evaluatedDaysCount++;

    let tier: MomentumTier = 'slip_warning';
    if (rate >= 100) {
      tier = 'perfect';
      perfectDaysCount++;
    } else if (rate >= 80) {
      tier = 'high';
    } else if (rate >= 50) {
      tier = 'moderate';
    }

    days.push({
      date: d,
      dueCount,
      doneCount,
      rate,
      tier,
    });
  }

  const averageScore = evaluatedDaysCount > 0 ? Math.round(totalScoreSum / evaluatedDaysCount) : 100;

  // Evaluate trend over first half vs second half
  let trendDirection: 'improving' | 'stable' | 'declining' = 'stable';
  if (days.length >= 6) {
    const half = Math.floor(days.length / 2);
    const firstHalf = days.slice(0, half).filter((d) => d.tier !== 'rest');
    const secondHalf = days.slice(half).filter((d) => d.tier !== 'rest');
    const avg1 = firstHalf.length > 0 ? firstHalf.reduce((s, d) => s + d.rate, 0) / firstHalf.length : 0;
    const avg2 = secondHalf.length > 0 ? secondHalf.reduce((s, d) => s + d.rate, 0) / secondHalf.length : 0;

    if (avg2 - avg1 > 5) {
      trendDirection = 'improving';
    } else if (avg1 - avg2 > 5) {
      trendDirection = 'declining';
    }
  }

  return {
    days,
    averageScore,
    perfectDaysCount,
    trendDirection,
  };
}

export interface HabitAnalyticsSummary {
  habitId: string;
  from: LogicalDate;
  to: LogicalDate;
  momentumTier: MomentumTier;
  averageScore: number;
  perfectDaysCount: number;
  trendDirection: DailyMomentumSummary['trendDirection'];
  topVulnerableWeekday: WeekdayStat | null;
  weekdayStats: WeekdayStat[];
  streakLedger: StreakLedger;
}

/**
 * Pure single-habit analytics summary combining daily momentum tier/trend,
 * weekday vulnerability insight, and streak ledger for detail cards and AI insights.
 * Bounds evaluation window to `today` so future dates/logs never skew metrics.
 */
export function habitAnalyticsSummary(
  habit: HabitRecord,
  logs: LogRecord[],
  from: LogicalDate,
  to: LogicalDate,
  today: LogicalDate,
  topLimit = 5,
): HabitAnalyticsSummary {
  const effectiveTo: LogicalDate = to <= today ? to : today;
  const scopedLogs = logs.filter(
    (l) => l.habitId === habit.id && !l.deletedAt && l.logicalDate <= today,
  );

  const rule: HabitRule = {
    startDate: habit.startDate,
    target: habit.target,
    schedule: habit.schedule,
    quit: habit.quit,
  };

  const momentum = computeDailyMomentumIndex(
    [habit],
    { [habit.id]: scopedLogs },
    from,
    effectiveTo,
    today,
  );

  const evaluatedDays = momentum.days.filter((d) => d.tier !== 'rest');
  let momentumTier: MomentumTier = 'rest';
  if (evaluatedDays.length > 0) {
    if (momentum.averageScore >= 100) {
      momentumTier = 'perfect';
    } else if (momentum.averageScore >= 80) {
      momentumTier = 'high';
    } else if (momentum.averageScore >= 50) {
      momentumTier = 'moderate';
    } else {
      momentumTier = 'slip_warning';
    }
  }

  const weekdayStats = computeWeekdayVulnerability(rule, scopedLogs, from, effectiveTo);
  const dueWeekdays = weekdayStats.filter((w) => w.dueCount > 0);
  const topVulnerableWeekday =
    dueWeekdays.length === 0
      ? null
      : [...dueWeekdays].sort((a, b) => {
          if (a.isVulnerable !== b.isVulnerable) return a.isVulnerable ? -1 : 1;
          if (a.successRate !== b.successRate) return a.successRate - b.successRate;
          if (a.dueCount !== b.dueCount) return b.dueCount - a.dueCount;
          return a.weekday - b.weekday;
        })[0];

  const streakLedger = evaluateStreakLedger(rule, scopedLogs, today, topLimit);

  return {
    habitId: habit.id,
    from,
    to: effectiveTo,
    momentumTier,
    averageScore: momentum.averageScore,
    perfectDaysCount: momentum.perfectDaysCount,
    trendDirection: momentum.trendDirection,
    topVulnerableWeekday,
    weekdayStats,
    streakLedger,
  };
}
