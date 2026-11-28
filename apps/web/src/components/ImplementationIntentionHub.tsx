// apps/web/src/components/ImplementationIntentionHub.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateCueSalience,
  evaluateCueTextSalience,
  calculateHabitActionProbability,
  rehearseIntention,
  simulateTriggerEncounter,
  createIfThenIntention,
  calculateCohortSalienceMetrics,
  getCueCategoryMetadata,
  getPrebuiltImplementationIntentions,
  type IfThenIntention,
  type CueCategory,
  type RehearsalSessionResult,
  type TriggerSimulationResult,
} from '@habit/core/implementationIntentions';

interface Props {
  userPrana?: number;
  habits?: Array<{ id: string; name: string; icon?: string }>;
  onAwardPrana?: (amount: number) => void;
  onTriggerExecution?: (habitId: string, actionName: string) => void;
}

const STORAGE_KEY = 'habit_implementation_intentions_v1';

export const ImplementationIntentionHub: React.FC<Props> = ({
  userPrana = 150,
  habits = [
    { id: 'h_deep_work', name: 'โฟกัสงานลึก 90 นาที', icon: '💻' },
    { id: 'h_morning_water', name: 'ดื่มน้ำสะอาดหลังตื่นนอน', icon: '💧' },
    { id: 'h_posture_reset', name: 'ยืดเหยียดและจัดสรีระ', icon: '🧘' },
    { id: 'h_digital_sunset', name: 'ปล่อยวางหน้าจอตอนค่ำ', icon: '🌙' },
  ],
  onAwardPrana,
  onTriggerExecution,
}) => {
  // Intentions state with local storage persistence
  const [intentions, setIntentions] = useState<IfThenIntention[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return getPrebuiltImplementationIntentions();
  });

  const [activeTab, setActiveTab] = useState<'roster' | 'builder' | 'simulation'>('roster');
  const [selectedIntentionId, setSelectedIntentionId] = useState<string | null>(null);

  // Builder state
  const [builderHabitId, setBuilderHabitId] = useState<string>(habits[0]?.id || 'custom_habit');
  const [builderHabitName, setBuilderHabitName] = useState<string>(habits[0]?.name || 'นิสัยเป้าหมาย');
  const [builderCategory, setBuilderCategory] = useState<CueCategory>('preceding_habit');
  const [builderIfCue, setBuilderIfCue] = useState<string>('ทันทีที่วางแก้วกาแฟลงบนโต๊ะทำงานในห้องออฟฟิศ');
  const [builderThenAction, setBuilderThenAction] = useState<string>('เปิดเอกสารงานสำคัญและเริ่มจับเวลาโฟกัสทันที');
  const [builderUnlessObstacle, setBuilderUnlessObstacle] = useState<string>('รู้สึกอยากเปิดโซเชียลมีเดียหรือเช็กข่าว');
  const [builderInsteadFailsafe, setBuilderInsteadFailsafe] = useState<string>('เขียนสิ่งที่อยากรู้ลงบนกระดาษโน้ตแล้วเริ่มทำงานต่อ 15 นาที');

  // 30s Mental Imagery Rehearsal Studio Modal state
  const [rehearsalIntention, setRehearsalIntention] = useState<IfThenIntention | null>(null);
  const [rehearsalStep, setRehearsalStep] = useState<1 | 2 | 3>(1);
  const [rehearsalTimer, setRehearsalTimer] = useState<number>(30);
  const [isRehearsing, setIsRehearsing] = useState<boolean>(false);
  const [rehearsalComplete, setRehearsalComplete] = useState<boolean>(false);
  const [rehearsalResult, setRehearsalResult] = useState<RehearsalSessionResult | null>(null);

  // Situational Trigger Simulation bench state
  const [simIntention, setSimIntention] = useState<IfThenIntention | null>(null);
  const [simWithObstacle, setSimWithObstacle] = useState<boolean>(false);
  const [lastSimResult, setLastSimResult] = useState<TriggerSimulationResult | null>(null);

  // Persist intentions
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(intentions));
    } catch (_) {}
  }, [intentions]);

  // Rehearsal timer tick
  useEffect(() => {
    let interval: any = null;
    if (isRehearsing && rehearsalTimer > 0) {
      interval = setInterval(() => {
        setRehearsalTimer((prev) => {
          const next = prev - 1;
          if (next === 20) setRehearsalStep(2);
          if (next === 10) setRehearsalStep(3);
          if (next <= 0) {
            setIsRehearsing(false);
            setRehearsalComplete(true);
            if (rehearsalIntention) {
              const { updatedIntention, result } = rehearseIntention(rehearsalIntention, 30);
              setIntentions((prevInts) =>
                prevInts.map((i) => (i.id === updatedIntention.id ? updatedIntention : i))
              );
              setRehearsalResult(result);
              if (onAwardPrana) onAwardPrana(result.xpAwarded);
            }
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRehearsing, rehearsalTimer, rehearsalIntention, onAwardPrana]);

  // Cohort Metrics
  const cohortMetrics = useMemo(() => calculateCohortSalienceMetrics(intentions), [intentions]);

  // Real-time builder cue evaluation
  const cueEvaluation = useMemo(() => evaluateCueTextSalience(builderIfCue), [builderIfCue]);
  const predictedProbability = useMemo(
    () => calculateHabitActionProbability(cueEvaluation.score, 0.9, 0.25),
    [cueEvaluation.score]
  );

  // Handle Create Intention
  const handleSaveIntention = () => {
    if (!builderIfCue.trim() || !builderThenAction.trim()) return;

    const newIntention = createIfThenIntention({
      habitId: builderHabitId,
      habitName: builderHabitName,
      cueCategory: builderCategory,
      ifCueCondition: builderIfCue.trim(),
      thenAction: builderThenAction.trim(),
      unlessObstacle: builderUnlessObstacle.trim(),
      insteadFailsafe: builderInsteadFailsafe.trim(),
      cueSalienceScore: cueEvaluation.score,
      primingStrength: 0.95,
      conversionRate: 100,
    });

    setIntentions((prev) => [newIntention, ...prev]);
    setActiveTab('roster');
  };

  // Start 30s Rehearsal Modal
  const openRehearsalStudio = (intention: IfThenIntention) => {
    setRehearsalIntention(intention);
    setRehearsalStep(1);
    setRehearsalTimer(30);
    setIsRehearsing(true);
    setRehearsalComplete(false);
    setRehearsalResult(null);
  };

  // Run Simulation Bench
  const handleRunSimulation = (intention: IfThenIntention, obstacle: boolean) => {
    const { updatedIntention, result } = simulateTriggerEncounter(intention, obstacle);
    setIntentions((prev) =>
      prev.map((i) => (i.id === updatedIntention.id ? updatedIntention : i))
    );
    setLastSimResult(result);
    if (result.pranaAwarded > 0 && onAwardPrana) {
      onAwardPrana(result.pranaAwarded);
    }
    if (result.conversionSuccessful && onTriggerExecution) {
      onTriggerExecution(updatedIntention.habitId, result.executedAction);
    }
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '16px', color: '#1e293b' }}>
      {/* 1. Header & Behavioral Economics Grounding */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #311042 100%)',
          color: '#ffffff',
          borderRadius: 24,
          padding: '28px 32px',
          boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.4)',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(238, 242, 255, 0.15)', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 600, color: '#c7d2fe', marginBottom: 12 }}>
              <span>⚡ Sprint 60: Implementation Intentions Matrix</span>
              <span style={{ color: '#a5b4fc' }}>•</span>
              <span>Gollwitzer If-Then Action Trigger</span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 800, margin: '0 0 10px 0', letterSpacing: '-0.02em' }}>
              🧠 เจตนาลงมือทำ & ตัวกระตุ้นสิ่งแวดล้อม (If-Then Matrix)
            </h1>
            <p style={{ margin: 0, fontSize: 15, color: '#cbd5e1', maxWidth: 680, lineHeight: 1.6 }}>
              เปลี่ยนการแจ้งเตือน Push Notification ไร้ชีวิตที่ถูกปัดทิ้งใน 2.3 วินาที (84% Failure)
              เป็น <strong>สูตร If-Then เชิงสิ่งแวดล้อม 4 มิติ</strong> (Effect Size $d = 0.65$)
              พร้อมเกราะป้องกันแรงเสียดทาน (Unless & Instead) ปิดช่องว่างเจตนากับการกระทำ
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 18px', borderRadius: 16, textAlign: 'right', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.15)' }}>
              <div style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>ANIMA PRANA RESONANCE</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#38bdf8' }}>✨ {userPrana} Prana</div>
            </div>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>+25 Prana ทุกครั้งที่ซ้อมจินตภาพ 30 วินาที</span>
          </div>
        </div>

        {/* Cohort Metric Ribbon */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
            marginTop: 24,
            paddingTop: 20,
            borderTop: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '12px 16px', borderRadius: 14 }}>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>เจตนาที่เปิดใช้งาน</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#f8fafc', marginTop: 4 }}>
              📌 {cohortMetrics.activeIntentions} / {cohortMetrics.totalIntentions} นิสัย
            </div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '12px 16px', borderRadius: 14 }}>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>ความคมชัดตัวกระตุ้น (S_cue)</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: cohortMetrics.avgSalience >= 0.75 ? '#4ade80' : '#facc15', marginTop: 4 }}>
              🎯 {(cohortMetrics.avgSalience * 100).toFixed(0)}% Salience
            </div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '12px 16px', borderRadius: 14 }}>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>พลังจินตภาพประสาท (A_prime)</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: cohortMetrics.avgPriming >= 0.8 ? '#38bdf8' : '#fb923c', marginTop: 4 }}>
              ⚡ {(cohortMetrics.avgPriming * 100).toFixed(0)}% Priming
            </div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '12px 16px', borderRadius: 14 }}>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>อัตราแปลงการกระทำจริง</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#a78bfa', marginTop: 4 }}>
              🚀 {cohortMetrics.avgConversionRate}% Conversion
            </div>
          </div>
        </div>
      </div>

      {/* 2. Navigation Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, borderBottom: '2px solid #e2e8f0', paddingBottom: 10 }}>
        <button
          type="button"
          onClick={() => setActiveTab('roster')}
          style={{
            padding: '10px 20px',
            borderRadius: 12,
            border: 'none',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            background: activeTab === 'roster' ? '#3b82f6' : '#f1f5f9',
            color: activeTab === 'roster' ? '#ffffff' : '#64748b',
            transition: 'all 0.2s',
          }}
        >
          📋 แฟ้มเจตนา If-Then ({intentions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('builder')}
          style={{
            padding: '10px 20px',
            borderRadius: 12,
            border: 'none',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            background: activeTab === 'builder' ? '#3b82f6' : '#f1f5f9',
            color: activeTab === 'builder' ? '#ffffff' : '#64748b',
            transition: 'all 0.2s',
          }}
        >
          ✨ สร้างสูตร If-Then 4 มิติ (Visual Flow Builder)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('simulation')}
          style={{
            padding: '10px 20px',
            borderRadius: 12,
            border: 'none',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            background: activeTab === 'simulation' ? '#3b82f6' : '#f1f5f9',
            color: activeTab === 'simulation' ? '#ffffff' : '#64748b',
            transition: 'all 0.2s',
          }}
        >
          🔬 แท่นทดสอบเสมือนจริง (Trigger Test Bench)
        </button>
      </div>

      {/* TAB 1: ROSTER VIEW */}
      {activeTab === 'roster' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
              รายการเจตนาทางชีวภาพและสิ่งแวดล้อมที่กำลังเฝ้าระวัง
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              style={{
                background: '#10b981',
                color: '#fff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              + เพิ่มเจตนาใหม่
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
            {intentions.map((intent) => {
              const catMeta = getCueCategoryMetadata(intent.cueCategory);
              const prob = calculateHabitActionProbability(intent.cueSalienceScore, intent.primingStrength, 0.25);

              return (
                <div
                  key={intent.id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 18,
                    padding: '20px 24px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <span style={{ fontSize: 18 }}>{catMeta.icon}</span>
                        <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: '#0f172a' }}>
                          {intent.habitName}
                        </h3>
                        <span
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: 12,
                            fontWeight: 600,
                            padding: '3px 10px',
                            borderRadius: 999,
                          }}
                        >
                          {catMeta.label}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: '#64748b' }}>
                        {catMeta.description}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>ความน่าจะเป็นลงมือทำจริง</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: prob >= 0.8 ? '#16a34a' : '#ea580c' }}>
                          {(prob * 100).toFixed(0)}% P(Action)
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Algorithmic Flow Block Diagram */}
                  <div
                    style={{
                      background: '#f8fafc',
                      borderRadius: 14,
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      border: '1px solid #f1f5f9',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <span style={{ background: '#3b82f6', color: '#fff', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, minWidth: 50, textAlign: 'center' }}>
                        IF / เมื่อ
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>
                        {intent.ifCueCondition}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <span style={{ background: '#10b981', color: '#fff', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, minWidth: 50, textAlign: 'center' }}>
                        THEN
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#059669' }}>
                        {intent.thenAction}
                      </span>
                    </div>

                    {intent.unlessObstacle && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span style={{ background: '#f59e0b', color: '#fff', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, minWidth: 50, textAlign: 'center' }}>
                          UNLESS
                        </span>
                        <span style={{ fontSize: 13, color: '#b45309' }}>
                          {intent.unlessObstacle}
                        </span>
                      </div>
                    )}

                    {intent.insteadFailsafe && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span style={{ background: '#8b5cf6', color: '#fff', fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, minWidth: 50, textAlign: 'center' }}>
                          INSTEAD
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#7c3aed' }}>
                          {intent.insteadFailsafe}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Metrics Bar & Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 6 }}>
                    <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#64748b' }}>
                      <span>🎯 ความคมชัดตัวกระตุ้น: <strong>{(intent.cueSalienceScore * 100).toFixed(0)}%</strong></span>
                      <span>⚡ พลังจินตภาพ: <strong>{(intent.primingStrength * 100).toFixed(0)}%</strong></span>
                      <span>ซ้อมแล้ว: <strong>{intent.rehearsalCount} ครั้ง</strong></span>
                      <span>การแปลงสำเร็จ: <strong>{intent.conversionRate}% ({intent.successfulExecutions}/{intent.totalTriggersEncountered})</strong></span>
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => openRehearsalStudio(intent)}
                        style={{
                          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                          color: '#fff',
                          border: 'none',
                          padding: '8px 14px',
                          borderRadius: 10,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
                        }}
                      >
                        🧠 30s ซ้อมจินตภาพประสาท (+25 Prana)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSimIntention(intent);
                          setActiveTab('simulation');
                        }}
                        style={{
                          background: '#f1f5f9',
                          color: '#334155',
                          border: '1px solid #cbd5e1',
                          padding: '8px 12px',
                          borderRadius: 10,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        ⚡ จำลองสถานการณ์
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: BUILDER VIEW */}
      {activeTab === 'builder' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 20, padding: '24px 28px', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 8px 0', color: '#0f172a' }}>
            ✨ สร้างสูตรเจตนา If-Then 4 มิติ (Algorithmic Action Trigger Builder)
          </h2>
          <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 24px 0', lineHeight: 1.5 }}>
            ผลงานวิจัยของ Dr. Peter Gollwitzer พิสูจน์ว่าสมองจะกักตุนเจตนาไว้ในระดับจิตใต้สำนึกทันทีเมื่อถูกเขียนในไวยากรณ์ If-Then
            เชื่อมกับวัตถุ เวลา หรือพื้นที่รูปธรรมในโลกจริง
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20, marginBottom: 24 }}>
            {/* Left: Configuration Inputs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 6 }}>
                  เลือกนิสัยเป้าหมาย
                </label>
                <select
                  value={builderHabitId}
                  onChange={(e) => {
                    setBuilderHabitId(e.target.value);
                    const found = habits.find((h) => h.id === e.target.value);
                    if (found) setBuilderHabitName(found.name);
                  }}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}
                >
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.icon || '📌'} {h.name}
                    </option>
                  ))}
                  <option value="custom_habit">✨ นิสัยกำหนดเอง...</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 6 }}>
                  หมวดหมู่ตัวกระตุ้น (Cue Category)
                </label>
                <select
                  value={builderCategory}
                  onChange={(e) => setBuilderCategory(e.target.value as CueCategory)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}
                >
                  <option value="preceding_habit">🔗 นิสัยเดิมก่อนหน้า (Habit Stacking)</option>
                  <option value="spatial_location">📍 พื้นที่/ห้องทำงาน (Spatial / Geofence)</option>
                  <option value="temporal_boundary">⏳ รอยต่อเวลาที่ชัดเจน (Temporal Boundary)</option>
                  <option value="visceral_state">🫀 สัญญาณทางร่างกาย/อารมณ์ (Visceral / Somatosensory)</option>
                  <option value="digital_event">📱 เหตุการณ์ทางอุปกรณ์ (Digital / Device Anchor)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', display: 'block', marginBottom: 6 }}>
                  1. IF / WHEN [เงื่อนไขตัวกระตุ้นที่สัมผัสหรือมองเห็นได้ชัด]
                </label>
                <input
                  type="text"
                  value={builderIfCue}
                  onChange={(e) => setBuilderIfCue(e.target.value)}
                  placeholder="เช่น ทันทีที่วางแก้วกาแฟลงบนโต๊ะทำงาน..."
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #93c5fd', fontSize: 14 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#065f46', display: 'block', marginBottom: 6 }}>
                  2. THEN [การกระทำระดับจุลภาคย่อยไม่เกิน 2 นาที]
                </label>
                <input
                  type="text"
                  value={builderThenAction}
                  onChange={(e) => setBuilderThenAction(e.target.value)}
                  placeholder="เช่น เปิดเอกสารและเขียนบรรทัดแรกทันที..."
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #6ee7b7', fontSize: 14 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#92400e', display: 'block', marginBottom: 6 }}>
                  3. UNLESS [อุปสรรคหรือความขี้เกียจที่คาดว่าจะเกิดขึ้น]
                </label>
                <input
                  type="text"
                  value={builderUnlessObstacle}
                  onChange={(e) => setBuilderUnlessObstacle(e.target.value)}
                  placeholder="เช่น รู้สึกเหนื่อยล้าหรืออยากเปิดดูโซเชียล..."
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #fcd34d', fontSize: 14 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#5b21b6', display: 'block', marginBottom: 6 }}>
                  4. INSTEAD [แผนสำรองปรับหยุ่น Failsafe ป้องกันพฤติกรรมพังทลาย]
                </label>
                <input
                  type="text"
                  value={builderInsteadFailsafe}
                  onChange={(e) => setBuilderInsteadFailsafe(e.target.value)}
                  placeholder="เช่น นั่งหลับตากำหนดลมหายใจ 1 นาทีแทน..."
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #c4b5fd', fontSize: 14 }}
                />
              </div>
            </div>

            {/* Right: Heuristic Salience Radar & Conversion Forecaster */}
            <div style={{ background: '#f8fafc', borderRadius: 16, padding: '20px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0f172a' }}>
                📊 มาตรวัดความคมชัดตัวกระตุ้น (Cue Salience Radar)
              </h3>

              <div style={{ textAlign: 'center', padding: '16px 0', borderBottom: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 36, fontWeight: 800, color: cueEvaluation.score >= 0.75 ? '#16a34a' : cueEvaluation.score >= 0.5 ? '#eab308' : '#ef4444' }}>
                  {(cueEvaluation.score * 100).toFixed(0)}%
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>CUE SALIENCE INDEX (S_CUE)</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#3b82f6', marginTop: 8 }}>
                  คาดการณ์โอกาสลงมือทำจริง: {(predictedProbability * 100).toFixed(0)}% P(Action)
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>👁️ ความชัดของภาพและวัตถุ (Visual Clarity):</span>
                  <strong>{(cueEvaluation.specificity.visualClarity * 100).toFixed(0)}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>⏳ การยึดโยงลำดับเวลา (Temporal Anchor):</span>
                  <strong>{(cueEvaluation.specificity.temporalAnchor * 100).toFixed(0)}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>📍 ความจำเพาะของสถานที่ (Spatial Context):</span>
                  <strong>{(cueEvaluation.specificity.environmentalSpecificity * 100).toFixed(0)}%</strong>
                </div>
              </div>

              <div style={{ background: '#ffffff', borderRadius: 12, padding: '12px 14px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>คำแนะนำปรับแต่งระบบประสาท:</div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#475569', lineHeight: 1.6 }}>
                  {cueEvaluation.feedback.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={handleSaveIntention}
                disabled={!builderIfCue.trim() || !builderThenAction.trim()}
                style={{
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 12,
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: 'pointer',
                  marginTop: 'auto',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                }}
              >
                💾 บันทึกสูตรเจตนาลงในระบบ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SIMULATION TEST BENCH */}
      {activeTab === 'simulation' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 20, padding: '24px 28px', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 8px 0', color: '#0f172a' }}>
            🔬 แท่นทดสอบเสมือนจริง (Situational Trigger Simulation Bench)
          </h2>
          <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 24px 0', lineHeight: 1.5 }}>
            ทดสอบการตอบสนองของระบบเมื่อเกิดสถานการณ์จริงในชีวิตประจำวัน ตรวจสอบว่าระบบเกราะป้องกัน (Unless & Instead) ทำงานอย่างไรเมื่อมีอุปสรรคแทรกเข้ามา
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 6 }}>
                  เลือกเจตนาที่ต้องการทดสอบ
                </label>
                <select
                  value={simIntention?.id || intentions[0]?.id}
                  onChange={(e) => {
                    const found = intentions.find((i) => i.id === e.target.value);
                    if (found) setSimIntention(found);
                  }}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 14 }}
                >
                  {intentions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.habitName} ({i.cueCategory})
                    </option>
                  ))}
                </select>
              </div>

              {simIntention && (
                <div style={{ background: '#f8fafc', borderRadius: 14, padding: '16px', border: '1px solid #e2e8f0', fontSize: 13, lineHeight: 1.6 }}>
                  <div><strong>IF ตัวกระตุ้น:</strong> {simIntention.ifCueCondition}</div>
                  <div><strong>THEN ปฏิบัติการ:</strong> {simIntention.thenAction}</div>
                  <div><strong>UNLESS อุปสรรค:</strong> {simIntention.unlessObstacle || '—'}</div>
                  <div><strong>INSTEAD แผนสำรอง:</strong> {simIntention.insteadFailsafe || '—'}</div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => handleRunSimulation(simIntention || intentions[0], false)}
                  style={{
                    flex: 1,
                    background: '#10b981',
                    color: '#fff',
                    border: 'none',
                    padding: '12px',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ⚡ ทดสอบ: ไร้อุปสรรค (Direct Trigger)
                </button>
                <button
                  type="button"
                  onClick={() => handleRunSimulation(simIntention || intentions[0], true)}
                  style={{
                    flex: 1,
                    background: '#f59e0b',
                    color: '#fff',
                    border: 'none',
                    padding: '12px',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🛡️ ทดสอบ: มีอุปสรรคแทรก (With Obstacle)
                </button>
              </div>
            </div>

            {/* Simulation Result Output */}
            <div style={{ background: '#f8fafc', borderRadius: 16, padding: '20px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0f172a' }}>
                ผลลัพธ์การจำลองระบบ (Simulation Audit Trail)
              </h3>

              {lastSimResult ? (
                <div style={{ background: '#ffffff', borderRadius: 14, padding: '18px', border: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: lastSimResult.conversionSuccessful ? '#dcfce7' : '#fee2e2', color: lastSimResult.conversionSuccessful ? '#15803d' : '#b91c1c' }}>
                    {lastSimResult.conversionSuccessful ? '✅ ปฏิบัติการสำเร็จ (Conversion Active)' : '❌ นิสัยถูกยกเลิก (Unhandled Friction)'}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>
                    {lastSimResult.message}
                  </div>
                  <div style={{ fontSize: 13, color: '#64748b' }}>
                    เส้นทางที่ระบบเลือก: <strong>{lastSimResult.routedPath}</strong> | ปฏิบัติการที่ถูกเรียก: <strong>{lastSimResult.executedAction}</strong>
                  </div>
                  <div style={{ fontSize: 13, color: '#3b82f6', fontWeight: 600 }}>
                    อัตราแปลงรวมล่าสุด: {lastSimResult.newConversionRate}% ({lastSimResult.newSuccessfulExecutions}/{lastSimResult.newTotalTriggers})
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', fontSize: 14 }}>
                  กดปุ่มทดสอบด้านซ้ายเพื่อดูเส้นทางของอัลกอริทึม
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 30-SECOND MENTAL IMAGERY REHEARSAL STUDIO MODAL */}
      {rehearsalIntention && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 24,
              maxWidth: 580,
              width: '100%',
              padding: '28px 32px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase' }}>
                  NEURO-SEMANTIC SENSORY REHEARSAL STUDIO
                </div>
                <h3 style={{ fontSize: 20, fontWeight: 800, margin: '4px 0 0 0', color: '#0f172a' }}>
                  🧠 ห้องซ้อมจินตภาพประสาท 30 วินาที
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRehearsalIntention(null)}
                style={{ background: 'transparent', border: 'none', fontSize: 20, cursor: 'pointer', color: '#94a3b8' }}
              >
                ✕
              </button>
            </div>

            {/* Habit context */}
            <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: 12, fontSize: 13, border: '1px solid #e2e8f0' }}>
              <strong>เป้าหมาย:</strong> {rehearsalIntention.habitName}
              <div style={{ color: '#475569', marginTop: 4 }}>
                <strong>ตัวกระตุ้น (Cue):</strong> {rehearsalIntention.ifCueCondition}
              </div>
            </div>

            {/* Timer Visual Ring */}
            <div style={{ textAlign: 'center', padding: '10px 0' }}>
              <div
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: '50%',
                  background: `conic-gradient(#6366f1 ${(rehearsalTimer / 30) * 360}deg, #e2e8f0 0deg)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                  boxShadow: '0 4px 14px rgba(99, 102, 241, 0.2)',
                }}
              >
                <div
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: '50%',
                    background: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 26,
                    fontWeight: 800,
                    color: '#6366f1',
                  }}
                >
                  {rehearsalTimer}s
                </div>
              </div>
            </div>

            {/* Step Guided Text */}
            {!rehearsalComplete ? (
              <div style={{ textAlign: 'center', minHeight: 90 }}>
                {rehearsalStep === 1 && (
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#1e293b' }}>
                      ขั้นที่ 1: การรับรู้ทางผัสสะและภาพสถานที่ (Sensory Setting)
                    </div>
                    <p style={{ fontSize: 13, color: '#64748b', margin: '8px 0 0 0', lineHeight: 1.6 }}>
                      หลับตาลงนึกภาพสถานที่ วัตถุ และสภาพแวดล้อมที่ระบุไว้อย่างแจ่มชัด เช่น แสงสว่าง อุณหภูมิ และสัมผัสของสิ่งของ
                    </p>
                  </div>
                )}
                {rehearsalStep === 2 && (
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#4338ca' }}>
                      ขั้นที่ 2: วินาทีที่ตัวกระตุ้นอุบัติขึ้น (The Trigger Moment)
                    </div>
                    <p style={{ fontSize: 13, color: '#64748b', margin: '8px 0 0 0', lineHeight: 1.6 }}>
                      มองเห็นภาพวินาทีที่เงื่อนไขเกิดขึ้นตรงหน้า เช่น ก้นแก้วกาแฟแตะลงบนโต๊ะ หรือก้าวเท้าพ้นธรณีประตู
                    </p>
                  </div>
                )}
                {rehearsalStep === 3 && (
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#059669' }}>
                      ขั้นที่ 3: ร่างกายเคลื่อนไหวปฏิบัติการทันที (Effortless Action)
                    </div>
                    <p style={{ fontSize: 13, color: '#64748b', margin: '8px 0 0 0', lineHeight: 1.6 }}>
                      รู้สึกถึงกล้ามเนื้อที่ขยับลงมือทำตาม {rehearsalIntention.thenAction} โดยไม่มีการลังเลหรือโต้เถียงในหัว
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center', background: '#ecfdf5', padding: '16px', borderRadius: 14, border: '1px solid #a7f3d0' }}>
                <div style={{ fontSize: 24 }}>✨</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#065f46', marginTop: 4 }}>
                  การซ้อมจินตภาพเสร็จสมบูรณ์!
                </div>
                <div style={{ fontSize: 13, color: '#047857', marginTop: 4 }}>
                  {rehearsalResult?.insight || '+25 Anima Prana • พลังจินตภาพถูกชาร์จเต็ม 100%'}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setRehearsalIntention(null)}
              style={{
                background: rehearsalComplete ? '#10b981' : '#f1f5f9',
                color: rehearsalComplete ? '#ffffff' : '#64748b',
                border: 'none',
                padding: '12px',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {rehearsalComplete ? 'เสร็จสิ้น & รับพลังงาน' : 'ปิดหน้าต่าง'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
