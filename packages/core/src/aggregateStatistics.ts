// Pure date-level aggregates used by the weekly, monthly, and all-time statistics views.
import { addDays, startOfIsoWeek, type LogicalDate } from './logical-date.ts';
import { isDue, type HabitRule, type LogRow } from './streak.ts';

export type HabitDayState = 'completed' | 'missed' | 'notDue' | 'skipped' | 'frozen';

export interface HabitDayStatistic {
  date: LogicalDate;
  state: HabitDayState;
  value: number;
  target: number;
}

export interface HabitStatistics {
  habitId: string;
  from: LogicalDate;
  to: LogicalDate;
  completedDays: number;
  missedDays: number;
  notDueDays: number;
  excusedDays: number;
  skippedDays: number;
  frozenDays: number;
  dueDays: number;
  completionRate: number;
  activeDays: number;
  days: HabitDayStatistic[];
}

function periodBounds(schedule: HabitRule['schedule'], date: LogicalDate): [LogicalDate, LogicalDate] | null {
  if (schedule.type === 'times_per_week') {
    const start = startOfIsoWeek(date);
    return [start, addDays(start, 6)];
  }
  if (schedule.type === 'times_per_month') {
    const start = `${date.slice(0, 7)}-01`;
    const end = addDays(`${addDays(start, 32).slice(0, 7)}-01`, -1);
    return [start, end];
  }
  if (schedule.type === 'times_per_year') return [`${date.slice(0, 4)}-01-01`, `${date.slice(0, 4)}-12-31`];
  return null;
}

export function aggregateHabitStatistics(
  rule: HabitRule,
  logs: LogRow[],
  from: LogicalDate,
  to: LogicalDate,
  today: LogicalDate,
  habitId = '',
): HabitStatistics {
  if (!(rule.target > 0)) throw new RangeError('target must be > 0');
  const totals = new Map<LogicalDate, { value: number; relapsed: boolean; skipped: boolean; frozen: boolean }>();
  for (const log of logs) {
    if (log.deletedAt || log.logicalDate > today || log.logicalDate > to) continue;
    const total = totals.get(log.logicalDate) ?? { value: 0, relapsed: false, skipped: false, frozen: false };
    if (log.kind === 'complete') total.value += log.value;
    else if (log.kind === 'relapse') total.relapsed = true;
    else if (log.kind === 'skip') total.skipped = true;
    else total.frozen = true;
    totals.set(log.logicalDate, total);
  }

  let completedDays = 0;
  let missedDays = 0;
  let notDueDays = 0;
  let skippedDays = 0;
  let frozenDays = 0;
  let activeDays = 0;
  const days: HabitDayStatistic[] = [];

  const periodStates = new Map<LogicalDate, HabitDayState>();
  if (rule.schedule.type === 'times_per_week' || rule.schedule.type === 'times_per_month' || rule.schedule.type === 'times_per_year') {
    const periodStarts = new Set<LogicalDate>();
    for (let date = from; date <= to && date <= today; date = addDays(date, 1)) {
      const bounds = periodBounds(rule.schedule, date);
      if (bounds) periodStarts.add(bounds[0]);
    }
    for (const periodStart of periodStarts) {
      const [, periodEnd] = periodBounds(rule.schedule, periodStart)!;
      const first = periodStart < rule.startDate ? rule.startDate : periodStart;
      const last = periodEnd < today ? periodEnd : today;
      const completedDates: LogicalDate[] = [];
      const excusedDates: Array<{ date: LogicalDate; state: 'skipped' | 'frozen' }> = [];
      for (let date = first; date <= last; date = addDays(date, 1)) {
        const total = totals.get(date);
        if (total?.relapsed && rule.quit) continue;
        if (total && !rule.quit && total.value >= rule.target) completedDates.push(date);
        else if (total?.frozen) excusedDates.push({ date, state: 'frozen' });
        else if (total?.skipped) excusedDates.push({ date, state: 'skipped' });
        else if (rule.quit) completedDates.push(date);
      }
      const required = Math.max(0, rule.schedule.count - excusedDates.length);
      const missing = periodEnd < today ? Math.max(0, required - completedDates.length) : 0;
      const missedDates = new Set<LogicalDate>();
      if (missing > 0) {
        const used = new Set([...completedDates, ...excusedDates.map((entry) => entry.date)]);
        for (let date = last; date >= first && missedDates.size < missing; date = addDays(date, -1)) {
          if (date < today && !used.has(date)) missedDates.add(date);
        }
      }
      for (let date = first; date <= last; date = addDays(date, 1)) {
        if (completedDates.includes(date)) periodStates.set(date, 'completed');
        else {
          const excused = excusedDates.find((entry) => entry.date === date);
          if (excused) periodStates.set(date, excused.state);
          else if (missedDates.has(date)) periodStates.set(date, 'missed');
          else periodStates.set(date, 'notDue');
        }
      }
    }
  }

  for (let date = from; date <= to; date = addDays(date, 1)) {
    const total = totals.get(date);
    const due = date >= rule.startDate && date <= today && isDue(rule.schedule, date);
    let state: HabitDayState;

    if (total) activeDays++;
    const periodState = periodStates.get(date);
    if (periodState) {
      state = periodState;
      if (state === 'completed') completedDays++;
      else if (state === 'missed') missedDays++;
      else if (state === 'frozen') frozenDays++;
      else if (state === 'skipped') skippedDays++;
      else notDueDays++;
    } else if (!due) {
      state = 'notDue';
      notDueDays++;
    } else if (total?.relapsed) {
      state = 'missed';
      missedDays++;
    } else if (total && !rule.quit && total.value >= rule.target) {
      state = 'completed';
      completedDays++;
    } else if (total?.frozen) {
      state = 'frozen';
      frozenDays++;
    } else if (total?.skipped) {
      state = 'skipped';
      skippedDays++;
    } else if (rule.quit) {
      state = 'completed';
      completedDays++;
    } else if (date >= today) {
      // The current logical day is still open; future dates are outside the observed period.
      state = 'notDue';
      notDueDays++;
    } else {
      state = 'missed';
      missedDays++;
    }
    days.push({ date, state, value: total?.value ?? 0, target: rule.target });
  }

  const dueDays = completedDays + missedDays;
  return {
    habitId,
    from,
    to,
    completedDays,
    missedDays,
    notDueDays,
    excusedDays: skippedDays + frozenDays,
    skippedDays,
    frozenDays,
    dueDays,
    completionRate: dueDays ? Math.round((completedDays / dueDays) * 100) : 100,
    activeDays,
    days,
  };
}
