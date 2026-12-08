import { useMemo, useState } from 'react';
import { addDays, type LogicalDate } from '@habit/core/logical-date';
import { aggregateHabitStatistics } from '@habit/core/aggregateStatistics';
import { heatmapLevels } from '@habit/core/heatmap';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import { ruleOf } from '@habit/core/badge';

type HeatmapRange = '7' | '30' | '90' | 'all';

const rangeOptions: { value: HeatmapRange; label: string }[] = [
  { value: '7', label: '7 วัน' },
  { value: '30', label: '30 วัน' },
  { value: '90', label: '90 วัน' },
  { value: 'all', label: 'ทั้งหมด' },
];

const heatColors = ['var(--heat-0, #e9ecef)', 'var(--heat-1, #c8e9d6)', 'var(--heat-2, #8bd2aa)', 'var(--heat-3, #4bb77d)', 'var(--heat-4, #16834c)'];

export function InteractiveHeatmap({ habit, logs, today }: { habit: HabitRecord; logs: LogRecord[]; today: LogicalDate }) {
  const [range, setRange] = useState<HeatmapRange>('30');
  const [selectedDate, setSelectedDate] = useState<LogicalDate | null>(null);
  const from = range === 'all' ? habit.startDate : addDays(today, -(Number(range) - 1));
  const start = from < habit.startDate ? habit.startDate : from;
  const statistics = useMemo(() => aggregateHabitStatistics(ruleOf(habit), logs, start, today, today, habit.id), [habit, logs, start, today]);
  const levels = useMemo(() => heatmapLevels(ruleOf(habit), logs, start, today), [habit, logs, start, today]);
  const levelByDate = new Map(levels.map((cell) => [cell.date, cell.level]));
  const dayByDate = new Map(statistics.days.map((day) => [day.date, day]));
  const selected = selectedDate ? dayByDate.get(selectedDate) : undefined;
  const notes = selectedDate ? logs.filter((log) => !log.deletedAt && log.logicalDate === selectedDate && log.note?.trim()) : [];

  return <section className="interactive-heatmap" aria-label={`แผนที่ความถี่ ${habit.name}`}>
    <div className="interactive-heatmap-header">
      <div><h4>แผนที่ความถี่</h4><p>แตะวันที่เพื่อดูรายละเอียด</p></div>
      <div className="heatmap-range" role="group" aria-label="ช่วงแผนที่ความถี่">
        {rangeOptions.map((option) => <button key={option.value} type="button" aria-pressed={range === option.value} onClick={() => { setRange(option.value); setSelectedDate(null); }}>{option.label}</button>)}
      </div>
    </div>
    <div className="interactive-heatmap-grid" role="group" aria-label={`${habit.name}, ${statistics.days.length} วัน`}>
      {statistics.days.map((day) => {
        const level = levelByDate.get(day.date) ?? 0;
        const isSelected = selectedDate === day.date;
        return <button
          key={day.date}
          type="button"
          className={`interactive-heatmap-cell state-${day.state}`}
          aria-label={`${day.date}: ${day.state === 'completed' ? 'สำเร็จ' : day.state === 'missed' ? 'พลาด' : day.state === 'notDue' ? 'ยังไม่ถึงกำหนด' : day.state === 'skipped' ? 'ข้าม' : 'ฟรีซ'}${day.value ? `, ${day.value} จาก ${day.target}` : ''}`}
          aria-pressed={isSelected}
          title={`${day.date} · ${day.state}`}
          style={{ background: day.state === 'skipped' || day.state === 'frozen' ? 'var(--heat-excused, #8ac5e4)' : day.state === 'missed' ? 'var(--heat-missed, #e6a19c)' : day.state === 'notDue' ? 'var(--heat-0, #e9ecef)' : heatColors[level] }}
          onClick={() => setSelectedDate(isSelected ? null : day.date)}
        />;
      })}
    </div>
    <div className="heatmap-legend" aria-hidden="true"><span>น้อย</span>{heatColors.map((color, index) => <i key={index} style={{ background: color }} />)}<span>มาก</span></div>
    {selected && <div className="heatmap-day-detail" aria-live="polite">
      <strong>{selected.date}</strong>
      <span>{selected.state === 'completed' ? 'สำเร็จ' : selected.state === 'missed' ? 'พลาด' : selected.state === 'notDue' ? 'ยังไม่ถึงกำหนด' : selected.state === 'skipped' ? 'ข้ามวัน' : 'ใช้ฟรีซ'}</span>
      {selected.value > 0 && <span>ปริมาณ {selected.value} / {selected.target} {habit.unit ?? ''}</span>}
      {notes.map((log) => <span key={log.id}>บันทึก: {log.note}</span>)}
    </div>}
  </section>;
}
