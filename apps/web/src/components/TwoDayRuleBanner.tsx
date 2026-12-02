import type { TwoDayRuleState } from '@habit/core/streakVisuals';
import type { LogicalDate } from '@habit/core/logical-date';

export function TwoDayRuleBanner({ state, habitName }: { state: TwoDayRuleState; habitName: string }) {
  if (state.graceAvailable || !state.forgivenDate) return null;
  const dateLabel = new Date(`${state.forgivenDate}T12:00:00Z`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return <aside role="status" aria-live="polite" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 14, background: '#fff5e6', color: '#6e4b13', border: '1px solid #f2d49a', fontSize: '.88rem', lineHeight: 1.45 }}>
    <span aria-hidden="true" style={{ fontSize: 20 }}>🧡</span>
    <span><strong>{habitName}: ใช้วันผ่อนผันแล้ว</strong><br />ขาดได้อีกหนึ่งวันติดกันก่อนสตรีคจะเริ่มนับใหม่ · {dateLabel}</span>
  </aside>;
}

export type { LogicalDate };
