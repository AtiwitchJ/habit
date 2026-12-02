import { useEffect } from 'react';
import type { CSSProperties } from 'react';
import type { LevelUpResult } from '@habit/core/gamification';

export function LevelUpModal({ result, soundEnabled, onClose }: {
  result: LevelUpResult;
  soundEnabled: boolean;
  onClose(): void;
}) {
  useEffect(() => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const context = new window.AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(660, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(990, context.currentTime + 0.22);
      gain.gain.setValueAtTime(0.06, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.32);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.33);
      oscillator.onended = () => void context.close();
    } catch { /* Audio can be unavailable or blocked by browser policy. */ }
  }, [soundEnabled]);

  return (
    <div className="modal-backdrop level-up-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}>
      <section className="level-up-modal" role="dialog" aria-modal="true" aria-labelledby="level-up-title" aria-describedby="level-up-copy">
        <div className="level-up-confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, index) => <i key={index} style={{ '--confetti-index': index } as CSSProperties} />)}</div>
        <div className="level-up-emblem" aria-hidden="true">⬆️</div>
        <p className="level-up-kicker">คุณเติบโตขึ้นอีกขั้น</p>
        <h2 id="level-up-title">เลเวล {result.newLevel} แล้ว!</h2>
        <p id="level-up-copy">จากเลเวล {result.previousLevel} · ได้เพิ่ม {result.statPointsGained} แต้มสเตตัส</p>
        <div className="level-up-rewards">
          <span>❤️ ฟื้นพลังชีวิต +{result.hpRestored}</span>
          {result.levelsGained > 1 && <span>✨ เลื่อนขึ้น {result.levelsGained} เลเวล</span>}
        </div>
        <button type="button" className="primary" autoFocus onClick={onClose}>ไปต่อเลย</button>
      </section>
    </div>
  );
}
