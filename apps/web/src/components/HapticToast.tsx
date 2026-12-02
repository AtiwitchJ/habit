export function HapticToast({ message, onDismiss }: { message: string; onDismiss(): void }) {
  if (!message) return null;
  return <div role="status" aria-live="polite" style={{ margin: '12px 0', padding: '10px 16px', borderRadius: 999, background: 'linear-gradient(135deg, var(--accent) 0%, #059669 100%)', color: '#fff', fontWeight: 700, fontSize: '.9rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, boxShadow: '0 4px 16px var(--accent-glow)', animation: 'springPop .3s ease' }}>
    <span>{message}</span>
    <button type="button" onClick={onDismiss} aria-label="ปิดข้อความเช็คอิน" style={{ background: 'transparent', border: 0, color: '#fff', padding: '0 4px', fontSize: '1rem', cursor: 'pointer' }}>✕</button>
  </div>;
}
