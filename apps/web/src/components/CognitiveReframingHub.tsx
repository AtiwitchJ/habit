// apps/web/src/components/CognitiveReframingHub.tsx
import React, { useState, useMemo } from 'react';
import {
  type CognitiveDistortion,
  type SocraticPromptTemplate,
  type CognitiveReflectionLog,
  getAllSocraticTemplates,
  getSocraticTemplate,
  getCuratedQuickReframes,
  computeHabitResistanceIndex,
  calculateWisdomXp,
  computeSelfEfficacyBoost,
  detectRecommendedIntervention,
  createCognitiveReflection,
  aggregateReflectionStats,
} from '@habit/core/cognitiveReframing';

interface HabitItem {
  id: string;
  name: string;
  target: number;
  unit: string;
  deferCount: number;
  difficulty: number; // 1-10
}

interface Props {
  userPrana?: number;
  onCheckInHabit?: (habitId: string, habitName: string, targetDisplay: string) => void;
  onAwardPrana?: (amount: number) => void;
}

const SAMPLE_HABITS: HabitItem[] = [
  { id: 'h_deep_work', name: 'เขียนรายงานวิจัยเชิงลึก', target: 60, unit: 'นาที', deferCount: 2, difficulty: 8 },
  { id: 'h_workout', name: 'ออกกำลังกายแบบเวทเทรนนิ่ง', target: 45, unit: 'นาที', deferCount: 1, difficulty: 7 },
  { id: 'h_reading', name: 'อ่านหนังสือจิตวิทยา', target: 20, unit: 'หน้า', deferCount: 0, difficulty: 4 },
  { id: 'h_guitar', name: 'ซ้อมกีตาร์คอร์ดแจ๊ส', target: 30, unit: 'นาที', deferCount: 3, difficulty: 9 },
];

export const CognitiveReframingHub: React.FC<Props> = ({
  userPrana = 100,
  onCheckInHabit,
  onAwardPrana,
}) => {
  const templates = useMemo(() => getAllSocraticTemplates(), []);

  // State
  const [habits] = useState<HabitItem[]>(SAMPLE_HABITS);
  const [selectedHabitId, setSelectedHabitId] = useState<string>(SAMPLE_HABITS[0].id);
  const [activeDistortion, setActiveDistortion] = useState<CognitiveDistortion>('all_or_nothing');
  const [automaticThought, setAutomaticThought] = useState<string>('');
  const [selectedReframe, setSelectedReframe] = useState<string>('');
  const [customReframe, setCustomReframe] = useState<string>('');
  const [chosenMicroAction, setChosenMicroAction] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Past reflections history
  const [reflectionLogs, setReflectionLogs] = useState<CognitiveReflectionLog[]>([
    {
      id: 'init_1',
      habitId: 'h_workout',
      habitName: 'ออกกำลังกายแบบเวทเทรนนิ่ง',
      distortion: 'all_or_nothing',
      automaticThought: 'วันนี้มีเวลาแค่ 15 นาที ไปยิมไม่ทัน ยกเลิกไปเลยดีกว่า',
      reframedThought: 'การยืดเหยียดและวิดพื้น 15 นาที ดีกว่า 0 นาทีอย่างเทียบไม่ได้ โมเมนตัมไม่ขาด',
      chosenMicroAction: 'วิดพื้น 2 เซ็ต และยืดกล้ามเนื้อ 5 นาทีที่ห้อง',
      wisdomXpAwarded: 52,
      completedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      resistanceScoreBefore: 0.72,
      selfEfficacyBoost: 1.85,
    },
  ]);

  const activeHabit = useMemo(() => {
    return habits.find((h) => h.id === selectedHabitId) || habits[0];
  }, [habits, selectedHabitId]);

  // Proactive intervention recommendation
  const recommendation = useMemo(() => {
    return detectRecommendedIntervention(activeHabit);
  }, [activeHabit]);

  const currentTemplate: SocraticPromptTemplate = useMemo(() => {
    return getSocraticTemplate(activeDistortion);
  }, [activeDistortion]);

  const quickReframes = useMemo(() => {
    return getCuratedQuickReframes(activeDistortion);
  }, [activeDistortion]);

  // Aggregate stats
  const stats = useMemo(() => {
    return aggregateReflectionStats(reflectionLogs);
  }, [reflectionLogs]);

  // Handle habit change
  const handleSelectHabit = (h: HabitItem) => {
    setSelectedHabitId(h.id);
    const rec = detectRecommendedIntervention(h);
    setActiveDistortion(rec.recommendedDistortion);
    setSelectedReframe('');
    setCustomReframe('');
    setChosenMicroAction('');
    setAutomaticThought('');
  };

  // Submit completed reframing
  const handleCompleteReframing = () => {
    const finalReframe = customReframe.trim() || selectedReframe || currentTemplate.socraticReframingPrompts[0];
    const finalAction = chosenMicroAction.trim() || currentTemplate.defaultMicroAction;
    const finalThought = automaticThought.trim() || currentTemplate.identifyingQuestion;

    const newLog = createCognitiveReflection({
      habitId: activeHabit.id,
      habitName: activeHabit.name,
      distortion: activeDistortion,
      automaticThought: finalThought,
      reframedThought: finalReframe,
      chosenMicroAction: finalAction,
      deferCount: activeHabit.deferCount,
      difficulty: activeHabit.difficulty,
    });

    setReflectionLogs((prev) => [newLog, ...prev]);

    // Award rewards
    if (onAwardPrana) {
      onAwardPrana(Math.round(newLog.wisdomXpAwarded / 2));
    }

    setToastMessage(`✨ สลายแรงต้านสำเร็จ! ได้รับ +${newLog.wisdomXpAwarded} Wisdom XP (Self-Efficacy x${newLog.selfEfficacyBoost})`);
    setTimeout(() => setToastMessage(null), 4000);

    // Reset inputs
    setAutomaticThought('');
    setCustomReframe('');
    setSelectedReframe('');
    setChosenMicroAction('');
  };

  // Quick check-in via micro-action
  const handleExecuteMicroAction = () => {
    if (onCheckInHabit) {
      onCheckInHabit(activeHabit.id, activeHabit.name, 'Micro-Action Socratic Completed');
    }
    setToastMessage(`🎯 เช็คอินไมโครแอ็กชัน: "${activeHabit.name}" สำเร็จ โมเมนตัมเดินหน้าต่อ!`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div style={{ padding: '16px', background: 'var(--card, #1e293b)', borderRadius: '16px', color: 'var(--text, #f8fafc)', border: '1px solid rgba(255,255,255,0.08)' }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff', padding: '12px 18px', borderRadius: '12px', marginBottom: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)' }}>
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.1rem' }}>✕</button>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🪞</span>
            <span>กระจกโสเครตีส & สลายกับดักความคิด (Cognitive Reframing)</span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
            Sprint 56: Socratic Micro-Journaling & Affective Distortion Defusion Engine (CBT Beck & Dr. Susan David)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ background: 'rgba(99, 102, 241, 0.15)', border: '1px solid #6366f1', padding: '6px 14px', borderRadius: '20px', fontSize: '0.85rem', color: '#a5b4fc', fontWeight: 600 }}>
            🧠 Wisdom Vault: {stats.totalWisdomXp} XP
          </div>
          <div style={{ background: 'rgba(234, 179, 8, 0.15)', border: '1px solid #eab308', padding: '6px 14px', borderRadius: '20px', fontSize: '0.85rem', color: '#fef08a', fontWeight: 600 }}>
            ✨ Prana: {userPrana}
          </div>
        </div>
      </div>

      {/* Habit Selection & Resistance Radar */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
          📌 เลือกนิสัยที่กำลังเผชิญแรงต้านทางอารมณ์ (Habit Resistance Radar):
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          {habits.map((h) => {
            const rScore = computeHabitResistanceIndex(h.deferCount, h.difficulty);
            const isSelected = h.id === selectedHabitId;
            const isHighResistance = rScore >= 0.6;

            return (
              <button
                key={h.id}
                type="button"
                onClick={() => handleSelectHabit(h)}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  border: isSelected ? '2px solid #6366f1' : '1px solid rgba(255,255,255,0.08)',
                  background: isSelected ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.03)',
                  color: '#fff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '4px' }}>{h.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#94a3b8' }}>
                  <span>เลื่อน: {h.deferCount} ครั้ง</span>
                  <span style={{ color: isHighResistance ? '#f87171' : '#34d399', fontWeight: 600 }}>
                    ต้านทาน: {(rScore * 100).toFixed(0)}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Proactive Intervention Alert */}
      {recommendation.shouldIntervene && (
        <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid #ef4444', borderRadius: '12px', padding: '12px 16px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '1.4rem' }}>🚨</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, color: '#fca5a5', fontSize: '0.9rem' }}>
              ตรวจพบแรงต้านทางความคิดระดับสูง: {recommendation.reason}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#fecaca', marginTop: '2px' }}>
              คำแนะนำ: ใช้กระบวนการโสเครตีส 45 วินาที สลายความคิดแบบ "{getSocraticTemplate(recommendation.recommendedDistortion).distortionLabel}"
            </div>
          </div>
        </div>
      )}

      {/* Main Socratic Defusion Workspace */}
      <div style={{ background: 'rgba(0,0,0,0.2)', padding: '18px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '24px' }}>
        <h3 style={{ margin: '0 0 12px', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>{currentTemplate.icon}</span>
          <span>ขั้นตอนที่ 1: วินิจฉัยกับดักความคิด (Cognitive Distortion Selector)</span>
        </h3>

        {/* 5-Distortion Fast Buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {templates.map((tpl) => {
            const isActive = tpl.distortion === activeDistortion;
            return (
              <button
                key={tpl.distortion}
                type="button"
                onClick={() => {
                  setActiveDistortion(tpl.distortion);
                  setSelectedReframe('');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '20px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  border: isActive ? '1px solid #a855f7' : '1px solid rgba(255,255,255,0.1)',
                  background: isActive ? 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)' : 'rgba(255,255,255,0.05)',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>{tpl.icon}</span>
                <span>{tpl.distortionLabel.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Identifying Question */}
        <div style={{ background: 'rgba(168, 85, 247, 0.1)', borderLeft: '4px solid #a855f7', padding: '10px 14px', borderRadius: '4px 8px 8px 4px', marginBottom: '16px', fontSize: '0.9rem' }}>
          <strong>คำถามสะท้อนใจ:</strong> {currentTemplate.identifyingQuestion}
        </div>

        {/* Automatic Thought Input */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
            💭 สิ่งที่สมองกำลังบ่น/คิดอัตโนมัติ (Automatic Negative Thought):
          </label>
          <input
            type="text"
            value={automaticThought}
            onChange={(e) => setAutomaticThought(e.target.value)}
            placeholder={`เช่น "${currentTemplate.description}"`}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#fff',
              fontSize: '0.9rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Step 2: Socratic Counter-Reframing */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
            ⚡ ขั้นตอนที่ 2: เลือกกรอบความคิดใหม่แบบโสเครตีส (1-Tap Socratic Reframing):
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {quickReframes.map((prompt, idx) => {
              const isChosen = selectedReframe === prompt;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedReframe(prompt);
                    setCustomReframe('');
                  }}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    textAlign: 'left',
                    fontSize: '0.86rem',
                    background: isChosen ? 'rgba(52, 211, 153, 0.18)' : 'rgba(255,255,255,0.04)',
                    border: isChosen ? '1px solid #34d399' : '1px solid rgba(255,255,255,0.08)',
                    color: isChosen ? '#6ee7b7' : '#e2e8f0',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  ✓ {prompt}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={customReframe}
            onChange={(e) => {
              setCustomReframe(e.target.value);
              setSelectedReframe('');
            }}
            placeholder="หรือพิมพ์กรอบความคิดใหม่ในแบบของคุณเอง..."
            style={{
              width: '100%',
              marginTop: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#fff',
              fontSize: '0.85rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Step 3: Evidence Check & 45s Micro-Action */}
        <div style={{ marginBottom: '18px' }}>
          <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginBottom: '6px' }}>
            🔍 <strong>ตรวจสอบหลักฐานจริง:</strong> {currentTemplate.evidenceCheckQuestion}
          </div>
          <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
            🚀 ก้าวแรกไมโครแอ็กชัน 45 วินาที (Micro-Action Anchor):
          </label>
          <input
            type="text"
            value={chosenMicroAction}
            onChange={(e) => setChosenMicroAction(e.target.value)}
            placeholder={currentTemplate.defaultMicroAction}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#fff',
              fontSize: '0.88rem',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleCompleteReframing}
            style={{
              flex: '1 1 200px',
              padding: '12px 20px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.95rem',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.35)',
            }}
          >
            ✨ บันทึกการรีเฟรม & รับ Wisdom XP (+{calculateWisdomXp(activeDistortion, (automaticThought.length + customReframe.length))})
          </button>
          <button
            type="button"
            onClick={handleExecuteMicroAction}
            style={{
              padding: '12px 20px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.95rem',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
            }}
          >
            🎯 ลงมือทำไมโครแอ็กชันทันที (Check-in)
          </button>
        </div>
      </div>

      {/* History & Wisdom Vault Stats */}
      <div>
        <h4 style={{ margin: '0 0 12px', fontSize: '1rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>📜</span>
          <span>ประวัติการข้ามพ้นแรงต้าน (Epiphany & Reflection Ledger)</span>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 400 }}>({reflectionLogs.length} บันทึก)</span>
        </h4>

        {reflectionLogs.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '0.85rem' }}>ยังไม่มีประวัติการบันทึกรีเฟรม</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {reflectionLogs.map((log) => {
              const tpl = getSocraticTemplate(log.distortion);
              return (
                <div
                  key={log.id}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>{tpl.icon}</span>
                      <span>{log.habitName}</span>
                      <span style={{ fontSize: '0.75rem', color: '#a855f7', background: 'rgba(168, 85, 247, 0.15)', padding: '2px 8px', borderRadius: '12px' }}>
                        {tpl.distortionLabel.split(' ')[0]}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#34d399', fontWeight: 600 }}>
                      +{log.wisdomXpAwarded} XP (SE x{log.selfEfficacyBoost})
                    </div>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '4px' }}>
                    <strong>ความคิดเดิม:</strong> "{log.automaticThought}"
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#a7f3d0', marginBottom: '4px' }}>
                    <strong>กรอบใหม่:</strong> "{log.reframedThought}"
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#60a5fa' }}>
                    <strong>ไมโครแอ็กชัน:</strong> {log.chosenMicroAction}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
