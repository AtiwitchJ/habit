import { useMemo, useState } from 'react';
import { addDays, startOfIsoWeek, type LogicalDate } from '@habit/core/logical-date';
import { aggregateHabitStatistics, type HabitStatistics } from '@habit/core/aggregateStatistics';
import { evaluateStreakLedger } from '@habit/core/interactiveAnalytics';
import { computeDailyMomentumIndex, type MomentumTier, type StreakLedger } from '@habit/core/interactiveAnalytics';
import { ruleOf } from '@habit/core/badge';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import { CalendarPunchCard } from './CalendarPunchCard.tsx';
import { evaluateTwoDayRule } from '@habit/core/streakVisuals';
import { TwoDayRuleBanner } from './TwoDayRuleBanner.tsx';
import { computeProgressRing } from '@habit/core/streakVisuals';
import { ProgressRing } from './ProgressRing.tsx';
import { CompletionTrendLine } from './CompletionTrendLine.tsx';
import { TimeOfDayCurve } from './TimeOfDayCurve.tsx';
import { InteractiveHeatmap } from './InteractiveHeatmap.tsx';
import { TrendSparkline } from './TrendSparkline.tsx';
import { VulnerabilityBadge } from './VulnerabilityBadge.tsx';

type RangeView = 'week' | 'month' | 'record' | 'trend';
type StateKey = 'completed' | 'missed' | 'notDue' | 'excused';

const STATUS: Record<StateKey, { label: string; color: string }> = {
  completed: { label: 'สำเร็จ', color: '#28a879' },
  missed: { label: 'พลาด', color: '#e16c67' },
  notDue: { label: 'ยังไม่ถึงกำหนด', color: '#aab2bd' },
  excused: { label: 'ข้าม / ฟรีซ', color: '#54a9d5' },
};

const panel: React.CSSProperties = {
  background: 'var(--surface, #fff)',
  border: '1px solid var(--border, #e7e5e4)',
  borderRadius: 20,
  padding: 'clamp(16px, 3vw, 24px)',
};

type HabitStat = { habit: HabitRecord; stats: HabitStatistics; streak: number; bestStreak: number; ledger: StreakLedger; momentum: MomentumTier };

export function StatisticsScreen({
  habits,
  logs,
  today,
  onSelectHabit,
}: {
  habits: HabitRecord[];
  logs: Record<string, LogRecord[]>;
  today: LogicalDate;
  onSelectHabit?(habit: HabitRecord): void;
}) {
  const [range, setRange] = useState<RangeView>('week');
  const rangeStart = range === 'week'
    ? startOfIsoWeek(today)
    : range === 'month'
      ? `${today.slice(0, 7)}-01`
      : range === 'trend'
        ? addDays(today, -29)
      : undefined;

  const habitStats = useMemo<HabitStat[]>(() => habits.filter((habit) => !habit.archivedAt && !habit.deletedAt).map((habit) => {
    const from = rangeStart && rangeStart > habit.startDate ? rangeStart : habit.startDate;
    const data = logs[habit.id] ?? [];
    const ledger = evaluateStreakLedger(ruleOf(habit), data, today);
    return {
      habit,
      stats: aggregateHabitStatistics(ruleOf(habit), data, from, today, today, habit.id),
      streak: ledger.currentStreak,
      bestStreak: ledger.longestStreak,
      ledger,
      momentum: computeDailyMomentumIndex([habit], { [habit.id]: data }, addDays(today, -29), today, today).days.at(-1)?.tier ?? 'rest',
    };
  }), [habits, logs, rangeStart, today]);
  const bestStreak = Math.max(0, ...habitStats.map((item) => item.bestStreak));
  const allLogs = useMemo(() => Object.values(logs).flat(), [logs]);
  const trackedHabits = habits.filter((habit) => !habit.archivedAt && !habit.deletedAt);
  const exportFrom = rangeStart ?? trackedHabits.reduce<LogicalDate>((earliest, habit) => habit.startDate < earliest ? habit.startDate : earliest, today);
  const dailyExport = useMemo(() => computeDailyMomentumIndex(trackedHabits, logs, exportFrom, today, today), [trackedHabits, logs, exportFrom, today]);

  const totals = useMemo(() => habitStats.reduce((result, item) => ({
    completed: result.completed + item.stats.completedDays,
    missed: result.missed + item.stats.missedDays,
    notDue: result.notDue + item.stats.notDueDays,
    excused: result.excused + item.stats.excusedDays,
  }), { completed: 0, missed: 0, notDue: 0, excused: 0 }), [habitStats]);
  const activeDays = new Set(habitStats.flatMap(({ habit, stats }) => (logs[habit.id] ?? [])
    .filter((log) => !log.deletedAt && log.logicalDate >= stats.from && log.logicalDate <= stats.to && log.logicalDate <= today)
    .map((log) => log.logicalDate))).size;

  const attention = [...habitStats]
    .filter((item) => item.stats.dueDays > 0)
    .sort((a, b) => a.stats.completionRate - b.stats.completionRate)
    .slice(0, 3);

  const total = totals.completed + totals.missed + totals.notDue + totals.excused;
  let cursor = 0;
  const segments = (Object.keys(STATUS) as StateKey[]).map((key) => {
    const value = totals[key];
    const start = total ? cursor / total * 100 : 0;
    cursor += value;
    const end = total ? cursor / total * 100 : 0;
    return `${STATUS[key].color} ${start}% ${end}%`;
  });
  const donutBackground = total ? `conic-gradient(${segments.join(', ')})` : 'conic-gradient(var(--border) 0 100%)';

  return (
    <main aria-labelledby="statistics-title" style={{ display: 'grid', gap: 18 }}>
      <header style={{ ...panel, display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 id="statistics-title" style={{ margin: 0, fontSize: 'clamp(1.4rem, 4vw, 2rem)' }}>สถิตินิสัย</h2>
          <p style={{ margin: '5px 0 0', color: 'var(--muted)' }}>เห็นจังหวะที่ทำได้ และวันที่อาจต้องการความช่วยเหลือ</p>
          <p style={{ margin: '8px 0 0', fontWeight: 700, color: '#b17d1a' }}>🏆 สตรีคที่ดีที่สุด {bestStreak} วัน</p>
        </div>
        <div className="statistics-header-actions">
        <div role="tablist" aria-label="ช่วงเวลาสถิติ" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {([
            ['week', 'สัปดาห์'], ['month', 'เดือน'], ['record', 'ทั้งหมด'], ['trend', 'แนวโน้ม'],
          ] as const).map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={range === key} className={range === key ? 'active' : ''} onClick={() => setRange(key)}>{label}</button>)}
        </div>
        <button type="button" className="statistics-export-button" onClick={() => downloadStatisticsCsv(dailyExport.days)}>ดาวน์โหลด CSV</button>
        </div>
      </header>

      {range === 'trend' ? <div style={{ display: 'grid', gap: 18 }}>
        <CompletionTrendLine habits={trackedHabits} logs={logs} from={addDays(today, -29)} to={today} today={today} />
        <TimeOfDayCurve logs={allLogs} today={today} />
      </div> : <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 18 }}>
        <section style={panel} aria-labelledby="status-mix-title">
          <h3 id="status-mix-title" style={{ margin: '0 0 16px' }}>ภาพรวม {range === 'week' ? 'สัปดาห์นี้' : range === 'month' ? 'เดือนนี้' : 'ตั้งแต่เริ่ม'}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <div role="img" aria-label={`ภาพรวม: สำเร็จ ${totals.completed}, พลาด ${totals.missed}, ยังไม่ถึงกำหนด ${totals.notDue}, ข้ามหรือฟรีซ ${totals.excused}`} style={{ width: 148, height: 148, flex: '0 0 148px', borderRadius: '50%', background: donutBackground, display: 'grid', placeItems: 'center' }}>
              <div style={{ width: 92, height: 92, borderRadius: '50%', background: 'var(--surface, white)', display: 'grid', placeContent: 'center', textAlign: 'center' }}><strong style={{ fontSize: 26 }}>{totals.completed + totals.missed ? Math.round(totals.completed / (totals.completed + totals.missed) * 100) : 100}%</strong><small style={{ color: 'var(--muted)' }}>อัตราสำเร็จ</small></div>
            </div>
            <ul style={{ listStyle: 'none', display: 'grid', gap: 8, padding: 0, margin: 0 }}>
              {(Object.keys(STATUS) as StateKey[]).map((key) => <li key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: STATUS[key].color }} /><span>{STATUS[key].label}</span><strong style={{ marginLeft: 'auto', paddingLeft: 16 }}>{totals[key]}</strong></li>)}
              <li style={{ marginTop: 4, color: 'var(--muted)', fontSize: '.9rem' }}>วันทำจริง: {activeDays}</li>
            </ul>
          </div>
        </section>

        <section style={panel} aria-labelledby="attention-title">
          <h3 id="attention-title" style={{ margin: '0 0 10px' }}>นิสัยที่ควรดูแล</h3>
          <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: '.9rem' }}>เรียงจากอัตราสำเร็จต่ำสุดในช่วงนี้</p>
          {attention.length === 0 ? <p style={{ margin: 0 }}>ยังไม่มีวันที่ถึงกำหนดในช่วงนี้ 🌱</p> : <div style={{ display: 'grid', gap: 8 }}>
            {attention.map(({ habit, stats }) => <button key={habit.id} type="button" onClick={() => onSelectHabit?.(habit)} className={`hue-${habit.color ?? 'green'}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', width: '100%', textAlign: 'left', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 12px', background: 'var(--surface)', color: 'inherit' }}><span>{habit.icon} {habit.name}</span><strong style={{ color: 'var(--accent)' }}>{stats.completionRate}%</strong></button>)}
          </div>}
        </section>
      </div>

      <section style={panel} aria-labelledby="habit-breakdown-title">
        <h3 id="habit-breakdown-title" style={{ margin: '0 0 16px' }}>แยกตามนิสัย</h3>
        {habitStats.length === 0 ? <p>ยังไม่มีนิสัยที่กำลังติดตาม</p> : <div style={{ display: 'grid', gap: 14 }}>
          {habitStats.map(({ habit, stats, streak, ledger, momentum }) => <HabitStatsRow key={habit.id} habit={habit} stats={stats} streak={streak} ledger={ledger} momentum={momentum} logs={logs[habit.id] ?? []} today={today} onSelect={() => onSelectHabit?.(habit)} />)}
        </div>}
      </section>
      </>}
    </main>
  );
}

function HabitStatsRow({ habit, stats, streak, ledger, momentum, logs, today, onSelect }: { habit: HabitRecord; stats: HabitStatistics; streak: number; ledger: StreakLedger; momentum: MomentumTier; logs: LogRecord[]; today: LogicalDate; onSelect(): void }) {
  const [showPunchCard, setShowPunchCard] = useState(false);
  const allDays = stats.completedDays + stats.missedDays + stats.notDueDays + stats.excusedDays;
  const values: Record<StateKey, number> = { completed: stats.completedDays, missed: stats.missedDays, notDue: stats.notDueDays, excused: stats.excusedDays };
  const twoDay = evaluateTwoDayRule(ruleOf(habit), logs, today);
  const ring = computeProgressRing(ruleOf(habit), logs, stats.from, stats.to, today, habit.id);
  return <article className={`hue-${habit.color ?? 'green'}`} style={{ border: '1px solid var(--border)', borderRadius: 15, padding: 14 }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}><ProgressRing result={ring} color={habit.color} size={48} /><button type="button" onClick={onSelect} style={{ border: 0, background: 'transparent', color: 'inherit', padding: 0, font: 'inherit', fontWeight: 700, textAlign: 'left' }}>{habit.icon} {habit.name}</button></div>
      <span style={{ color: 'var(--muted)', fontSize: '.9rem' }}>🔥 {streak} วัน · สำเร็จ {stats.completionRate}% · ทำจริง {stats.activeDays} วัน</span>
    </div>
    <div role="img" aria-label={`${habit.name}: สำเร็จ ${stats.completedDays}, พลาด ${stats.missedDays}, ยังไม่ถึงกำหนด ${stats.notDueDays}, ข้ามหรือฟรีซ ${stats.excusedDays}`} style={{ display: 'flex', height: 13, overflow: 'hidden', borderRadius: 99, background: 'var(--border)', marginTop: 12 }}>
      {(Object.keys(STATUS) as StateKey[]).map((key) => <span key={key} style={{ width: `${allDays ? values[key] / allDays * 100 : 0}%`, background: STATUS[key].color }} />)}
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 8, color: 'var(--muted)', fontSize: '.82rem' }}>
      {(Object.keys(STATUS) as StateKey[]).map((key) => <span key={key}>{STATUS[key].label} {values[key]}</span>)}
    </div>
    <TrendSparkline habit={habit} logs={logs} today={today} />
    <VulnerabilityBadge habit={habit} logs={logs} today={today} />
    <div className="streak-insights" aria-label={`สถิติสตรีคของ ${habit.name}`}>
      <span>แรงส่งวันนี้: <strong>{momentumLabel(momentum)}</strong></span>
      <span>สตรีคยาวที่สุด: <strong>{ledger.longestStreak} วัน</strong></span>
      <span>สตรีคเฉลี่ย: <strong>{ledger.averageStreak} วัน</strong></span>
      <span>กลับมาเฉลี่ย: <strong>{ledger.reboundDaysAverage} วัน</strong></span>
      {ledger.topRuns.slice(0, 2).map((run) => <span key={`${run.startDate}-${run.endDate}`}>#{run.rank}: {run.length} วัน ({run.startDate} – {run.endDate})</span>)}
    </div>
    <InteractiveHeatmap habit={habit} logs={logs} today={today} />
    <div style={{ marginTop: 12 }}><TwoDayRuleBanner state={twoDay} habitName={habit.name} /></div>
    <button type="button" aria-expanded={showPunchCard} onClick={() => setShowPunchCard((value) => !value)} style={{ marginTop: 12, padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface)', color: 'inherit', cursor: 'pointer' }}>{showPunchCard ? 'ซ่อนปฏิทิน' : 'ดูปฏิทินรายวัน'}</button>
    {showPunchCard && <CalendarPunchCard habitId={habit.id} rule={ruleOf(habit)} logs={logs} today={today} color={habit.color} />}
  </article>;
}

function momentumLabel(tier: MomentumTier): string {
  return ({ perfect: 'ยอดเยี่ยม ✨', high: 'กำลังดี 🌱', moderate: 'ค่อยเป็นค่อยไป', slip_warning: 'ต้องการแรงช่วย', rest: 'วันพัก' })[tier];
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function downloadStatisticsCsv(days: { date: LogicalDate; dueCount: number; doneCount: number; rate: number; tier: MomentumTier }[]): void {
  const stateLabels: Record<MomentumTier, string> = { perfect: 'สมบูรณ์', high: 'ดี', moderate: 'ปานกลาง', slip_warning: 'ต้องการดูแล', rest: 'วันพัก' };
  const rows = [['วันที่', 'ถึงกำหนด', 'สำเร็จ', 'อัตราสำเร็จ (%)', 'สถานะ'], ...days.map((day) => [day.date, day.dueCount, day.doneCount, day.rate, stateLabels[day.tier]])];
  const csv = `\uFEFF${rows.map((row) => row.map((cell) => csvCell(cell)).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `habit-statistics-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
