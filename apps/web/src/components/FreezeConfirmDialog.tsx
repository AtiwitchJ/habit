import type { FreezeDecision } from '@habit/core/freeze';
import type { HabitRecord } from '@habit/core/repo';

export function FreezeConfirmDialog({ habit, decision, onConfirm, onCancel }: {
  habit: HabitRecord;
  decision: FreezeDecision;
  onConfirm(): void;
  onCancel(): void;
}) {
  const isFreeze = decision.mode === 'freeze';
  const isSkip = decision.mode === 'skip';
  const heading = isFreeze ? 'ใช้โล่ปกป้องสตรีค?' : isSkip ? 'ข้ามนิสัยวันนี้?' : 'วันนี้อาจทำให้สตรีคขาด';
  const action = isFreeze ? 'ใช้โล่ 1 อัน' : isSkip ? 'ข้ามวันนี้' : 'รับทราบ';
  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }} style={{ position: 'fixed', inset: 0, zIndex: 80, display: 'grid', placeItems: 'center', padding: 16, background: '#0f172a88' }}>
      <section role="dialog" aria-modal="true" aria-labelledby="freeze-dialog-title" className={`card hue-${habit.color ?? 'green'}`} style={{ width: 'min(420px, 100%)', padding: 24, borderTop: '5px solid var(--accent)' }}>
        <span aria-hidden="true" style={{ fontSize: 32 }}>{isFreeze ? '🛡️' : isSkip ? '⏭️' : '⚠️'}</span>
        <h2 id="freeze-dialog-title" style={{ margin: '8px 0' }}>{heading}</h2>
        <p>{habit.icon} {habit.name}</p>
        <p style={{ color: 'var(--muted)' }}>{decision.reason}</p>
        {isFreeze && <p>ใช้แล้วจะเหลือโล่ {decision.shieldAfter} อัน{decision.cooldownUntil ? ` · ฟรีซครั้งถัดไป ${decision.cooldownUntil}` : ''}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
          <button type="button" onClick={onCancel}>กลับ</button>
          {(isFreeze || isSkip) && <button type="button" className="primary" onClick={onConfirm}>{action}</button>}
        </div>
      </section>
    </div>
  );
}
