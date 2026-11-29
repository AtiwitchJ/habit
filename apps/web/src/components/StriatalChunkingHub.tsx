import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  calculateChunkAutomaticityIndex,
  determineCrystallizationStatus,
  calculateBoundaryBracketingStrength,
  diagnoseStepBottlenecks,
  createDefaultStriatalChunk,
  startChunkExecutionSession,
  advanceChunkSessionStep,
  pauseChunkSession,
  resumeChunkSession,
  completeChunkSession,
  getPrebuiltStriatalChunks,
  type StriatalHabitChunk,
  type ChunkExecutionSessionState,
  type BottleneckDiagnosticResult,
  type ChunkSessionSummary,
  type CrystallizationStatus,
  type SensoryCueModality,
} from '@habit/core/striatalChunking';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface StriatalChunkingHubProps {
  userPrana: number;
  habits?: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEYS = {
  CHUNKS: 'habit_striatal_chunks_v1',
  SESSIONS: 'habit_striatal_sessions_v1',
};

// Web Audio API helper for ambient acoustic cues
function playAcousticChime(type: 'chime' | 'singing_bowl' | 'zen_gong' | 'temple_bell' | 'woodblock' = 'chime') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'singing_bowl') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(432, now);
      osc.frequency.exponentialRampToValueAtTime(436, now + 1.8);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
      osc.start(now);
      osc.stop(now + 2.5);
    } else if (type === 'zen_gong') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(216, now);
      osc.frequency.exponentialRampToValueAtTime(108, now + 2.2);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
      osc.start(now);
      osc.stop(now + 3.0);
    } else if (type === 'woodblock') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      // standard chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, now); // Solfeggio 528Hz Love/DNA frequency
      osc.frequency.exponentialRampToValueAtTime(1056, now + 0.8);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.start(now);
      osc.stop(now + 1.8);
    }
  } catch {
    // Audio context not allowed or failed, fail silently
  }
}

export const StriatalChunkingHub: React.FC<StriatalChunkingHubProps> = ({
  userPrana,
  onAwardPrana,
  onSyncNotification,
}) => {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    'chunks_crystal' | 'live_runner' | 'bottleneck_diagnostics' | 'chunk_architect'
  >('chunks_crystal');

  // Chunks State
  const [chunks, setChunks] = useState<StriatalHabitChunk[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CHUNKS);
      if (stored) return JSON.parse(stored);
    } catch {}
    return getPrebuiltStriatalChunks();
  });

  // Selected Chunk
  const [selectedChunkId, setSelectedChunkId] = useState<string>(
    chunks[0]?.id ?? 'chunk_morning_neuro_ignition'
  );

  // Active Execution Session
  const [activeSession, setActiveSession] = useState<ChunkExecutionSessionState | null>(null);

  // Session History
  const [sessionHistory, setSessionHistory] = useState<ChunkSessionSummary[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  });

  // Latest completion celebration summary
  const [celebrationSummary, setCelebrationSummary] = useState<ChunkSessionSummary | null>(null);

  // Auto-advance Hands-Free Mode
  const [handsFreeMode, setHandsFreeMode] = useState<boolean>(true);
  const [audioFeedback, setAudioFeedback] = useState<boolean>(true);

  // Architect Form State
  const [architectNameTh, setArchitectNameTh] = useState('');
  const [architectNameEn, setArchitectNameEn] = useState('');
  const [architectCategory, setArchitectCategory] = useState<StriatalHabitChunk['category']>('custom');
  const [architectCueTh, setArchitectCueTh] = useState('');
  const [architectModality, setArchitectModality] = useState<SensoryCueModality>('tactile');
  const [architectOnsetFriction, setArchitectOnsetFriction] = useState(3);
  const [architectRewardTh, setArchitectRewardTh] = useState('');
  const [architectRewardYield, setArchitectRewardYield] = useState(35);
  const [architectSteps, setArchitectSteps] = useState<
    Array<{ titleTh: string; duration: number; transitionCue: string }>
  >([
    { titleTh: 'ก้าวแรกของการกระทำ', duration: 60, transitionCue: 'เริ่มทันที' },
    { titleTh: 'ภารกิจย่อยลำดับสอง', duration: 120, transitionCue: 'วางสิ่งเดิมลง' },
  ]);

  // Save Chunks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHUNKS, JSON.stringify(chunks));
    } catch {}
  }, [chunks]);

  // Save Sessions to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessionHistory));
    } catch {}
  }, [sessionHistory]);

  const selectedChunk = useMemo(() => {
    return chunks.find((c) => c.id === selectedChunkId) ?? chunks[0];
  }, [chunks, selectedChunkId]);

  // Session timer hook
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!activeSession || activeSession.phase !== 'running_step') {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = window.setInterval(() => {
      setActiveSession((prev) => {
        if (!prev || prev.phase !== 'running_step') return prev;
        const now = Date.now();
        const stepElapsed = Math.round((now - prev.stepStartedAt) / 1000);
        const totalElapsed = Math.round((now - prev.sessionStartedAt) / 1000);

        // Check for hands-free auto advance
        if (selectedChunk && prev.isHandsFreeAutoAdvance) {
          const currentStep = selectedChunk.microActions[prev.currentStepIndex];
          if (currentStep && stepElapsed >= currentStep.expectedDurationSeconds) {
            if (audioFeedback) playAcousticChime('woodblock');
            const { nextSession } = advanceChunkSessionStep(prev, selectedChunk, now);
            return nextSession;
          }
        }

        return {
          ...prev,
          stepElapsedSeconds: stepElapsed,
          totalSessionElapsedSeconds: totalElapsed,
        };
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeSession, selectedChunk, audioFeedback]);

  // Start Session handler
  const handleStartSession = (chunk: StriatalHabitChunk) => {
    if (audioFeedback) playAcousticChime('singing_bowl');
    const newSession = startChunkExecutionSession(chunk, {
      handsFreeAutoAdvance: handsFreeMode,
      audioCueVolume: 0.8,
      nowMs: Date.now(),
    });
    setActiveSession(newSession);
    setSelectedChunkId(chunk.id);
    setActiveTab('live_runner');
  };

  // Step Advance handler
  const handleAdvanceStep = () => {
    if (!activeSession || !selectedChunk) return;
    if (audioFeedback) playAcousticChime('chime');

    const { nextSession } = advanceChunkSessionStep(activeSession, selectedChunk, Date.now());
    setActiveSession(nextSession);
  };

  // Pause / Resume handler
  const handleTogglePause = () => {
    if (!activeSession) return;
    if (activeSession.phase === 'paused') {
      setActiveSession(resumeChunkSession(activeSession));
    } else if (activeSession.phase === 'running_step') {
      setActiveSession(pauseChunkSession(activeSession));
    }
  };

  // Complete and Latch Session handler
  const handleCompleteSession = () => {
    if (!activeSession || !selectedChunk) return;
    if (audioFeedback) {
      playAcousticChime(selectedChunk.endBracketLatch.celebrationSoundCue ?? 'singing_bowl');
    }

    const { updatedChunk, summary } = completeChunkSession(activeSession, selectedChunk, Date.now());

    // Update chunks state
    setChunks((prev) => prev.map((c) => (c.id === updatedChunk.id ? updatedChunk : c)));
    setSessionHistory((prev) => [summary, ...prev.slice(0, 49)]);
    setCelebrationSummary(summary);
    setActiveSession(null);

    // Award Prana
    onAwardPrana(summary.pranaAwarded);
    if (onSyncNotification) {
      onSyncNotification(
        `💎 ผนึกวงจรสำเร็จ! ได้รับ +${summary.pranaAwarded} Prana (CAI อัตโนมัติ: ${(summary.newCAI * 100).toFixed(1)}%)`
      );
    }
  };

  // Helper for crystallization badge style
  const getStatusBadge = (status: CrystallizationStatus) => {
    switch (status) {
      case 'crystallized_chunk':
        return {
          label: '💎 ผลึกอัตโนมัติสมบูรณ์ (Crystallized Chunk)',
          bg: '#10b98120',
          border: '#10b981',
          text: '#10b981',
        };
      case 'assembling_sequence':
        return {
          label: '⚡ กำลังประกอบร่างวงจร (Assembling Sequence)',
          bg: '#f59e0b20',
          border: '#f59e0b',
          text: '#f59e0b',
        };
      case 'fragmented_deliberate':
      default:
        return {
          label: '🧠 กิจวัตรแยกส่วน/ต้องไตร่ตรอง (Fragmented Deliberate)',
          bg: '#6366f120',
          border: '#6366f1',
          text: '#818cf8',
        };
    }
  };

  // Create Custom Chunk Form Submit
  const handleCreateCustomChunk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!architectNameTh.trim()) return;

    const newId = `chunk_custom_${Date.now()}`;
    const newChunk = createDefaultStriatalChunk({
      id: newId,
      chunkNameTh: architectNameTh,
      chunkNameEn: architectNameEn || architectNameTh,
      category: architectCategory,
      startBracketAnchor: {
        sensoryCueTh: architectCueTh || 'เริ่มเมื่อสัมผัสจุดสตาร์ต',
        sensoryCueEn: 'Start Cue Anchor',
        cueModality: architectModality,
        onsetFrictionScore: architectOnsetFriction,
      },
      microActions: architectSteps.map((s, idx) => ({
        stepId: `step_${idx + 1}`,
        titleTh: s.titleTh,
        titleEn: `Step ${idx + 1}`,
        expectedDurationSeconds: s.duration,
        isBottleneck: false,
        transitionCueTh: s.transitionCue,
      })),
      endBracketLatch: {
        consolidationRewardTh: architectRewardTh || 'รับรู้ความสำเร็จแห่งกิจวัตร',
        consolidationRewardEn: 'Consolidation Closure Reward',
        dopamineLatchStrength: 8,
        pranaConsolidationYield: architectRewardYield,
        celebrationSoundCue: 'singing_bowl',
      },
    });

    setChunks((prev) => [newChunk, ...prev]);
    setSelectedChunkId(newId);
    setActiveTab('chunks_crystal');
    if (onSyncNotification) {
      onSyncNotification(`✨ สร้างวงจรประสาท '${architectNameTh}' สำเร็จเรียบร้อย`);
    }

    // Reset Form
    setArchitectNameTh('');
    setArchitectNameEn('');
    setArchitectCueTh('');
    setArchitectRewardTh('');
  };

  return (
    <div
      style={{
        padding: '24px',
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        borderRadius: '16px',
        border: '1px solid #1e293b',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
        fontFamily: "'Nunito', 'Fredoka', sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #334155',
          paddingBottom: '18px',
          marginBottom: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '28px' }}>🧬</span>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#e2e8f0' }}>
              Striatal Task-Bracketing & Basal Ganglia Motor Chunking
            </h2>
            <span
              style={{
                fontSize: '11px',
                padding: '4px 8px',
                borderRadius: '999px',
                backgroundColor: '#3b82f620',
                color: '#60a5fa',
                border: '1px solid #3b82f640',
                fontWeight: 700,
              }}
            >
              Ann Graybiel MIT Model
            </span>
          </div>
          <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#94a3b8' }}>
            แปลงพฤติกรรมหลายขั้นตอนให้กลายเป็น <strong>"ก้อนคำสั่งอัตโนมัติก้อนเดียว (Motor Chunk)"</strong> ในสมองส่วน Striatum
            ปลดปล่อยสมองส่วนหน้าให้เป็นอิสระ ปราศจากความฝืดของการตัดสินใจ
          </p>
        </div>

        {/* Global Controls & Prana */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => {
              setAudioFeedback(!audioFeedback);
              if (!audioFeedback) playAcousticChime('chime');
            }}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #475569',
              backgroundColor: audioFeedback ? '#1e293b' : '#0f172a',
              color: audioFeedback ? '#38bdf8' : '#64748b',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            {audioFeedback ? '🔔 เสียงกระดิ่งชี้นำ: เปิด' : '🔕 เสียง: ปิด'}
          </button>
          <div
            style={{
              backgroundColor: '#1e293b',
              padding: '6px 14px',
              borderRadius: '12px',
              border: '1px solid #3b82f650',
              textAlign: 'right',
            }}
          >
            <div style={{ fontSize: '11px', color: '#94a3b8' }}>พลังปราณสะสม</div>
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#38bdf8' }}>
              💎 {userPrana.toLocaleString()} Prana
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('chunks_crystal')}
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'chunks_crystal' ? '1px solid #38bdf8' : '1px solid #334155',
            backgroundColor: activeTab === 'chunks_crystal' ? '#0284c725' : '#1e293b',
            color: activeTab === 'chunks_crystal' ? '#38bdf8' : '#94a3b8',
            fontWeight: 700,
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>💎</span> ผลึกวงจรประสาท ({chunks.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('live_runner')}
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'live_runner' ? '1px solid #10b981' : '1px solid #334155',
            backgroundColor: activeTab === 'live_runner' ? '#10b98125' : '#1e293b',
            color: activeTab === 'live_runner' ? '#10b981' : '#94a3b8',
            fontWeight: 700,
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>⏱️</span> รันเนอร์อัตโนมัติ Hands-Free
          {activeSession && (
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#10b981',
                boxShadow: '0 0 8px #10b981',
              }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('bottleneck_diagnostics')}
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'bottleneck_diagnostics' ? '1px solid #f59e0b' : '1px solid #334155',
            backgroundColor: activeTab === 'bottleneck_diagnostics' ? '#f59e0b25' : '#1e293b',
            color: activeTab === 'bottleneck_diagnostics' ? '#f59e0b' : '#94a3b8',
            fontWeight: 700,
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>🔍</span> ตรวจวินิจฉัยคอขวดความฝืด
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chunk_architect')}
          style={{
            padding: '10px 18px',
            borderRadius: '10px',
            border: activeTab === 'chunk_architect' ? '1px solid #a855f7' : '1px solid #334155',
            backgroundColor: activeTab === 'chunk_architect' ? '#a855f725' : '#1e293b',
            color: activeTab === 'chunk_architect' ? '#c084fc' : '#94a3b8',
            fontWeight: 700,
            fontSize: '14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>🛠️</span> สถาปัตย์วงจรใหม่ (Architect)
        </button>
      </div>

      {/* Tab 1: Chunks Crystal Overview */}
      {activeTab === 'chunks_crystal' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
          {chunks.map((chunk) => {
            const badge = getStatusBadge(chunk.crystallizationStatus);
            const bracketingStrength = calculateBoundaryBracketingStrength(
              chunk.startBracketAnchor,
              chunk.endBracketLatch
            );
            const isSelected = chunk.id === selectedChunkId;

            return (
              <div
                key={chunk.id}
                style={{
                  backgroundColor: '#1e293b',
                  borderRadius: '14px',
                  border: isSelected ? '2px solid #38bdf8' : '1px solid #334155',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  boxShadow: isSelected ? '0 0 20px rgba(56, 189, 248, 0.2)' : 'none',
                }}
              >
                {/* Chunk Top Meta */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#f1f5f9' }}>
                      {chunk.chunkNameTh}
                    </h3>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                      {chunk.chunkNameEn}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      backgroundColor: badge.bg,
                      color: badge.text,
                      border: `1px solid ${badge.border}`,
                      fontWeight: 700,
                    }}
                  >
                    {badge.label}
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
                  {chunk.descriptionTh}
                </p>

                {/* Ann Graybiel Task-Bracketing Visualizer */}
                <div
                  style={{
                    backgroundColor: '#0f172a',
                    padding: '14px',
                    borderRadius: '10px',
                    border: '1px solid #334155',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', marginBottom: '8px' }}>
                    โครงสร้างขอบประสาท STRIATAL TASK-BRACKET:
                  </div>

                  {/* Start Anchor */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 10px',
                      backgroundColor: '#1e293b',
                      borderRadius: '8px',
                      borderLeft: '4px solid #38bdf8',
                      marginBottom: '6px',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ fontSize: '14px' }}>🟢</span>
                    <div style={{ flex: 1 }}>
                      <strong style={{ color: '#38bdf8' }}>Start Anchor:</strong> {chunk.startBracketAnchor.sensoryCueTh}
                    </div>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                      แรงเสียดทาน: {chunk.startBracketAnchor.onsetFrictionScore}/10
                    </span>
                  </div>

                  {/* Motor Chunk Sub-actions */}
                  <div
                    style={{
                      padding: '8px 12px',
                      backgroundColor: '#1e293b60',
                      borderRadius: '8px',
                      borderLeft: '4px solid #818cf8',
                      marginBottom: '6px',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: '#a5b4fc', marginBottom: '4px', fontWeight: 700 }}>
                      ⚡ Motor Chunk ({chunk.microActions.length} การกระทำต่อเนื่อง):
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {chunk.microActions.map((step, idx) => (
                        <div
                          key={step.stepId}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '12px',
                            color: '#e2e8f0',
                          }}
                        >
                          <span>
                            {idx + 1}. {step.titleTh}
                          </span>
                          <span style={{ color: '#94a3b8', fontSize: '11px' }}>
                            {Math.round(step.expectedDurationSeconds / 60)} นาที
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* End Latch */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 10px',
                      backgroundColor: '#1e293b',
                      borderRadius: '8px',
                      borderLeft: '4px solid #f59e0b',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ fontSize: '14px' }}>🔒</span>
                    <div style={{ flex: 1 }}>
                      <strong style={{ color: '#fbbf24' }}>End Latch:</strong> {chunk.endBracketLatch.consolidationRewardTh}
                    </div>
                    <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                      +{chunk.endBracketLatch.pranaConsolidationYield} Prana
                    </span>
                  </div>
                </div>

                {/* Metrics Bar */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', textAlign: 'center' }}>
                  <div style={{ backgroundColor: '#0f172a', padding: '8px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>ดัชนีอัตโนมัติ (CAI)</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#10b981' }}>
                      {(chunk.chunkAutomaticityIndex * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div style={{ backgroundColor: '#0f172a', padding: '8px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>ความแน่นหนาขอบ</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#38bdf8' }}>
                      {(bracketingStrength * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div style={{ backgroundColor: '#0f172a', padding: '8px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>ทำสำเร็จต่อเนื่อง</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#f59e0b' }}>
                      🔥 {chunk.consecutiveCompletions} ครั้ง
                    </div>
                  </div>
                </div>

                {/* Action CTA */}
                <button
                  type="button"
                  onClick={() => handleStartSession(chunk)}
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.2s',
                  }}
                >
                  <span>🚀</span> เริ่มต้นรันวงจรประสาทนี้ทันที
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Live Hands-Free Routine Runner */}
      {activeTab === 'live_runner' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Active Chunk Banner */}
          <div
            style={{
              backgroundColor: '#1e293b',
              padding: '20px',
              borderRadius: '16px',
              border: '1px solid #334155',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 700 }}>
                กำลังประมวลผลวงจร:
              </div>
              <h3 style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: 800, color: '#f8fafc' }}>
                {selectedChunk.chunkNameTh}
              </h3>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  color: '#cbd5e1',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={handsFreeMode}
                  onChange={(e) => {
                    setHandsFreeMode(e.target.checked);
                    if (activeSession) {
                      setActiveSession({ ...activeSession, isHandsFreeAutoAdvance: e.target.checked });
                    }
                  }}
                />
                <span>โหมดข้ามขั้นตอนอัตโนมัติ (Hands-Free Zero-Touch)</span>
              </label>

              {!activeSession && (
                <button
                  type="button"
                  onClick={() => handleStartSession(selectedChunk)}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '10px',
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '14px',
                  }}
                >
                  ▶ เริ่มต้นรันเนอร์
                </button>
              )}
            </div>
          </div>

          {/* Live Runner Stage */}
          {activeSession ? (
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '36px',
                borderRadius: '20px',
                border: '2px solid #38bdf8',
                boxShadow: '0 0 30px rgba(56, 189, 248, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '24px',
              }}
            >
              {/* Session Phase Indicator */}
              {activeSession.phase === 'start_anchor_priming' && (
                <div style={{ maxWidth: '540px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '12px' }}>🟢</div>
                  <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#38bdf8', margin: '0 0 10px 0' }}>
                    เตรียมสัมผัสจุดสตาร์ต (Start-Bracket Inflow Anchor)
                  </h3>
                  <div
                    style={{
                      padding: '16px',
                      backgroundColor: '#1e293b',
                      borderRadius: '12px',
                      border: '1px solid #334155',
                      fontSize: '15px',
                      color: '#f8fafc',
                      marginBottom: '16px',
                      lineHeight: '1.6',
                    }}
                  >
                    "{selectedChunk.startBracketAnchor.sensoryCueTh}"
                  </div>
                  <p style={{ fontSize: '13px', color: '#94a3b8' }}>
                    สัมผัสจุดเริ่มต้นแล้วหายใจเข้าลึก 1 ครั้ง จากนั้นกดก้าวแรกเพื่อปล่อยให้ Striatum ทำงานแบบ Autopilot
                  </p>
                  <button
                    type="button"
                    onClick={handleAdvanceStep}
                    style={{
                      marginTop: '12px',
                      padding: '14px 28px',
                      borderRadius: '12px',
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: '16px',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    ✨ สัมผัสแล้ว เริ่มก้าวแรกทันที!
                  </button>
                </div>
              )}

              {activeSession.phase === 'running_step' && (
                <div style={{ width: '100%', maxWidth: '640px' }}>
                  <div style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '6px' }}>
                    ขั้นตอนที่ {activeSession.currentStepIndex + 1} จาก {selectedChunk.microActions.length}
                  </div>
                  <h3 style={{ fontSize: '26px', fontWeight: 800, color: '#f8fafc', margin: '0 0 16px 0' }}>
                    {selectedChunk.microActions[activeSession.currentStepIndex]?.titleTh}
                  </h3>

                  {/* Circular Timer / Countdown Display */}
                  <div
                    style={{
                      width: '180px',
                      height: '180px',
                      borderRadius: '50%',
                      margin: '0 auto 20px auto',
                      border: '8px solid #1e293b',
                      borderTopColor: '#38bdf8',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#1e293b40',
                    }}
                  >
                    <div style={{ fontSize: '38px', fontWeight: 900, color: '#38bdf8' }}>
                      {Math.max(
                        0,
                        (selectedChunk.microActions[activeSession.currentStepIndex]?.expectedDurationSeconds ?? 60) -
                          activeSession.stepElapsedSeconds
                      )}
                      s
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                      เวลาสะสม: {activeSession.stepElapsedSeconds}s
                    </div>
                  </div>

                  {/* Transition Cue */}
                  <div
                    style={{
                      padding: '12px 18px',
                      backgroundColor: '#1e293b',
                      borderRadius: '10px',
                      fontSize: '13px',
                      color: '#a5b4fc',
                      border: '1px solid #4338ca50',
                      marginBottom: '20px',
                    }}
                  >
                    💡 <strong>จุดเชื่อมประสาทถัดไป (Transition Cue):</strong>{' '}
                    {selectedChunk.microActions[activeSession.currentStepIndex]?.transitionCueTh ??
                      'ก้าวสู่ขั้นตอนถัดไปทันที'}
                  </div>

                  {/* Step Control Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '14px' }}>
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      style={{
                        padding: '12px 20px',
                        borderRadius: '10px',
                        border: '1px solid #475569',
                        backgroundColor: '#1e293b',
                        color: '#cbd5e1',
                        fontSize: '14px',
                        cursor: 'pointer',
                      }}
                    >
                      ⏸️ พักชั่วคราว
                    </button>
                    <button
                      type="button"
                      onClick={handleAdvanceStep}
                      style={{
                        padding: '12px 28px',
                        borderRadius: '10px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '15px',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      ⏩ ขั้นตอนถัดไป ({activeSession.currentStepIndex + 1}/{selectedChunk.microActions.length})
                    </button>
                  </div>
                </div>
              )}

              {activeSession.phase === 'paused' && (
                <div>
                  <div style={{ fontSize: '48px', marginBottom: '8px' }}>⏸️</div>
                  <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#f59e0b' }}>
                    วงจรประสาทหยุดชั่วคราว
                  </h3>
                  <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '20px' }}>
                    ระบบกำลังรักษาตำแหน่งในวงจร กดดำเนินการต่อเพื่อกลับสู่สภาวะ Autopilot
                  </p>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    style={{
                      padding: '12px 28px',
                      borderRadius: '10px',
                      backgroundColor: '#10b981',
                      color: '#ffffff',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    ▶ ดำเนินการต่อ
                  </button>
                </div>
              )}

              {activeSession.phase === 'end_latch_consolidation' && (
                <div style={{ maxWidth: '540px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '12px' }}>🔒✨</div>
                  <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#fbbf24', margin: '0 0 10px 0' }}>
                    ปิดผนึกวงจรประสาท (End-Bracket Dopamine Latch)
                  </h3>
                  <div
                    style={{
                      padding: '18px',
                      backgroundColor: '#1e293b',
                      borderRadius: '12px',
                      border: '1px solid #fbbf2440',
                      fontSize: '16px',
                      color: '#f8fafc',
                      marginBottom: '16px',
                      lineHeight: '1.6',
                    }}
                  >
                    "{selectedChunk.endBracketLatch.consolidationRewardTh}"
                  </div>
                  <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '20px' }}>
                    การทำวงจรให้เสร็จสมบูรณ์ส่งสัญญาณโดปามีนสู่ Striatum เพื่อผนึกพฤติกรรมนี้เข้าสู่ความจำถาวร
                  </p>
                  <button
                    type="button"
                    onClick={handleCompleteSession}
                    style={{
                      padding: '14px 32px',
                      borderRadius: '12px',
                      backgroundColor: '#f59e0b',
                      color: '#0f172a',
                      fontWeight: 900,
                      fontSize: '16px',
                      border: 'none',
                      cursor: 'pointer',
                      boxShadow: '0 0 20px rgba(245, 158, 11, 0.4)',
                    }}
                  >
                    💎 เก็บเกี่ยวปราณ +{selectedChunk.endBracketLatch.pranaConsolidationYield} Prana & บันทึกผลึก
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                backgroundColor: '#1e293b40',
                padding: '40px',
                borderRadius: '16px',
                border: '1px dashed #334155',
                textAlign: 'center',
                color: '#94a3b8',
              }}
            >
              <div style={{ fontSize: '40px', marginBottom: '10px' }}>🧘</div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#e2e8f0' }}>
                ยังไม่มีการรันวงจรในขณะนี้
              </h4>
              <p style={{ margin: '0 0 16px 0', fontSize: '13px' }}>
                เลือกวงจรจากรายการด้านล่างแล้วกดปุ่มรันเพื่อเข้าสู่การเคลื่อนไหวไร้แรงเสียดทาน
              </p>
              <button
                type="button"
                onClick={() => handleStartSession(selectedChunk)}
                style={{
                  padding: '10px 24px',
                  borderRadius: '10px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                🚀 เริ่มรัน '{selectedChunk.chunkNameTh}'
              </button>
            </div>
          )}

          {/* Celebration Modal / Banner */}
          {celebrationSummary && (
            <div
              style={{
                backgroundColor: '#10b98115',
                border: '1px solid #10b981',
                padding: '20px',
                borderRadius: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: '13px', color: '#10b981', fontWeight: 700 }}>
                  🎉 ปิดผนึกวงจรสำเร็จ! (Consolidation Completed)
                </div>
                <div style={{ fontSize: '14px', color: '#f8fafc', marginTop: '4px' }}>
                  ใช้เวลารวม {celebrationSummary.totalDurationSeconds} วินาที | ดัชนีอัตโนมัติเพิ่มเป็น{' '}
                  <strong>{(celebrationSummary.newCAI * 100).toFixed(1)}%</strong> | ได้รับ +
                  {celebrationSummary.pranaAwarded} Prana
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCelebrationSummary(null)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  backgroundColor: '#1e293b',
                  color: '#cbd5e1',
                  border: '1px solid #475569',
                  cursor: 'pointer',
                }}
              >
                ปิดหน้าต่าง
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Micro-Friction Bottleneck Diagnostics */}
      {activeTab === 'bottleneck_diagnostics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              backgroundColor: '#1e293b',
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid #334155',
            }}
          >
            <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
              เลือกวิเคราะห์วงจร:
            </div>
            <select
              value={selectedChunkId}
              onChange={(e) => setSelectedChunkId(e.target.value)}
              style={{
                padding: '10px',
                borderRadius: '8px',
                backgroundColor: '#0f172a',
                color: '#f8fafc',
                border: '1px solid #475569',
                fontSize: '14px',
                width: '100%',
                maxWidth: '480px',
              }}
            >
              {chunks.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.chunkNameTh} (CAI: {(c.chunkAutomaticityIndex * 100).toFixed(0)}%)
                </option>
              ))}
            </select>
          </div>

          {/* Diagnostic Step List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {diagnoseStepBottlenecks(selectedChunk.microActions, {}).map((diag, idx) => (
              <div
                key={diag.stepId}
                style={{
                  backgroundColor: '#1e293b',
                  padding: '18px',
                  borderRadius: '12px',
                  borderLeft:
                    diag.severity === 'critical_bottleneck'
                      ? '5px solid #ef4444'
                      : diag.severity === 'mild_drag'
                      ? '5px solid #f59e0b'
                      : '5px solid #10b981',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ maxWidth: '80%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '16px', fontWeight: 800, color: '#f8fafc' }}>
                      {idx + 1}. {diag.stepTitleTh}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor:
                          diag.severity === 'critical_bottleneck'
                            ? '#ef444420'
                            : diag.severity === 'mild_drag'
                            ? '#f59e0b20'
                            : '#10b98120',
                        color:
                          diag.severity === 'critical_bottleneck'
                            ? '#ef4444'
                            : diag.severity === 'mild_drag'
                            ? '#f59e0b'
                            : '#10b981',
                        fontWeight: 700,
                      }}
                    >
                      {diag.severity === 'critical_bottleneck'
                        ? 'คอขวดวิกฤต'
                        : diag.severity === 'mild_drag'
                        ? 'ความฝืดชั่วขณะ'
                        : 'ความเร็วปกติ'}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
                    {diag.refactoringSuggestionTh}
                  </p>
                </div>

                <div style={{ textAlign: 'right', minWidth: '100px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>เวลาคาดหมาย</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: '#e2e8f0' }}>
                    {diag.expectedDuration} วินาที
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Chunk Architect (Create Custom Chunk) */}
      {activeTab === 'chunk_architect' && (
        <form
          onSubmit={handleCreateCustomChunk}
          style={{
            backgroundColor: '#1e293b',
            padding: '24px',
            borderRadius: '16px',
            border: '1px solid #334155',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#c084fc' }}>
            🛠️ สร้างวงจรประสาทอัตโนมัติก้อนใหม่ (Neuro-Chunk Architect)
          </h3>

          {/* Names */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
                ชื่อวงจรกิจวัตร (ภาษาไทย) *
              </label>
              <input
                type="text"
                required
                placeholder="เช่น รูทีนก่อนนอนแบบลดแสงสีฟ้า"
                value={architectNameTh}
                onChange={(e) => setArchitectNameTh(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid #475569',
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
                ชื่อวงจร (English)
              </label>
              <input
                type="text"
                placeholder="e.g. Night Melatonin Optimization"
                value={architectNameEn}
                onChange={(e) => setArchitectNameEn(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: '#0f172a',
                  color: '#f8fafc',
                  border: '1px solid #475569',
                }}
              />
            </div>
          </div>

          {/* Start Anchor */}
          <div style={{ padding: '16px', backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155' }}>
            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#38bdf8' }}>
              🟢 ขอบเริ่มต้น (Start-Bracket Anchor)
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  สัญญาณประสาทรับรู้ (Sensory Cue)
                </label>
                <input
                  type="text"
                  placeholder="เช่น สัมผัสน้ำล้างหน้า / ใส่หูฟัง"
                  value={architectCueTh}
                  onChange={(e) => setArchitectCueTh(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    border: '1px solid #475569',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  ประสาทสัมผัส
                </label>
                <select
                  value={architectModality}
                  onChange={(e) => setArchitectModality(e.target.value as SensoryCueModality)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    border: '1px solid #475569',
                  }}
                >
                  <option value="tactile">ผิวกาย (Tactile)</option>
                  <option value="visual">การมองเห็น (Visual)</option>
                  <option value="auditory">การได้ยิน (Auditory)</option>
                  <option value="temporal">เวลา (Temporal)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  แรงเสียดทาน (1-10)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={architectOnsetFriction}
                  onChange={(e) => setArchitectOnsetFriction(Number(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    border: '1px solid #475569',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Micro Actions */}
          <div style={{ padding: '16px', backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h4 style={{ margin: 0, fontSize: '14px', color: '#818cf8' }}>
                ⚡ ก้อนการกระทำย่อย (Motor Chunk Steps)
              </h4>
              <button
                type="button"
                onClick={() =>
                  setArchitectSteps([
                    ...architectSteps,
                    { titleTh: `ขั้นตอนที่ ${architectSteps.length + 1}`, duration: 90, transitionCue: 'เริ่มทันที' },
                  ])
                }
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  backgroundColor: '#4338ca',
                  color: '#ffffff',
                  fontSize: '12px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                + เพิ่มขั้นตอน
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {architectSteps.map((step, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr auto', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={step.titleTh}
                    onChange={(e) => {
                      const updated = [...architectSteps];
                      updated[idx].titleTh = e.target.value;
                      setArchitectSteps(updated);
                    }}
                    placeholder="ชื่อการกระทำ"
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      backgroundColor: '#1e293b',
                      color: '#f8fafc',
                      border: '1px solid #475569',
                    }}
                  />
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={step.duration}
                    onChange={(e) => {
                      const updated = [...architectSteps];
                      updated[idx].duration = Number(e.target.value);
                      setArchitectSteps(updated);
                    }}
                    placeholder="วินาที"
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      backgroundColor: '#1e293b',
                      color: '#f8fafc',
                      border: '1px solid #475569',
                    }}
                  />
                  <input
                    type="text"
                    value={step.transitionCue}
                    onChange={(e) => {
                      const updated = [...architectSteps];
                      updated[idx].transitionCue = e.target.value;
                      setArchitectSteps(updated);
                    }}
                    placeholder="จุดเชื่อมต่อไป (Transition Cue)"
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      backgroundColor: '#1e293b',
                      color: '#f8fafc',
                      border: '1px solid #475569',
                    }}
                  />
                  {architectSteps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setArchitectSteps(architectSteps.filter((_, i) => i !== idx))}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        backgroundColor: '#ef444420',
                        color: '#ef4444',
                        border: '1px solid #ef4444',
                        cursor: 'pointer',
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* End Latch */}
          <div style={{ padding: '16px', backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155' }}>
            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#fbbf24' }}>
              🔒 ขอบปิดผนึกรางวัล (End-Bracket Latch)
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  รางวัลปิดผนึกทางความรู้สึก (Consolidation Reward)
                </label>
                <input
                  type="text"
                  placeholder="เช่น จิบชาร้อน / หายใจโล่งอก / แตะมือฉลอง"
                  value={architectRewardTh}
                  onChange={(e) => setArchitectRewardTh(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    border: '1px solid #475569',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                  ผลตอบแทนปราณ (Prana Yield)
                </label>
                <input
                  type="number"
                  min={20}
                  max={60}
                  value={architectRewardYield}
                  onChange={(e) => setArchitectRewardYield(Number(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    border: '1px solid #475569',
                  }}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            style={{
              padding: '14px',
              borderRadius: '10px',
              backgroundColor: '#a855f7',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '15px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            ✨ บันทึกและติดตั้งวงจรประสาทใหม่
          </button>
        </form>
      )}
    </div>
  );
};
