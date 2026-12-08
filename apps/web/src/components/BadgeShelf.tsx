import { useEffect, useRef, useState } from 'react';
import { BADGE_CATALOG, type BadgeAward, type BadgeProgress } from '@habit/core/badge';
import type { HabitRecord } from '@habit/core/repo';
import { playShortChime } from '../hooks/useHaptic.ts';

type Props = {
  progress: BadgeProgress[];
  awards: BadgeAward[];
  habits: HabitRecord[];
};

const panel: React.CSSProperties = {
  background: 'var(--surface, #fff)',
  border: '1px solid var(--border, #e7e5e4)',
  borderRadius: 20,
  padding: 'clamp(16px, 3vw, 26px)',
};

export function BadgeShelf({ progress, awards, habits }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const awarded = new Map(awards.map((award) => [`${award.habitId}:${award.badgeId}`, award]));
  const selectedBadge = selected ? BADGE_CATALOG.find((badge) => badge.id === selected) : undefined;

  return (
    <section style={{ display: 'grid', gap: 18 }} aria-labelledby="badge-shelf-title">
      <header style={{ ...panel, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h2 id="badge-shelf-title" style={{ margin: 0, fontSize: 'clamp(1.35rem, 4vw, 1.8rem)' }}>ชั้นสะสมความสำเร็จ</h2>
          <p style={{ margin: '6px 0 0', color: 'var(--muted, #737373)' }}>ทุกก้าวที่ทำต่อเนื่องมีความหมาย</p>
        </div>
        <strong style={{ color: 'var(--accent, #0f766e)', fontSize: '1.1rem' }}>{awards.length} ตรา · {progress.length} นิสัย</strong>
      </header>

      {progress.length === 0 ? (
        <div style={panel}><p style={{ margin: 0 }}>เพิ่มนิสัยแรก แล้วเริ่มสะสมตราความสำเร็จได้เลย 🌱</p></div>
      ) : progress.map((item) => (
        <section key={item.habitId} className={`hue-${habits.find((habit) => habit.id === item.habitId)?.color ?? 'green'}`} style={{ ...panel, borderColor: 'var(--accent)' }} aria-label={`ความสำเร็จของ ${item.habitName}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>{item.habitName}</h3>
            <span style={{ color: 'var(--muted, #737373)' }}>🔥 {item.currentStreak} วัน · ✅ {item.totalCheckins} ครั้ง</span>
          </div>
          {item.nextBadge && <MilestoneBanner progress={item} habitColor={habits.find((habit) => habit.id === item.habitId)?.color} />}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))', gap: 10, marginTop: 18 }}>
            {BADGE_CATALOG.map((badge) => {
              const award = awarded.get(`${item.habitId}:${badge.id}`);
              return (
                <button key={badge.id} type="button" onClick={() => setSelected(badge.id)} aria-label={`${badge.nameTh}${award ? ' ได้รับแล้ว' : ' ยังไม่ได้รับ'}`} style={{
                  minHeight: 112, padding: 12, borderRadius: 16, border: `1px solid ${award ? badge.color : 'var(--border, #e7e5e4)'}`,
                  background: award ? `${badge.color}18` : 'transparent', color: 'inherit', cursor: 'pointer', textAlign: 'center',
                  filter: award ? 'none' : 'grayscale(1)', opacity: award ? 1 : 0.6,
                }}>
                  <span aria-hidden="true" style={{ display: 'block', fontSize: '1.8rem' }}>{award ? badge.icon : '🔒'}</span>
                  <strong style={{ display: 'block', fontSize: '.9rem', marginTop: 5 }}>{badge.nameTh}</strong>
                  <small style={{ color: 'var(--muted, #737373)' }}>{award ? new Date(award.earnedAt).toLocaleDateString('th-TH') : badge.kind === 'streak' ? `${badge.threshold} วัน` : `${badge.threshold} ครั้ง`}</small>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {selectedBadge && (
        <BadgeDetailModal badge={selectedBadge} awards={awards.filter((award) => award.badgeId === selectedBadge.id)} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}

export function MilestoneBanner({ progress, habitColor }: { progress: BadgeProgress; habitColor?: HabitRecord['color'] }) {
  if (!progress.nextBadge) return <p style={{ margin: '10px 0 0', color: 'var(--accent, #0f766e)', fontWeight: 700 }}>ครบทุกเป้าหมายแล้ว เก่งมาก! 👑</p>;
  const badge = progress.nextBadge;
  return <div className={`milestone-banner hue-${habitColor ?? 'green'}`} style={{ marginTop: 14 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: '.9rem', marginBottom: 7 }}>
      <span>เป้าหมายถัดไป: {badge.icon} {badge.nameTh}</span><strong>{progress.percent}% · อีก {progress.daysToNext} วัน</strong>
    </div>
    <div className="milestone-progress-track" role="progressbar" aria-label={`ความคืบหน้าสู่ ${badge.nameTh}`} aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
      <div className="milestone-progress-fill" style={{ width: `${progress.percent}%` }} />
    </div>
    <small>{progress.currentStreak} / {badge.threshold} วันต่อเนื่อง</small>
  </div>;
}

export function BadgeToast({ awards, soundEnabled = false, onDismiss }: { awards: BadgeAward[]; soundEnabled?: boolean; onDismiss(): void }) {
  const playedAwardSet = useRef('');
  useEffect(() => {
    if (awards.length === 0 || !soundEnabled) return;
    const awardSet = awards.map((award) => award.id).join('|');
    if (!awardSet || awardSet === playedAwardSet.current) return;
    playedAwardSet.current = awardSet;
    playShortChime(soundEnabled, 880);
  }, [awards, soundEnabled]);
  useEffect(() => {
    if (awards.length === 0) return;
    const timeout = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(timeout);
  }, [awards, onDismiss]);
  if (awards.length === 0) return null;
  const badges = awards.map((award) => BADGE_CATALOG.find((entry) => entry.id === award.badgeId)).filter((badge) => badge !== undefined);
  if (badges.length === 0) return null;
  return <div role="status" aria-live="polite" style={{ position: 'fixed', zIndex: 50, inset: '18px 16px auto auto', width: 'min(380px, calc(100vw - 32px))', padding: 16, borderRadius: 18, background: '#173b36', color: '#fff', boxShadow: '0 12px 40px #102e2a55', animation: 'springPop .3s ease', overflow: 'hidden' }}>
    <style>{'@keyframes badgeConfetti { 0% { transform: translateY(-16px) rotate(0); opacity: 0 } 20% { opacity: 1 } 100% { transform: translateY(44px) rotate(160deg); opacity: 0 } }'}</style>
    {['#fbbf24', '#fb7185', '#5eead4', '#c4b5fd', '#93c5fd', '#bef264'].map((color, index) => <span key={color} aria-hidden="true" style={{ position: 'absolute', top: 0, left: `${12 + index * 14}%`, width: 6, height: 9, borderRadius: 2, background: color, animation: `badgeConfetti 900ms ${index * 80}ms ease-out both`, pointerEvents: 'none' }} />)}
    <button type="button" onClick={onDismiss} aria-label="ปิดข้อความแสดงความยินดี" style={{ float: 'right', border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer' }}>✕</button>
    {badges.map((badge) => <div key={badge.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}><span aria-hidden="true" style={{ fontSize: 26 }}>{badge.icon}</span><div><strong style={{ display: 'block' }}>ได้รับตรา “{badge.nameTh}”</strong><span style={{ opacity: .85, fontSize: '.9rem' }}>+{badge.xpBonus} XP · +{badge.goldBonus} Gold</span></div></div>)}
  </div>;
}

export function BadgeDetailModal({ badge, awards, onClose }: { badge: (typeof BADGE_CATALOG)[number]; awards: BadgeAward[]; onClose(): void }) {
  return <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} style={{ position: 'fixed', zIndex: 60, inset: 0, display: 'grid', placeItems: 'center', padding: 16, background: '#10182899' }}>
    <section role="dialog" aria-modal="true" aria-labelledby="badge-detail-title" style={{ ...panel, width: 'min(420px, 100%)', textAlign: 'center' }}>
      <button type="button" onClick={onClose} aria-label="ปิดรายละเอียดตรา" style={{ float: 'right' }}>✕</button>
      <div aria-hidden="true" style={{ fontSize: 48, marginTop: 10 }}>{badge.icon}</div>
      <h2 id="badge-detail-title" style={{ margin: '8px 0' }}>{badge.nameTh}</h2>
      <p style={{ color: 'var(--muted, #737373)' }}>{badge.descriptionTh}</p>
      <strong>รางวัล {badge.xpBonus} XP · {badge.goldBonus} Gold</strong>
      {awards.length ? <div style={{ marginTop: 12, textAlign: 'left' }}><strong>วันที่ได้รับ</strong><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{awards.map((award) => <li key={award.id}>{new Date(award.earnedAt).toLocaleDateString('th-TH')}</li>)}</ul></div> : <p style={{ marginBottom: 0 }}>ยังไม่ปลดล็อก</p>}
    </section>
  </div>;
}
