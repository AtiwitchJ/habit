import { useMemo } from 'react';
import { addDays, type LogicalDate } from '@habit/core/logical-date';
import { computeDailyMomentumIndex } from '@habit/core/interactiveAnalytics';
import type { HabitRecord, LogRecord } from '@habit/core/repo';

const W = 720;
const H = 250;
const PAD = { top: 20, right: 20, bottom: 40, left: 42 };

export function CompletionTrendLine({ habits, logs, from, to, today }: {
  habits: HabitRecord[];
  logs: Record<string, LogRecord[]>;
  from: LogicalDate;
  to: LogicalDate;
  today: LogicalDate;
}) {
  const summary = useMemo(() => computeDailyMomentumIndex(habits, logs, from, to, today), [habits, logs, from, to, today]);
  const days = summary.days;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const points = days.map((day, index) => ({
    ...day,
    x: PAD.left + (days.length <= 1 ? plotW / 2 : index * plotW / (days.length - 1)),
    y: PAD.top + plotH * (1 - day.rate / 100),
  }));
  const activePoints = points.filter((point) => point.tier !== 'rest');
  const linePoints = activePoints.map((point) => `${point.x},${point.y}`).join(' ');
  const areaPoints = activePoints.length
    ? `${activePoints[0].x},${PAD.top + plotH} ${linePoints} ${activePoints[activePoints.length - 1].x},${PAD.top + plotH}`
    : '';
  const trend = {
    improving: { label: 'ดีขึ้น', icon: '↗', color: '#18835e' },
    stable: { label: 'คงที่', icon: '→', color: '#54706a' },
    declining: { label: 'ช้าลง', icon: '↘', color: '#c16b5c' },
  }[summary.trendDirection];
  const ticks = [100, 50, 0];
  const dateAt = (index: number) => days.length ? days[Math.min(days.length - 1, Math.round(index * (days.length - 1)))].date : '';

  return <section aria-labelledby="completion-trend-title" style={{ background: 'var(--surface, white)', border: '1px solid var(--border)', borderRadius: 20, padding: 'clamp(16px, 3vw, 24px)' }}>
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 12, flexWrap: 'wrap' }}>
      <div><h3 id="completion-trend-title" style={{ margin: 0, fontFamily: 'Fredoka, Nunito, sans-serif' }}>แนวโน้มการทำสำเร็จ</h3><p style={{ margin: '5px 0 0', color: 'var(--muted)' }}>สัดส่วนนิสัยที่ทำได้ในแต่ละวัน</p></div>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, borderRadius: 99, padding: '6px 11px', background: `${trend.color}16`, color: trend.color, fontWeight: 700 }}><span aria-hidden="true">{trend.icon}</span>{trend.label} · เฉลี่ย {summary.averageScore}%</span>
    </header>
    {days.length === 0 ? <p style={{ margin: '24px 0 4px', color: 'var(--muted)' }}>ยังไม่มีข้อมูลในช่วงนี้</p> : <div style={{ width: '100%', marginTop: 18 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`แนวโน้ม ${trend.label}, คะแนนเฉลี่ย ${summary.averageScore}% ระหว่าง ${from} ถึง ${to}`} style={{ width: '100%', display: 'block', overflow: 'visible' }}>
        <defs><linearGradient id="momentum-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#21a879" stopOpacity=".23" /><stop offset="100%" stopColor="#21a879" stopOpacity="0" /></linearGradient></defs>
        {ticks.map((tick) => { const y = PAD.top + plotH * (1 - tick / 100); return <g key={tick}><line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="var(--border)" strokeDasharray={tick === 0 ? undefined : '4 6'} /><text x={PAD.left - 9} y={y + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{tick}%</text></g>; })}
        {areaPoints && <polygon points={areaPoints} fill="url(#momentum-fill)" />}
        {activePoints.length > 1 && <polyline points={linePoints} fill="none" stroke="#21a879" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />}
        {activePoints.map((point) => <circle key={point.date} cx={point.x} cy={point.y} r={activePoints.length <= 14 ? 4 : 2.5} fill="#fff" stroke="#16835d" strokeWidth="2"><title>{point.date}: {point.tier === 'rest' ? 'วันพัก' : `${point.rate}% (${point.doneCount}/${point.dueCount})`}</title></circle>)}
        {[0, .5, 1].map((position) => <text key={position} x={PAD.left + plotW * position} y={H - 9} textAnchor={position === 0 ? 'start' : position === 1 ? 'end' : 'middle'} fontSize="12" fill="var(--muted)">{dateAt(position)}</text>)}
      </svg>
    </div>}
    <p style={{ margin: '7px 0 0', color: 'var(--muted)', fontSize: '.82rem' }}>วันที่ไม่มีนิสัยถึงกำหนดจะแสดงเป็นวันพัก ไม่นำมาคิดเป็นคะแนนต่ำ</p>
  </section>;
}
