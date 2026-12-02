import React, { useState, useEffect, useMemo } from 'react';
import {
  calculateRelativeAutonomyIndex,
  evaluateBasicNeedsSatisfaction,
  detectIntrojectedGuilt,
  neutralizeIntrojectedGuilt,
  getInternalizationLadder,
  generateAutonomySupportivePrompt,
  type MotivationScoreMap,
  type BasicNeedsSatisfaction,
  type RelativeAutonomyResult,
  type GuiltNeutralizerResult,
} from '@habit/core/selfDetermination';

interface HabitItem {
  id: string;
  name: string;
  icon?: string;
}

interface SelfDeterminationHubProps {
  userPrana: number;
  habits?: HabitItem[];
  onAwardPrana: (amount: number) => void;
  onSyncNotification?: (message: string) => void;
}

const STORAGE_KEY = 'habit_sdt_autonomy_profiles_v1';

// Web Audio chime for autonomous empowerment
function playEmpowermentChime(type: 'neutralize' | 'level_up' | 'autonomy_tone') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'neutralize') {
      // Warm chord of relief and empowerment: C4 -> E4 -> G4 -> C5
      osc.type = 'sine';
      osc.frequency.setValueAtTime(261.63, now); // C4
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.35); // C5
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === 'level_up') {
      // Fanfare: Major triad 432Hz -> 540Hz -> 648Hz
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(432, now);
      osc.frequency.exponentialRampToValueAtTime(648, now + 0.4);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
    } else {
      // Gentle calm tone
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  } catch (_) {
    // Audio context not allowed or blocked
  }
}

export const SelfDeterminationHub: React.FC<SelfDeterminationHubProps> = ({
  userPrana,
  habits = [],
  onAwardPrana,
  onSyncNotification,
}) => {
  // Selected Habit for assessment
  const [selectedHabitId, setSelectedHabitId] = useState<string>(
    habits.length > 0 ? habits[0].id : 'general'
  );

  // Motivation Regulation Scores
  const [scores, setScores] = useState<MotivationScoreMap>({
    amotivation: 0.1,
    external: 0.2,
    introjected: 0.3,
    identified: 0.7,
    integrated: 0.5,
    intrinsic: 0.4,
  });

  // Basic Needs Satisfaction
  const [needs, setNeeds] = useState<BasicNeedsSatisfaction>({
    autonomy: 0.75,
    competence: 0.70,
    relatedness: 0.65,
  });

  // User core personal value
  const [coreValue, setCoreValue] = useState<string>('สุขภาพและจิตใจที่สงบโปร่งเบา');

  // Guilt input text
  const [guiltInput, setGuiltInput] = useState<string>('');
  const [neutralizeResult, setNeutralizeResult] = useState<GuiltNeutralizerResult | null>(null);

  // Active ladder stage
  const [activeLadderStage, setActiveLadderStage] = useState<number>(3);

  // Autonomy-supportive prompt preview toggle
  const [previewRegulation, setPreviewRegulation] = useState<'introjected' | 'identified' | 'intrinsic'>('introjected');

  // Load from local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.scores) setScores(parsed.scores);
        if (parsed.needs) setNeeds(parsed.needs);
        if (parsed.coreValue) setCoreValue(parsed.coreValue);
        if (parsed.activeLadderStage) setActiveLadderStage(parsed.activeLadderStage);
      }
    } catch (_) {}
  }, []);

  // Save to local storage
  const saveState = (updatedScores = scores, updatedNeeds = needs, val = coreValue, stage = activeLadderStage) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          scores: updatedScores,
          needs: updatedNeeds,
          coreValue: val,
          activeLadderStage: stage,
        })
      );
    } catch (_) {}
  };

  // Compute RAI
  const raiResult: RelativeAutonomyResult = useMemo(() => {
    return calculateRelativeAutonomyIndex(scores);
  }, [scores]);

  // Compute BPNT Evaluation
  const bpntEval = useMemo(() => {
    return evaluateBasicNeedsSatisfaction(needs);
  }, [needs]);

  // Live Guilt Detection on input
  const liveGuilt = useMemo(() => {
    if (!guiltInput.trim()) return null;
    return detectIntrojectedGuilt(guiltInput);
  }, [guiltInput]);

  // Internalization ladder
  const ladder = useMemo(() => getInternalizationLadder(), []);

  // Selected habit name
  const currentHabitName = useMemo(() => {
    const h = habits.find((item) => item.id === selectedHabitId);
    return h ? `${h.icon ?? '🌱'} ${h.name}` : 'นิสัยในชีวิตประจำวัน';
  }, [habits, selectedHabitId]);

  // Prompt pair preview
  const promptPair = useMemo(() => {
    return generateAutonomySupportivePrompt(currentHabitName, previewRegulation);
  }, [currentHabitName, previewRegulation]);

  // Handle score change
  const handleScoreChange = (key: keyof MotivationScoreMap, val: number) => {
    const updated = { ...scores, [key]: val };
    setScores(updated);
    saveState(updated, needs, coreValue, activeLadderStage);
  };

  // Handle need change
  const handleNeedChange = (key: keyof BasicNeedsSatisfaction, val: number) => {
    const updated = { ...needs, [key]: val };
    setNeeds(updated);
    saveState(scores, updated, coreValue, activeLadderStage);
  };

  // Handle Guilt Neutralize
  const handleNeutralize = () => {
    if (!guiltInput.trim()) return;
    const res = neutralizeIntrojectedGuilt(guiltInput, coreValue);
    setNeutralizeResult(res);
    playEmpowermentChime('neutralize');
    onAwardPrana(res.vitalityPranaBonus);
    if (onSyncNotification) {
      onSyncNotification(`🌿 ปลดปล่อยความรู้สึกผิดสำเร็จ! ได้รับ +${res.vitalityPranaBonus} Prana แห่งเจตจำนง`);
    }
  };

  // Tier color styling
  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'integrated':
        return '#8b5cf6'; // Violet
      case 'autonomous':
        return '#10b981'; // Emerald
      case 'ambivalent':
        return '#f59e0b'; // Amber
      case 'coerced':
      default:
        return '#ef4444'; // Red
    }
  };

  const getTierLabel = (tier: string) => {
    switch (tier) {
      case 'integrated':
        return '🌟 หลอมรวมเป็นเนื้อเดียว (Integrated Flow)';
      case 'autonomous':
        return '🌱 เจตจำนงอิสระ (Autonomous Volition)';
      case 'ambivalent':
        return '⚖️ กึ่งลังเล/ผูกมัดด้วยหน้าที่ (Introjected Ambivalence)';
      case 'coerced':
      default:
        return '⚠️ ถูกบีบคั้นจากภายนอก (Coerced / Controlled)';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '1rem', maxWidth: '960px', margin: '0 auto' }}>
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #047857 0%, #0f172a 100%)',
        color: '#ffffff',
        borderRadius: '20px',
        padding: '1.5rem',
        boxShadow: '0 8px 24px rgba(4, 120, 87, 0.25)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <div style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.85, fontWeight: 700 }}>
              Sprint 72: Self-Determination Theory & Autonomous Volition Engine
            </div>
            <h2 style={{ margin: '0.25rem 0 0.5rem', fontSize: '1.6rem', fontWeight: 800 }}>
              🌱 พลังขับเคลื่อนจากเจตจำนงภายใน (Self-Determination Hub)
            </h2>
            <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.9, lineHeight: 1.5, maxWidth: '640px' }}>
              เปลี่ยนผ่านจาก "การฝืนบังคับตัวเองด้วยความรู้สึกผิด" สู่ "การลงมือทำด้วยเจตจำนงอิสระที่สอดคล้องกับคุณค่าแท้จริง" (Deci & Ryan OIT Continuum)
            </p>
          </div>
          <div style={{
            background: 'rgba(255, 255, 255, 0.12)',
            padding: '10px 18px',
            borderRadius: '16px',
            backdropFilter: 'blur(8px)',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '0.75rem', opacity: 0.85 }}>พลัง Prana ปัจจุบัน</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#6ee7b7' }}>✨ {userPrana}</div>
          </div>
        </div>
      </div>

      {/* Habit Selector & Core Value Setting */}
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '1.25rem',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '240px' }}>
          <span style={{ fontSize: '1.1rem' }}>🎯</span>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#64748b', fontWeight: 700, marginBottom: '2px' }}>
              เลือกนิสัยที่ต้องการสำรวจพลังเจตจำนง:
            </label>
            <select
              value={selectedHabitId}
              onChange={(e) => setSelectedHabitId(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                fontWeight: 600,
                color: '#1e293b',
              }}
            >
              {habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.icon ?? '🌱'} {h.name}
                </option>
              ))}
              {habits.length === 0 && <option value="general">🌱 ภาพรวมนิสัยทั้งหมด</option>}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '240px' }}>
          <span style={{ fontSize: '1.1rem' }}>💎</span>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#64748b', fontWeight: 700, marginBottom: '2px' }}>
              คุณค่าแก่นแท้ส่วนตัว (Core Personal Value):
            </label>
            <input
              type="text"
              value={coreValue}
              onChange={(e) => {
                setCoreValue(e.target.value);
                saveState(scores, needs, e.target.value, activeLadderStage);
              }}
              placeholder="เช่น สุขภาพ, ความสงบใจ, ความคล่องแคล่ว"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                color: '#1e293b',
              }}
            />
          </div>
        </div>
      </div>

      {/* Relative Autonomy Index (RAI) Meter */}
      <div style={{
        background: '#ffffff',
        borderRadius: '18px',
        padding: '1.5rem',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.4rem' }}>🧭</span>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                ดัชนีเจตจำนงอิสระ (Relative Autonomy Index — RAI)
              </h3>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              ประเมินระดับแรงขับเคลื่อนตามทฤษฎี Organismic Integration Theory (Deci & Ryan)
            </p>
          </div>

          <div style={{
            background: getTierColor(raiResult.tier) + '15',
            color: getTierColor(raiResult.tier),
            border: `1.5px solid ${getTierColor(raiResult.tier)}`,
            padding: '6px 14px',
            borderRadius: '20px',
            fontWeight: 800,
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}>
            {getTierLabel(raiResult.tier)}
          </div>
        </div>

        {/* RAI Visual Bar */}
        <div style={{ marginTop: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
            <span style={{ color: '#ef4444' }}>-1.0 (Coerced / บังคับ)</span>
            <span style={{ color: '#f59e0b' }}>0.0 (Neutral)</span>
            <span style={{ color: '#10b981' }}>+1.0 (Autonomous / เจตจำนงอิสระ)</span>
          </div>

          {/* Bar track */}
          <div style={{
            height: '14px',
            background: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 35%, #10b981 70%, #8b5cf6 100%)',
            borderRadius: '7px',
            position: 'relative',
          }}>
            {/* Indicator pin */}
            <div style={{
              position: 'absolute',
              top: '-4px',
              left: `${Math.max(2, Math.min(98, ((raiResult.normalizedRAI + 1.0) / 2.0) * 100))}%`,
              transform: 'translateX(-50%)',
              width: '22px',
              height: '22px',
              background: '#ffffff',
              border: `3px solid ${getTierColor(raiResult.tier)}`,
              borderRadius: '50%',
              boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
              transition: 'left 0.3s ease',
            }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
            <div style={{ fontSize: '0.9rem', color: '#334155' }}>
              คะแนน RAI รวม: <strong>{raiResult.rawRAI > 0 ? `+${raiResult.rawRAI}` : raiResult.rawRAI}</strong> (Normalized: <strong>{raiResult.normalizedRAI > 0 ? `+${raiResult.normalizedRAI}` : raiResult.normalizedRAI}</strong>)
            </div>
            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
              ความทนทานต่อการหมดไฟ (Volitional Resilience): <strong style={{ color: '#047857' }}>{Math.round(raiResult.volitionalResilienceIndex * 100)}%</strong>
            </div>
          </div>
        </div>

        {/* Motivation Sliders */}
        <div style={{ marginTop: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {/* Amotivation */}
          <div style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>
              <span>ไร้แรงจูงใจ (Amotivation, W = -3)</span>
              <span>{Math.round(scores.amotivation * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={scores.amotivation}
              onChange={(e) => handleScoreChange('amotivation', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '6px' }}
            />
          </div>

          {/* External */}
          <div style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>
              <span>ทำเพราะรางวัล/ถูกสั่ง (External, W = -2)</span>
              <span>{Math.round(scores.external * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={scores.external}
              onChange={(e) => handleScoreChange('external', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '6px' }}
            />
          </div>

          {/* Introjected */}
          <div style={{ padding: '0.75rem', background: '#fef3c7', borderRadius: '12px', border: '1px solid #fde68a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#92400e' }}>
              <span>ทำเพราะรู้สึกผิด/กลัวเสียหน้า (Introjected, W = -1)</span>
              <span>{Math.round(scores.introjected * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={scores.introjected}
              onChange={(e) => handleScoreChange('introjected', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '6px' }}
            />
          </div>

          {/* Identified */}
          <div style={{ padding: '0.75rem', background: '#ecfdf5', borderRadius: '12px', border: '1px solid #a7f3d0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#065f46' }}>
              <span>ทำเพราะเห็นคุณค่าชัดเจน (Identified, W = +1)</span>
              <span>{Math.round(scores.identified * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={scores.identified}
              onChange={(e) => handleScoreChange('identified', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '6px' }}
            />
          </div>

          {/* Integrated */}
          <div style={{ padding: '0.75rem', background: '#f5f3ff', borderRadius: '12px', border: '1px solid #ddd6fe' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#5b21b6' }}>
              <span>หลอมรวมเป็นอัตลักษณ์ (Integrated, W = +2)</span>
              <span>{Math.round(scores.integrated * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={scores.integrated}
              onChange={(e) => handleScoreChange('integrated', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '6px' }}
            />
          </div>

          {/* Intrinsic */}
          <div style={{ padding: '0.75rem', background: '#f5f3ff', borderRadius: '12px', border: '1px solid #ddd6fe' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#5b21b6' }}>
              <span>สุขใจในตัวกิจกรรมเอง (Intrinsic, W = +3)</span>
              <span>{Math.round(scores.intrinsic * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={scores.intrinsic}
              onChange={(e) => handleScoreChange('intrinsic', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '6px' }}
            />
          </div>
        </div>
      </div>

      {/* Basic Psychological Needs Triad (BPNT) */}
      <div style={{
        background: '#ffffff',
        borderRadius: '18px',
        padding: '1.5rem',
        border: '1px solid #e2e8f0',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.4rem' }}>🔺</span>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              เสาหลักความต้องการพื้นฐานทางจิตวิทยา 3 ด้าน (BPNT Triad)
            </h3>
          </div>
          <div style={{
            background: bpntEval.isThriving ? '#dcfce7' : '#fef2f2',
            color: bpntEval.isThriving ? '#15803d' : '#b91c1c',
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '0.82rem',
            fontWeight: 700,
          }}>
            {bpntEval.isThriving ? '✨ สภาวะเบ่งบาน (Thriving)' : '⚠️ ต้องการการฟื้นฟูบางด้าน (Need Support)'}
          </div>
        </div>

        <p style={{ margin: '6px 0 1rem', fontSize: '0.85rem', color: '#64748b' }}>
          ความพึงพอใจโดยรวมคำนวณผ่านเรขาคณิต (Geometric Mean: <strong>{bpntEval.satisfactionScore}</strong>) เพื่อเตือนเมื่อด้านใดด้านหนึ่งขาดหาย
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          {/* Autonomy */}
          <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.85rem' }}>
              <span>🕊️ อิสระในทางเลือก (Autonomy)</span>
              <span>{Math.round(needs.autonomy * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={needs.autonomy}
              onChange={(e) => handleNeedChange('autonomy', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '8px' }}
            />
            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>
              รู้สึกว่าตนเองเป็นเจ้าของทางเลือก ไม่ได้ถูกใครบังคับ
            </div>
          </div>

          {/* Competence */}
          <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.85rem' }}>
              <span>⚡ ความรู้สึกเก่งและทำได้ (Competence)</span>
              <span>{Math.round(needs.competence * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={needs.competence}
              onChange={(e) => handleNeedChange('competence', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '8px' }}
            />
            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>
              สัมผัสได้ถึงความก้าวหน้าและการพัฒนาความชำนาญ
            </div>
          </div>

          {/* Relatedness */}
          <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.85rem' }}>
              <span>🤝 ความผูกพันเชื่อมโยง (Relatedness)</span>
              <span>{Math.round(needs.relatedness * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={needs.relatedness}
              onChange={(e) => handleNeedChange('relatedness', parseFloat(e.target.value))}
              style={{ width: '100%', marginTop: '8px' }}
            />
            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>
              รู้สึกมีความหมาย มีคนเข้าใจ และส่งผลดีต่อผู้อื่น
            </div>
          </div>
        </div>
      </div>

      {/* Introjected Guilt Neutralizer Studio */}
      <div style={{
        background: '#ffffff',
        borderRadius: '18px',
        padding: '1.5rem',
        border: '1px solid #e2e8f0',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.4rem' }}>🛡️</span>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              สตูดิโอสลายความรู้สึกผิด (Introjected Guilt Neutralizer)
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              เมื่อมีความคิดว่า "ฉันควรจะทำ..." หรือ "ฉันขี้เกียจ/ล้มเหลว" พิมพ์ที่นี่เพื่อแปลงเป็นพลังเจตจำนงที่แท้จริง
            </p>
          </div>
        </div>

        {/* Quick Example Tags */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', margin: '1rem 0 0.5rem' }}>
          <span style={{ fontSize: '0.78rem', color: '#64748b', alignSelf: 'center' }}>ตัวอย่างเสียงในหัว:</span>
          {[
            'ฉันต้องออกกำลังกาย ไม่งั้นจะรู้สึกผิดมาก',
            'ฉันควรจะอ่านหนังสือ แต่ขี้เกียจมาก ล้มเหลวอีกแล้ว',
            'กลัวสถิติขาด เสียดาย streak ที่สะสมมา พังหมด',
          ].map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setGuiltInput(sample)}
              style={{
                background: '#f1f5f9',
                border: '1px solid #cbd5e1',
                padding: '4px 10px',
                borderRadius: '10px',
                fontSize: '0.76rem',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              💬 "{sample}"
            </button>
          ))}
        </div>

        {/* Input box */}
        <div style={{ marginTop: '0.5rem' }}>
          <textarea
            value={guiltInput}
            onChange={(e) => setGuiltInput(e.target.value)}
            placeholder="พิมพ์ความคิดที่กำลังกดดันหรือกล่าวโทษตัวเองในขณะนี้..."
            rows={3}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '12px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.92rem',
              color: '#1e293b',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Live Detection Badge */}
        {liveGuilt && liveGuilt.detected && (
          <div style={{
            marginTop: '0.6rem',
            padding: '8px 12px',
            background: '#fff7ed',
            borderRadius: '10px',
            border: '1px solid #ffedd5',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.82rem',
          }}>
            <span style={{ color: '#c2410c' }}>
              🚨 ตรวจพบความกดดัน: <strong>{liveGuilt.type}</strong> (ความรุนแรง {Math.round(liveGuilt.severity * 100)}%)
            </span>
            <span style={{ color: '#7c2d12', fontStyle: 'italic' }}>
              คำที่ตรวจพบ: {liveGuilt.matchedClues.join(', ')}
            </span>
          </div>
        )}

        <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={handleNeutralize}
            disabled={!guiltInput.trim()}
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: '#ffffff',
              border: 'none',
              padding: '10px 22px',
              borderRadius: '14px',
              fontWeight: 800,
              fontSize: '0.92rem',
              cursor: guiltInput.trim() ? 'pointer' : 'not-allowed',
              opacity: guiltInput.trim() ? 1 : 0.6,
              boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>⚡ สลายความรู้สึกผิดและแปลงเป็นพลังเจตจำนง (+Prana)</span>
          </button>
        </div>

        {/* Neutralized Result Output */}
        {neutralizeResult && (
          <div style={{
            marginTop: '1.25rem',
            background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
            border: '1.5px solid #6ee7b7',
            borderRadius: '16px',
            padding: '1.25rem',
            boxShadow: '0 4px 16px rgba(16, 185, 129, 0.1)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, color: '#065f46', fontSize: '0.95rem' }}>
                🌟 คำกล่าวยืนยันเจตจำนงอิสระใหม่ (Autonomous Reframe):
              </span>
              <span style={{
                background: '#047857',
                color: '#ffffff',
                padding: '3px 10px',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 800,
              }}>
                ได้รับ +{neutralizeResult.vitalityPranaBonus} Prana
              </span>
            </div>
            <div style={{
              margin: '0.75rem 0',
              fontSize: '1.05rem',
              fontWeight: 700,
              color: '#064e3b',
              lineHeight: 1.5,
              background: '#ffffff',
              padding: '12px 16px',
              borderRadius: '12px',
              border: '1px solid #a7f3d0',
            }}>
              "{neutralizeResult.autonomousReframe}"
            </div>
            <div style={{ fontSize: '0.8rem', color: '#047857' }}>
              เชื่อมโยงตรงสู่คุณค่าแก่นแท้: <strong>{neutralizeResult.underlyingValue}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Internalization Ladder (บันได 5 ขั้น) */}
      <div style={{
        background: '#ffffff',
        borderRadius: '18px',
        padding: '1.5rem',
        border: '1px solid #e2e8f0',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.4rem' }}>🪜</span>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
            บันได 5 ขั้นสู่การหลอมรวมนิสัย (Internalization Ladder)
          </h3>
        </div>
        <p style={{ margin: '4px 0 1rem', fontSize: '0.85rem', color: '#64748b' }}>
          วิวัฒนาการของนิสัยจากสิ่งเร้าภายนอกสู่ความสุขอันแท้จริงในเนื้อแท้ของกิจกรรม
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {ladder.map((step) => {
            const isCurrent = step.currentStage === activeLadderStage;
            const isPast = step.currentStage < activeLadderStage;
            return (
              <div
                key={step.currentStage}
                onClick={() => {
                  setActiveLadderStage(step.currentStage);
                  playEmpowermentChime('autonomy_tone');
                  saveState(scores, needs, coreValue, step.currentStage);
                }}
                style={{
                  display: 'flex',
                  gap: '1rem',
                  padding: '1rem',
                  borderRadius: '14px',
                  background: isCurrent ? '#f0fdf4' : isPast ? '#f8fafc' : '#ffffff',
                  border: isCurrent ? '2px solid #10b981' : '1px solid #e2e8f0',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: isCurrent ? '#10b981' : isPast ? '#059669' : '#e2e8f0',
                  color: isCurrent || isPast ? '#ffffff' : '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  flexShrink: 0,
                }}>
                  {isPast ? '✓' : step.currentStage}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontWeight: 800, color: isCurrent ? '#065f46' : '#1e293b', fontSize: '0.92rem' }}>
                      ขั้นที่ {step.currentStage}: {step.stageName}
                    </div>
                    {isCurrent && (
                      <span style={{ background: '#10b981', color: '#ffffff', padding: '2px 8px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 800 }}>
                        ขั้นปัจจุบัน
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '2px' }}>
                    {step.description}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 600, marginTop: '4px' }}>
                    💡 ข้อแนะนำ: {step.recommendedPrompt}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Autonomy-Supportive vs Coercive Prompt Comparison */}
      <div style={{
        background: '#ffffff',
        borderRadius: '18px',
        padding: '1.5rem',
        border: '1px solid #e2e8f0',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.4rem' }}>📢</span>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              การเปรียบเทียบข้อความเตือน: Coercive vs. Autonomy-Supportive
            </h3>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {(['introjected', 'identified', 'intrinsic'] as const).map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setPreviewRegulation(reg)}
                style={{
                  background: previewRegulation === reg ? '#0f172a' : '#f1f5f9',
                  color: previewRegulation === reg ? '#ffffff' : '#475569',
                  border: 'none',
                  padding: '4px 10px',
                  borderRadius: '10px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
          {/* Coercive */}
          <div style={{ padding: '1rem', background: '#fef2f2', borderRadius: '14px', border: '1px solid #fecaca' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#991b1b', textTransform: 'uppercase', marginBottom: '4px' }}>
              ❌ รูปแบบกดดัน/บังคับ (Coercive Control)
            </div>
            <div style={{ fontSize: '0.88rem', color: '#7f1d1d', lineHeight: 1.4 }}>
              "{promptPair.coerciveVersion}"
            </div>
            <div style={{ fontSize: '0.72rem', color: '#b91c1c', marginTop: '6px' }}>
              สร้างความกังวลและกระตุ้นการหลีกหนีในระยะยาว
            </div>
          </div>

          {/* Autonomy Supportive */}
          <div style={{ padding: '1rem', background: '#ecfdf5', borderRadius: '14px', border: '1px solid #a7f3d0' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#065f46', textTransform: 'uppercase', marginBottom: '4px' }}>
              ✅ รูปแบบเสริมพลังเจตจำนง (Autonomy-Supportive)
            </div>
            <div style={{ fontSize: '0.88rem', color: '#064e3b', fontWeight: 600, lineHeight: 1.4 }}>
              "{promptPair.autonomySupportiveVersion}"
            </div>
            <div style={{ fontSize: '0.72rem', color: '#047857', marginTop: '6px' }}>
              {promptPair.rationale}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
