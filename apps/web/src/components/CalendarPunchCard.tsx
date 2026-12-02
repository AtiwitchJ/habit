import { useMemo, useState } from 'react';
import { addDays, isoWeekday, type LogicalDate } from '@habit/core/logical-date';
import { computePunchCard } from '@habit/core/streakVisuals';
import type { HabitRule, LogRow } from '@habit/core/streak';
import type { Hue } from '@habit/core/repo';

const states = {
  completed: { label: 'สำเร็จ', color: '#28a879' },
  missed: { label: 'พลาด', color: '#e16c67' },
  skipped: { label: 'ข้าม', color: '#54a9d5' },
  frozen: { label: 'ฟรีซ', color: '#8c78d8' },
  notDue: { label: 'วันพัก', color: '#aab2bd' },
} as const;
const hues: Record<Hue, string> = { green: '#20a878', teal: '#38b6d6', blue: '#6c8cf0', purple: '#a37cf0', pink: '#f06aa8', red: '#f0675f', orange: '#f39a3c', yellow: '#c99f00' };
const monthLabel = (date: LogicalDate) => new Date(`${date}T12:00:00Z`).toLocaleDateString('th-TH', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function CalendarPunchCard({ habitId, rule, logs, today, color = 'green', fromDate, onSelectDate }: {
  habitId: string;
  rule: HabitRule;
  logs: LogRow[];
  today: LogicalDate;
  color?: Hue;
  fromDate?: LogicalDate;
  onSelectDate?(date: LogicalDate): void;
}) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState<LogicalDate | null>(null);
  const month = useMemo(() => {
    const base = new Date(`${today}T12:00:00Z`);
    base.setUTCDate(1);
    base.setUTCMonth(base.getUTCMonth() + monthOffset);
    return `${base.toISOString().slice(0, 7)}-01` as LogicalDate;
  }, [today, monthOffset]);
  const monthStart = month > rule.startDate ? month : rule.startDate;
  const monthEndBase = addDays(`${month.slice(0, 7)}-${new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()}` as LogicalDate, 0);
  const monthEnd = monthEndBase < today ? monthEndBase : today;
  const from = fromDate && fromDate > monthStart ? fromDate : monthStart;
  const result = useMemo(() => monthEnd >= from
    ? computePunchCard(rule, logs, from, monthEnd, today, habitId)
    : { cells: [] }, [rule, logs, from, monthEnd, today, habitId]);
  const cells = result.cells;
  const pad = isoWeekday(month) - 1;
  const selectedDay = (date: LogicalDate) => cells.find((cell) => cell.date === date);
  const selectedLabel = (date: LogicalDate) => {
    const cell = selectedDay(date);
    if (!cell) return date > today ? 'ยังไม่ถึงวันนั้น' : 'ก่อนเริ่มติดตาม';
    return `${states[cell.kind].label}${cell.value > 0 ? ` · ${cell.value}/${cell.target}` : ''}`;
  };
  const dayCount = Number(month.slice(5, 7)) === 12
    ? 31
    : new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  const previousMonth = monthOffset > -120 && addDays(`${month.slice(0, 7)}-01` as LogicalDate, -1) >= (fromDate ?? rule.startDate);
  const nextMonth = monthOffset < 0;
  const palette = hues[color];

  return <section aria-label={`ปฏิทินการทำ ${rule.quit ? 'งด' : 'นิสัย'}`} style={{ borderTop: '1px solid var(--border)', marginTop: 14, paddingTop: 12 }}>
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <button type="button" onClick={() => setMonthOffset((value) => value - 1)} disabled={!previousMonth} aria-label="เดือนก่อน" style={navButton}>‹</button>
      <strong style={{ fontFamily: 'Fredoka, Nunito, sans-serif' }}>{monthLabel(month)}</strong>
      <button type="button" onClick={() => setMonthOffset((value) => value + 1)} disabled={!nextMonth} aria-label="เดือนถัดไป" style={navButton}>›</button>
    </header>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 5, marginTop: 10 }}>
      {['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'].map((label, index) => <span key={`${label}-${index}`} aria-hidden="true" style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 11 }}>{label}</span>)}
      {Array.from({ length: pad }, (_, index) => <span key={`pad-${index}`} />)}
      {Array.from({ length: dayCount }, (_, index) => {
        const day = addDays(`${month.slice(0, 7)}-01` as LogicalDate, index);
        const cell = selectedDay(day);
        const colorForDay = cell ? states[cell.kind].color : 'var(--border)';
        const partial = cell?.kind === 'completed' && cell.target > 0 && cell.value < cell.target;
        const label = `${day}: ${selectedLabel(day)}`;
        return <button key={day} type="button" title={label} aria-label={label} aria-pressed={day === today}
          onClick={() => { setSelectedDate(day); onSelectDate?.(day); }} disabled={day > today || day < rule.startDate}
          style={{ minWidth: 0, aspectRatio: '1', borderRadius: '50%', border: day === today ? `2px solid ${palette}` : '1px solid transparent', padding: 2, background: 'transparent', display: 'grid', placeItems: 'center', cursor: day <= today && day >= rule.startDate ? 'pointer' : 'default' }}>
          <span aria-hidden="true" style={{ width: '100%', height: '100%', borderRadius: '50%', background: colorForDay, opacity: cell?.kind === 'notDue' ? .38 : partial ? Math.max(.35, cell.value / cell.target) : cell ? 1 : .22, color: 'var(--text, #24312d)', display: 'grid', placeItems: 'center', fontSize: 10 }}>{index + 1}</span>
        </button>;
      })}
    </div>
    {selectedDate && <p role="status" style={{ margin: '9px 0 0', padding: '8px 10px', borderRadius: 10, background: 'var(--accent-soft, #ecfdf5)', color: 'var(--accent-text, #064e3b)', fontSize: '.85rem' }}><strong>{new Date(`${selectedDate}T12:00:00Z`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</strong> · {selectedLabel(selectedDate)}</p>}
    <div aria-label="คำอธิบายสี" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 10, color: 'var(--muted)', fontSize: 11 }}>
      {Object.entries(states).map(([key, state]) => <span key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: state.color }} />{state.label}</span>)}
    </div>
  </section>;
}

const navButton: React.CSSProperties = { width: 30, height: 30, border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface)', color: 'inherit', fontSize: 20, lineHeight: 1, cursor: 'pointer' };
