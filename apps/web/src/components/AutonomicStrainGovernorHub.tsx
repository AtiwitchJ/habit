// apps/web/src/components/AutonomicStrainGovernorHub.tsx
import React, { useState, useMemo } from 'react';
import {
  type AutonomicBiometrics,
  type UserBiometricBaseline,
  type HabitRecord,
  type RecoveryAssessment,
  computeRecoveryScore,
  throttleHabitBatch,
  createBiologicalShieldRecord,
  getDefaultBiometricBaseline,
  getPrebuiltSampleBiometrics,
  getSampleHabitsForGovernor,
} from '@habit/core/autonomicGovernor';

interface Props {
  onCheckInHabit?: (habitId: string, habitName: string, targetDisplay: string) => void;
  onAwardPrana?: (amount: number) => void;
  userPrana?: number;
}

export const AutonomicStrainGovernorHub: React.FC<Props> = ({
  onCheckInHabit,
  onAwardPrana,
  userPrana = 100,
}) => {
  const [baseline] = useState<UserBiometricBaseline>(getDefaultBiometricBaseline);
  const [activePreset, setActivePreset] = useState<'peak_athlete' | 'normal_day' | 'burnout_fever' | 'manual'>('normal_day');
  const [biometrics, setBiometrics] = useState<AutonomicBiometrics>(() => getPrebuiltSampleBiometrics('normal_day'));
  const [manualEnergy, setManualEnergy] = useState<number>(3);
  const [habits] = useState<HabitRecord[]>(getSampleHabitsForGovernor);
  const [completedHabitIds, setCompletedHabitIds] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Compute live recovery assessment
  const assessment: RecoveryAssessment = useMemo(() => {
    if (activePreset === 'manual') {
      return computeRecoveryScore(
        {
          hrvRmssdMs: 0,
          restingHeartRateBpm: 0,
          sleepDurationMinutes: 0,
          subjectiveEnergyScore: manualEnergy,
          measuredAt: new Date().toISOString(),
        },
        baseline
      );
    }
    return computeRecoveryScore(biometrics, baseline);
  }, [activePreset, biometrics, manualEnergy, baseline]);

  // Dynamic habit throttle plans
  const throttledPlans = useMemo(() => {
    return throttleHabitBatch(habits, assessment);
  }, [habits, assessment]);

  // Biological shield log
  const shieldLog = useMemo(() => {
    return createBiologicalShieldRecord('user_demo', '2026-11-28', assessment, throttledPlans);
  }, [assessment, throttledPlans]);

  const handleSelectPreset = (preset: 'peak_athlete' | 'normal_day' | 'burnout_fever' | 'manual') => {
    setActivePreset(preset);
    if (preset !== 'manual') {
      setBiometrics(getPrebuiltSampleBiometrics(preset));
    }
  };

  const handleCheckIn = (habitId: string, habitName: string, targetDisplay: string, xpReward: number) => {
    setCompletedHabitIds((prev) => new Set(prev).add(habitId));
    if (onCheckInHabit) {
      onCheckInHabit(habitId, habitName, targetDisplay);
    }
    if (onAwardPrana) {
      const pranaBonus = assessment.isBiologicalShieldActive ? 15 : 5;
      onAwardPrana(pranaBonus);
    }
    setToastMessage(`✓ ${habitName} completed! +${xpReward} XP awarded.`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Color schemes based on recovery band
  const theme = useMemo(() => {
    switch (assessment.recoveryBand) {
      case 'optimal_flow':
        return {
          primary: '#10b981',
          bg: '#ecfdf5',
          border: '#a7f3d0',
          text: '#065f46',
          label: 'Optimal Flow (Peak Capacity)',
          icon: '⚡',
        };
      case 'standard':
        return {
          primary: '#f59e0b',
          bg: '#fffbeb',
          border: '#fde68a',
          text: '#92400e',
          label: 'Standard Baseline (Normal)',
          icon: '🌱',
        };
      case 'restorative_sanctuary':
        return {
          primary: '#f43f5e',
          bg: '#fff1f2',
          border: '#fecdd3',
          text: '#9f1239',
          label: 'Allostatic Rest Sanctuary (Shield Active)',
          icon: '🛡️',
        };
    }
  }, [assessment.recoveryBand]);

  // Circumference for 80px radius circle = 2 * PI * 80 ≈ 502.65
  const circumference = 2 * Math.PI * 80;
  const strokeDashoffset = circumference - (assessment.recoveryScore / 100) * circumference;

  return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '16px 20px', fontFamily: 'system-ui, sans-serif', color: '#1e293b' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '1.8rem' }}>🫀</span>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>
              Autonomic Strain Governor & Biometric Throttle
            </h2>
          </div>
          <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.9rem' }}>
            Sprint 55: Parasympathetic Restoration & 100% Zero-Guilt Biological Streak Shield
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f8fafc', padding: '6px 14px', borderRadius: 20, border: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Restorative Prana:</span>
          <span style={{ fontWeight: 800, color: '#8b5cf6' }}>🔮 {userPrana}</span>
        </div>
      </div>

      {/* Preset Biometric Switcher */}
      <div style={{ background: '#f8fafc', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', marginBottom: 20 }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#475569', marginBottom: 10 }}>
          SIMULATE PHYSIOLOGICAL CONDITIONS:
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => handleSelectPreset('peak_athlete')}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid',
              borderColor: activePreset === 'peak_athlete' ? '#10b981' : '#cbd5e1',
              background: activePreset === 'peak_athlete' ? '#ecfdf5' : '#ffffff',
              color: activePreset === 'peak_athlete' ? '#065f46' : '#334155',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            🟢 Peak Flow (HRV 78ms, Deep Sleep)
          </button>
          <button
            type="button"
            onClick={() => handleSelectPreset('normal_day')}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid',
              borderColor: activePreset === 'normal_day' ? '#f59e0b' : '#cbd5e1',
              background: activePreset === 'normal_day' ? '#fffbeb' : '#ffffff',
              color: activePreset === 'normal_day' ? '#92400e' : '#334155',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            🟡 Standard Baseline (Normal Day)
          </button>
          <button
            type="button"
            onClick={() => handleSelectPreset('burnout_fever')}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid',
              borderColor: activePreset === 'burnout_fever' ? '#f43f5e' : '#cbd5e1',
              background: activePreset === 'burnout_fever' ? '#fff1f2' : '#ffffff',
              color: activePreset === 'burnout_fever' ? '#9f1239' : '#334155',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            🔴 Acute Fatigue / Fever (HRV 24ms, +1.1°C)
          </button>
          <button
            type="button"
            onClick={() => handleSelectPreset('manual')}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: '1px solid',
              borderColor: activePreset === 'manual' ? '#8b5cf6' : '#cbd5e1',
              background: activePreset === 'manual' ? '#f5f3ff' : '#ffffff',
              color: activePreset === 'manual' ? '#5b21b6' : '#334155',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            🎛️ Manual 1-Tap Vitality
          </button>
        </div>

        {activePreset === 'manual' && (
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>Subjective Energy Rating (1-10):</span>
            <input
              type="range"
              min={1}
              max={10}
              value={manualEnergy}
              onChange={(e) => setManualEnergy(Number(e.target.value))}
              style={{ flex: 1, accentColor: '#8b5cf6', cursor: 'pointer' }}
            />
            <span style={{ fontWeight: 800, color: '#8b5cf6', width: 28 }}>{manualEnergy}/10</span>
          </div>
        )}
      </div>

      {/* Main Gauge & Telemetry Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 24 }}>
        {/* Recovery Circular Gauge */}
        <div style={{ background: '#ffffff', borderRadius: 16, padding: 20, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', textAlign: 'center' }}>
          <div style={{ position: 'relative', width: 180, height: 180, margin: '0 auto' }}>
            <svg width="180" height="180" viewBox="0 0 180 180">
              <circle
                cx="90"
                cy="90"
                r="80"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="14"
              />
              <circle
                cx="90"
                cy="90"
                r="80"
                fill="none"
                stroke={theme.primary}
                strokeWidth="14"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform="rotate(-90 90 90)"
                style={{ transition: 'stroke-dashoffset 0.8s ease, stroke 0.5s ease' }}
              />
            </svg>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '2.3rem', fontWeight: 900, color: theme.primary, lineHeight: 1 }}>
                {assessment.recoveryScore}%
              </span>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginTop: 4 }}>
                Recovery Score
              </span>
            </div>
          </div>

          <div style={{ marginTop: 14, background: theme.bg, border: `1px solid ${theme.border}`, padding: '8px 12px', borderRadius: 10 }}>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: theme.text }}>
              {theme.icon} {theme.label}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 3 }}>
              Strain Capacity: {Math.round(assessment.recommendedStrainCapacity * 100)}%
            </div>
          </div>
        </div>

        {/* Biometrics Matrix Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
          <div style={{ background: '#ffffff', borderRadius: 12, padding: 14, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>HRV RMSSD</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
              {activePreset === 'manual' ? 'Manual' : `${biometrics.hrvRmssdMs.toFixed(0)} ms`}
            </div>
            <div style={{ fontSize: '0.75rem', color: assessment.hrvZScore >= 0 ? '#10b981' : '#f43f5e', fontWeight: 600 }}>
              {activePreset === 'manual' ? 'Subjective rating' : `Z: ${assessment.hrvZScore > 0 ? '+' : ''}${assessment.hrvZScore}σ`}
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: 12, padding: 14, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Resting HR</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
              {activePreset === 'manual' ? 'Manual' : `${biometrics.restingHeartRateBpm.toFixed(0)} bpm`}
            </div>
            <div style={{ fontSize: '0.75rem', color: assessment.rhrZScore <= 0 ? '#10b981' : '#f43f5e', fontWeight: 600 }}>
              {activePreset === 'manual' ? 'Subjective rating' : `Z: ${assessment.rhrZScore > 0 ? '+' : ''}${assessment.rhrZScore}σ`}
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: 12, padding: 14, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Sleep Duration</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
              {activePreset === 'manual' ? 'Manual' : `${(biometrics.sleepDurationMinutes / 60).toFixed(1)} hrs`}
            </div>
            <div style={{ fontSize: '0.75rem', color: assessment.sleepScore >= 0 ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
              Target: 8.0 hrs
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: 12, padding: 14, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Temp Deviation</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
              {activePreset === 'manual' ? '0.0°C' : `${(biometrics.temperatureDeviationC ?? 0) > 0 ? '+' : ''}${(biometrics.temperatureDeviationC ?? 0).toFixed(1)}°C`}
            </div>
            <div style={{ fontSize: '0.75rem', color: assessment.temperaturePenalty > 0 ? '#f43f5e' : '#10b981', fontWeight: 600 }}>
              {assessment.temperaturePenalty > 0 ? `Penalty -${assessment.temperaturePenalty} pts` : 'Normal baseline'}
            </div>
          </div>
        </div>
      </div>

      {/* Biological Shield Active Banner */}
      {assessment.isBiologicalShieldActive && (
        <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 14, padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: '2rem' }}>🛡️</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, color: '#9f1239', fontSize: '0.95rem' }}>
              BIOLOGICAL STREAK SHIELD IS ACTIVATED
            </div>
            <div style={{ color: '#881337', fontSize: '0.85rem', marginTop: 2 }}>
              {assessment.preservationReason} Habits have been scaled to restorative micro-doses. Your streaks and Arboretum trees are 100% protected against decay.
            </div>
          </div>
          <span style={{ background: '#f43f5e', color: '#ffffff', fontSize: '0.75rem', fontWeight: 800, padding: '4px 8px', borderRadius: 6, whiteSpace: 'nowrap' }}>
            ZERO-GUILT REST
          </span>
        </div>
      )}

      {/* Throttled Habit Cards */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>
          Dynamic Habit Schedule (Governor Modulated)
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {throttledPlans.map((plan) => {
            const isCompleted = completedHabitIds.has(plan.habitId);
            return (
              <div
                key={plan.habitId}
                style={{
                  background: isCompleted ? '#f1f5f9' : '#ffffff',
                  borderRadius: 12,
                  border: '1px solid',
                  borderColor: isCompleted ? '#cbd5e1' : plan.isThrottled ? '#fecdd3' : '#e2e8f0',
                  padding: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                }}
              >
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '1rem', color: isCompleted ? '#64748b' : '#0f172a' }}>
                      {plan.name}
                    </span>
                    {plan.isThrottled && (
                      <span style={{ background: '#ffe4e6', color: '#be123c', fontSize: '0.7rem', fontWeight: 800, padding: '2px 6px', borderRadius: 4 }}>
                        THROTTLED MICRO-DOSE
                      </span>
                    )}
                    {plan.shieldProtected && (
                      <span style={{ background: '#ecfdf5', color: '#047857', fontSize: '0.7rem', fontWeight: 800, padding: '2px 6px', borderRadius: 4 }}>
                        🛡️ BIO-PROTECTED
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, fontSize: '0.85rem' }}>
                    {plan.isThrottled ? (
                      <>
                        <span style={{ textDecoration: 'line-through', color: '#94a3b8' }}>
                          Target: {plan.originalTarget} {plan.unit}
                        </span>
                        <span style={{ fontWeight: 800, color: '#e11d48' }}>
                          ➜ {plan.effectiveTarget} {plan.unit}
                        </span>
                      </>
                    ) : (
                      <span style={{ color: '#475569', fontWeight: 600 }}>
                        Target: {plan.effectiveTarget} {plan.unit}
                      </span>
                    )}
                  </div>

                  {plan.restorativeDescription && (
                    <div style={{ color: '#64748b', fontSize: '0.8rem', marginTop: 4, fontStyle: 'italic' }}>
                      {plan.restorativeDescription}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#8b5cf6' }}>
                      +{plan.xpReward} XP
                    </div>
                    {assessment.bonusXpMultiplier > 1.0 && (
                      <div style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 600 }}>
                        {assessment.bonusXpMultiplier}x Mult
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isCompleted}
                    onClick={() => handleCheckIn(plan.habitId, plan.name, `${plan.effectiveTarget} ${plan.unit}`, plan.xpReward)}
                    style={{
                      background: isCompleted ? '#94a3b8' : plan.isRestorativeAction ? '#f43f5e' : '#10b981',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 8,
                      padding: '8px 16px',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: isCompleted ? 'default' : 'pointer',
                      transition: 'background 0.2s',
                    }}
                  >
                    {isCompleted ? '✓ Completed' : plan.isRestorativeAction ? '🛡️ Restorative Check-In' : '✓ Check In'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cryptographic Audit Verification Footer */}
      <div style={{ background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', padding: 14, fontSize: '0.8rem', color: '#64748b' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span>
            <strong>Cryptographic Verification Hash:</strong>{' '}
            <code style={{ background: '#e2e8f0', padding: '2px 6px', borderRadius: 4, color: '#334155' }}>
              {shieldLog.verificationHash}
            </code>
          </span>
          <span>Status: <strong>Tamper-Proof Local-First Ledger</strong></span>
        </div>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            background: '#0f172a',
            color: '#ffffff',
            padding: '12px 20px',
            borderRadius: 10,
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            fontWeight: 700,
            fontSize: '0.9rem',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};
