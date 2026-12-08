import { useMemo } from 'react';
import { addDays, type LogicalDate } from '@habit/core/logical-date';
import { computeDailyMomentumIndex, type MomentumTier } from '@habit/core/interactiveAnalytics';
import type { HabitRecord, LogRecord } from '@habit/core/repo';

const tierCopy: Record<MomentumTier, string> = { perfect: 'ยอดเยี่ยม', high: 'กำลังดี', moderate: 'ค่อยเป็นค่อยไป', slip_warning: 'ต้องการแรงช่วย', rest: 'วันพัก' };

export function TrendSparkline({ habit, logs, today }: { habit: HabitRecord; logs: LogRecord[]; today: LogicalDate }) {
  const from = addDays(today, -29);
  const summary = useMemo(() => computeDailyMomentumIndex([habit], { [habit.id]: logs }, from, today, today), [habit, logs, from, today]);
  const plotted = summary.days.filter((day) => day.tier !== 'rest');
  const points = plotted.map((day, index) => ({ x: plotted.length <= 1 ? 50 : index * 100 / (plotted.length - 1), y: 36 - day.rate * 0.3 }));
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const latest = summary.days.at(-1);
  return <div className="trend-sparkline" aria-label={`แนวโน้ม 30 วัน ${habit.name}`}>
    <div className="trend-sparkline-meta"><span>แนวโน้ม 30 วัน · เฉลี่ย {summary.averageScore}%</span><strong>{latest ? tierCopy[latest.tier] : 'ยังไม่มีข้อมูล'}</strong></div>
    {points.length ? <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`อัตราสำเร็จเฉลี่ย ${summary.averageScore}%`}>
      <path d="M 0 36 H 100" className="trend-sparkline-guide" />
      <path d={line} className="trend-sparkline-line" />
      {points.length === 1 && <circle cx={points[0].x} cy={points[0].y} r="2.2" className="trend-sparkline-dot" />}
    </svg> : <p>ยังไม่มีวันที่ถึงกำหนดในช่วงนี้</p>}
  </div>;
}
