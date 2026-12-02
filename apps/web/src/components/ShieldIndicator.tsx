import type { LogicalDate } from '@habit/core/logical-date';
import type { FreezeConfig } from '@habit/core/freeze';
import { canUseFreeze, freezeLedgerOf } from '@habit/core/freeze';
import type { PlayerProfile } from '@habit/core/gamification';

export function ShieldIndicator({ player, config, today }: { player: PlayerProfile; config: FreezeConfig; today: LogicalDate }) {
  const status = canUseFreeze(freezeLedgerOf(player), config, today);
  return (
    <section className="card" aria-label="Streak shield status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', padding: '12px 16px' }}>
      <strong>🛡️ โล่คุ้มครอง {player.streakShields}/{config.maxShields}</strong>
      <span style={{ color: 'var(--muted)' }}>
        {status.canFreeze ? 'พร้อมใช้ฟรีซ' : status.cooldownUntil ? `ใช้ฟรีซได้อีกครั้ง ${status.cooldownUntil}` : `รับโล่ทุก ${config.earnShieldEveryDays} วันต่อเนื่อง`}
      </span>
    </section>
  );
}
