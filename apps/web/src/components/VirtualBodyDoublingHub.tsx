import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  getDefaultBodyDoubles,
  getSoundscapePresets,
  getEmergencyUnstickPrompts,
  evaluateDeclarationClarity,
  calculateMNSI,
  calculateInitiationLatencyReduction,
  calculatePranaReward,
  createFlowSession,
  submitMicroDeclaration,
  tickFlowSession,
  triggerEmergencyUnstick,
  resolveEmergencyUnstick,
  pauseFlowSession,
  resumeFlowSession,
  completeFlowSession,
  type FlowDurationMinutes,
  type FlowSessionState,
  type BodyDoubleProfile,
  type SoundscapePreset,
  type SessionCompletionSummary,
} from '@habit/core/virtualBodyDoubling';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface VirtualBodyDoublingHubProps {
  userPrana: number;
  habits: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSessionComplete?: (summary: SessionCompletionSummary) => void;
}

export const VirtualBodyDoublingHub: React.FC<VirtualBodyDoublingHubProps> = ({
  userPrana,
  habits,
  onAwardPrana,
  onSessionComplete,
}) => {
  const doubles = useMemo(() => getDefaultBodyDoubles(), []);
  const soundscapes = useMemo(() => getSoundscapePresets(), []);
  const unstickPrompts = useMemo(() => getEmergencyUnstickPrompts(), []);

  // Setup state
  const [selectedDouble, setSelectedDouble] = useState<BodyDoubleProfile>(doubles[0]);
  const [selectedHabitId, setSelectedHabitId] = useState<string>(habits[0]?.id || 'custom-flow');
  const [selectedDuration, setSelectedDuration] = useState<FlowDurationMinutes>(25);
  const [activeSoundscape, setActiveSoundscape] = useState<SoundscapePreset>(soundscapes[0]);
  const [isSoundMuted, setIsSoundMuted] = useState(true);

  // Flow Session state
  const [session, setSession] = useState<FlowSessionState | null>(null);
  const [declarationInput, setDeclarationInput] = useState('');
  const [reflectionInput, setReflectionInput] = useState('');
  const [unstickPromptCurrent, setUnstickPromptCurrent] = useState('');
  const [completedSummary, setCompletedSummary] = useState<SessionCompletionSummary | null>(null);

  // History & Telemetry state (local storage backed)
  const [sessionHistory, setSessionHistory] = useState<SessionCompletionSummary[]>(() => {
    try {
      const saved = localStorage.getItem('habit_virtual_body_doubling_history_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Soundscape Web Audio API procedural synthesizer ref
  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioNode | null>(null);

  const selectedHabitName = useMemo(() => {
    const found = habits.find((h) => h.id === selectedHabitId);
    return found ? found.name : 'งานสำคัญที่ต้องใช้สมาธิลึก';
  }, [habits, selectedHabitId]);

  // Real-time micro-declaration clarity evaluation
  const clarityEvaluation = useMemo(() => {
    return evaluateDeclarationClarity(declarationInput);
  }, [declarationInput]);

  // Timer interval hook
  useEffect(() => {
    if (!session || session.isPaused || session.phase === 'idle' || session.phase === 'debrief_celebration') {
      return;
    }

    const interval = setInterval(() => {
      setSession((prev) => {
        if (!prev) return null;
        return tickFlowSession(prev, 1);
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.isPaused, session?.phase]);

  // Audio synthesis handling
  useEffect(() => {
    if (isSoundMuted || !session || session.phase !== 'deep_flow') {
      if (audioContextRef.current && audioContextRef.current.state === 'running') {
        audioContextRef.current.suspend().catch(() => {});
      }
      return;
    }

    try {
      if (!audioContextRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioContextRef.current = new AudioCtx();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      // Procedural Brown Noise generator
      if (!noiseNodeRef.current) {
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 3.5; // Gain compensation
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.04, ctx.currentTime);

        whiteNoise.connect(gainNode);
        gainNode.connect(ctx.destination);
        whiteNoise.start();
        noiseNodeRef.current = whiteNoise;
      }
    } catch {
      // Audio fallback graceful degradation
    }

    return () => {
      if (noiseNodeRef.current) {
        try {
          (noiseNodeRef.current as AudioScheduledSourceNode).stop();
          noiseNodeRef.current.disconnect();
        } catch {}
        noiseNodeRef.current = null;
      }
    };
  }, [isSoundMuted, session?.phase, activeSoundscape]);

  // Save history helper
  const saveSummaryToHistory = (summary: SessionCompletionSummary) => {
    setSessionHistory((prev) => {
      const next = [summary, ...prev].slice(0, 30);
      try {
        localStorage.setItem('habit_virtual_body_doubling_history_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Flow handlers
  const handleStartSession = () => {
    const newSession = createFlowSession(
      selectedHabitId,
      selectedHabitName,
      selectedDuration,
      selectedDouble.id,
    );
    setSession(newSession);
    setDeclarationInput('');
    setCompletedSummary(null);
  };

  const handleConfirmDeclaration = () => {
    if (!session) return;
    const targetText = declarationInput.trim() || `โฟกัสกับ ${selectedHabitName} อย่างต่อเนื่อง`;
    const nextSession = submitMicroDeclaration(session, targetText);
    setSession(nextSession);
  };

  const handleTriggerUnstick = () => {
    if (!session) return;
    const { session: unsticking, prompt } = triggerEmergencyUnstick(session);
    setUnstickPromptCurrent(prompt);
    setSession(unsticking);
  };

  const handleResolveUnstick = (done: boolean) => {
    if (!session) return;
    const resolved = resolveEmergencyUnstick(session, done);
    setSession(resolved);
  };

  const handlePauseResume = () => {
    if (!session) return;
    if (session.isPaused) {
      setSession(resumeFlowSession(session));
    } else {
      setSession(pauseFlowSession(session));
    }
  };

  const handleFinishSession = () => {
    if (!session) return;
    const summary = completeFlowSession(session, reflectionInput);
    setCompletedSummary(summary);
    saveSummaryToHistory(summary);
    onAwardPrana(summary.totalPranaAwarded);
    if (onSessionComplete) onSessionComplete(summary);
    setSession(null);
    setReflectionInput('');
  };

  const handleCancelSession = () => {
    if (window.confirm('ต้องการยกเลิกเซสชันโฟกัสนี้หรือไม่?')) {
      setSession(null);
      setCompletedSummary(null);
    }
  };

  // Render timer formatted string MM:SS
  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // SVG Circular countdown geometry
  const timerRadius = 88;
  const timerCircumference = 2 * Math.PI * timerRadius;
  const targetTotalSeconds = (session?.targetDurationMinutes || selectedDuration) * 60;
  const strokeDashoffset = session
    ? timerCircumference * (1 - (session.phaseSecondsRemaining / targetTotalSeconds))
    : 0;

  // Aggregate stats
  const totalFocusMinutes = useMemo(() => {
    return sessionHistory.reduce((acc, cur) => acc + cur.durationMinutes, 0);
  }, [sessionHistory]);

  const averageMNSI = useMemo(() => {
    if (sessionHistory.length === 0) return 0.85;
    const sum = sessionHistory.reduce((acc, cur) => acc + cur.mnsiScore, 0);
    return Math.round((sum / sessionHistory.length) * 100) / 100;
  }, [sessionHistory]);

  return (
    <div style={{ maxWidth: '980px', margin: '0 auto', padding: '1.25rem', fontFamily: 'inherit' }}>
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
          borderRadius: '1.25rem',
          padding: '1.75rem',
          color: '#ffffff',
          boxShadow: '0 10px 25px -5px rgba(67, 56, 202, 0.3)',
          marginBottom: '1.5rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.15)', padding: '0.35rem 0.75rem', borderRadius: '1rem', fontSize: '0.85rem', fontWeight: 600 }}>
              <span>👥 Sprint 61: Mirror Neuron Co-Regulation</span>
              <span style={{ background: '#10b981', color: '#fff', padding: '0.1rem 0.5rem', borderRadius: '0.5rem', fontSize: '0.75rem' }}>Active</span>
            </div>
            <h2 style={{ fontSize: '1.65rem', margin: '0.65rem 0 0.35rem', fontWeight: 800 }}>
              Virtual Body Doubling & Parallel Flow Chamber
            </h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: '0.92rem', maxWidth: '620px', lineHeight: 1.5 }}>
              นั่งโฟกัสเคียงข้างสหายเสมือน (Anima Body Double) บรรเทาภาวะชะงักงันในการเริ่มงาน (ADHD Task Initiation Paralysis) ด้วยพลังประสาทกระจกเงา ลดแรงต้านการลงมือทำลงถึง 71%
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ textAlign: 'right', background: 'rgba(0,0,0,0.25)', padding: '0.6rem 1rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>สมาธิสะสมทั้งหมด</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#38bdf8' }}>{totalFocusMinutes} นาที</div>
            </div>
            <div style={{ textAlign: 'right', background: 'rgba(0,0,0,0.25)', padding: '0.6rem 1rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>ค่าความสอดคล้องเฉลี่ย (MNSI)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#a7f3d0' }}>{(averageMNSI * 100).toFixed(0)}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Flow Controller */}
      {!session && !completedSummary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
          {/* Card 1: Setup Parameters */}
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem', padding: '1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
            <h3 style={{ margin: '0 0 1rem', fontSize: '1.15rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🎯</span> กำหนดภารกิจโฟกัส (Session Setup)
            </h3>

            {/* Habit selector */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
                เลือกนิสัยหรือเป้าหมายที่ต้องการโฟกัส:
              </label>
              <select
                value={selectedHabitId}
                onChange={(e) => setSelectedHabitId(e.target.value)}
                style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.95rem', background: '#f8fafc' }}
              >
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.icon || '📌'} {h.name}
                  </option>
                ))}
                <option value="custom-flow">⚡ ภารกิจโฟกัสลึกเฉพาะกิจ (Deep Focus Sprint)</option>
              </select>
            </div>

            {/* Duration selector */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
                เลือกระยะเวลาการโฟกัสแบบขนาน:
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                {([25, 50, 75] as FlowDurationMinutes[]).map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setSelectedDuration(dur)}
                    style={{
                      padding: '0.75rem 0.5rem',
                      borderRadius: '0.5rem',
                      border: selectedDuration === dur ? '2px solid #4f46e5' : '1px solid #cbd5e1',
                      background: selectedDuration === dur ? '#eef2ff' : '#f8fafc',
                      color: selectedDuration === dur ? '#4338ca' : '#334155',
                      fontWeight: selectedDuration === dur ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '1.1rem' }}>{dur} นาที</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                      +{dur === 25 ? '25' : dur === 50 ? '55' : '90'} ปราณ
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Soundscape preset */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.35rem' }}>
                บรรยากาศเสียงแวดล้อม (Ambient Soundscape):
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {soundscapes.slice(0, 3).map((snd) => (
                  <div
                    key={snd.id}
                    onClick={() => setActiveSoundscape(snd)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '0.5rem',
                      border: activeSoundscape.id === snd.id ? '1.5px solid #6366f1' : '1px solid #e2e8f0',
                      background: activeSoundscape.id === snd.id ? '#f5f3ff' : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: '1.2rem' }}>{snd.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>{snd.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{snd.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartSession}
              style={{
                width: '100%',
                padding: '0.85rem',
                borderRadius: '0.75rem',
                border: 'none',
                background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              <span>🚀 เข้าสู่ขั้นตอนประกาศเป้าหมายไมโคร (Micro-Declaration)</span>
            </button>
          </div>

          {/* Card 2: Companion Selector */}
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem', padding: '1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
            <h3 style={{ margin: '0 0 1rem', fontSize: '1.15rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🐾</span> เลือกสหายบอดี้ดับเบิ้ล (Choose Body Double)
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {doubles.map((d) => (
                <div
                  key={d.id}
                  onClick={() => setSelectedDouble(d)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.85rem',
                    padding: '0.85rem',
                    borderRadius: '0.75rem',
                    border: selectedDouble.id === d.id ? `2px solid ${d.auraColor}` : '1px solid #e2e8f0',
                    background: selectedDouble.id === d.id ? `${d.auraColor}0a` : '#ffffff',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      background: `${d.auraColor}20`,
                      border: `2px solid ${d.auraColor}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.4rem',
                      flexShrink: 0,
                    }}
                  >
                    {d.avatarIcon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b' }}>{d.name}</span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', background: '#f1f5f9', padding: '0.15rem 0.45rem', borderRadius: '0.35rem' }}>
                        จังหวะหายใจ: {d.focusRhythmBpm} bpm
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: d.auraColor, fontWeight: 600, marginTop: '0.15rem' }}>
                      {d.role}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.25rem', fontStyle: 'italic' }}>
                      "{d.bioMessage}"
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PHASE 1: Micro-Declaration (60s Countdown) */}
      {session && session.phase === 'declaration' && (
        <div
          style={{
            background: '#ffffff',
            border: '2px solid #6366f1',
            borderRadius: '1.25rem',
            padding: '2rem',
            boxShadow: '0 8px 30px rgba(99, 102, 241, 0.15)',
            marginBottom: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ display: 'inline-block', background: '#e0e7ff', color: '#4338ca', padding: '0.35rem 0.85rem', borderRadius: '1rem', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.75rem' }}>
            ⏱️ ระยะประกาศเป้าหมายไมโคร (Micro-Declaration Phase): เหลือเวลา {session.phaseSecondsRemaining} วินาที
          </div>

          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e293b', margin: '0 0 0.5rem' }}>
            อะไรคือ "ผลลัพธ์รูปธรรมชิ้นเดียว" ที่จะบอกว่าเซสชันนี้สำเร็จ?
          </h3>
          <p style={{ color: '#64748b', fontSize: '0.9rem', maxWidth: '580px', margin: '0 auto 1.25rem' }}>
            ตามหลักจิตวิทยาของ Focusmate & Flow Club: การเขียนระบุผลลัพธ์ที่วัดผลได้ก่อนเริ่ม ช่วยปิดกั้นความคิดฟุ้งซ่านและกระตุ้นโดพามีนล่วงหน้า
          </p>

          <div style={{ maxWidth: '560px', margin: '0 auto 1.25rem' }}>
            <input
              type="text"
              value={declarationInput}
              onChange={(e) => setDeclarationInput(e.target.value)}
              placeholder="เช่น เขียนร่างโครงสร้าง 2 หน้า / แก้บั๊ก 1 ตัว / อ่าน 5 หน้า"
              style={{
                width: '100%',
                padding: '0.85rem 1rem',
                borderRadius: '0.75rem',
                border: '2px solid #cbd5e1',
                fontSize: '1.05rem',
                textAlign: 'center',
                outline: 'none',
              }}
              autoFocus
            />

            {/* Clarity feedback box */}
            <div
              style={{
                marginTop: '0.75rem',
                padding: '0.65rem 1rem',
                borderRadius: '0.5rem',
                background: clarityEvaluation.score >= 0.7 ? '#ecfdf5' : '#fffbeb',
                border: clarityEvaluation.score >= 0.7 ? '1px solid #10b981' : '1px solid #f59e0b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>{clarityEvaluation.score >= 0.7 ? '✅' : '💡'}</span>
                <span style={{ color: clarityEvaluation.score >= 0.7 ? '#065f46' : '#92400e', fontWeight: 500 }}>
                  {clarityEvaluation.feedback}
                </span>
              </div>
              <span style={{ fontWeight: 700, color: clarityEvaluation.score >= 0.7 ? '#059669' : '#d97706' }}>
                ความชัดเจน: {(clarityEvaluation.score * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={handleConfirmDeclaration}
              style={{
                padding: '0.75rem 1.75rem',
                borderRadius: '0.75rem',
                border: 'none',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
              }}
            >
              ✨ ยืนยันเป้าหมายและเริ่มโฟกัสทันที!
            </button>
            <button
              type="button"
              onClick={handleCancelSession}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '0.75rem',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#64748b',
                cursor: 'pointer',
              }}
            >
              ยกเลิก
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: Deep Flow Chamber (Ambient Split Canvas) */}
      {session && (session.phase === 'deep_flow' || session.phase === 'unstick_rescue') && (
        <div
          style={{
            background: '#0f172a',
            border: '2px solid #334155',
            borderRadius: '1.25rem',
            padding: '1.75rem',
            color: '#f8fafc',
            boxShadow: '0 12px 35px rgba(0,0,0,0.4)',
            marginBottom: '1.5rem',
          }}
        >
          {/* Top Bar inside Chamber */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.4rem' }}>🎧</span>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>ภารกิจที่กำลังโฟกัสเคียงข้างกัน:</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>{session.habitName}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {/* Soundscape mute toggle */}
              <button
                type="button"
                onClick={() => setIsSoundMuted(!isSoundMuted)}
                style={{
                  padding: '0.45rem 0.85rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #334155',
                  background: isSoundMuted ? '#1e293b' : '#312e81',
                  color: isSoundMuted ? '#94a3b8' : '#a5b4fc',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <span>{isSoundMuted ? '🔇' : '🔊'}</span>
                <span>{activeSoundscape.name.split(' ')[0]}</span>
              </button>

              {/* Pause / Resume */}
              <button
                type="button"
                onClick={handlePauseResume}
                style={{
                  padding: '0.45rem 0.85rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #475569',
                  background: session.isPaused ? '#f59e0b' : '#1e293b',
                  color: session.isPaused ? '#000' : '#f8fafc',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {session.isPaused ? '▶️ ดำเนินการต่อ' : '⏸️ พักชั่วคราว'}
              </button>

              {/* Emergency Unstick Button */}
              {session.phase === 'deep_flow' && (
                <button
                  type="button"
                  onClick={handleTriggerUnstick}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #ef4444',
                    background: 'rgba(239, 68, 68, 0.2)',
                    color: '#fca5a5',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🆘 2-Min Unstick (ชะงักงัน)
                </button>
              )}
            </div>
          </div>

          {/* Emergency Unstick Active Alert Banner */}
          {session.phase === 'unstick_rescue' && (
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, rgba(185, 28, 28, 0.25) 100%)',
                border: '2px solid #ef4444',
                borderRadius: '0.85rem',
                padding: '1.25rem',
                marginBottom: '1.5rem',
                textAlign: 'center',
              }}
            >
              <div style={{ color: '#fca5a5', fontWeight: 800, fontSize: '1.1rem', marginBottom: '0.35rem' }}>
                🚨 โปรโตคอลกู้ชีพสมาธิ 2 นาที (Emergency Unstick Window): เหลือ {session.phaseSecondsRemaining}s
              </div>
              <div style={{ color: '#ffffff', fontSize: '1rem', fontWeight: 600, maxWidth: '580px', margin: '0 auto 0.85rem' }}>
                "{unstickPromptCurrent || unstickPrompts[0]}"
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => handleResolveUnstick(true)}
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '0.5rem',
                    border: 'none',
                    background: '#10b981',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✅ ขยับตัวเริ่มสำเร็จแล้ว! กลับสู่ Deep Flow
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveUnstick(false)}
                  style={{
                    padding: '0.55rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #475569',
                    background: '#1e293b',
                    color: '#cbd5e1',
                    cursor: 'pointer',
                  }}
                >
                  ข้ามโปรโตคอลนี้
                </button>
              </div>
            </div>
          )}

          {/* Split Screen Co-Working Canvas */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', alignItems: 'center' }}>
            {/* Left Side: User Focus Portal */}
            <div
              style={{
                background: '#1e293b',
                borderRadius: '1rem',
                padding: '1.5rem',
                border: '1px solid #334155',
                textAlign: 'center',
                position: 'relative',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
                🧑‍💻 สเปซการโฟกัสของคุณ (Your Deep Workspace)
              </div>

              {/* SVG Timer */}
              <div style={{ position: 'relative', width: '190px', height: '190px', margin: '0 auto 1rem' }}>
                <svg width="190" height="190" style={{ transform: 'rotate(-90deg)' }}>
                  <circle
                    cx="95"
                    cy="95"
                    r={timerRadius}
                    stroke="#334155"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="95"
                    cy="95"
                    r={timerRadius}
                    stroke="#6366f1"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={timerCircumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1s linear' }}
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
                    {formatSeconds(session.phaseSecondsRemaining)}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    {session.isPaused ? 'หยุดชั่วคราว' : 'กำลังโฟกัส'}
                  </div>
                </div>
              </div>

              {/* Declared Target Box */}
              <div style={{ background: '#0f172a', borderRadius: '0.5rem', padding: '0.65rem 0.85rem', fontSize: '0.85rem', border: '1px solid #334155' }}>
                <div style={{ color: '#64748b', fontSize: '0.72rem' }}>เป้าหมายไมโครที่ประกาศไว้:</div>
                <div style={{ color: '#e2e8f0', fontWeight: 600, marginTop: '0.15rem' }}>
                  "{session.declaredMicroDeliverable}"
                </div>
              </div>

              {/* MNSI Indicator */}
              <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>
                <span>ความสอดคล้องประสาทกระจก:</span>
                <span style={{ color: '#38bdf8', fontWeight: 700 }}>
                  MNSI: {(session.synchronyIndex * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Right Side: Anima Body Double Presence */}
            <div
              style={{
                background: '#1e293b',
                borderRadius: '1rem',
                padding: '1.5rem',
                border: `1.5px solid ${session.bodyDouble.auraColor}`,
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
                🐾 สหายร่วมสมาธิขนาน (Autonomous Double Presence)
              </div>

              {/* Animated Pulsing Avatar */}
              <div style={{ position: 'relative', width: '130px', height: '130px', margin: '0 auto 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* Breathing circle indicator */}
                <div
                  style={{
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    background: `${session.bodyDouble.auraColor}25`,
                    border: `2px solid ${session.bodyDouble.auraColor}`,
                    animation: `pulse ${60 / session.bodyDouble.focusRhythmBpm}s infinite ease-in-out`,
                  }}
                />
                <div
                  style={{
                    width: '74px',
                    height: '74px',
                    borderRadius: '50%',
                    background: session.bodyDouble.auraColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2.2rem',
                    boxShadow: `0 0 25px ${session.bodyDouble.auraColor}80`,
                    zIndex: 2,
                  }}
                >
                  {session.bodyDouble.avatarIcon}
                </div>
              </div>

              <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#f8fafc' }}>
                {session.bodyDouble.name}
              </div>
              <div style={{ fontSize: '0.82rem', color: session.bodyDouble.auraColor, fontWeight: 600, marginTop: '0.15rem' }}>
                {session.bodyDouble.role}
              </div>

              {/* Current Activity Message */}
              <div style={{ background: '#0f172a', borderRadius: '0.5rem', padding: '0.65rem 0.85rem', fontSize: '0.82rem', marginTop: '0.85rem', border: '1px solid #334155' }}>
                <span style={{ color: '#10b981', marginRight: '0.35rem' }}>●</span>
                <span style={{ color: '#cbd5e1' }}>{session.bodyDouble.currentActivity}</span>
              </div>

              {/* Rhythmic Breathing Guide */}
              <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#94a3b8' }}>
                จังหวะลมหายใจร่วม: {session.bodyDouble.focusRhythmBpm} ครั้ง/นาที (Co-Regulating)
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <button
              type="button"
              onClick={handleFinishSession}
              style={{
                padding: '0.65rem 1.5rem',
                borderRadius: '0.5rem',
                border: '1px solid #475569',
                background: '#1e293b',
                color: '#e2e8f0',
                cursor: 'pointer',
                fontSize: '0.85rem',
              }}
            >
              🚪 สิ้นสุดเซสชันก่อนกำหนดและประเมินผลลัพธ์
            </button>
          </div>
        </div>
      )}

      {/* PHASE 3: Debrief & Celebration */}
      {(session?.phase === 'debrief_celebration' || completedSummary) && (
        <div
          style={{
            background: 'linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%)',
            border: '2px solid #34d399',
            borderRadius: '1.25rem',
            padding: '2rem',
            color: '#ffffff',
            boxShadow: '0 10px 30px rgba(5, 150, 105, 0.3)',
            marginBottom: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🎉 🏆 🌟</div>
          <h3 style={{ fontSize: '1.65rem', fontWeight: 850, margin: '0 0 0.5rem' }}>
            เสร็จสิ้นเซสชันโฟกัสร่วมขนานอย่างงดงาม!
          </h3>
          <p style={{ opacity: 0.9, fontSize: '0.95rem', maxWidth: '580px', margin: '0 auto 1.5rem' }}>
            สมองของเธอสร้างการสอดคล้องประสาทกระจกเงาสำเร็จ ลดอาการผัดวันประกันพรุ่งและเก็บเกี่ยวดินแดนแห่งโฟกัสลึก
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', maxWidth: '640px', margin: '0 auto 1.5rem' }}>
            <div style={{ background: 'rgba(0,0,0,0.25)', padding: '1rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>ระยะเวลาโฟกัส</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>
                {completedSummary?.durationMinutes || session?.targetDurationMinutes} นาที
              </div>
            </div>
            <div style={{ background: 'rgba(0,0,0,0.25)', padding: '1rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>ความสอดคล้องประสาท (MNSI)</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#6ee7b7' }}>
                {(((completedSummary?.mnsiScore || session?.synchronyIndex || 0.85)) * 100).toFixed(0)}%
              </div>
            </div>
            <div style={{ background: 'rgba(0,0,0,0.25)', padding: '1rem', borderRadius: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>ปราณที่ได้รับ (Prana Award)</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#fef08a' }}>
                +{completedSummary?.totalPranaAwarded || session?.pranaEarned} 🔮
              </div>
            </div>
          </div>

          {!completedSummary && (
            <div style={{ maxWidth: '520px', margin: '0 auto 1.25rem' }}>
              <textarea
                value={reflectionInput}
                onChange={(e) => setReflectionInput(e.target.value)}
                placeholder="จดบันทึกสั้นๆ: ความรู้สึก สภาวะสมาธิ หรือสิ่งที่ทำสำเร็จ..."
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  border: '1px solid rgba(255,255,255,0.3)',
                  background: 'rgba(0,0,0,0.2)',
                  color: '#ffffff',
                  fontSize: '0.9rem',
                  resize: 'none',
                  height: '70px',
                }}
              />
            </div>
          )}

          <div>
            {!completedSummary ? (
              <button
                type="button"
                onClick={handleFinishSession}
                style={{
                  padding: '0.85rem 2rem',
                  borderRadius: '0.75rem',
                  border: 'none',
                  background: '#ffffff',
                  color: '#065f46',
                  fontWeight: 800,
                  fontSize: '1rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                }}
              >
                🎁 รับปราณและบันทึกลงหอเกียรติยศโฟกัส
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCompletedSummary(null)}
                style={{
                  padding: '0.75rem 1.75rem',
                  borderRadius: '0.75rem',
                  border: 'none',
                  background: '#ffffff',
                  color: '#065f46',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                เสร็จสิ้น / เริ่มเซสชันใหม่
              </button>
            )}
          </div>
        </div>
      )}

      {/* Historical Ledger Cards */}
      {sessionHistory.length > 0 && !session && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem', padding: '1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '1.15rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>📜</span> ประวัติเซสชันโฟกัสเคียงข้าง (Flow History & MNSI Ledger)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {sessionHistory.slice(0, 5).map((item, idx) => (
              <div
                key={item.sessionId || idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.65rem',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.9rem' }}>
                    {item.habitName} ({item.durationMinutes} นาที)
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '0.15rem' }}>
                    เป้าหมาย: "{item.declaredTarget}"
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>ความสอดคล้อง: </span>
                    <span style={{ fontWeight: 700, color: '#059669', fontSize: '0.85rem' }}>
                      {(item.mnsiScore * 100).toFixed(0)}%
                    </span>
                  </div>
                  <span
                    style={{
                      background: item.flowIntegrityRating === 'unbroken' ? '#dcfce7' : item.flowIntegrityRating === 'rescued' ? '#fef3c7' : '#fee2e2',
                      color: item.flowIntegrityRating === 'unbroken' ? '#166534' : item.flowIntegrityRating === 'rescued' ? '#92400e' : '#991b1b',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.5rem',
                      borderRadius: '0.35rem',
                    }}
                  >
                    {item.flowIntegrityRating === 'unbroken' ? '🏆 ไม่ขาดตอน' : item.flowIntegrityRating === 'rescued' ? '🛡️ กู้ชีพสำเร็จ' : '⚠️ ขัดจังหวะ'}
                  </span>
                  <span style={{ fontWeight: 700, color: '#f59e0b', fontSize: '0.85rem' }}>
                    +{item.totalPranaAwarded} 🔮
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
