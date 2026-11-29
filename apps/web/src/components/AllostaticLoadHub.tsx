import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateAllostaticLoadIndex,
  resolveAllostaticTier,
  computeAutonomicRatio,
  calculateAdaptiveDeloadFactor,
  applyAdaptiveDeloadToHabit,
  evaluatePranaShieldAbsorption,
  depositPranaToShield,
  generateAllostaticRecommendations,
  computeFullAllostaticState,
  PREBUILT_AUTONOMIC_HABITS,
  RESTORATIVE_PROTOCOLS,
  type AutonomicBranch,
  type AllostaticTier,
  type AutonomicRatioStatus,
  type AllostaticStressVector,
  type HabitAutonomicProfile,
  type PranaShieldPool,
  type DeloadExecutionResult,
  type RestorativeProtocol,
} from '@habit/core/allostaticLoad';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface AllostaticLoadHubProps {
  userPrana: number;
  habits: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  VECTOR: 'habit_allostatic_vector_v1',
  MANUAL_DELOAD: 'habit_allostatic_manual_deload_v1',
  SHIELD_POOL: 'habit_allostatic_shield_pool_v1',
  DELOAD_LOGS: 'habit_allostatic_deload_logs_v1',
};

export const AllostaticLoadHub: React.FC<AllostaticLoadHubProps> = ({
  userPrana,
  habits,
  onAwardPrana,
  onSyncNotification,
}) => {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    'gauge_overview' | 'adaptive_deload' | 'prana_shield' | 'restorative_protocols' | 'stress_telemetry'
  >('gauge_overview');

  // Stress Vector State
  const [stressVector, setStressVector] = useState<AllostaticStressVector>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VECTOR);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      habitStrainLoad: 0.65,
      sleepDebtHours: 2.5,
      subjectiveTensionScore: 6,
      restorativeBufferCredit: 0.2,
      hrvDepressionFactor: 0.35,
    };
  });

  // Manual Deload Toggle
  const [manualDeload, setManualDeload] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MANUAL_DELOAD);
      if (saved) return JSON.parse(saved);
    } catch {}
    return false;
  });

  // Prana Grace Shield Pool State
  const [shieldPool, setShieldPool] = useState<PranaShieldPool>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SHIELD_POOL);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      currentPrana: 120,
      maxCapacity: 300,
      absorbedStrainsCount: 3,
      lastAbsorbedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    };
  });

  // Floor / Deload Check-in Logs
  const [deloadLogs, setDeloadLogs] = useState<
    Array<{ id: string; habitName: string; quantity: number; timestamp: string }>
  >(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DELOAD_LOGS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'dl-init-1',
        habitName: 'ออกกำลังกายแบบเข้มข้น',
        quantity: 10,
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
      },
    ];
  });

  // Active Somatic Timer
  const [activeProtocol, setActiveProtocol] = useState<RestorativeProtocol | null>(null);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VECTOR, JSON.stringify(stressVector));
  }, [stressVector]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MANUAL_DELOAD, JSON.stringify(manualDeload));
  }, [manualDeload]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHIELD_POOL, JSON.stringify(shieldPool));
  }, [shieldPool]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DELOAD_LOGS, JSON.stringify(deloadLogs));
  }, [deloadLogs]);

  // Protocol Timer effect
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && timerSecondsLeft > 0) {
      interval = setInterval(() => {
        setTimerSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (isTimerRunning && timerSecondsLeft === 0 && activeProtocol) {
      setIsTimerRunning(false);
      onAwardPrana(activeProtocol.pranaYield);
      setStressVector((prev) => ({
        ...prev,
        restorativeBufferCredit: Math.min(1.0, prev.restorativeBufferCredit + 0.3),
        subjectiveTensionScore: Math.max(1, prev.subjectiveTensionScore - 2),
      }));
      if (onSyncNotification) {
        onSyncNotification(
          `✨ สำเร็จโปรโตคอล ${activeProtocol.nameTh}! รับ +${activeProtocol.pranaYield} Prana และลดความตึงเครียดของระบบประสาทเรียบร้อย`
        );
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerSecondsLeft, activeProtocol, onAwardPrana, onSyncNotification]);

  // Habit autonomic profiles merged with user habits
  const activeProfiles = useMemo(() => {
    const list: HabitAutonomicProfile[] = [...PREBUILT_AUTONOMIC_HABITS];
    // Map custom user habits if any
    for (const uh of habits) {
      if (!list.some((p) => p.habitId === uh.id)) {
        list.push({
          habitId: uh.id,
          habitName: uh.name,
          autonomicBranch: 'sympathetic_activator',
          strainCost: 6,
          restorationYield: 1,
          standardTargetDescriptionTh: `${uh.name} (เป้าหมายมาตรฐาน)`,
          floorTargetDescriptionTh: `${uh.name} (Floor Target ขั้นต่ำ 20%)`,
          floorTargetRatio: 0.25,
        });
      }
    }
    return list;
  }, [habits]);

  // Calculate full allostatic state
  const allostaticState = useMemo(() => {
    return computeFullAllostaticState({
      stressVector,
      habitProfiles: activeProfiles,
      completions: [
        { habitId: 'habit_hiit_workout', count: 1 },
        { habitId: 'habit_deep_work', count: 2 },
        { habitId: 'habit_box_breathing', count: 1 },
      ],
      manualDeloadActive: manualDeload,
      shieldPrana: shieldPool.currentPrana,
    });
  }, [stressVector, activeProfiles, manualDeload, shieldPool.currentPrana]);

  // Handlers
  const handleToggleDeload = () => {
    const nextVal = !manualDeload;
    setManualDeload(nextVal);
    if (onSyncNotification) {
      onSyncNotification(
        nextVal
          ? '🛡️ เปิดใช้งาน Deload Shield: สเกลเป้าหมายนิสัยสู่ Floor Target อัตโนมัติ ปกป้องสตรีค 100%'
          : '⚡ ปิด Deload Shield: กลับสู่เป้าหมายความเข้มข้นมาตรฐาน 100%'
      );
    }
  };

  const handleDepositToShield = (amount: number) => {
    if (userPrana < amount) {
      if (onSyncNotification) onSyncNotification('❌ Prana ไม่เพียงพอสำหรับการเติมเข้าเกราะ');
      return;
    }
    onAwardPrana(-amount);
    setShieldPool((prev) => depositPranaToShield(prev, amount));
    if (onSyncNotification) {
      onSyncNotification(`🛡️ ฝาก ${amount} Prana เข้าสู่ Allostatic Shield Pool เรียบร้อย`);
    }
  };

  const handleAbsorbStrain = () => {
    const res = evaluatePranaShieldAbsorption(shieldPool, allostaticState.allostaticLoadIndex);
    if (res.absorbed) {
      setShieldPool((prev) => ({
        ...prev,
        currentPrana: res.remainingPrana,
        absorbedStrainsCount: prev.absorbedStrainsCount + 1,
        lastAbsorbedAt: new Date().toISOString(),
      }));
      setStressVector((prev) => ({
        ...prev,
        restorativeBufferCredit: Math.min(1.0, prev.restorativeBufferCredit + 0.25),
        subjectiveTensionScore: Math.max(1, prev.subjectiveTensionScore - 2),
      }));
      if (onSyncNotification) {
        onSyncNotification(`🛡️ ${res.messageTh}`);
      }
    } else {
      if (onSyncNotification) {
        onSyncNotification(`⚠️ ${res.messageTh}`);
      }
    }
  };

  const handleExecuteFloorHabit = (profile: HabitAutonomicProfile) => {
    const res = applyAdaptiveDeloadToHabit(
      profile,
      allostaticState.deloadScalingFactor,
      profile.strainCost * 5
    );

    setDeloadLogs((prev) => [
      {
        id: `dl-${Date.now()}`,
        habitName: profile.habitName,
        quantity: res.scaledQuantity,
        timestamp: new Date().toISOString(),
      },
      ...prev.slice(0, 19),
    ]);

    onAwardPrana(res.pranaBonusAwarded);
    if (onSyncNotification) {
      onSyncNotification(
        `✅ เช็คอิน Floor Target: ${profile.habitName} สำเร็จ! ได้รับ +${res.pranaBonusAwarded} Prana และรักษา Streak ต่อเนื่อง 100% ไร้กังวล`
      );
    }
  };

  const handleStartProtocol = (protocol: RestorativeProtocol) => {
    setActiveProtocol(protocol);
    setTimerSecondsLeft(protocol.durationMinutes * 60);
    setIsTimerRunning(true);
  };

  const handleCancelProtocol = () => {
    setActiveProtocol(null);
    setIsTimerRunning(false);
    setTimerSecondsLeft(0);
  };

  return (
    <div
      style={{
        padding: '24px',
        maxWidth: '1000px',
        margin: '0 auto',
        backgroundColor: '#0f172a',
        borderRadius: '20px',
        color: '#f8fafc',
        boxShadow: '0 20px 40px -15px rgba(0,0,0,0.5)',
        fontFamily: "'Nunito', sans-serif",
      }}
    >
      {/* Header Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #1e293b',
          paddingBottom: '16px',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '28px' }}>🛡️</span>
            <h2 style={{ fontSize: '22px', fontWeight: '800', margin: 0, color: '#38bdf8' }}>
              Allostatic Load Balancer & Recovery Buffer
            </h2>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: '#94a3b8' }}>
            สมดุลระบบประสาทอัตโนมัติ (Sympathetic vs. Parasympathetic) และเกราะ Deload ป้องกัน Burnout
          </p>
        </div>

        {/* Live Prana & Status Pill */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div
            style={{
              padding: '6px 14px',
              backgroundColor: '#1e293b',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>✨</span> {userPrana} Prana
          </div>
          <button
            type="button"
            onClick={handleToggleDeload}
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: manualDeload || allostaticState.isDeloadActive ? '#10b981' : '#334155',
              color: '#ffffff',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>{manualDeload || allostaticState.isDeloadActive ? '🛡️ Deload Active' : '⚡ Full Target'}</span>
          </button>
        </div>
      </div>

      {/* Sub Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '24px',
          overflowX: 'auto',
          paddingBottom: '4px',
        }}
      >
        {[
          { key: 'gauge_overview', label: '📊 Allostatic Gauge', icon: '⚡' },
          { key: 'adaptive_deload', label: '🌱 Floor Targets & Deload', icon: '🎯' },
          { key: 'prana_shield', label: '🛡️ Prana Grace Shield', icon: '🔮' },
          { key: 'restorative_protocols', label: '🫁 Somatic Restorers', icon: '🧘' },
          { key: 'stress_telemetry', label: '⚙️ Stress Telemetry', icon: '🎛️' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            style={{
              padding: '8px 16px',
              borderRadius: '12px',
              border: 'none',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              backgroundColor: activeTab === tab.key ? '#0284c7' : '#1e293b',
              color: activeTab === tab.key ? '#ffffff' : '#94a3b8',
              transition: 'all 0.15s ease-in-out',
              whiteSpace: 'nowrap',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active Tab Content */}

      {/* 1. GAUGE & OVERVIEW */}
      {activeTab === 'gauge_overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Main Biomarker Card */}
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '16px',
              padding: '20px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '20px',
              alignItems: 'center',
            }}
          >
            {/* ALI Circular Gauge */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <svg width="180" height="180" viewBox="0 0 180 180">
                  <circle
                    cx="90"
                    cy="90"
                    r="70"
                    stroke="#334155"
                    strokeWidth="14"
                    fill="transparent"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r="70"
                    stroke={
                      allostaticState.allostaticLoadIndex < 0.3
                        ? '#10b981'
                        : allostaticState.allostaticLoadIndex < 0.6
                        ? '#f59e0b'
                        : allostaticState.allostaticLoadIndex < 0.85
                        ? '#f97316'
                        : '#ef4444'
                    }
                    strokeWidth="14"
                    strokeDasharray={440}
                    strokeDashoffset={440 - 440 * allostaticState.allostaticLoadIndex}
                    strokeLinecap="round"
                    fill="transparent"
                    style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '32px', fontWeight: '900', color: '#f8fafc' }}>
                    {Math.round(allostaticState.allostaticLoadIndex * 100)}%
                  </div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>
                    ALI Score
                  </div>
                </div>
              </div>
              <div
                style={{
                  marginTop: '10px',
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: '800',
                  backgroundColor:
                    allostaticState.allostaticTier === 'optimal_homeostasis'
                      ? '#065f46'
                      : allostaticState.allostaticTier === 'moderate_strain'
                      ? '#854d0e'
                      : allostaticState.allostaticTier === 'allostatic_overload'
                      ? '#9a3412'
                      : '#991b1b',
                  color: '#ffffff',
                }}
              >
                {allostaticState.tierLabelTh}
              </div>
            </div>

            {/* Autonomic Ratio & Neuro-Tone */}
            <div>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#38bdf8' }}>
                Autonomic Equilibrium Scale
              </h3>
              <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#cbd5e1' }}>
                อัตราส่วนความตึงเครียด (Sympathetic) เทียบกับ กิจกรรมฟื้นฟู (Parasympathetic):
              </p>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  fontWeight: '700',
                  marginBottom: '4px',
                }}
              >
                <span style={{ color: '#ef4444' }}>
                  🔥 Sympathetic ({allostaticState.sympatheticStrainSum})
                </span>
                <span style={{ color: '#10b981' }}>
                  🌿 Parasympathetic ({allostaticState.parasympatheticRestorationSum})
                </span>
              </div>

              {/* Equilibrium Visual Bar */}
              <div
                style={{
                  height: '14px',
                  backgroundColor: '#334155',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  display: 'flex',
                  marginBottom: '10px',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        10,
                        (allostaticState.sympatheticStrainSum /
                          (allostaticState.sympatheticStrainSum +
                            allostaticState.parasympatheticRestorationSum +
                            0.2)) *
                          100
                      )
                    )}%`,
                    backgroundColor: '#ef4444',
                    transition: 'width 0.5s ease',
                  }}
                />
                <div style={{ flex: 1, backgroundColor: '#10b981' }} />
              </div>

              <div
                style={{
                  fontSize: '13px',
                  color: '#94a3b8',
                  lineHeight: '1.5',
                  backgroundColor: '#0f172a',
                  padding: '10px 14px',
                  borderRadius: '10px',
                }}
              >
                <strong>สภาวะปัจจุบัน: </strong>
                {allostaticState.autonomicRatioStatus === 'sympathetic_overdrive' ? (
                  <span style={{ color: '#f87171' }}>
                    🚨 Sympathetic Overdrive (มีความตึงเครียดสะสมสูง เสี่ยงต่ออาการล้า)
                  </span>
                ) : allostaticState.autonomicRatioStatus === 'parasympathetic_restorative' ? (
                  <span style={{ color: '#34d399' }}>
                    🌱 Parasympathetic Restorative (ระบบฟื้นฟูพลังงานกำลังทำงานอย่างมีประสิทธิภาพ)
                  </span>
                ) : (
                  <span style={{ color: '#38bdf8' }}>
                    ⚖️ Balanced Equilibrium (ความเครียดและการฟื้นตัวอยู่ในจุดสมดุล)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Actionable Recommendations */}
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <h3 style={{ margin: '0 0 14px 0', fontSize: '16px', color: '#38bdf8' }}>
              💡 ข้อเสนอแนะทางสรีรวิทยาและจิตวิทยาพฤติกรรม (Clinical Recommendations)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {allostaticState.recommendationsTh.map((rec, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#0f172a',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    lineHeight: '1.5',
                    color: '#e2e8f0',
                  }}
                >
                  {rec}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. FLOOR TARGETS & ADAPTIVE DELOAD */}
      {activeTab === 'adaptive_deload' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#10b981' }}>
                  🌱 The Adaptive Deload Protocol & Floor Targets
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#94a3b8' }}>
                  เมื่อเกิดความเครียดสูง นิสัยจะปรับลดอัตโนมัติเป็นเป้าหมายขั้นต่ำ (Floor Target) รักษาสตรีค 100% ไร้ความรู้สึกผิด
                </p>
              </div>
              <div
                style={{
                  padding: '6px 14px',
                  backgroundColor: allostaticState.isDeloadActive ? '#065f46' : '#334155',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: '700',
                  color: '#ffffff',
                }}
              >
                Scaling: {Math.round(allostaticState.deloadScalingFactor * 100)}%
              </div>
            </div>

            {/* Habit Deload Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeProfiles.map((profile) => {
                const deloadResult = applyAdaptiveDeloadToHabit(
                  profile,
                  allostaticState.deloadScalingFactor,
                  profile.strainCost * 5
                );
                return (
                  <div
                    key={profile.habitId}
                    style={{
                      backgroundColor: '#0f172a',
                      borderRadius: '12px',
                      padding: '16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      borderLeft: `4px solid ${
                        profile.autonomicBranch === 'sympathetic_activator'
                          ? '#ef4444'
                          : profile.autonomicBranch === 'parasympathetic_restorer'
                          ? '#10b981'
                          : '#38bdf8'
                      }`,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '18px' }}>
                          {profile.autonomicBranch === 'sympathetic_activator' ? '⚡' : '🌿'}
                        </span>
                        <strong style={{ fontSize: '15px', color: '#f8fafc' }}>
                          {profile.habitName}
                        </strong>
                      </div>
                      <div
                        style={{
                          marginTop: '6px',
                          fontSize: '13px',
                          color: deloadResult.isDeloaded ? '#34d399' : '#94a3b8',
                        }}
                      >
                        {deloadResult.activeTargetDescriptionTh}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <span
                        style={{
                          fontSize: '12px',
                          color: '#f59e0b',
                          fontWeight: '700',
                        }}
                      >
                        +{deloadResult.pranaBonusAwarded} Prana
                      </span>
                      <button
                        type="button"
                        onClick={() => handleExecuteFloorHabit(profile)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#0284c7',
                          color: '#ffffff',
                          fontWeight: '700',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        เช็คอิน Floor Target
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deload History Log */}
          {deloadLogs.length > 0 && (
            <div
              style={{
                backgroundColor: '#1e293b',
                borderRadius: '16px',
                padding: '16px 20px',
              }}
            >
              <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#94a3b8' }}>
                📜 บันทึกการทำ Deload Floor Targets ที่ผ่านมา
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {deloadLogs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      fontSize: '12px',
                      color: '#cbd5e1',
                      display: 'flex',
                      justifyContent: 'space-between',
                      borderBottom: '1px solid #334155',
                      paddingBottom: '4px',
                    }}
                  >
                    <span>✅ {log.habitName} (บันทึกเสร็จสิ้น)</span>
                    <span style={{ color: '#64748b' }}>
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. PRANA SHIELD */}
      {activeTab === 'prana_shield' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '16px',
              padding: '24px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '8px' }}>🔮</div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', color: '#a855f7' }}>
              The Prana-Powered Allostatic Grace Shield
            </h3>
            <p
              style={{
                margin: '0 auto 20px auto',
                fontSize: '14px',
                color: '#cbd5e1',
                maxWidth: '600px',
                lineHeight: '1.6',
              }}
            >
              คลังพลังงานพรานาสำรองสำหรับซับแรงกระแทกจากสรีรวิทยาในวันที่เกิดวิกฤตความเครียด
              เกราะจะช่วยดูดซับแรงกดดันอัตโนมัติ รักษาสตรีคต่อเนื่อง และป้องกันอาการหมดไฟ
            </p>

            {/* Current Pool Capacity */}
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '20px',
                borderRadius: '16px',
                maxWidth: '450px',
                margin: '0 auto 24px auto',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '14px',
                  fontWeight: '700',
                  marginBottom: '8px',
                }}
              >
                <span style={{ color: '#c084fc' }}>พลังงานในเกราะปัจจุบัน</span>
                <span style={{ color: '#ffffff' }}>
                  {shieldPool.currentPrana} / {shieldPool.maxCapacity} Prana
                </span>
              </div>
              <div
                style={{
                  height: '16px',
                  backgroundColor: '#334155',
                  borderRadius: '999px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, (shieldPool.currentPrana / shieldPool.maxCapacity) * 100)}%`,
                    backgroundColor: '#a855f7',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
              <div
                style={{
                  marginTop: '10px',
                  fontSize: '12px',
                  color: '#94a3b8',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>ดูดซับสำเร็จแล้ว: {shieldPool.absorbedStrainsCount} ครั้ง</span>
                <span>
                  ดูดซับล่าสุด:{' '}
                  {shieldPool.lastAbsorbedAt
                    ? new Date(shieldPool.lastAbsorbedAt).toLocaleDateString()
                    : '-'}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleDepositToShield(30)}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#7e22ce',
                  color: '#ffffff',
                  fontWeight: '700',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                ✨ ฝาก 30 Prana เข้าเกราะ
              </button>

              <button
                type="button"
                onClick={handleAbsorbStrain}
                disabled={allostaticState.allostaticLoadIndex < 0.60}
                style={{
                  padding: '10px 20px',
                  backgroundColor:
                    allostaticState.allostaticLoadIndex >= 0.60 ? '#10b981' : '#475569',
                  color: '#ffffff',
                  fontWeight: '700',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: allostaticState.allostaticLoadIndex >= 0.60 ? 'pointer' : 'not-allowed',
                  fontSize: '14px',
                }}
              >
                🛡️ เปิดเกราะดูดซับความเครียดฉุกเฉิน
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. SOMATIC RESTORATIVE PROTOCOLS */}
      {activeTab === 'restorative_protocols' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {activeProtocol && isTimerRunning ? (
            <div
              style={{
                backgroundColor: '#1e293b',
                borderRadius: '16px',
                padding: '30px',
                textAlign: 'center',
                border: '2px solid #0284c7',
              }}
            >
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>{activeProtocol.icon}</div>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', color: '#38bdf8' }}>
                {activeProtocol.nameTh}
              </h3>
              <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: '#cbd5e1' }}>
                {activeProtocol.techniqueTh}
              </p>

              <div
                style={{
                  fontSize: '48px',
                  fontWeight: '900',
                  color: '#ffffff',
                  fontFamily: 'monospace',
                  marginBottom: '20px',
                }}
              >
                {Math.floor(timerSecondsLeft / 60)}:
                {(timerSecondsLeft % 60).toString().padStart(2, '0')}
              </div>

              <button
                type="button"
                onClick={handleCancelProtocol}
                style={{
                  padding: '8px 20px',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                ยกเลิกการฝึก
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ fontSize: '14px', color: '#94a3b8' }}>
                เลือกโปรโตคอลฟื้นฟูระบบประสาทพาราซิมพาเทติก 3–5 นาทีเพื่อกระตุ้น Vagal Brake และรับ Prana:
              </div>
              {RESTORATIVE_PROTOCOLS.map((protocol) => (
                <div
                  key={protocol.id}
                  style={{
                    backgroundColor: '#1e293b',
                    borderRadius: '14px',
                    padding: '20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div style={{ maxWidth: '600px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '24px' }}>{protocol.icon}</span>
                      <strong style={{ fontSize: '16px', color: '#f8fafc' }}>
                        {protocol.nameTh} ({protocol.durationMinutes} นาที)
                      </strong>
                    </div>
                    <p style={{ margin: '8px 0 4px 0', fontSize: '13px', color: '#cbd5e1' }}>
                      {protocol.techniqueTh}
                    </p>
                    <div style={{ fontSize: '12px', color: '#38bdf8' }}>
                      ✨ {protocol.autonomicImpactTh}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#f59e0b' }}>
                      +{protocol.pranaYield} Prana
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStartProtocol(protocol)}
                      style={{
                        padding: '10px 18px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      เริ่มโปรโตคอล
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. STRESS TELEMETRY INPUT */}
      {activeTab === 'stress_telemetry' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              backgroundColor: '#1e293b',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#38bdf8' }}>
              🎛️ Biometric & Subjective Telemetry Sliders
            </h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#94a3b8' }}>
              ปรับแต่งค่าภาระความเครียดและข้อมูลสรีรวิทยาเพื่อจำลองการคำนวณ Allostatic Load Index (ALI):
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Habit Strain Load */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    marginBottom: '6px',
                  }}
                >
                  <span>ภาระความเข้มข้นของนิสัยสะสม (Habit Strain Demand):</span>
                  <strong>{Math.round(stressVector.habitStrainLoad * 100)}%</strong>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={stressVector.habitStrainLoad}
                  onChange={(e) =>
                    setStressVector((prev) => ({
                      ...prev,
                      habitStrainLoad: parseFloat(e.target.value),
                    }))
                  }
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>

              {/* Sleep Debt Hours */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    marginBottom: '6px',
                  }}
                >
                  <span>หนี้การนอนหลับสะสม (Sleep Debt):</span>
                  <strong>{stressVector.sleepDebtHours} ชั่วโมง</strong>
                </div>
                <input
                  type="range"
                  min="0"
                  max="8"
                  step="0.5"
                  value={stressVector.sleepDebtHours}
                  onChange={(e) =>
                    setStressVector((prev) => ({
                      ...prev,
                      sleepDebtHours: parseFloat(e.target.value),
                    }))
                  }
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>

              {/* Subjective Tension Score */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    marginBottom: '6px',
                  }}
                >
                  <span>คะแนนความตึงเครียดทางอารมณ์/สรีรวิทยา (1-10):</span>
                  <strong>ระดับ {stressVector.subjectiveTensionScore} / 10</strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={stressVector.subjectiveTensionScore}
                  onChange={(e) =>
                    setStressVector((prev) => ({
                      ...prev,
                      subjectiveTensionScore: parseInt(e.target.value, 10),
                    }))
                  }
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>

              {/* Restorative Credit */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    marginBottom: '6px',
                  }}
                >
                  <span>เครดิตการฟื้นฟูระบบประสาทพาราซิมพาเทติก:</span>
                  <strong>{Math.round(stressVector.restorativeBufferCredit * 100)}%</strong>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={stressVector.restorativeBufferCredit}
                  onChange={(e) =>
                    setStressVector((prev) => ({
                      ...prev,
                      restorativeBufferCredit: parseFloat(e.target.value),
                    }))
                  }
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
