// apps/web/src/components/JourneyDashboard.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  type DiagnosticAnswers,
  type PsychographicProfile,
  type JourneyChapter,
  type JourneyNode,
  type UserJourneyProgress,
  classifyPsychographicProfile,
  createInitialJourneyProgress,
  evaluateAndAdvanceJourney,
  castIdentityVote,
  calculateSwellerCognitiveLoad,
  getPrebuiltJourneys,
  MORNING_MOMENTUM_JOURNEY,
} from '@habit/core/journey';
import { DiagnosticFunnel } from './DiagnosticFunnel.tsx';
import { IdentityVowModal } from './IdentityVowModal.tsx';
import { JourneyRoadmap } from './JourneyRoadmap.tsx';

const STORAGE_KEY_PROGRESS = 'habit_user_journey_progress_v1';
const STORAGE_KEY_PROFILE = 'habit_user_psych_profile_v1';
const STORAGE_KEY_STREAKS = 'habit_journey_node_streaks_v1';

interface Props {
  onAwardPrana?: (amount: number) => void;
}

export const JourneyDashboard: React.FC<Props> = ({ onAwardPrana }) => {
  const [profile, setProfile] = useState<PsychographicProfile | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROFILE);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [progress, setProgress] = useState<UserJourneyProgress | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROGRESS);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [streaksByNode, setStreaksByNode] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STREAKS);
      return raw ? JSON.parse(raw) : { node_1_water: 1 };
    } catch {
      return { node_1_water: 1 };
    }
  });

  const [isRetakingDiagnostic, setIsRetakingDiagnostic] = useState<boolean>(false);
  const [activeModalNode, setActiveModalNode] = useState<JourneyNode | null>(null);
  const [activeBiteNode, setActiveBiteNode] = useState<JourneyNode | null>(null);

  // Active chapter lookup
  const prebuiltJourneys = useMemo(() => getPrebuiltJourneys(), []);
  const activeChapter: JourneyChapter = useMemo(() => {
    if (!profile) return MORNING_MOMENTUM_JOURNEY[0];
    const journeyChapters = prebuiltJourneys[profile.recommendedJourneyId] || MORNING_MOMENTUM_JOURNEY;
    return journeyChapters[0] || MORNING_MOMENTUM_JOURNEY[0];
  }, [profile, prebuiltJourneys]);

  // Save changes to localStorage
  useEffect(() => {
    if (profile) {
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
    }
  }, [profile]);

  useEffect(() => {
    if (progress) {
      localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(progress));
    }
  }, [progress]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STREAKS, JSON.stringify(streaksByNode));
  }, [streaksByNode]);

  // Handle Diagnostic Funnel completion
  const handleFunnelComplete = (
    newProfile: PsychographicProfile,
    _answers: DiagnosticAnswers
  ) => {
    setProfile(newProfile);
    setIsRetakingDiagnostic(false);

    // Initialize progress
    const initProg = createInitialJourneyProgress('user_local', newProfile.recommendedJourneyId, activeChapter);
    setProgress(initProg);

    // Trigger epistolary vow modal for node 1
    const firstNode = activeChapter.nodes[0];
    if (firstNode) {
      setActiveModalNode(firstNode);
    }
  };

  // Handle Vow Signing
  const handleVowSigned = (signatureDataUri: string) => {
    if (progress) {
      const updated: UserJourneyProgress = {
        ...progress,
        vowSignatureDataUri: signatureDataUri,
      };
      setProgress(updated);
    }
    setActiveModalNode(null);
    if (onAwardPrana) {
      onAwardPrana(20);
    }
  };

  // Simulated node check-in (advancing streak & testing unlock)
  const handleSimulateCheckIn = (node: JourneyNode) => {
    const currentStreak = streaksByNode[node.id] || 0;
    const newStreak = currentStreak + 1;
    const updatedStreaks = { ...streaksByNode, [node.id]: newStreak };
    setStreaksByNode(updatedStreaks);

    // Cast identity votes
    if (progress) {
      const updatedVotes = castIdentityVote(progress.identityVotes, node.identityTraits);
      const intermediateProgress: UserJourneyProgress = {
        ...progress,
        identityVotes: updatedVotes,
        lastCheckinAt: new Date().toISOString(),
      };

      // Evaluate progression
      const completionRates = { [node.id]: 1.0 };
      const { updatedProgress, newlyUnlockedNodes, newlyMasteredNodes, chapterCompleted } =
        evaluateAndAdvanceJourney(intermediateProgress, activeChapter, updatedStreaks, completionRates);

      setProgress(updatedProgress);

      if (newlyUnlockedNodes.length > 0 && onAwardPrana) {
        onAwardPrana(30);
      }
      if (chapterCompleted && onAwardPrana) {
        onAwardPrana(50);
      }
    }
  };

  // Sweller cognitive load meter
  const cognitiveLoad = useMemo(() => {
    const activeHabitCount = progress ? progress.unlockedNodeIds.length : 1;
    const avgAutomaticity = 0.55;
    return calculateSwellerCognitiveLoad(activeHabitCount, avgAutomaticity);
  }, [progress]);

  // If no profile or retaking, show diagnostic funnel
  if (!profile || isRetakingDiagnostic) {
    return (
      <div style={{ padding: '24px 12px' }}>
        <DiagnosticFunnel
          onComplete={handleFunnelComplete}
          onSkip={profile ? () => setIsRetakingDiagnostic(false) : undefined}
        />
      </div>
    );
  }

  const currentNode = activeChapter.nodes.find((n) => n.id === (progress?.currentNodeId || activeChapter.nodes[0]?.id)) || activeChapter.nodes[0];

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', padding: '16px 12px' }}>
      {/* Top Psychographic Profile HUD */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(234, 88, 12, 0.05) 100%)',
          borderRadius: '24px',
          padding: '24px',
          border: '1px solid rgba(245, 158, 11, 0.25)',
          marginBottom: '24px',
          boxShadow: '0 10px 25px -5px rgba(245, 158, 11, 0.08)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#f59e0b',
                  color: '#ffffff',
                }}
              >
                {profile.archetype.replace('_', ' ')}
              </span>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#d97706' }}>
                ความเชื่อมั่นแบบสอบถาม: {Math.round(profile.confidenceScore * 100)}%
              </span>
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text, #1e293b)', margin: 0 }}>
              เส้นทางสร้างตัวตน: {activeChapter.title}
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted, #64748b)', marginTop: '4px', maxWidth: '540px' }}>
              {profile.reasoning[0] || 'สร้างนิสัยอย่างเป็นลำดับขั้นเพื่อปกป้องสมองจากความเหนื่อยล้า'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsRetakingDiagnostic(true)}
            style={{
              padding: '10px 18px',
              borderRadius: '16px',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              background: 'var(--card-bg, #ffffff)',
              color: '#d97706',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
            }}
          >
            🎯 ทำแบบประเมินตัวตนใหม่
          </button>
        </div>

        {/* Cognitive Load & Guardrail Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid rgba(245, 158, 11, 0.15)',
          }}
        >
          {/* Sweller Load Meter */}
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '16px',
              background: 'var(--card-bg, rgba(255, 255, 255, 0.7))',
              border: '1px solid var(--border, rgba(0,0,0,0.06))',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase' }}>
              คะแนน Cognitive Load ของ Sweller
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '2px' }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 900, color: cognitiveLoad.isOverloaded ? '#ef4444' : '#10b981' }}>
                {cognitiveLoad.loadScore} / 100
              </span>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: cognitiveLoad.isOverloaded ? '#ef4444' : '#10b981' }}>
                {cognitiveLoad.isOverloaded ? '⚠️ ภาระสมองสูงเกิน' : '✓ ปลอดภัยตามสรีรวิทยา'}
              </span>
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted, #64748b)', marginTop: '2px' }}>
              กฎ 1-Habit Staging Rule: ป้องกัน Day-7 Chasm
            </div>
          </div>

          {/* Identity Votes Ledger */}
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '16px',
              background: 'var(--card-bg, rgba(255, 255, 255, 0.7))',
              border: '1px solid var(--border, rgba(0,0,0,0.06))',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', textTransform: 'uppercase' }}>
              คะแนนเสียงสะสมแห่งตัวตน (Identity Votes)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
              {progress && Object.keys(progress.identityVotes).length > 0 ? (
                Object.entries(progress.identityVotes).map(([trait, count]) => (
                  <span
                    key={trait}
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '8px',
                      background: 'rgba(245, 158, 11, 0.15)',
                      color: '#b45309',
                    }}
                  >
                    💎 {trait}: {count} โหวต
                  </span>
                ))
              ) : (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)' }}>
                  กำลังรอการลงคะแนนเสียงเช็คอินวันแรก
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout: Roadmap on Left, Action Card on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        {/* Left Column: Visual Roadmap */}
        <div
          style={{
            background: 'var(--card-bg, #ffffff)',
            borderRadius: '24px',
            border: '1px solid var(--border, rgba(0,0,0,0.08))',
            padding: '20px',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)',
          }}
        >
          <JourneyRoadmap
            chapter={activeChapter}
            currentNodeId={progress?.currentNodeId || activeChapter.nodes[0]?.id || ''}
            unlockedNodeIds={progress?.unlockedNodeIds || [activeChapter.nodes[0]?.id || '']}
            masteredNodeIds={progress?.masteredNodeIds || []}
            currentStreaksByNode={streaksByNode}
            onSelectNode={(node) => setActiveModalNode(node)}
          />
        </div>

        {/* Right Column: Active Node Action Hub & Epistolary Rituals */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Active Node Card */}
          {currentNode && (
            <div
              style={{
                background: 'var(--card-bg, #ffffff)',
                borderRadius: '24px',
                border: '2px solid rgba(245, 158, 11, 0.4)',
                padding: '24px',
                boxShadow: '0 10px 25px -5px rgba(245, 158, 11, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: '#f59e0b',
                    letterSpacing: '0.05em',
                  }}
                >
                  📍 ภารกิจสัจจะปัจจุบัน (Active Stage)
                </span>
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: '#d97706',
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    padding: '3px 10px',
                    borderRadius: '999px',
                  }}
                >
                  Streak {streaksByNode[currentNode.id] || 0} / {currentNode.minStreakToUnlockNext} วัน
                </span>
              </div>

              <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text, #1e293b)', margin: '0 0 6px 0' }}>
                {currentNode.title}
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', margin: '0 0 16px 0', lineHeight: 1.5 }}>
                {currentNode.microStepDescription}
              </p>

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => handleSimulateCheckIn(currentNode)}
                  style={{
                    padding: '14px',
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                    color: '#ffffff',
                    fontWeight: 900,
                    fontSize: '0.92rem',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 8px 16px -4px rgba(234, 88, 12, 0.4)',
                    transition: 'transform 0.1s ease',
                  }}
                >
                  ✓ เช็คอินไมโครแฮบิตวันนี้ (+1 วัน / โหวตตัวตน)
                </button>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setActiveModalNode(currentNode)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '14px',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      background: 'rgba(245, 158, 11, 0.06)',
                      color: '#b45309',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    📜 จดหมายจากอนาคต
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveBiteNode(currentNode)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '14px',
                      border: '1px solid var(--border, rgba(0,0,0,0.1))',
                      background: 'var(--card-bg, #ffffff)',
                      color: 'var(--text, inherit)',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    📖 บทเรียน 60 วิ
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Daily Bite Micro-Curriculum Card */}
          {activeBiteNode && (
            <div
              style={{
                background: 'var(--card-bg, #ffffff)',
                borderRadius: '24px',
                border: '1px solid var(--border, rgba(0,0,0,0.08))',
                padding: '20px',
                boxShadow: '0 10px 20px -5px rgba(0,0,0,0.05)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase' }}>
                  💡 จิตวิทยาพฤติกรรมศาสตร์ประจำวัน ({activeBiteNode.dailyBiteLesson.readTimeSeconds} วินาที)
                </span>
                <button
                  type="button"
                  onClick={() => setActiveBiteNode(null)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1rem' }}
                >
                  ✕
                </button>
              </div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 900, color: 'var(--text, #1e293b)', margin: '0 0 8px 0' }}>
                {activeBiteNode.dailyBiteLesson.title}
              </h4>
              <p style={{ fontSize: '0.84rem', color: 'var(--text, #334155)', lineHeight: 1.6, marginBottom: '12px' }}>
                {activeBiteNode.dailyBiteLesson.content}
              </p>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '14px',
                  backgroundColor: 'rgba(245, 158, 11, 0.08)',
                  border: '1px dashed rgba(245, 158, 11, 0.3)',
                  fontSize: '0.8rem',
                  color: '#92400e',
                  fontStyle: 'italic',
                }}
              >
                💭 <strong>ข้อสะท้อนคิด:</strong> {activeBiteNode.dailyBiteLesson.reflectionPrompt}
              </div>
            </div>
          )}

          {/* Stored Vow Seal Card */}
          {progress?.vowSignatureDataUri && (
            <div
              style={{
                background: 'linear-gradient(135deg, #faf7f2 0%, #fffbeb 100%)',
                borderRadius: '24px',
                border: '1px solid rgba(217, 119, 6, 0.25)',
                padding: '18px',
                fontFamily: 'serif',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#92400e', textTransform: 'uppercase', fontFamily: 'sans-serif' }}>
                  📜 ตราประทับสัจจะสัญญาดิจิทัล (Sealed Vow)
                </span>
                <span style={{ fontSize: '0.72rem', color: '#b45309', fontFamily: 'sans-serif' }}>
                  สถานะ: ศักดิ์สิทธิ์และมีผลบังคับใช้
                </span>
              </div>
              <img
                src={progress.vowSignatureDataUri}
                alt="Digital Vow Signature"
                style={{
                  width: '100%',
                  maxHeight: '65px',
                  objectFit: 'contain',
                  border: '1px dashed rgba(217, 119, 6, 0.3)',
                  borderRadius: '12px',
                  backgroundColor: '#ffffff',
                  padding: '4px',
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Epistolary Vow Modal */}
      {activeModalNode && (
        <IdentityVowModal
          node={activeModalNode}
          userFullName={profile.identityStatement || 'ผู้แสวงหาพลังชีวิต'}
          onVowSigned={handleVowSigned}
          onDismiss={() => setActiveModalNode(null)}
        />
      )}
    </div>
  );
};
