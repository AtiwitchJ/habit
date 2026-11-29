import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateSomaticFeedbackScore,
  calculateNeuroplasticAlpha,
  updateOFCBehavioralValueRating,
  classifyDisenchantmentStatus,
  calculatePredictionError,
  calculateBBOEfficacyQuotient,
  simulateCravingWaveTrajectory,
  progressRainCravingSurf,
  createHabitLoopMapping,
  performSomatosensoryAudit,
  matchOptimalBBO,
  getPrebuiltBBOArsenal,
  getPrebuiltHabitLoops,
  OFC_PRANA_REWARDS,
  type DisenchantmentStatus,
  type BBOCategory,
  type RainCravingStage,
  type SomatosensoryAuditInput,
  type BiggerBetterOffer,
  type DisenchantmentAuditRecord,
  type HabitLoopMapping,
  type RainCravingState,
} from '@habit/core/ofcRewardValue';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface OFCRewardValueHubProps {
  userPrana: number;
  habits?: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  HABIT_LOOPS: 'habit_ofc_habit_loops_v1',
  AUDIT_LOGS: 'habit_ofc_audit_logs_v1',
  ACTIVE_SURF: 'habit_ofc_active_rain_surf_v1',
  CUSTOM_BBOS: 'habit_ofc_custom_bbos_v1',
};

export const OFCRewardValueHub: React.FC<OFCRewardValueHubProps> = ({
  userPrana,
  habits = [],
  onAwardPrana,
  onSyncNotification,
}) => {
  // Navigation Sub-tabs
  const [activeTab, setActiveTab] = useState<
    'spectrum_overview' | 'disenchantment_airlock' | 'bbo_matcher' | 'rain_wave_surfer' | 'loop_architect'
  >('spectrum_overview');

  // Habit Loops State
  const [habitLoops, setHabitLoops] = useState<HabitLoopMapping[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HABIT_LOOPS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return getPrebuiltHabitLoops();
  });

  const [selectedLoopId, setSelectedLoopId] = useState<string>(() => {
    return habitLoops[0]?.id || 'loop-social-doomscroll';
  });

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<DisenchantmentAuditRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // BBO Arsenal State
  const [bboArsenal, setBboArsenal] = useState<BiggerBetterOffer[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_BBOS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return getPrebuiltBBOArsenal();
  });

  // Somatosensory Audit Form State
  const [gutComfort, setGutComfort] = useState<number>(-7);
  const [headClarity, setHeadClarity] = useState<number>(-6);
  const [emotionalValence, setEmotionalValence] = useState<number>(-8);
  const [mindfulPresence, setMindfulPresence] = useState<number>(0.85);
  const [visceralNotes, setVisceralNotes] = useState<string>('');

  // Active BBO Execution Modal
  const [executingBbo, setExecutingBbo] = useState<BiggerBetterOffer | null>(null);
  const [bboTimer, setBboTimer] = useState<number>(0);

  // Active RAIN Craving Surf State
  const [activeSurf, setActiveSurf] = useState<RainCravingState | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_SURF);
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [surfPeakUrge, setSurfPeakUrge] = useState<number>(8);
  const [surfCurrentNote, setSurfCurrentNote] = useState<string>('');

  // Toast / Notification
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (onSyncNotification) onSyncNotification(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Sync with LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HABIT_LOOPS, JSON.stringify(habitLoops));
    } catch {}
  }, [habitLoops]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
    } catch {}
  }, [auditLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_BBOS, JSON.stringify(bboArsenal));
    } catch {}
  }, [bboArsenal]);

  useEffect(() => {
    try {
      if (activeSurf) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_SURF, JSON.stringify(activeSurf));
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_SURF);
      }
    } catch {}
  }, [activeSurf]);

  // Current Selected Loop
  const currentLoop = useMemo(() => {
    return habitLoops.find((l) => l.id === selectedLoopId) || habitLoops[0] || null;
  }, [habitLoops, selectedLoopId]);

  // Real-time Preview of Somatosensory Feedback
  const previewSomaticScore = useMemo(() => {
    return calculateSomaticFeedbackScore({
      gutComfortScore: gutComfort,
      headClarityScore: headClarity,
      emotionalValenceScore: emotionalValence,
      mindfulPresence,
      visceralNotesTh: visceralNotes,
    });
  }, [gutComfort, headClarity, emotionalValence, mindfulPresence, visceralNotes]);

  const previewPredictionError = useMemo(() => {
    if (!currentLoop) return null;
    return calculatePredictionError(currentLoop.illusoryExpectedValue, previewSomaticScore);
  }, [currentLoop, previewSomaticScore]);

  // Matched BBOs for Current Loop
  const matchedBbos = useMemo(() => {
    if (!currentLoop) return [];
    return matchOptimalBBO(currentLoop, bboArsenal, mindfulPresence);
  }, [currentLoop, bboArsenal, mindfulPresence]);

  // BBO Execution Timer Tick
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (executingBbo && bboTimer > 0) {
      interval = setInterval(() => {
        setBboTimer((prev) => {
          if (prev <= 1) {
            onAwardPrana(executingBbo.pranaYield);
            showToast(`✨ BBO สำเร็จ! ได้รับ +${executingBbo.pranaYield} Prana จาก ${executingBbo.titleTh}`);
            setExecutingBbo(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [executingBbo, bboTimer, onAwardPrana]);

  // RAIN Surfer Timer Tick
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (activeSurf && !activeSurf.isCompleted) {
      interval = setInterval(() => {
        setActiveSurf((prev) => {
          if (!prev) return null;
          const nextState = progressRainCravingSurf(prev, 1);
          if (nextState.isCompleted && !prev.isCompleted) {
            onAwardPrana(nextState.pranaAwarded);
            showToast(`🌊 โต้คลื่นความอยากสำเร็จ! ได้รับ +${nextState.pranaAwarded} Prana! สมองเสริมสร้างความแข็งแกร่ง`);
          }
          return nextState;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeSurf, onAwardPrana]);

  // Handlers
  const handleStartRainSurf = () => {
    if (!currentLoop) return;
    const newSurf: RainCravingState = {
      id: `surf-${Date.now()}`,
      habitLoopId: currentLoop.id,
      startTime: new Date().toISOString(),
      elapsedSeconds: 0,
      totalDurationSeconds: 300,
      stage: 'recognize',
      currentUrgeIntensity: Math.min(10, Math.max(1, surfPeakUrge)),
      peakUrgeIntensity: Math.min(10, Math.max(1, surfPeakUrge)),
      somatosensoryNotesTh: [],
      isCompleted: false,
      pranaAwarded: 0,
    };
    setActiveSurf(newSurf);
    setActiveTab('rain_wave_surfer');
    showToast('🌊 เริ่มต้นการโต้คลื่นความอยาก (RAIN Craving Surfer) ปลดปล่อยการควบคุม หายใจสบายๆ');
  };

  const handleAddSurfNote = () => {
    if (!activeSurf || !surfCurrentNote.trim()) return;
    setActiveSurf((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        somatosensoryNotesTh: [...prev.somatosensoryNotesTh, surfCurrentNote.trim()],
      };
    });
    setSurfCurrentNote('');
    showToast('📝 บันทึกความรู้สึกทางกายเรียบร้อย');
  };

  const handleSubmitAudit = () => {
    if (!currentLoop) return;

    const auditInput: SomatosensoryAuditInput = {
      gutComfortScore: gutComfort,
      headClarityScore: headClarity,
      emotionalValenceScore: emotionalValence,
      mindfulPresence,
      visceralNotesTh: visceralNotes,
    };

    const { updatedHabit, auditRecord, pranaEarned } = performSomatosensoryAudit(
      currentLoop,
      `audit-${Date.now()}`,
      auditInput
    );

    setHabitLoops((prev) => prev.map((l) => (l.id === updatedHabit.id ? updatedHabit : l)));
    setAuditLogs((prev) => [auditRecord, ...prev]);
    onAwardPrana(pranaEarned);

    showToast(
      `🎯 สังเกตการณ์กายเสร็จสิ้น! ได้รับ +${pranaEarned} Prana | BVR อัปเดต: ${auditRecord.priorBvr} ➔ ${auditRecord.posteriorBvr}`
    );
    setActiveTab('spectrum_overview');
  };

  const handleStartBbo = (bbo: BiggerBetterOffer) => {
    setExecutingBbo(bbo);
    setBboTimer(bbo.durationSeconds);
    showToast(`🧘 เริ่มต้นข้อเสนอที่ดีกว่า (BBO): ${bbo.titleTh} (${bbo.durationSeconds} วินาที)`);
  };

  // Helper for Status Badge & Color
  const getStatusMeta = (status: DisenchantmentStatus) => {
    switch (status) {
      case 'entrenched_craving':
        return { labelTh: 'ความอยากฝังแน่น (Entrenched)', color: '#ef4444', bg: '#fee2e2' };
      case 'incipient_doubt':
        return { labelTh: 'เริ่มตั้งคำถาม (Incipient Doubt)', color: '#f59e0b', bg: '#fef3c7' };
      case 'neutral_equilibrium':
        return { labelTh: 'สมดุลเป็นกลาง (Neutral Equilibrium)', color: '#3b82f6', bg: '#dbeafe' };
      case 'somatic_disenchantment':
        return { labelTh: 'กายเริ่มคลายมนต์สะกด (Disenchanted)', color: '#10b981', bg: '#d1fae5' };
      case 'neuroplastic_extinction':
        return { labelTh: 'ดับสลายทางประสาท (Extinction Complete)', color: '#059669', bg: '#a7f3d0' };
    }
  };

  return (
    <div
      style={{
        padding: '24px',
        maxWidth: '1100px',
        margin: '0 auto',
        fontFamily: "'Nunito', 'Fredoka', -apple-system, sans-serif",
        color: '#1f2937',
      }}
    >
      {/* Toast Notification */}
      {toastMsg && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            backgroundColor: '#111827',
            color: '#f9fafb',
            padding: '12px 20px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            zIndex: 9999,
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>✨</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
          paddingBottom: '16px',
          borderBottom: '1px solid #e5e7eb',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '32px' }}>🧠</span>
            <h1 style={{ fontSize: '24px', fontWeight: '800', margin: 0, color: '#111827' }}>
              OFC Reward Value & Mindful Disenchantment Engine
            </h1>
          </div>
          <p style={{ margin: '4px 0 0 0', color: '#6b7280', fontSize: '14px' }}>
            ถอดรหัส Orbitofrontal Cortex (OFC) ตามหลักการ Dr. Judson Brewer: ล้มเลิกนิสัยไม่พึงประสงค์ด้วยการอัปเดตค่านิยมสมองผ่านกายเนื้อ โดยปราศจากแรงต้านของพลังใจ (Willpower-Free Rewiring)
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            backgroundColor: '#f3f4f6',
            padding: '8px 16px',
            borderRadius: '16px',
          }}
        >
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: '600' }}>PRANA BALANCE</div>
            <div style={{ fontSize: '18px', fontWeight: '800', color: '#8b5cf6' }}>⚡ {userPrana} Prana</div>
          </div>
          {currentLoop && (
            <button
              onClick={handleStartRainSurf}
              style={{
                backgroundColor: '#3b82f6',
                color: '#fff',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>🌊</span> โต้คลื่นความอยาก (RAIN)
            </button>
          )}
        </div>
      </div>

      {/* Habit Loop Selector Bar */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          overflowX: 'auto',
          paddingBottom: '12px',
          marginBottom: '20px',
        }}
      >
        {habitLoops.map((loop) => {
          const isSelected = loop.id === selectedLoopId;
          const meta = getStatusMeta(loop.status);
          return (
            <button
              key={loop.id}
              onClick={() => setSelectedLoopId(loop.id)}
              style={{
                flex: '0 0 auto',
                padding: '10px 16px',
                borderRadius: '14px',
                border: isSelected ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: isSelected ? '0 4px 12px rgba(59,130,246,0.15)' : 'none',
              }}
            >
              <div style={{ fontWeight: '700', fontSize: '14px', color: isSelected ? '#1d4ed8' : '#111827' }}>
                {loop.habitNameTh}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '800',
                    color: meta.color,
                    backgroundColor: meta.bg,
                    padding: '2px 6px',
                    borderRadius: '6px',
                  }}
                >
                  BVR {loop.currentBvr > 0 ? `+${loop.currentBvr}` : loop.currentBvr}
                </span>
                <span style={{ fontSize: '11px', color: '#6b7280' }}>
                  {loop.disenchantmentAuditsCount} audits
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tab Navigation Buttons */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '24px',
          borderBottom: '1px solid #e5e7eb',
          paddingBottom: '8px',
        }}
      >
        {[
          { key: 'spectrum_overview', label: '📊 OFC Valuation Spectrum', icon: '🌡️' },
          { key: 'disenchantment_airlock', label: '🫁 60s Somatic Audit', icon: '🔍' },
          { key: 'bbo_matcher', label: '✨ The Bigger Better Offer (BBO)', icon: '🎁' },
          { key: 'rain_wave_surfer', label: '🌊 RAIN Craving Wave Surfer', icon: '🏄' },
          { key: 'loop_architect', label: '🗺️ Habit Loop Map', icon: '🧭' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              style={{
                padding: '8px 16px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: isActive ? '#3b82f6' : 'transparent',
                color: isActive ? '#ffffff' : '#4b5563',
                fontWeight: isActive ? '700' : '600',
                cursor: 'pointer',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
              }}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OFC VALUATION SPECTRUM OVERVIEW */}
      {activeTab === 'spectrum_overview' && currentLoop && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
          {/* Left Column: Big Thermometer & Spectrum */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '24px',
              border: '1px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: '800',
                    textTransform: 'uppercase',
                    color: '#6b7280',
                    letterSpacing: '0.05em',
                  }}
                >
                  OFC Behavioral Value Rating (BVR)
                </span>
                <h2 style={{ margin: '4px 0', fontSize: '22px', fontWeight: '800', color: '#111827' }}>
                  {currentLoop.habitNameTh}
                </h2>
                <div style={{ fontSize: '13px', color: '#6b7280' }}>{currentLoop.habitNameEn}</div>
              </div>

              {/* Status Badge */}
              {(() => {
                const meta = getStatusMeta(currentLoop.status);
                return (
                  <span
                    style={{
                      padding: '6px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: '800',
                      color: meta.color,
                      backgroundColor: meta.bg,
                    }}
                  >
                    {meta.labelTh}
                  </span>
                );
              })()}
            </div>

            {/* Visual Thermometer Gauge */}
            <div style={{ margin: '28px 0' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#6b7280',
                  marginBottom: '8px',
                }}
              >
                <span>-10.0 (Disenchanted / Extinct)</span>
                <span>0.0 (Neutral)</span>
                <span>+10.0 (Delusional Craving)</span>
              </div>

              {/* Spectrum Track */}
              <div
                style={{
                  position: 'relative',
                  height: '24px',
                  borderRadius: '12px',
                  background:
                    'linear-gradient(90deg, #10b981 0%, #3b82f6 35%, #f59e0b 65%, #ef4444 100%)',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.15)',
                }}
              >
                {/* Marker Indicator */}
                {(() => {
                  const percent = Math.min(100, Math.max(0, ((currentLoop.currentBvr + 10) / 20) * 100));
                  return (
                    <div
                      style={{
                        position: 'absolute',
                        left: `${percent}%`,
                        top: '-6px',
                        transform: 'translateX(-50%)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                      }}
                    >
                      <div
                        style={{
                          width: '18px',
                          height: '36px',
                          backgroundColor: '#111827',
                          borderRadius: '6px',
                          border: '3px solid #ffffff',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                        }}
                      />
                    </div>
                  );
                })()}
              </div>

              <div style={{ textAlign: 'center', marginTop: '14px' }}>
                <span style={{ fontSize: '32px', fontWeight: '900', color: '#111827' }}>
                  {currentLoop.currentBvr > 0 ? `+${currentLoop.currentBvr}` : currentLoop.currentBvr}
                </span>
                <span style={{ fontSize: '14px', color: '#6b7280', marginLeft: '6px' }}>/ 10.0 BVR</span>
              </div>
            </div>

            {/* Neuroscience Diagnostic Card */}
            <div
              style={{
                backgroundColor: '#f9fafb',
                borderRadius: '14px',
                padding: '16px',
                border: '1px solid #e5e7eb',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '8px' }}>
                🔬 ปฏิบัติการในสมองส่วนหน้า (OFC Rewiring Status):
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#4b5563', lineHeight: '1.6' }}>
                {currentLoop.currentBvr >= 6.0
                  ? 'สมองยังคงบันทึกว่าพฤติกรรมนี้ให้ "รางวัลสุขทางกายที่สูงเกินจริง" (Dopamine Delusion) จึงส่งสัญญาณความอยากรุนแรง แนะนำให้ทำ 60s Somatosensory Audit ทันทีเพื่อส่งข้อมูลกายจริงไปลดค่า BVR'
                  : currentLoop.currentBvr >= 2.0
                  ? 'สมองเริ่มเกิดความลังเลสงสัย (Cognitive Dissonance) ความอยากเริ่มอ่อนกำลังลง เป็นจังหวะทองในการใช้ The Bigger Better Offer (BBO) ทดแทน'
                  : currentLoop.currentBvr >= -2.0
                  ? 'สมองเข้าสู่สภาวะเป็นกลาง (Neutral Equilibrium) ความอยากเดิมไม่มีแรงดึงดูดมากพอที่จะบังคับให้ทำอีกต่อไป'
                  : 'กายเนื้อบันทึกความรู้สึกไม่สบาย (Disenchantment) สำเร็จแล้ว! สมองจะปฏิเสธพฤติกรรมนี้เองโดยไม่ต้องใช้พลังใจฝืน'}
              </p>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
              <button
                onClick={() => setActiveTab('disenchantment_airlock')}
                style={{
                  flex: 1,
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                🔍 ทำ 60s Somatosensory Audit (+20 Prana)
              </button>
              <button
                onClick={() => setActiveTab('bbo_matcher')}
                style={{
                  flex: 1,
                  backgroundColor: '#8b5cf6',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                🎁 เปิด The Bigger Better Offer
              </button>
            </div>
          </div>

          {/* Right Column: Tripartite Habit Loop Info & Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* The Habit Loop Anatomy Card */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '18px',
                padding: '20px',
                border: '1px solid #e5e7eb',
              }}
            >
              <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '800', color: '#111827' }}>
                🧭 แผนผังวงจรความอยาก (Habit Loop)
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ backgroundColor: '#fef2f2', padding: '10px 14px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#991b1b' }}>1. TRIGGER / CUE</div>
                  <div style={{ fontSize: '13px', color: '#7f1d1d', fontWeight: '600', marginTop: '2px' }}>
                    {currentLoop.triggerCueTh}
                  </div>
                </div>

                <div style={{ backgroundColor: '#fff7ed', padding: '10px 14px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#9a3412' }}>2. AUTOMATIC BEHAVIOR</div>
                  <div style={{ fontSize: '13px', color: '#7c2d12', fontWeight: '600', marginTop: '2px' }}>
                    {currentLoop.compulsiveBehaviorTh}
                  </div>
                </div>

                <div style={{ backgroundColor: '#eff6ff', padding: '10px 14px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#1e40af' }}>
                    3. ILLUSORY DOPAMINE REWARD
                  </div>
                  <div style={{ fontSize: '13px', color: '#1e3a8a', fontWeight: '600', marginTop: '2px' }}>
                    "{currentLoop.illusoryRewardTh}" (สมองคาดหวัง +{currentLoop.illusoryExpectedValue})
                  </div>
                </div>

                <div style={{ backgroundColor: '#ecfdf5', padding: '10px 14px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#065f46' }}>
                    4. ACTUAL SOMATOSENSORY REALITY
                  </div>
                  <div style={{ fontSize: '13px', color: '#064e3b', fontWeight: '600', marginTop: '2px' }}>
                    "{currentLoop.actualSomaticOutcomeTh}"
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
              }}
            >
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  padding: '16px',
                  border: '1px solid #e5e7eb',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: '700' }}>AUDITS PERFORMED</div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#3b82f6', marginTop: '4px' }}>
                  {currentLoop.disenchantmentAuditsCount}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  padding: '16px',
                  border: '1px solid #e5e7eb',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: '700' }}>URGES SURFED</div>
                <div style={{ fontSize: '24px', fontWeight: '800', color: '#10b981', marginTop: '4px' }}>
                  {currentLoop.consecutiveUrgesSurfed}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 60-SECOND SOMATOSENSORY DISENCHANTMENT AIRLOCK */}
      {activeTab === 'disenchantment_airlock' && currentLoop && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '28px',
            border: '1px solid #e5e7eb',
            maxWidth: '800px',
            margin: '0 auto',
          }}
        >
          <div style={{ marginBottom: '20px' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: '800',
                textTransform: 'uppercase',
                color: '#10b981',
                letterSpacing: '0.05em',
              }}
            >
              Neuro-Disenchantment Protocol (Brown University)
            </span>
            <h2 style={{ margin: '4px 0', fontSize: '22px', fontWeight: '800', color: '#111827' }}>
              60-Second Somatosensory Audit Airlock
            </h2>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>
              หลังจากเกิดความอยากหรือหลังเผลอทำพฤติกรรม จงหยุดและสแกนร่างกายจริง: สมองไม่ได้เรียนรู้จากคำสั่งสอน แต่เรียนรู้จาก "รสสัมผัสทางกายเนื้อ (Visceral Sensation)"
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {/* Slider 1: Gut / Visceral Comfort */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '14px', fontWeight: '700', color: '#374151' }}>
                  1. ช่องท้องและระบบย่อยอาหาร (Gut & Visceral Comfort):
                </label>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: '800',
                    color: gutComfort < 0 ? '#ef4444' : '#10b981',
                  }}
                >
                  {gutComfort > 0 ? `+${gutComfort}` : gutComfort}
                </span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={gutComfort}
                onChange={(e) => setGutComfort(Number(e.target.value))}
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#9ca3af' }}>
                <span>-10: คลื่นไส้ แน่นท้อง จุกเสียด อึดอัด</span>
                <span>+10: โล่ง เบาสบาย กระเพาะผ่อนคลาย</span>
              </div>
            </div>

            {/* Slider 2: Head & Mental Clarity */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '14px', fontWeight: '700', color: '#374151' }}>
                  2. ศีรษะและความกระจ่างของจิตใจ (Head & Mental Clarity):
                </label>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: '800',
                    color: headClarity < 0 ? '#ef4444' : '#10b981',
                  }}
                >
                  {headClarity > 0 ? `+${headClarity}` : headClarity}
                </span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={headClarity}
                onChange={(e) => setHeadClarity(Number(e.target.value))}
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#9ca3af' }}>
                <span>-10: มึนตึบ ปวดกระบอกตา สมองล้า เครียด</span>
                <span>+10: โปร่งโล่ง ตื่นรู้ มีสมาธิผ่องใส</span>
              </div>
            </div>

            {/* Slider 3: Emotional Valence */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '14px', fontWeight: '700', color: '#374151' }}>
                  3. ความรู้สึกทางอารมณ์ที่หลงเหลือ (Emotional Valence & Regret):
                </label>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: '800',
                    color: emotionalValence < 0 ? '#ef4444' : '#10b981',
                  }}
                >
                  {emotionalValence > 0 ? `+${emotionalValence}` : emotionalValence}
                </span>
              </div>
              <input
                type="range"
                min="-10"
                max="10"
                step="1"
                value={emotionalValence}
                onChange={(e) => setEmotionalValence(Number(e.target.value))}
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#9ca3af' }}>
                <span>-10: รู้สึกผิด เสียเวลา ไร้พลัง เสียใจ</span>
                <span>+10: ภาคภูมิใจ สงบสุข อิ่มเอมใจ</span>
              </div>
            </div>

            {/* Slider 4: Mindful Presence Factor */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '14px', fontWeight: '700', color: '#374151' }}>
                  4. ระดับความตื่นรู้และความเปิดกว้าง (Mindful Presence Quotient):
                </label>
                <span style={{ fontSize: '13px', fontWeight: '800', color: '#8b5cf6' }}>
                  {Math.round(mindfulPresence * 100)}% (Alpha = {calculateNeuroplasticAlpha(mindfulPresence)})
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={mindfulPresence}
                onChange={(e) => setMindfulPresence(Number(e.target.value))}
                style={{ width: '100%' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#9ca3af' }}>
                <span>0%: จมอยู่ในความคิดเหม่อลอย</span>
                <span>100%: รับรู้สัมผัสทางกายอย่างสมบูรณ์แบบ (เร่งกระบวนการปลดล็อกสมอง)</span>
              </div>
            </div>

            {/* Somatic Notes Textarea */}
            <div>
              <label style={{ fontSize: '14px', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '6px' }}>
                คำบรรยายสัมผัสทางกายเฉพาะตัว (Visceral Somatic Log):
              </label>
              <textarea
                rows={2}
                value={visceralNotes}
                onChange={(e) => setVisceralNotes(e.target.value)}
                placeholder="เช่น แสบตา คอแห้งผาก แน่นหน้าอก รู้สึกผิดที่งานไม่เดิน..."
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #d1d5db',
                  fontSize: '13px',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Real-time Calculation Summary Box */}
            <div
              style={{
                backgroundColor: '#f3f4f6',
                borderRadius: '14px',
                padding: '16px',
                border: '1px solid #e5e7eb',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: '700' }}>
                    SOMATOSENSORY FEEDBACK SCORE (R_somatic)
                  </div>
                  <div
                    style={{
                      fontSize: '22px',
                      fontWeight: '900',
                      color: previewSomaticScore < 0 ? '#ef4444' : '#10b981',
                    }}
                  >
                    {previewSomaticScore > 0 ? `+${previewSomaticScore}` : previewSomaticScore}
                  </div>
                </div>

                {previewPredictionError && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: '700' }}>
                      REWARD PREDICTION ERROR (Δ_PE)
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: '800', color: '#dc2626' }}>
                      {previewPredictionError.predictionErrorDelta}
                    </div>
                  </div>
                )}
              </div>

              {previewPredictionError && (
                <div style={{ marginTop: '8px', fontSize: '12px', color: '#4b5563', fontStyle: 'italic' }}>
                  {previewPredictionError.interpretationTh}
                </div>
              )}
            </div>

            {/* Submit Audit Button */}
            <button
              onClick={handleSubmitAudit}
              style={{
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                padding: '14px',
                borderRadius: '14px',
                fontSize: '16px',
                fontWeight: '800',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(16,185,129,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <span>🧠</span> บันทึกการตระหนักรู้และอัปเดต OFC Reward Value (+{OFC_PRANA_REWARDS.DISENCHANTMENT_AUDIT} Prana)
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: THE BIGGER BETTER OFFER (BBO) MATCHER */}
      {activeTab === 'bbo_matcher' && currentLoop && (
        <div>
          <div style={{ marginBottom: '20px' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: '800',
                textTransform: 'uppercase',
                color: '#8b5cf6',
                letterSpacing: '0.05em',
              }}
            >
              The Bigger Better Offer (BBO) Dynamic Matcher
            </span>
            <h2 style={{ margin: '4px 0', fontSize: '22px', fontWeight: '800', color: '#111827' }}>
              ข้อเสนอทางเลือกที่เหนือกว่า (Intrinsic Somatic Substitutes)
            </h2>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>
              สมองจะไม่ยอมปล่อยมือจากพฤติกรรมเดิมหากไม่มีสิ่งที่ดีกว่ามารองรับ BBO มอบสัมผัสทางกายที่ผ่อนคลายลึกซึ้งทันที 30-90 วินาที ตัดวงจรความอยากโดยสิ้นเชิง
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
            {matchedBbos.map(({ bbo, efficacyQuotient, recommendationTh }) => {
              const isHigh = efficacyQuotient >= 0.7;
              return (
                <div
                  key={bbo.id}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '18px',
                    padding: '20px',
                    border: isHigh ? '2px solid #8b5cf6' : '1px solid #e5e7eb',
                    boxShadow: isHigh ? '0 6px 18px rgba(139,92,246,0.12)' : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '800',
                          color: '#8b5cf6',
                          backgroundColor: '#f5f3ff',
                          padding: '3px 8px',
                          borderRadius: '8px',
                        }}
                      >
                        ⏱️ {bbo.durationSeconds} วินาที | {bbo.category}
                      </span>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: '800',
                          color: isHigh ? '#059669' : '#d97706',
                        }}
                      >
                        Efficacy: {Math.round(efficacyQuotient * 100)}%
                      </span>
                    </div>

                    <h3 style={{ margin: '12px 0 6px 0', fontSize: '17px', fontWeight: '800', color: '#111827' }}>
                      {bbo.titleTh}
                    </h3>
                    <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#4b5563', lineHeight: '1.5' }}>
                      {bbo.somaticInstructionTh}
                    </p>
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: '#6b7280',
                        marginBottom: '12px',
                        fontStyle: 'italic',
                      }}
                    >
                      💡 {recommendationTh}
                    </div>

                    <button
                      onClick={() => handleStartBbo(bbo)}
                      style={{
                        width: '100%',
                        backgroundColor: '#8b5cf6',
                        color: '#ffffff',
                        border: 'none',
                        padding: '10px',
                        borderRadius: '12px',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <span>🧘</span> เริ่มต้นทำทันที (+{bbo.pranaYield} Prana)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: RAIN CRAVING WAVE SURFER */}
      {activeTab === 'rain_wave_surfer' && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '28px',
            border: '1px solid #e5e7eb',
            maxWidth: '850px',
            margin: '0 auto',
          }}
        >
          <div style={{ marginBottom: '20px' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: '800',
                textTransform: 'uppercase',
                color: '#3b82f6',
                letterSpacing: '0.05em',
              }}
            >
              Craving Wave Dynamics (3-5 Minute Neuro-Curve)
            </span>
            <h2 style={{ margin: '4px 0', fontSize: '22px', fontWeight: '800', color: '#111827' }}>
              RAIN Craving Wave Surfer (โต้คลื่นความอยาก)
            </h2>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>
              ความอยากไม่ใช่คำสั่ง แต่เป็นเพียง "คลื่นสรีรวิทยาในสมอง" ที่ไต่ระดับสู่จุดสูงสุดและจะสลายตัวไปเองใน 3-5 นาทีเสมอหากไม่ถูกเติมเชื้อไฟด้วยการต่อสู้หรือยอมจำนน
            </p>
          </div>

          {activeSurf ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Surfer Status & Timer Card */}
              <div
                style={{
                  backgroundColor: '#eff6ff',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1px solid #bfdbfe',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#1d4ed8' }}>
                  STAGE:{' '}
                  {activeSurf.stage === 'recognize'
                    ? '1. R - Recognize (รับรู้)'
                    : activeSurf.stage === 'allow'
                    ? '2. A - Allow (เปิดรับ)'
                    : activeSurf.stage === 'investigate'
                    ? '3. I - Investigate (สำรวจกาย)'
                    : activeSurf.stage === 'note'
                    ? '4. N - Note (แปะป้ายแผ่วเบา)'
                    : '🎉 Completed (คลื่นสลายสมบูรณ์)'}
                </div>

                <div style={{ fontSize: '48px', fontWeight: '900', color: '#1e3a8a', margin: '8px 0' }}>
                  {Math.floor(activeSurf.elapsedSeconds / 60)}:
                  {String(activeSurf.elapsedSeconds % 60).padStart(2, '0')}
                  <span style={{ fontSize: '18px', color: '#6b7280', fontWeight: '600' }}> / 5:00</span>
                </div>

                <div style={{ fontSize: '14px', color: '#1e40af', fontWeight: '600' }}>
                  {simulateCravingWaveTrajectory(activeSurf.elapsedSeconds, activeSurf.peakUrgeIntensity).stageGuidanceTh}
                </div>
              </div>

              {/* Urge Wave Progress Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', color: '#4b5563', marginBottom: '6px' }}>
                  <span>ระดับความอยากทางกายขณะนี้ (Instantaneous Urge): {activeSurf.currentUrgeIntensity} / 10</span>
                  <span>จุดสูงสุด (Peak): {activeSurf.peakUrgeIntensity} / 10</span>
                </div>
                <div style={{ height: '14px', backgroundColor: '#e5e7eb', borderRadius: '8px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${(activeSurf.currentUrgeIntensity / 10) * 100}%`,
                      backgroundColor:
                        activeSurf.currentUrgeIntensity >= 7
                          ? '#ef4444'
                          : activeSurf.currentUrgeIntensity >= 4
                          ? '#f59e0b'
                          : '#10b981',
                      transition: 'width 0.5s ease',
                    }}
                  />
                </div>
              </div>

              {/* Note Logging during wave */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={surfCurrentNote}
                  onChange={(e) => setSurfCurrentNote(e.target.value)}
                  placeholder="พิมพ์บันทึกสิ่งที่รู้สึกขณะนี้ เช่น แน่นอก ร้อนผ่าว ใจสั่น..."
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px',
                    fontFamily: 'inherit',
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddSurfNote();
                  }}
                />
                <button
                  onClick={handleAddSurfNote}
                  style={{
                    backgroundColor: '#3b82f6',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 16px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontWeight: '700',
                    fontSize: '13px',
                  }}
                >
                  บันทึก
                </button>
              </div>

              {/* Notes List */}
              {activeSurf.somatosensoryNotesTh.length > 0 && (
                <div style={{ backgroundColor: '#f9fafb', padding: '14px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#6b7280', marginBottom: '6px' }}>
                    บันทึกความรู้สึกในคลื่นนี้:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {activeSurf.somatosensoryNotesTh.map((n, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: '12px',
                          backgroundColor: '#ffffff',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          border: '1px solid #e5e7eb',
                          color: '#374151',
                        }}
                      >
                        🏷️ {n}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Finish / Abort */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button
                  onClick={() => {
                    setActiveSurf(null);
                    showToast('ยุติการโต้คลื่นความอยาก');
                  }}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#6b7280',
                    border: '1px solid #d1d5db',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '600',
                  }}
                >
                  ปิดหน้านี้
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>🏄‍♂️</div>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '800', color: '#111827' }}>
                พร้อมที่จะโต้คลื่นความอยากหรือยัง?
              </h3>
              <p style={{ margin: '0 0 20px 0', color: '#6b7280', fontSize: '14px', maxWidth: '450px', marginLeft: 'auto', marginRight: 'auto' }}>
                เมื่อรู้สึกถึงแรงดึงดูดของนิสัยเดิม ให้กดเริ่มโต้คลื่น ระบบจะนำทางคุณผ่านขั้นตอน R-A-I-N เป็นเวลา 5 นาที พร้อมรับ Prana สูงสุด +45
              </p>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <label style={{ fontSize: '13px', fontWeight: '700', color: '#374151' }}>
                  ประเมินระดับความอยากตั้งต้น (Peak Urge):
                </label>
                <select
                  value={surfPeakUrge}
                  onChange={(e) => setSurfPeakUrge(Number(e.target.value))}
                  style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                >
                  {[3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
                    <option key={v} value={v}>
                      {v}/10 {v >= 7 ? '(รุนแรงมาก)' : '(ปานกลาง)'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <button
                  onClick={handleStartRainSurf}
                  style={{
                    backgroundColor: '#3b82f6',
                    color: '#ffffff',
                    border: 'none',
                    padding: '12px 28px',
                    borderRadius: '14px',
                    fontSize: '15px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(59,130,246,0.3)',
                  }}
                >
                  🌊 เริ่มต้น RAIN Craving Surf 5 นาที
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: HABIT LOOP MAP ARCHITECT */}
      {activeTab === 'loop_architect' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', fontWeight: '800', color: '#111827' }}>
                คลังวงจรนิสัยที่กำลังปลดล็อก (Habit Loops Archive)
              </h2>
              <p style={{ margin: 0, color: '#6b7280', fontSize: '13px' }}>
                รายการนิสัยที่ถูกถอดรหัส Trigger ➔ Behavior ➔ Illusory Reward ➔ Somatic Reality
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
            {habitLoops.map((loop) => {
              const meta = getStatusMeta(loop.status);
              return (
                <div
                  key={loop.id}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '18px',
                    padding: '20px',
                    border: '1px solid #e5e7eb',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '800',
                          color: meta.color,
                          backgroundColor: meta.bg,
                          padding: '3px 8px',
                          borderRadius: '8px',
                        }}
                      >
                        BVR {loop.currentBvr > 0 ? `+${loop.currentBvr}` : loop.currentBvr}
                      </span>
                      <span style={{ fontSize: '12px', color: '#6b7280' }}>
                        {loop.disenchantmentAuditsCount} audits
                      </span>
                    </div>

                    <h3 style={{ margin: '10px 0 4px 0', fontSize: '16px', fontWeight: '800', color: '#111827' }}>
                      {loop.habitNameTh}
                    </h3>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '10px' }}>
                      {loop.habitNameEn}
                    </div>

                    <div style={{ fontSize: '12px', color: '#374151', lineHeight: '1.5' }}>
                      <strong>Trigger:</strong> {loop.triggerCueTh}
                    </div>
                    <div style={{ fontSize: '12px', color: '#dc2626', lineHeight: '1.5', marginTop: '2px' }}>
                      <strong>Behavior:</strong> {loop.compulsiveBehaviorTh}
                    </div>
                  </div>

                  <div style={{ marginTop: '16px' }}>
                    <button
                      onClick={() => {
                        setSelectedLoopId(loop.id);
                        setActiveTab('spectrum_overview');
                      }}
                      style={{
                        width: '100%',
                        backgroundColor: '#f3f4f6',
                        color: '#374151',
                        border: '1px solid #d1d5db',
                        padding: '8px',
                        borderRadius: '10px',
                        fontWeight: '700',
                        fontSize: '12px',
                        cursor: 'pointer',
                      }}
                    >
                      เลือกดูสเปกตรัมและประเมิน
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active BBO Execution Modal */}
      {executingBbo && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '32px',
              maxWidth: '520px',
              width: '100%',
              textAlign: 'center',
              boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>🧘‍♀️</div>
            <span
              style={{
                fontSize: '12px',
                fontWeight: '800',
                color: '#8b5cf6',
                backgroundColor: '#f5f3ff',
                padding: '4px 10px',
                borderRadius: '8px',
              }}
            >
              THE BIGGER BETTER OFFER IN PROGRESS
            </span>

            <h2 style={{ margin: '14px 0 8px 0', fontSize: '22px', fontWeight: '800', color: '#111827' }}>
              {executingBbo.titleTh}
            </h2>

            <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: '#4b5563', lineHeight: '1.6' }}>
              {executingBbo.somaticInstructionTh}
            </p>

            <div style={{ fontSize: '56px', fontWeight: '900', color: '#8b5cf6', margin: '16px 0' }}>
              {bboTimer}s
            </div>

            <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '20px' }}>
              ดื่มด่ำกับสัมผัสทางกาย ผ่อนคลายกล้ามเนื้อหน้าและหัวไหล่
            </div>

            <button
              onClick={() => setExecutingBbo(null)}
              style={{
                backgroundColor: '#f3f4f6',
                color: '#4b5563',
                border: '1px solid #d1d5db',
                padding: '10px 20px',
                borderRadius: '12px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '13px',
              }}
            >
              ยกเลิก
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
