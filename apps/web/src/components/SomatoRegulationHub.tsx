// apps/web/src/components/SomatoRegulationHub.tsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  diagnoseAutonomicState,
  getProtocolConfig,
  calculateVagalToneIndex,
  calculatePFCReengagementProb,
  calculateFrictionDefusion,
  createSomatoResetSession,
  assessVagalToneHistory,
  getPrebuiltSomatoPresets,
  type AutonomicState,
  type SomaticProtocolType,
  type SomatoResetSession,
  type ProtocolConfig,
} from '@habit/core/somatoRegulation';

interface Props {
  userPrana?: number;
  habits?: Array<{ id: string; name: string; icon?: string }>;
  onCheckInHabit?: (habitId: string, habitName: string, targetDisplay: string) => void;
}

const STORAGE_KEY = 'somato_reset_sessions_v1';

export const SomatoRegulationHub: React.FC<Props> = ({
  userPrana = 120,
  habits = [
    { id: 'habit_deep_work', name: 'โฟกัสเขียนโค้ด / ออกแบบระบบ', icon: '💻' },
    { id: 'habit_workout', name: 'ออกกำลังกาย / ยกดัมเบล', icon: '🏋️‍♂️' },
    { id: 'habit_reading', name: 'อ่านหนังสือเชิงวิชาการ', icon: '📖' },
    { id: 'habit_meditation', name: 'นั่งสมาธิและปรับคลื่นสมอง', icon: '🧘' },
  ],
  onCheckInHabit,
}) => {
  // State
  const [selectedState, setSelectedState] = useState<AutonomicState>('sympathetic');
  const [selectedHabitId, setSelectedHabitId] = useState<string>(habits[0]?.id || 'habit_deep_work');
  const [frictionBefore, setFrictionBefore] = useState<number>(8);
  const [frictionAfter, setFrictionAfter] = useState<number>(3);
  const [sessions, setSessions] = useState<SomatoResetSession[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Session Pacer State
  const [isChamberActive, setIsChamberActive] = useState<boolean>(false);
  const [chamberElapsed, setChamberElapsed] = useState<number>(0);
  const [currentCycle, setCurrentCycle] = useState<number>(1);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState<number>(0);
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(0);
  const [coherenceScore, setCoherenceScore] = useState<number>(0.85);
  const [justCompletedSession, setJustCompletedSession] = useState<SomatoResetSession | null>(null);

  const activeHabit = habits.find((h) => h.id === selectedHabitId) || habits[0];
  const diagnostic = useMemo(() => diagnoseAutonomicState(selectedState), [selectedState]);
  const protocolConfig: ProtocolConfig = useMemo(
    () => getProtocolConfig(diagnostic.recommendedProtocol),
    [diagnostic.recommendedProtocol]
  );
  const assessment = useMemo(() => assessVagalToneHistory(sessions, frictionBefore), [sessions, frictionBefore]);
  const defusion = useMemo(
    () => calculateFrictionDefusion(frictionBefore, assessment.vagalToneIndex),
    [frictionBefore, assessment.vagalToneIndex]
  );

  const timerRef = useRef<number | null>(null);

  // Save sessions to localStorage
  const saveSession = (newSession: SomatoResetSession) => {
    setSessions((prev) => {
      const updated = [newSession, ...prev].slice(0, 50);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save somato sessions', e);
      }
      return updated;
    });
  };

  // Chamber Animation and Timer Loop
  useEffect(() => {
    if (!isChamberActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const currentProtocol = protocolConfig;
    const phases = currentProtocol.phases;
    let localElapsed = 0;
    let localCycle = 1;
    let localPhaseIdx = 0;
    let localPhaseTime = phases[0].durationSeconds;

    setChamberElapsed(0);
    setCurrentCycle(1);
    setCurrentPhaseIndex(0);
    setPhaseSecondsLeft(phases[0].durationSeconds);

    timerRef.current = window.setInterval(() => {
      localElapsed += 0.5;
      localPhaseTime -= 0.5;

      setChamberElapsed(Math.round(localElapsed * 10) / 10);

      if (localPhaseTime <= 0) {
        // Advance phase or cycle
        localPhaseIdx += 1;
        if (localPhaseIdx >= phases.length) {
          localPhaseIdx = 0;
          localCycle += 1;
        }
        setCurrentCycle(localCycle);
        setCurrentPhaseIndex(localPhaseIdx);
        localPhaseTime = phases[localPhaseIdx].durationSeconds;
      }
      setPhaseSecondsLeft(Math.max(0, Math.round(localPhaseTime * 10) / 10));

      // End condition
      if (localElapsed >= currentProtocol.totalDurationSeconds) {
        if (timerRef.current) clearInterval(timerRef.current);
        setIsChamberActive(false);

        const newSession = createSomatoResetSession({
          habitId: activeHabit.id,
          habitName: activeHabit.name,
          stateBefore: selectedState,
          protocolUsed: currentProtocol.protocol,
          durationSeconds: currentProtocol.totalDurationSeconds,
          coherenceScore: 0.92,
          frictionBefore: frictionBefore,
          frictionAfter: Math.max(1, Math.min(10, frictionAfter)),
        });

        saveSession(newSession);
        setJustCompletedSession(newSession);
      }
    }, 500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isChamberActive, protocolConfig, activeHabit, selectedState, frictionBefore, frictionAfter]);

  // Current visual phase details
  const activePhase = protocolConfig.phases[currentPhaseIndex] || protocolConfig.phases[0];

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '16px', color: 'var(--text, #1e293b)' }}>
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(16, 185, 129, 0.12) 100%)',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid rgba(59, 130, 246, 0.25)',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '2rem' }}>🫁</span>
              <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
                ห้องปรับระบบประสาท 45 วินาที (Vagal Reset Chamber)
              </h2>
            </div>
            <p style={{ margin: '8px 0 0 0', opacity: 0.85, fontSize: '0.95rem' }}>
              สลายแรงต้านทางกายภาพด้วยสรีรวิทยา Polyvagal & Vagus Nerve Activation ปลดล็อกสมองส่วนหน้า (PFC) ก่อนเริ่มนิสัย
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.7)',
                padding: '8px 14px',
                borderRadius: '12px',
                border: '1px solid rgba(0,0,0,0.08)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>Vagal Tone Index</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#059669' }}>
                {assessment.vagalToneIndex.toFixed(2)}
              </div>
            </div>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.7)',
                padding: '8px 14px',
                borderRadius: '12px',
                border: '1px solid rgba(0,0,0,0.08)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>PFC Flow Ready</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#2563eb' }}>
                {assessment.pfcReengagementProb}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preset Pickers & Habit Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: 'var(--card-bg, #ffffff)', padding: '16px', borderRadius: '14px', border: '1px solid rgba(0,0,0,0.08)' }}>
          <label style={{ display: 'block', fontWeight: 700, marginBottom: '8px', fontSize: '0.9rem' }}>
            🎯 เลือกนิสัยที่กำลังเผชิญแรงต้าน (Target Habit):
          </label>
          <select
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.95rem',
              backgroundColor: 'transparent',
            }}
          >
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.icon || '📌'} {h.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ background: 'var(--card-bg, #ffffff)', padding: '16px', borderRadius: '14px', border: '1px solid rgba(0,0,0,0.08)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>🔥 แรงต้านทางกายภาพปัจจุบัน:</span>
            <span style={{ fontWeight: 800, color: frictionBefore >= 7 ? '#dc2626' : '#d97706' }}>
              {frictionBefore} / 10
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={frictionBefore}
            onChange={(e) => setFrictionBefore(Number(e.target.value))}
            style={{ width: '100%', accentColor: diagnostic.accentColor }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', opacity: 0.7 }}>
            <span>สบายๆ ผ่อนคลาย (1)</span>
            <span>ต้านรุนแรง ไม่อยากเริ่ม (10)</span>
          </div>
        </div>
      </div>

      {/* 3-State Polyvagal Selector */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ fontWeight: 700, marginBottom: '10px', fontSize: '1rem' }}>
          🩺 ตรวจสอบสภาวะร่างกายขณะนี้ (Polyvagal Somatosensory Check):
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
          {(['sympathetic', 'dorsal_vagal', 'ventral_vagal'] as AutonomicState[]).map((st) => {
            const diag = diagnoseAutonomicState(st);
            const isSelected = selectedState === st;
            return (
              <div
                key={st}
                onClick={() => setSelectedState(st)}
                style={{
                  cursor: 'pointer',
                  padding: '16px',
                  borderRadius: '12px',
                  border: isSelected ? `2px solid ${diag.accentColor}` : '1px solid rgba(0,0,0,0.1)',
                  background: isSelected ? `${diag.accentColor}10` : 'var(--card-bg, #ffffff)',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem', color: diag.accentColor }}>
                    {st === 'sympathetic' && '🔴 '}
                    {st === 'dorsal_vagal' && '🔵 '}
                    {st === 'ventral_vagal' && '🟢 '}
                    {diag.thaiLabel}
                  </div>
                </div>
                <div style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: '8px' }}>
                  <strong>อาการทางกาย:</strong> {diag.bodilySigns[0]}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '6px' }}>
                  💡 {diag.primaryAction}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chamber Interactive Display */}
      <div
        style={{
          background: 'var(--card-bg, #ffffff)',
          borderRadius: '18px',
          padding: '32px 20px',
          border: '1px solid rgba(0,0,0,0.1)',
          textAlign: 'center',
          boxShadow: '0 4px 20px -2px rgba(0,0,0,0.05)',
          marginBottom: '28px',
        }}
      >
        <div style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', background: `${diagnostic.accentColor}20`, color: diagnostic.accentColor, fontSize: '0.8rem', fontWeight: 700, marginBottom: '12px' }}>
          {protocolConfig.title} — {protocolConfig.subtitle}
        </div>
        <h3 style={{ margin: '0 0 8px 0', fontSize: '1.4rem', fontWeight: 800 }}>
          {activeHabit.icon} {activeHabit.name}
        </h3>
        <p style={{ maxWidth: '640px', margin: '0 auto 24px auto', fontSize: '0.9rem', color: '#64748b' }}>
          {protocolConfig.thaiGuide}
        </p>

        {/* Breathing / Orienting Visualizer Circle */}
        <div style={{ position: 'relative', width: '220px', height: '220px', margin: '0 auto 28px auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* Pulsing Outer Glow */}
          <div
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${diagnostic.accentColor}30 0%, transparent 70%)`,
              transform: isChamberActive && activePhase.visualCue === 'expand' ? 'scale(1.3)' : isChamberActive && activePhase.visualCue === 'top_up' ? 'scale(1.4)' : 'scale(1)',
              transition: 'transform 2.5s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />

          {/* Main Core Circle */}
          <div
            style={{
              width: '170px',
              height: '170px',
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${diagnostic.accentColor} 0%, ${diagnostic.accentColor}cc 100%)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: `0 10px 25px -5px ${diagnostic.accentColor}60`,
              transform: !isChamberActive
                ? 'scale(1)'
                : activePhase.visualCue === 'expand'
                ? 'scale(1.15)'
                : activePhase.visualCue === 'top_up'
                ? 'scale(1.22)'
                : activePhase.visualCue === 'contract'
                ? 'scale(0.88)'
                : 'scale(1.05)',
              transition: `transform ${activePhase.durationSeconds}s ease-in-out`,
            }}
          >
            {isChamberActive ? (
              <>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {activePhase.visualCue === 'expand' && 'สูดเข้า 👃'}
                  {activePhase.visualCue === 'top_up' && 'สูดเพิ่มอีก 💨'}
                  {activePhase.visualCue === 'contract' && 'ผ่อนออกยาว 😮‍💨'}
                  {activePhase.visualCue === 'tap_left' && 'เคาะซ้าย 👈'}
                  {activePhase.visualCue === 'tap_right' && 'เคาะขวา 👉'}
                  {activePhase.visualCue === 'hold' && 'กวาดสายตา 👀'}
                </div>
                <div style={{ fontSize: '2.4rem', fontWeight: 900, lineHeight: 1.1 }}>
                  {phaseSecondsLeft}s
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                  รอบที่ {currentCycle} / {protocolConfig.targetCycles}
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: '2rem' }}>🫁</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', marginTop: '4px' }}>
                  45 วินาที
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>
                  +{protocolConfig.bonusXP} XP
                </div>
              </>
            )}
          </div>
        </div>

        {/* Current Instruction Banner */}
        {isChamberActive && (
          <div
            style={{
              padding: '12px 20px',
              background: 'rgba(0,0,0,0.03)',
              borderRadius: '12px',
              maxWidth: '520px',
              margin: '0 auto 24px auto',
              fontWeight: 600,
              color: diagnostic.accentColor,
            }}
          >
            {activePhase.instruction}
          </div>
        )}

        {/* Action Controls */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
          {!isChamberActive ? (
            <button
              onClick={() => {
                setJustCompletedSession(null);
                setIsChamberActive(true);
              }}
              style={{
                backgroundColor: diagnostic.accentColor,
                color: '#ffffff',
                border: 'none',
                padding: '14px 32px',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '1.05rem',
                cursor: 'pointer',
                boxShadow: `0 8px 16px -4px ${diagnostic.accentColor}50`,
                transition: 'transform 0.15s ease',
              }}
            >
              ▶ เริ่มต้นรีเซ็ตสรีรวิทยา 45 วินาที
            </button>
          ) : (
            <button
              onClick={() => setIsChamberActive(false)}
              style={{
                backgroundColor: '#ef4444',
                color: '#ffffff',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '10px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ⏹ ยกเลิกรอบนี้
            </button>
          )}

          {justCompletedSession && onCheckInHabit && (
            <button
              onClick={() => {
                onCheckInHabit(
                  activeHabit.id,
                  activeHabit.name,
                  `Vagal Reset (${diagnostic.stateLabel.split(' ')[0]})`
                );
              }}
              style={{
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                padding: '14px 28px',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '1rem',
                cursor: 'pointer',
                boxShadow: '0 8px 16px -4px rgba(16, 185, 129, 0.4)',
              }}
            >
              🚀 เข้าสู่โหมดลงมือทำทันที (Launch Habit Now)
            </button>
          )}
        </div>
      </div>

      {/* Completion & Friction Defusion Delta Card */}
      {justCompletedSession && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)',
            border: '2px solid #10b981',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <span style={{ fontSize: '1.6rem' }}>🎉</span>
            <h4 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#047857' }}>
              สรีรวิทยาฟื้นฟูสำเร็จ! ความพร้อมของสมองส่วนหน้า (PFC) เพิ่มขึ้นเป็น {assessment.pfcReengagementProb}%
            </h4>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
            <div style={{ background: 'rgba(255,255,255,0.7)', padding: '12px', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>แรงต้านลดลง (Friction Defusion)</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#059669' }}>
                {justCompletedSession.frictionBefore} ➔ {justCompletedSession.frictionAfter} (-{justCompletedSession.frictionBefore - justCompletedSession.frictionAfter})
              </div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.7)', padding: '12px', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>รางวัล Somato XP & พลังปราณ</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#2563eb' }}>
                +{justCompletedSession.xpAwarded} XP
              </div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.7)', padding: '12px', borderRadius: '10px' }}>
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>คะแนน Pacing Coherence</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#7c3aed' }}>
                {Math.round(justCompletedSession.coherenceScore * 100)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preset Library for Roadblocks */}
      <div style={{ marginBottom: '28px' }}>
        <h4 style={{ margin: '0 0 12px 0', fontSize: '1.1rem', fontWeight: 700 }}>
          📚 ชุดตั้งค่าแนะนำสำหรับสถานการณ์ติดขัดยอดฮิต (Evidence Presets):
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
          {getPrebuiltSomatoPresets().map((preset) => (
            <div
              key={preset.id}
              onClick={() => {
                setSelectedState(preset.state);
                setFrictionBefore(preset.frictionLevel);
              }}
              style={{
                cursor: 'pointer',
                padding: '14px',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                background: 'var(--card-bg, #ffffff)',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '4px' }}>
                {preset.title}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '6px' }}>
                🏷️ {preset.habitType} (แรงต้าน {preset.frictionLevel}/10)
              </div>
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                {preset.description}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent History Table */}
      {sessions.length > 0 && (
        <div style={{ background: 'var(--card-bg, #ffffff)', padding: '20px', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.08)' }}>
          <h4 style={{ margin: '0 0 14px 0', fontSize: '1rem', fontWeight: 700 }}>
            🕒 บันทึกประวัติการปรับระบบประสาท (Recent Vagal Resets):
          </h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                  <th style={{ padding: '8px' }}>เวลา</th>
                  <th style={{ padding: '8px' }}>นิสัยเป้าหมาย</th>
                  <th style={{ padding: '8px' }}>โหมดสรีรวิทยา</th>
                  <th style={{ padding: '8px' }}>โปรโตคอล</th>
                  <th style={{ padding: '8px' }}>แรงต้าน</th>
                  <th style={{ padding: '8px' }}>XP ที่ได้</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 5).map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px' }}>{new Date(s.completedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td style={{ padding: '8px', fontWeight: 600 }}>{s.habitName}</td>
                    <td style={{ padding: '8px' }}>
                      {s.stateBefore === 'sympathetic' && '🔴 Sympathetic'}
                      {s.stateBefore === 'dorsal_vagal' && '🔵 Dorsal Freeze'}
                      {s.stateBefore === 'ventral_vagal' && '🟢 Ventral'}
                    </td>
                    <td style={{ padding: '8px' }}>{s.protocolUsed}</td>
                    <td style={{ padding: '8px' }}>
                      {s.frictionBefore} ➔ {s.frictionAfter}
                    </td>
                    <td style={{ padding: '8px', fontWeight: 700, color: '#2563eb' }}>+{s.xpAwarded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
