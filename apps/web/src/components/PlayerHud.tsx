import type { PlayerProfile } from '@habit/core/gamification';

export function PlayerHud({ player }: { player: PlayerProfile }) {
  const hpPct = Math.round((player.hp / player.maxHp) * 100);
  const xpPct = Math.round((player.currentXp / player.nextLevelXp) * 100);

  return (
    <section className="card player-hud" aria-label="Player status" style={{ padding: '14px 18px', marginTop: '8px' }}>
      <div className="player-hud-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.2rem' }}>⚔️</span>
          <div>
            <strong style={{ fontSize: '0.98rem', fontWeight: 800 }}>Lv. {player.level} นักสำรวจนิสัย</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>XP {player.currentXp} / {player.nextLevelXp}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: 'var(--sun-soft)',
              color: 'var(--warn-text)',
              padding: '3px 10px',
              borderRadius: '999px',
              fontSize: '0.82rem',
              fontWeight: 800,
              border: '1px solid rgba(245, 158, 11, 0.25)',
            }}
          >
            🪙 {player.gold}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              padding: '3px 10px',
              borderRadius: '999px',
              fontSize: '0.82rem',
              fontWeight: 800,
              border: '1px solid rgba(16, 185, 129, 0.25)',
            }}
            title="Streak Shield ป้องกันสถิติต่อเนื่องไม่ให้ขาด 1 วัน"
          >
            🛡️ ×{player.streakShields}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '4px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700 }}>
            <span>❤️ พลังชีวิต</span>
            <span>{player.hp}/{player.maxHp}</span>
          </div>
          <div style={{ height: '8px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${hpPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #ef4444 0%, #f87171 100%)',
                borderRadius: '999px',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700 }}>
            <span>✨ ค่าประสบการณ์</span>
            <span>{xpPct}%</span>
          </div>
          <div style={{ height: '8px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${xpPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #8b5cf6 0%, #38bdf8 100%)',
                borderRadius: '999px',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
