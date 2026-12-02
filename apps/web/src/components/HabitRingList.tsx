import { useMemo } from 'react';
import { addDays, startOfIsoWeek, type LogicalDate } from '@habit/core/logical-date';
import { computeHabitRingSummaries } from '@habit/core/streakVisuals';
import { ruleOf } from '@habit/core/badge';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import { ProgressRing } from './ProgressRing.tsx';

export function HabitRingList({ habits, logs, today, onSelect }: {
  habits: HabitRecord[];
  logs: Record<string, LogRecord[]>;
  today: LogicalDate;
  onSelect?(habit: HabitRecord): void;
}) {
  const from = startOfIsoWeek(today);
  const visibleHabits = habits.filter((habit) => !habit.archivedAt && !habit.deletedAt);
  const summaries = useMemo(() => computeHabitRingSummaries(visibleHabits,
    (id) => logs[id] ?? [],
    (id) => ruleOf(visibleHabits.find((habit) => habit.id === id)!),
    today, from, today), [visibleHabits, logs, today, from]);
  if (!visibleHabits.length) return null;
  const byId = new Map(visibleHabits.map((habit) => [habit.id, habit]));
  return <section aria-label="ภาพรวมความต่อเนื่องของนิสัย" style={{ margin: '14px 0', padding: '12px 14px', borderRadius: 18, background: 'var(--surface, white)', border: '1px solid var(--border)', overflow: 'hidden' }}>
    <h2 style={{ margin: '0 0 10px', fontSize: '.98rem', fontFamily: 'Fredoka, Nunito, sans-serif' }}>จังหวะของคุณในสัปดาห์นี้</h2>
    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 3 }}>
      {summaries.map((summary) => {
        const habit = byId.get(summary.habitId)!;
        const ring = { habitId: summary.habitId, from, to: today, percentage: summary.completionRate, currentStreak: summary.currentStreak, bestStreak: summary.bestStreak, completionRate: summary.completionRate, dueCount: 0, doneCount: 0, tier: summary.tier, maturityLevel: summary.maturityLevel } as const;
        return <button key={summary.habitId} type="button" onClick={() => onSelect?.(habit)} style={{ flex: '0 0 94px', display: 'grid', justifyItems: 'center', gap: 5, padding: 8, border: 0, borderRadius: 14, color: 'inherit', background: 'transparent', cursor: onSelect ? 'pointer' : 'default' }}>
          <ProgressRing result={ring} color={habit.color} size={54} />
          <span style={{ maxWidth: 86, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '.8rem', fontWeight: 700 }}>{habit.name}</span>
          <small style={{ color: 'var(--muted)' }}>🔥 {summary.currentStreak} วัน</small>
        </button>;
      })}
    </div>
  </section>;
}
