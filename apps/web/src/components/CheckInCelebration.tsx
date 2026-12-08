import { useEffect } from 'react';
import type { CSSProperties } from 'react';

const CONFETTI_COLORS = ['#f6c453', '#f78c6b', '#69c6b3', '#9b8bd1', '#73a9dc', '#a8c66c', '#f2a4bf'];

function Confetti({ className }: { className: string }) {
  return (
    <span className={className} aria-hidden="true">
      {Array.from({ length: 18 }, (_, index) => (
        <i
          key={index}
          style={{
            '--confetti-index': index,
            '--confetti-color': CONFETTI_COLORS[index % CONFETTI_COLORS.length],
          } as CSSProperties}
        />
      ))}
    </span>
  );
}

export function CheckInCelebrationToast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(onDismiss, 2_800);
    return () => window.clearTimeout(timeout);
  }, [message, onDismiss]);

  if (!message) return null;
  return (
    <div className="checkin-celebration" role="status" aria-live="polite">
      <Confetti className="checkin-confetti" />
      <span className="checkin-celebration-mark" aria-hidden="true">✓</span>
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label="ปิดข้อความฉลองการเช็คอิน">×</button>
    </div>
  );
}

export function PerfectDayBanner({ onDismiss }: { onDismiss: () => void }) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, 6_000);
    return () => window.clearTimeout(timeout);
  }, [onDismiss]);

  return (
    <section className="perfect-day-banner" role="status" aria-live="polite">
      <Confetti className="perfect-day-confetti" />
      <div className="perfect-day-medal" aria-hidden="true">✦</div>
      <div>
        <strong>ครบทุกเป้าหมายของวันนี้แล้ว!</strong>
        <p>ก้าวเล็ก ๆ ทุกข้อพาคุณไปข้างหน้า 🌟</p>
      </div>
      <button type="button" onClick={onDismiss} aria-label="ปิดคำชม">×</button>
    </section>
  );
}
