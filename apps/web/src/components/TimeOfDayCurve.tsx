import { useMemo, useState } from 'react';
import { addDays, type LogicalDate } from '@habit/core/logical-date';
import type { LogRecord } from '@habit/core/repo';

const W = 720;
const H = 190;
const PAD = { top: 14, right: 18, bottom: 34, left: 18 };

export function TimeOfDayCurve({ logs, today }: { logs: LogRecord[]; today: LogicalDate }) {
  const [range, setRange] = useState<7 | 30>(7);
  const from = addDays(today, -(range - 1));
  const counts = useMemo(() => {
    const hourly = Array<number>(24).fill(0);
    for (const log of logs) {
      if (log.deletedAt || log.kind !== 'complete' || log.logicalDate < from || log.logicalDate > today) continue;
      const timestamp = Date.parse(log.occurredAt);
      if (!Number.isFinite(timestamp)) continue;
      hourly[new Date(timestamp).getHours()]++;
    }
    return hourly;
  }, [logs, from, today]);
  const peak = Math.max(1, ...counts);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const pts = counts.map((count, hour) => ({ x: PAD.left + (hour / 23) * plotW, y: PAD.top + plotH * (1 - count / peak), count, hour }));
  const line = pts.map((point) => `${point.x},${point.y}`).join(' ');
  const area = `${pts[0].x},${PAD.top + plotH} ${line} ${pts[pts.length - 1].x},${PAD.top + plotH}`;
  const labelHour = (hour: number) => String(hour).padStart(2, '0') + ':00';

  return <section aria-labelledby="time-of-day-title" style={{ background: 'var(--surface, white)', border: '1px solid var(--border)', borderRadius: 20, padding: 'clamp(16px, 3vw, 24px)' }}>
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <div><h3 id="time-of-day-title" style={{ margin: 0, fontFamily: 'Fredoka, Nunito, sans-serif' }}>ช่วงเวลาที่คุณเช็คอิน</h3><p style={{ margin: '5px 0 0', color: 'var(--muted)' }}>นับตามเวลาจริงในอุปกรณ์นี้</p></div>
      <div role="group" aria-label="ช่วงเวลาสำหรับกราฟ" style={{ display: 'flex', gap: 5 }}>{([7, 30] as const).map((days) => <button type="button" key={days} aria-pressed={range === days} onClick={() => setRange(days)} style={{ borderRadius: 99, padding: '6px 10px', border: `1px solid ${range === days ? 'var(--accent)' : 'var(--border)'}`, background: range === days ? 'var(--accent-soft)' : 'transparent', color: 'inherit', cursor: 'pointer' }}>{days} วัน</button>)}</div>
    </header>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`กราฟจำนวนเช็คอินตามชั่วโมง ตั้งแต่ ${labelHour(0)} ถึง ${labelHour(23)}`} style={{ width: '100%', display: 'block', marginTop: 14 }}>
      <defs><linearGradient id="hourly-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#6c8cf0" stopOpacity=".25" /><stop offset="100%" stopColor="#6c8cf0" stopOpacity="0" /></linearGradient></defs>
      {[6, 12, 18].map((hour) => { const x = PAD.left + hour / 23 * plotW; return <g key={hour}><line x1={x} x2={x} y1={PAD.top} y2={PAD.top + plotH} stroke="var(--border)" strokeDasharray="3 5" /><text x={x} y={H - 7} textAnchor="middle" fill="var(--muted)" fontSize="12">{labelHour(hour)}</text></g>; })}
      <polygon points={area} fill="url(#hourly-fill)" />
      <polyline points={line} fill="none" stroke="#6c8cf0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.filter((point) => point.count > 0).map((point) => <circle key={point.hour} cx={point.x} cy={point.y} r="4" fill="#fff" stroke="#6c8cf0" strokeWidth="2"><title>{labelHour(point.hour)} · {point.count} ครั้ง</title></circle>)}
    </svg>
    <p style={{ margin: 0, color: 'var(--muted)', fontSize: '.82rem' }}>รวม {counts.reduce((sum, count) => sum + count, 0)} เช็คอินใน {range} วันที่ผ่านมา</p>
  </section>;
}
