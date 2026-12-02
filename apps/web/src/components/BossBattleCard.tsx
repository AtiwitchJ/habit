import type { BossRecord, QuestReward } from '@habit/core/gamification';

export function BossBattleCard({ boss, damage = 0, portrait = '👾', reward }: { boss: BossRecord; damage?: number; portrait?: string; reward?: QuestReward }) {
  return (
    <section className="card boss-card" aria-label={`${boss.name} battle`}>
      <div className="boss-heading"><span aria-hidden="true">{portrait}</span><div><h2>{boss.name}</h2><small>{boss.description}</small></div></div>
      {boss.status === 'defeated' ? (
        <div className="boss-defeated" role="status">
          <strong>🎉 พิชิตบอสแล้ว!</strong>
          <span>รางวัล: ✨ {reward?.xp ?? boss.rewards.xp} XP · 🪙 {reward?.gold ?? boss.rewards.gold} Gold</span>
        </div>
      ) : (
        <>
          <label className="hud-meter boss-meter">พลังบอส <progress value={boss.currentHp} max={boss.maxHp} /><span>{boss.currentHp}/{boss.maxHp}</span></label>
          <p>💥 ดาเมจที่ทำได้วันนี้: {damage}</p>
        </>
      )}
    </section>
  );
}
