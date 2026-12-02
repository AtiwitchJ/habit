import { useEffect } from 'react';

export function FreezeToast({ message, title = '❄️ สตรีคได้รับการคุ้มครอง', onDismiss }: { message: string; title?: string; onDismiss(): void }) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timeout);
  }, [message, onDismiss]);
  return <div role="status" aria-live="polite" style={{ position: 'fixed', zIndex: 90, inset: '18px 16px auto auto', width: 'min(380px, calc(100vw - 32px))', padding: '14px 16px', borderRadius: 16, background: '#173b36', color: '#fff', boxShadow: '0 12px 40px #102e2a55' }}>
    <button type="button" onClick={onDismiss} aria-label="ปิดข้อความ" style={{ float: 'right', border: 0, background: 'transparent', color: 'inherit' }}>✕</button>
    <strong>{title}</strong><div style={{ marginTop: 5 }}>{message}</div>
  </div>;
}
