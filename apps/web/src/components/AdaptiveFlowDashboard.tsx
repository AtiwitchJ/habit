// apps/web/src/components/AdaptiveFlowDashboard.tsx
import React, { useState, useMemo, useEffect } from 'react';
import type { HabitRecord, LogRecord } from '@habit/core/repo';
import type { LogicalDate } from '@habit/core/logical-date';
import {
  type HabitProgressionConfig,
  type ProgressionMode,
  type FlowRating,
  resolveAdaptiveTarget,
  createDefaultProgressionConfig,
  computeMesocycleTarget,
  updateLatentCapability,
  advanceMesocycleWeek,
  evaluateFatigueCircuitBreaker,
} from '@habit/core/adaptiveFlow';
import { FlowTargetBadge } from './FlowTargetBadge.tsx';
import { PeriodizationWaveChart } from './PeriodizationWaveChart.tsx';
import { PostCheckinFlowPrompt } from './PostCheckinFlowPrompt.tsx';

const STORAGE_PROGRESSION_KEY = 'habit_progression_configs_v1';

interface Props {
  habits: HabitRecord[];
  today: LogicalDate;
  onAwardPrana?: (amount: number) => void;
}

export const AdaptiveFlowDashboard: React.FC<Props> = ({ habits, today, onAwardPrana }) => {
  const [configs, setConfigs] = useState<Record<string, HabitProgressionConfig>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROGRESSION_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse progression configs from storage:', e);
    }

    // Default seed for existing habits
    const initialMap: Record<string, HabitProgressionConfig> = {};
    habits.forEach((h, idx) => {
      const mode: ProgressionMode = idx % 2 === 0 ? 'periodized_wave' : 'tier_ladder';
      initialMap[h.id] = createDefaultProgressionConfig(h.target, mode, h.unit);
    });

    if (habits.length === 0) {
      initialMap['sample-pushups'] = createDefaultProgressionConfig(20, 'periodized_wave', 'reps');
    }
    return initialMap;
  });

  const [selectedHabitId, setSelectedHabitId] = useState<string>(() => habits[0]?.id || 'sample-pushups');
  const [showRpePrompt, setShowRpePrompt] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESSION_KEY, JSON.stringify(configs));
    } catch {}
  }, [configs]);

  const activeHabit = useMemo(() => {
    return habits.find((h) => h.id === selectedHabitId) || {
      id: 'sample-pushups',
      name: 'วิดพื้นตอนเช้า (Morning Pushups)',
      kind: 'quantitative' as const,
      target: 20,
      unit: 'reps',
      schedule: { type: 'daily' as const },
      startDate: '2026-11-01' as LogicalDate,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    };
  }, [habits, selectedHabitId]);

  const currentConfig: HabitProgressionConfig = useMemo(() => {
    return configs[activeHabit.id] || createDefaultProgressionConfig(activeHabit.target, 'periodized_wave', activeHabit.unit);
  }, [configs, activeHabit]);

  const targetResolution = useMemo(() => {
    return resolveAdaptiveTarget(
      { ...activeHabit, progressionConfig: currentConfig },
      [],
      today
    );
  }, [activeHabit, currentConfig, today]);

  const updateConfig = (patch: Partial<HabitProgressionConfig>) => {
    setConfigs((prev) => ({
      ...prev,
      [activeHabit.id]: {
        ...currentConfig,
        ...patch,
      },
    }));
  };

  const handleModeChange = (newMode: ProgressionMode) => {
    updateConfig({ mode: newMode });
    setToastMessage(`เปลี่ยนโหมดเป็น: ${newMode}`);
    setTimeout(() => setToastMessage(''), 2500);
  };

  const handleAdvanceWeek = () => {
    const updated = advanceMesocycleWeek(currentConfig, today);
    setConfigs((prev) => ({
      ...prev,
      [activeHabit.id]: updated,
    }));
    if (currentConfig.currentMesocycleWeek === 4) {
      setToastMessage(`🎉 ปิดรอบ Deload สำเร็จ! ปรับขึ้นฐาน Target สู่รอบใหม่: ${updated.baseTarget} ${activeHabit.unit || ''}`);
      if (onAwardPrana) onAwardPrana(30);
    } else {
      setToastMessage(`ก้าวสู่สัปดาห์ที่ ${updated.currentMesocycleWeek} ของรอบ Mesocycle`);
    }
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleToggleCircuitBreaker = () => {
    const nextState = !currentConfig.isCircuitBreakerActive;
    updateConfig({
      isCircuitBreakerActive: nextState,
      circuitBreakerUntil: nextState ? '2026-11-30' : undefined,
    });
    setToastMessage(nextState ? '🛡️ เปิดใช้งานเซฟตี้คัต (MVA Floor Mode) เพื่อพักฟื้น' : 'ปลดล็อกเซฟตี้คัต กลับสู่โหลดปกติ');
    setTimeout(() => setToastMessage(''), 2500);
  };

  const handleRpeRating = (rating: FlowRating) => {
    const newTheta = updateLatentCapability(currentConfig.latentCapability, 1.0, rating);
    const fatigueDelta = rating === 3 ? 1.5 : rating === 1 ? -0.5 : 0;
    const newFatigue = Math.max(0, Math.round((currentConfig.acuteFatigueScore + fatigueDelta) * 10) / 10);
    const shouldTrip = newFatigue >= 2.5;

    updateConfig({
      latentCapability: newTheta,
      acuteFatigueScore: newFatigue,
      isCircuitBreakerActive: shouldTrip || currentConfig.isCircuitBreakerActive,
      circuitBreakerUntil: shouldTrip ? '2026-11-30' : currentConfig.circuitBreakerUntil,
    });

    const ratingLabel = rating === 1 ? '😴 ง่ายเกินไป (+Latent Ability)' : rating === 2 ? '🎯 โฟลว์พอดี (Optimal)' : '🥵 หนักเกินไป (+Fatigue Risk)';
    setToastMessage(`บันทึกฟีดแบ็ก: ${ratingLabel} -> ความสามารถประเมิน: ${newTheta.toFixed(1)}/10`);
    if (onAwardPrana) onAwardPrana(10);
    setTimeout(() => setToastMessage(''), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '30px' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          style={{
            padding: '10px 18px',
            borderRadius: '999px',
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.85rem',
            boxShadow: '0 4px 16px rgba(2, 132, 199, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            animation: 'springPop 0.25s ease',
          }}
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage('')}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 4px' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <section
        style={{
          padding: '20px',
          borderRadius: '24px',
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(99, 102, 241, 0.12) 100%)',
          border: '1px solid rgba(14, 165, 233, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, color: 'var(--text, #111)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🌊</span> โฟลว์และการปรับโหลดอัตโนมัติ (Flow & DDA Engine)
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: 'var(--text-muted, #555)' }}>
              ขจัดกับดักเป้าหมายคงที่ (Static Target Trap) ด้วยอัลกอริทึม <strong>TrainerRoad AT</strong>, <strong>Duolingo BirdBrain IRT</strong>, และคลื่นฝึกพละกำลัง <strong>3:1 Mesocycle Wave</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRpePrompt((prev) => !prev)}
            style={{
              padding: '8px 14px',
              borderRadius: '999px',
              background: '#0284c7',
              color: '#fff',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.3)',
            }}
          >
            <span>⚡</span> 1-Tap Flow Check-in
          </button>
        </div>

        {/* 1-Tap Flow Prompt Modal/Drawer */}
        {showRpePrompt && (
          <div style={{ marginTop: '12px' }}>
            <PostCheckinFlowPrompt
              habitName={activeHabit.name}
              onRate={(r) => {
                handleRpeRating(r);
                setShowRpePrompt(false);
              }}
              onDismiss={() => setShowRpePrompt(false)}
            />
          </div>
        )}
      </section>

      {/* Habit Selector Bar */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
        {habits.map((h) => {
          const cfg = configs[h.id] || createDefaultProgressionConfig(h.target, 'periodized_wave', h.unit);
          const isSelected = h.id === activeHabit.id;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => setSelectedHabitId(h.id)}
              style={{
                padding: '8px 14px',
                borderRadius: '16px',
                border: isSelected ? '2px solid #0284c7' : '1px solid var(--border-color, rgba(0,0,0,0.1))',
                background: isSelected ? 'rgba(2, 132, 199, 0.12)' : 'var(--surface, #fff)',
                color: isSelected ? '#0369a1' : 'var(--text, #333)',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s ease',
              }}
            >
              <span>{h.icon || '🎯'}</span>
              <span>{h.name}</span>
              <span style={{ fontSize: '0.7rem', opacity: 0.7, fontFamily: 'monospace' }}>
                Lv.{cfg.progressionLevel.toFixed(1)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Active Habit Control Card */}
      <section
        style={{
          padding: '20px',
          borderRadius: '24px',
          background: 'var(--surface, #fff)',
          border: '1px solid var(--border-color, rgba(0,0,0,0.08))',
          boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        {/* Habit Summary & Target Resolution */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted, #888)' }}>
              นิสัยที่กำลังปรับเทียบ (Active Calibrating Habit)
            </span>
            <h3 style={{ margin: '4px 0', fontSize: '1.2rem', fontWeight: 900, color: 'var(--text, #111)' }}>
              {activeHabit.name}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #666)' }}>
                ฐานตั้งต้น (Baseline): {currentConfig.baseTarget} {activeHabit.unit || ''}
              </span>
              <span>•</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #666)' }}>
                ขั้นต่ำ (MVA Floor): {currentConfig.minFloorTarget} {activeHabit.unit || ''}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted, #888)' }}>
              เป้าหมายที่ปรับเทียบวันนี้ (Effective Target)
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0284c7', fontFamily: 'monospace' }}>
                {targetResolution.effectiveTarget}
              </span>
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-muted, #666)' }}>
                {activeHabit.unit || ''}
              </span>
              <FlowTargetBadge resolution={targetResolution} unit={activeHabit.unit} />
            </div>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(['periodized_wave', 'tier_ladder', 'linear_overload', 'static'] as ProgressionMode[]).map((m) => {
            const isActive = currentConfig.mode === m;
            const labels: Record<ProgressionMode, string> = {
              periodized_wave: '🌊 3:1 Mesocycle Wave',
              tier_ladder: '🪜 Milestone Tier Ladder',
              linear_overload: '📈 Linear Micro-Overload',
              static: '🔒 Static Fixed Target',
            };
            return (
              <button
                key={m}
                type="button"
                onClick={() => handleModeChange(m)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '12px',
                  border: isActive ? '2px solid #0284c7' : '1px solid rgba(0,0,0,0.08)',
                  background: isActive ? 'rgba(2, 132, 199, 0.12)' : 'var(--surface-sunken, rgba(0,0,0,0.03))',
                  color: isActive ? '#0284c7' : 'var(--text, #555)',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {labels[m]}
              </button>
            );
          })}
        </div>

        {/* Dynamic Mode Visualizer */}
        {currentConfig.mode === 'periodized_wave' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <PeriodizationWaveChart
              currentWeek={currentConfig.currentMesocycleWeek}
              baseTarget={currentConfig.baseTarget}
              unit={activeHabit.unit}
              deloadFactor={currentConfig.deloadFactor}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={handleAdvanceWeek}
                style={{
                  padding: '8px 16px',
                  borderRadius: '12px',
                  background: 'var(--surface-elevated, #f1f5f9)',
                  border: '1px solid var(--border-color, rgba(0,0,0,0.1))',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  color: 'var(--text, #333)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>⏩</span> ก้าวสู่สัปดาห์ถัดไป (Advance Mesocycle Week)
              </button>
            </div>
          </div>
        )}

        {currentConfig.mode === 'tier_ladder' && (
          <div
            style={{
              padding: '16px',
              borderRadius: '16px',
              background: 'var(--surface-sunken, rgba(0,0,0,0.03))',
              border: '1px solid var(--border-color, rgba(0,0,0,0.08))',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted, #888)' }}>
              บันไดเลื่อนขั้น (Milestone Tiers)
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
              {(currentConfig.tiers || []).map((t, idx) => {
                const isCurrent = (currentConfig.currentTierIndex ?? 0) === idx;
                return (
                  <div
                    key={t.level}
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      border: isCurrent ? '2px solid #10b981' : '1px solid rgba(0,0,0,0.08)',
                      background: isCurrent ? 'rgba(16, 185, 129, 0.12)' : 'var(--surface, #fff)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: isCurrent ? '#047857' : 'var(--text-muted, #777)' }}>
                        Level {t.level}
                      </span>
                      {isCurrent && <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#10b981' }}>● ปัจจุบัน</span>}
                    </div>
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text, #111)' }}>
                      {t.target} {activeHabit.unit || ''}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #666)' }}>{t.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Psychological & Neurological Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          {/* Latent Capability Theta */}
          <div
            style={{
              padding: '14px',
              borderRadius: '16px',
              background: 'var(--surface-sunken, rgba(0,0,0,0.03))',
              border: '1px solid var(--border-color, rgba(0,0,0,0.08))',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted, #777)' }}>
              ความสามารถแฝง (Latent Ability θ)
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0284c7' }}>
                {currentConfig.latentCapability.toFixed(2)}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #888)' }}>/ 10.0</span>
            </div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted, #888)' }}>
              คำนวณผ่านโมเดล 2PL IRT (Duolingo)
            </span>
          </div>

          {/* Acute Fatigue Score */}
          <div
            style={{
              padding: '14px',
              borderRadius: '16px',
              background: 'var(--surface-sunken, rgba(0,0,0,0.03))',
              border: '1px solid var(--border-color, rgba(0,0,0,0.08))',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted, #777)' }}>
              ดัชนีความล้าสะสม (Acute Fatigue)
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span
                style={{
                  fontSize: '1.4rem',
                  fontWeight: 900,
                  color: currentConfig.acuteFatigueScore >= 2.5 ? '#dc2626' : '#10b981',
                }}
              >
                {currentConfig.acuteFatigueScore.toFixed(1)}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #888)' }}>/ 2.5 Limit</span>
            </div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted, #888)' }}>
              {currentConfig.acuteFatigueScore >= 2.5 ? '⚠️ เสี่ยงหมดไฟ แนะนำพักฟื้น' : '✅ ระดับความล้าอยู่ในเกณฑ์ดี'}
            </span>
          </div>

          {/* Circuit Breaker Safeguard */}
          <div
            style={{
              padding: '14px',
              borderRadius: '16px',
              background: currentConfig.isCircuitBreakerActive ? 'rgba(245, 158, 11, 0.12)' : 'var(--surface-sunken, rgba(0,0,0,0.03))',
              border: currentConfig.isCircuitBreakerActive ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid var(--border-color, rgba(0,0,0,0.08))',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '6px',
            }}
          >
            <div>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: currentConfig.isCircuitBreakerActive ? '#b45309' : 'var(--text-muted, #777)' }}>
                เซฟตี้คัตพักฟื้น (Circuit Breaker)
              </span>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: currentConfig.isCircuitBreakerActive ? '#b45309' : 'var(--text, #222)', marginTop: '2px' }}>
                {currentConfig.isCircuitBreakerActive ? '🛡️ เปิดใช้งาน (MVA Floor)' : 'ปกติ (Inactive)'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleCircuitBreaker}
              style={{
                padding: '4px 8px',
                borderRadius: '8px',
                background: currentConfig.isCircuitBreakerActive ? '#b45309' : 'var(--surface-elevated, #eee)',
                color: currentConfig.isCircuitBreakerActive ? '#fff' : 'var(--text, #333)',
                border: 'none',
                fontSize: '0.7rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {currentConfig.isCircuitBreakerActive ? 'ปลดล็อกเซฟตี้คัต' : 'เปิดเซฟตี้คัตฉุกเฉิน'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
