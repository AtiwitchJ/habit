// apps/web/src/components/DopaminePassDashboard.tsx
import React, { useState, useEffect, useMemo } from 'react';
import type { HabitRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type InterceptionTarget,
  type DopaminePassToken,
  type MicroHabitOption,
  type InterceptionLogEntry,
  getPrebuiltInterceptionTargets,
  getPrebuiltMicroHabitSwaps,
  calculateMandatoryFrictionSeconds,
  mintDopaminePass,
  consumeDopaminePass,
  hasValidActivePass,
  computeCostOfDistraction,
} from '@habit/core/dopamineReroute';
import { BreathingFrictionOverlay } from './BreathingFrictionOverlay.tsx';
import { CostOfDistractionWidget } from './CostOfDistractionWidget.tsx';

const STORAGE_SHIELD_TARGETS = 'habit_interception_shield_targets_v1';
const STORAGE_DOPAMINE_PASSES = 'habit_dopamine_passes_v1';
const STORAGE_SHIELD_LOGS = 'habit_interception_logs_v1';

interface Props {
  habits: HabitRecord[];
  today: LogicalDate;
  onAwardPrana?: (amount: number) => void;
  onCheckInHabit?: (habitId: string, amount: number) => Promise<void>;
}

export const DopaminePassDashboard: React.FC<Props> = ({
  habits,
  today,
  onAwardPrana,
  onCheckInHabit,
}) => {
  // 1. Interception Targets State
  const [targets, setTargets] = useState<InterceptionTarget[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SHIELD_TARGETS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return getPrebuiltInterceptionTargets();
  });

  // 2. Dopamine Passes State
  const [passes, setPasses] = useState<DopaminePassToken[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DOPAMINE_PASSES);
      if (saved) return JSON.parse(saved);
    } catch {}
    // Seed with one active demo pass for testing
    const now = new Date();
    const demoPass = mintDopaminePass(
      'local_user',
      { id: 'target_instagram', name: 'Instagram' },
      {
        habitId: 'swap_hydrate_300ml',
        title: 'Drink 300ml Cold Water',
        category: 'vitality',
        estimatedSeconds: 30,
        dopaminePassMinutesReward: 15,
        effortLevel: 'trivial',
        icon: '💧',
      },
      now
    );
    return [demoPass];
  });

  // 3. Interception Logs State
  const [logs, setLogs] = useState<InterceptionLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SHIELD_LOGS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { outcome: 'resisted_and_closed', frictionSecondsElapsed: 5.7, estimatedMinutesSaved: 20 },
      { outcome: 'swapped_for_habit', frictionSecondsElapsed: 5.7, estimatedMinutesSaved: 25, swappedHabitId: 'swap_hydrate_300ml' },
      { outcome: 'resisted_and_closed', frictionSecondsElapsed: 7.7, estimatedMinutesSaved: 15 },
    ];
  });

  // 4. Daily open counts state (today)
  const [dailyOpens, setDailyOpens] = useState<Record<string, number>>({
    target_instagram: 2,
    target_tiktok: 1,
  });

  // 5. Active overlay simulator state
  const [activeInterceptionTarget, setActiveInterceptionTarget] = useState<InterceptionTarget | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Persist state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SHIELD_TARGETS, JSON.stringify(targets));
    } catch {}
  }, [targets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DOPAMINE_PASSES, JSON.stringify(passes));
    } catch {}
  }, [passes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SHIELD_LOGS, JSON.stringify(logs));
    } catch {}
  }, [logs]);

  // Micro-habit swaps catalog
  const microHabitOptions = useMemo(() => getPrebuiltMicroHabitSwaps(), []);

  // Cost of Distraction metrics
  const distractionMetrics = useMemo(() => computeCostOfDistraction(logs), [logs]);

  // Trigger toast helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Toggle shield enabled
  const toggleTarget = (id: string) => {
    setTargets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t))
    );
  };

  // Adjust base friction seconds
  const adjustBaseFriction = (id: string, delta: number) => {
    setTargets((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const updated = Math.min(30, Math.max(3, Math.round((t.baseFrictionSeconds + delta) * 10) / 10));
          return { ...t, baseFrictionSeconds: updated };
        }
        return t;
      })
    );
  };

  // Execute Premack Habit Swap directly from shelf
  const handleExecuteSwap = async (habit: MicroHabitOption) => {
    const target = targets[0] || getPrebuiltInterceptionTargets()[0];
    const newPass = mintDopaminePass(
      'local_user',
      { id: target.id, name: target.name },
      habit,
      new Date()
    );

    setPasses((prev) => [newPass, ...prev]);

    const newLog: InterceptionLogEntry = {
      outcome: 'swapped_for_habit',
      targetAppId: target.id,
      frictionSecondsElapsed: 4.0,
      estimatedMinutesSaved: habit.dopaminePassMinutesReward,
      swappedHabitId: habit.habitId,
      timestamp: new Date().toISOString(),
    };
    setLogs((prev) => [newLog, ...prev]);

    if (onAwardPrana) {
      onAwardPrana(30);
    }

    showToast(`⚡️ Swapped! Unlocked ${habit.dopaminePassMinutesReward}m Dopamine Pass for ${target.name} (+30 Prana)`);
  };

  // Consume minutes from a pass
  const handleSpendMinutes = (passId: string, minutes: number) => {
    setPasses((prev) =>
      prev.map((p) => {
        if (p.id === passId) {
          const updated = consumeDopaminePass(p, minutes, new Date());
          return updated;
        }
        return p;
      })
    );
    showToast(`⏱️ Spent ${minutes}m from screen pass`);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        maxWidth: 900,
        margin: '0 auto',
        padding: '16px 12px 64px',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10001,
            background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
            color: '#022c22',
            padding: '10px 20px',
            borderRadius: 999,
            fontWeight: 700,
            fontSize: 13,
            boxShadow: '0 8px 24px rgba(16, 185, 129, 0.4)',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #022c22 100%)',
          border: '1px solid #1e293b',
          borderRadius: 24,
          padding: 24,
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 24,
              }}
            >
              🛡️
            </div>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: '#f8fafc' }}>
                Dopamine Re-routing & Screen-Time Shield
              </h2>
              <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0' }}>
                Kahneman System 1/2 Latency Delay (5.7s) + Premack Behavioral Substitution
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 8,
              background: 'rgba(2, 6, 23, 0.6)',
              padding: '6px 14px',
              borderRadius: 999,
              border: '1px solid #1e293b',
              fontSize: 12,
              color: '#34d399',
              fontWeight: 600,
            }}
          >
            <span>✨ One Sec & Opal Benchmark</span>
          </div>
        </div>

        <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
          แทนที่การบล็อกแอปแบบลงโทษ (Punitive Blockers) ที่ก่อให้เกิดแรงต่อต้านทางจิตวิทยา ด้วยการแทรก{' '}
          <strong style={{ color: '#34d399' }}>จังหวะหายใจ Resonant Breathing 5.7+ วินาที</strong>{' '}
          เพื่อเปิดทางให้สมองส่วนหน้า (Prefrontal Cortex) ตัดสินใจ พร้อมระบบ{' '}
          <strong style={{ color: '#fbbf24' }}>Dopamine Pass</strong> แลกเวลาเล่นโซเชียลอย่างชอบธรรมด้วยนิสัยเชิงบวก!
        </p>
      </div>

      {/* Cost of Distraction Ledger */}
      <CostOfDistractionWidget metrics={distractionMetrics} />

      {/* Premack Habit Swap Shelf */}
      <div
        style={{
          background: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: 24,
          padding: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#f1f5f9' }}>
              ⚡️ Premack Habit-Swap Shelf (แลกตั๋วโดปามีน)
            </h3>
            <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>
              ทำนิสัยสั้นๆ 30-120 วินาที เพื่อปลดล็อกโควตาเข้าแอปแบบไร้ความรู้สึกผิด
            </p>
          </div>
          <span style={{ fontSize: 11, color: '#34d399', fontWeight: 600 }}>
            Grandma's Rule: Veggies before Dessert
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {microHabitOptions.map((opt) => (
            <div
              key={opt.habitId}
              style={{
                background: 'rgba(30, 41, 59, 0.6)',
                border: '1px solid rgba(51, 65, 85, 0.6)',
                borderRadius: 16,
                padding: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 24 }}>{opt.icon}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc' }}>
                    {opt.title}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                    ⏱️ ~{opt.estimatedSeconds}s · <span style={{ color: '#34d399', fontWeight: 600 }}>+{opt.dopaminePassMinutesReward}m Pass</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleExecuteSwap(opt)}
                style={{
                  background: '#10b981',
                  color: '#022c22',
                  border: 'none',
                  borderRadius: 10,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
                }}
              >
                ทำเลย ⚡️
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Active Dopamine Passes Shelf */}
      <div
        style={{
          background: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: 24,
          padding: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#f1f5f9' }}>
              🎟️ Active Dopamine Passes ({passes.filter((p) => p.isActive).length})
            </h3>
            <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>
              บัตรผ่านเข้าใช้งานที่ได้รับจากการสร้างนิสัยเชิงบวก (ไม่ต้องรอจังหวะหายใจ)
            </p>
          </div>
        </div>

        {passes.filter((p) => p.isActive).length === 0 ? (
          <div
            style={{
              padding: 24,
              textAlign: 'center',
              background: 'rgba(30, 41, 59, 0.4)',
              borderRadius: 16,
              color: '#94a3b8',
              fontSize: 13,
            }}
          >
            ยังไม่มีบัตรผ่านที่เปิดใช้งานอยู่ — กดทำ Habit Swap ด้านบนเพื่อปลดล็อกเวลาหน้าจอ!
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {passes
              .filter((p) => p.isActive)
              .map((pass) => (
                <div
                  key={pass.id}
                  style={{
                    background: 'linear-gradient(135deg, rgba(6, 78, 59, 0.4) 0%, rgba(15, 23, 42, 0.8) 100%)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    borderRadius: 16,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#34d399' }}>
                      {pass.targetAppName} Pass
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        background: 'rgba(16, 185, 129, 0.2)',
                        color: '#a7f3d0',
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontWeight: 600,
                      }}
                    >
                      เหลือ {pass.remainingMinutes} นาที
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                    ปลดล็อกโดย: <strong style={{ color: '#f8fafc' }}>{pass.habitTitle}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => handleSpendMinutes(pass.id, 5)}
                      style={{
                        flex: 1,
                        background: '#1e293b',
                        color: '#f8fafc',
                        border: '1px solid #334155',
                        borderRadius: 8,
                        padding: '6px 0',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      ใช้ 5 นาที
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSpendMinutes(pass.id, pass.remainingMinutes)}
                      style={{
                        flex: 1,
                        background: 'rgba(239, 68, 68, 0.2)',
                        color: '#fca5a5',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        borderRadius: 8,
                        padding: '6px 0',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      ปิดใช้งานบัตร
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Configured Shield Targets List */}
      <div
        style={{
          background: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: 24,
          padding: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#f1f5f9' }}>
              📱 ตั้งค่าแอปที่ควบคุมด้วยชิลด์ (Shield Rules)
            </h3>
            <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>
              กำหนดเวลาหน่วงหายใจเริ่มต้น (Base Friction) และสูตรทวีคูณเมื่อเปิดซ้ำในวันเดียว
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {targets.map((target) => {
            const todayCount = dailyOpens[target.id] || 0;
            const currentFriction = calculateMandatoryFrictionSeconds(target, todayCount);

            return (
              <div
                key={target.id}
                style={{
                  background: 'rgba(30, 41, 59, 0.4)',
                  border: '1px solid rgba(51, 65, 85, 0.5)',
                  borderRadius: 16,
                  padding: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 24 }}>{target.icon || '📱'}</span>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>
                        {target.name}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          background: target.enabled ? 'rgba(16, 185, 129, 0.2)' : 'rgba(100, 116, 139, 0.2)',
                          color: target.enabled ? '#34d399' : '#94a3b8',
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontWeight: 600,
                        }}
                      >
                        {target.enabled ? 'Active Shield' : 'Disabled'}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                      เปิดวันนี้แล้ว: <strong>{todayCount} ครั้ง</strong> · เวลาหน่วงปัจจุบัน:{' '}
                      <strong style={{ color: '#34d399' }}>{currentFriction}s</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {/* Friction adjustment buttons */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      background: '#1e293b',
                      borderRadius: 10,
                      padding: 2,
                      border: '1px solid #334155',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => adjustBaseFriction(target.id, -1)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#f8fafc',
                        padding: '4px 8px',
                        cursor: 'pointer',
                        fontSize: 12,
                      }}
                    >
                      -
                    </button>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '0 6px', color: '#cbd5e1' }}>
                      {target.baseFrictionSeconds}s base
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustBaseFriction(target.id, 1)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#f8fafc',
                        padding: '4px 8px',
                        cursor: 'pointer',
                        fontSize: 12,
                      }}
                    >
                      +
                    </button>
                  </div>

                  {/* Simulate test button */}
                  <button
                    type="button"
                    onClick={() => setActiveInterceptionTarget(target)}
                    style={{
                      background: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      borderRadius: 10,
                      padding: '6px 12px',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    จำลองชิลด์ 🎯
                  </button>

                  {/* Toggle Switch */}
                  <button
                    type="button"
                    onClick={() => toggleTarget(target.id)}
                    style={{
                      background: target.enabled ? '#10b981' : '#475569',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 10,
                      padding: '6px 12px',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {target.enabled ? 'เปิด' : 'ปิด'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Simulator Overlay when triggered */}
      {activeInterceptionTarget && (
        <BreathingFrictionOverlay
          target={activeInterceptionTarget}
          dailyOpenCount={dailyOpens[activeInterceptionTarget.id] || 0}
          totalFrictionSeconds={calculateMandatoryFrictionSeconds(
            activeInterceptionTarget,
            dailyOpens[activeInterceptionTarget.id] || 0
          )}
          recommendedHabit={microHabitOptions[0]}
          onResistedAndClosed={() => {
            const newLog: InterceptionLogEntry = {
              outcome: 'resisted_and_closed',
              targetAppId: activeInterceptionTarget.id,
              frictionSecondsElapsed: activeInterceptionTarget.baseFrictionSeconds,
              estimatedMinutesSaved: 20,
              timestamp: new Date().toISOString(),
            };
            setLogs((prev) => [newLog, ...prev]);
            setActiveInterceptionTarget(null);
            if (onAwardPrana) onAwardPrana(20);
            showToast(`✨ มีสติหยุดทัน! บันทึกเวลาคืนกลับมา 20 นาที (+20 Prana)`);
          }}
          onSwappedForHabit={(habit) => {
            handleExecuteSwap(habit);
            setActiveInterceptionTarget(null);
          }}
          onContinueToApp={() => {
            const newLog: InterceptionLogEntry = {
              outcome: 'opened_after_friction',
              targetAppId: activeInterceptionTarget.id,
              frictionSecondsElapsed: activeInterceptionTarget.baseFrictionSeconds,
              estimatedMinutesSaved: 0,
              timestamp: new Date().toISOString(),
            };
            setLogs((prev) => [newLog, ...prev]);
            setDailyOpens((prev) => ({
              ...prev,
              [activeInterceptionTarget.id]: (prev[activeInterceptionTarget.id] || 0) + 1,
            }));
            setActiveInterceptionTarget(null);
            showToast(`🔓 ปลดล็อกเข้า ${activeInterceptionTarget.name} อย่างมีสติ`);
          }}
          onEmergencyBypass={() => {
            const newLog: InterceptionLogEntry = {
              outcome: 'emergency_bypassed',
              targetAppId: activeInterceptionTarget.id,
              frictionSecondsElapsed: 1.0,
              estimatedMinutesSaved: 0,
              timestamp: new Date().toISOString(),
            };
            setLogs((prev) => [newLog, ...prev]);
            setActiveInterceptionTarget(null);
            showToast(`⚠️ บันทึกการข้ามฉุกเฉิน (Emergency Bypass) เรียบร้อย`);
          }}
        />
      )}
    </div>
  );
};
