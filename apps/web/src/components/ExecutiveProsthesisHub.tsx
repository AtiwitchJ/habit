// apps/web/src/components/ExecutiveProsthesisHub.tsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  type ActivationLadder,
  type ActivationRung,
  type ExecutiveStateInput,
  type InitiationParalysisAssessment,
  type VisualPacerState,
  type DopamineAnchor,
  type DopamineSpicinessLevel,
  type RsdReentryAssessment,
  assessInitiationParalysis,
  constructActivationLadder,
  advanceLadderRung,
  computeVisualPacerStep,
  pairDopamineAnchor,
  calculateRsdImmuneReentry,
  getPrebuiltActivationLadders,
  DEFAULT_DOPAMINE_ANCHORS,
} from '@habit/core/executiveProsthesis';

const SPICINESS_DESCRIPTIONS: Record<DopamineSpicinessLevel, { label: string; icon: string; desc: string }> = {
  1: { label: 'ระดับ 1: ธรรมดา (Minimal Chunks)', icon: '🌶️', desc: 'แบ่งงานเป็น 2-3 ขั้นตอนขนาดปกติ สำหรับวันที่พลังงานสูง' },
  2: { label: 'ระดับ 2: ละเอียดพอดี (Gentle Bite-sized)', icon: '🌶️🌶️', desc: 'ซอยงานเป็นขั้นย่อย 5 นาที สำหรับเริ่มมีอาการผัดวันประกันพรุ่ง' },
  3: { label: 'ระดับ 3: ไมโครสเต็ป (Micro-Actions)', icon: '🌶️🌶️🌶️', desc: 'ลดแรงต้านเหลือเพียงเปิดโปรแกรมหรือหยิบอุปกรณ์ (Zeigarnik Effect)' },
  4: { label: 'ระดับ 4: ซูเปอร์ไมโคร (Sub-60s Gateway)', icon: '🌶️🌶️🌶️🌶️', desc: 'สำหรับภาวะ Executive Paralysis ก้าวข้ามกำแพง Wall of Awful ภายใน 30 วินาที' },
  5: { label: 'ระดับ 5: ไฮเปอร์ซัพพอร์ต (Nano-Step & Body Double)', icon: '🌶️🌶️🌶️🌶️🌶️', desc: 'จับคู่สหายร่วมทำงานเสมือนและขจัดความอาย 100% สูดลมหายใจ 1 ครั้งก็ถือว่าสำเร็จ' },
};

const CATEGORY_ICONS: Record<string, string> = {
  sensory: '🎧',
  social: '👥',
  novelty: '🎲',
  movement: '🧘',
  comfort: '☕',
};

interface Props {
  onCheckinHabit?: (habitId: string, rungName: string) => void;
  onAwardPrana?: (amount: number) => void;
}

export const ExecutiveProsthesisHub: React.FC<Props> = ({ onCheckinHabit, onAwardPrana }) => {
  // Prebuilt Ladders
  const prebuiltList = useMemo(() => getPrebuiltActivationLadders(), []);
  const [selectedLadderIndex, setSelectedLadderIndex] = useState<number>(0);
  const [currentLadder, setCurrentLadder] = useState<ActivationLadder>(prebuiltList[0]);

  // Executive Assessment State
  const [habitFriction, setHabitFriction] = useState<number>(4.2);
  const [userEnergy, setUserEnergy] = useState<number>(2.0);
  const [delayHours, setDelayHours] = useState<number>(3);
  const [snoozeCount, setSnoozeCount] = useState<number>(2);
  const [sensoryOverload, setSensoryOverload] = useState<number>(0.4);
  const [spiciness, setSpiciness] = useState<DopamineSpicinessLevel>(4);

  // Active Timer / Visual Pacer State
  const [isPacerActive, setIsPacerActive] = useState<boolean>(false);
  const [pacerElapsedSeconds, setPacerElapsedSeconds] = useState<number>(0);
  const [activeRungSeconds, setActiveRungSeconds] = useState<number>(45);
  const [activeRungTitle, setActiveRungTitle] = useState<string>('Rung 1: Gateway Action');

  // Dopamine Anchor Selection
  const [selectedAnchorId, setSelectedAnchorId] = useState<string>(DEFAULT_DOPAMINE_ANCHORS[0].id);

  // RSD Restorative Recovery State
  const [rsdInactiveDays, setRsdInactiveDays] = useState<number>(1);
  const [showRsdBanner, setShowRsdBanner] = useState<boolean>(true);
  const [hasCelebratedWin, setHasCelebratedWin] = useState<boolean>(false);

  // Sync current ladder when selection changes
  useEffect(() => {
    if (prebuiltList[selectedLadderIndex]) {
      setCurrentLadder(prebuiltList[selectedLadderIndex]);
      setActiveRungSeconds(prebuiltList[selectedLadderIndex].rungs[0].estimatedSeconds);
      setActiveRungTitle(prebuiltList[selectedLadderIndex].rungs[0].title);
      setPacerElapsedSeconds(0);
      setIsPacerActive(false);
    }
  }, [selectedLadderIndex, prebuiltList]);

  // Real-time Paralysis Assessment
  const assessment: InitiationParalysisAssessment = useMemo(() => {
    const input: ExecutiveStateInput = {
      habitFriction,
      userReportedEnergy: userEnergy,
      delayHours,
      consecutivePostponements: snoozeCount,
      sensoryOverloadScore: sensoryOverload,
    };
    return assessInitiationParalysis(input);
  }, [habitFriction, userEnergy, delayHours, snoozeCount, sensoryOverload]);

  // Real-time Dopamine Pairing
  const anchorPairing = useMemo(() => {
    return pairDopamineAnchor(
      currentLadder.habitId,
      habitFriction,
      assessment.paralysisRisk,
      DEFAULT_DOPAMINE_ANCHORS,
    );
  }, [currentLadder.habitId, habitFriction, assessment.paralysisRisk]);

  // Real-time RSD Assessment
  const rsdAssessment: RsdReentryAssessment = useMemo(() => {
    return calculateRsdImmuneReentry(currentLadder.habitId, 12, rsdInactiveDays, sensoryOverload >= 0.7);
  }, [currentLadder.habitId, rsdInactiveDays, sensoryOverload]);

  // Visual Pacer Geometry & Colors
  const pacerState: VisualPacerState = useMemo(() => {
    return computeVisualPacerStep(pacerElapsedSeconds, activeRungSeconds);
  }, [pacerElapsedSeconds, activeRungSeconds]);

  // Pacer Timer Loop
  useEffect(() => {
    let interval: any = null;
    if (isPacerActive && pacerElapsedSeconds < activeRungSeconds) {
      interval = setInterval(() => {
        setPacerElapsedSeconds((prev) => Math.min(activeRungSeconds, prev + 1));
      }, 1000);
    } else if (pacerElapsedSeconds >= activeRungSeconds && isPacerActive) {
      setIsPacerActive(false);
      setHasCelebratedWin(true);
      if (onAwardPrana) {
        onAwardPrana(15);
      }
    }
    return () => clearInterval(interval);
  }, [isPacerActive, pacerElapsedSeconds, activeRungSeconds, onAwardPrana]);

  // Handle Rung Advance
  const handleAdvanceRung = (rungNum: 1 | 2 | 3) => {
    const { updatedLadder } = advanceLadderRung(currentLadder, rungNum);
    setCurrentLadder(updatedLadder);
    if (onCheckinHabit) {
      const rungObj = currentLadder.rungs.find((r) => r.rung === rungNum);
      onCheckinHabit(currentLadder.habitId, rungObj ? rungObj.title : `Rung ${rungNum}`);
    }
    if (onAwardPrana) {
      onAwardPrana(15);
    }
    setHasCelebratedWin(true);

    // If there is a next rung, stage it
    if (updatedLadder.currentRung !== rungNum) {
      const nextRungObj = updatedLadder.rungs.find((r) => r.rung === updatedLadder.currentRung);
      if (nextRungObj) {
        setActiveRungSeconds(nextRungObj.estimatedSeconds);
        setActiveRungTitle(nextRungObj.title);
        setPacerElapsedSeconds(0);
        setIsPacerActive(false);
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontFamily: 'system-ui, sans-serif' }}>
      {/* 1. Header Banner & Mission Statement */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)',
          color: '#ffffff',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 8px 24px rgba(13, 148, 136, 0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '28px' }}>🪄</span>
              <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 800, letterSpacing: '-0.5px' }}>
                Executive Function Prosthesis & Dopamine Ramp Hub
              </h2>
            </div>
            <p style={{ margin: '8px 0 0 0', fontSize: '14px', opacity: 0.95, lineHeight: 1.5, maxWidth: '750px' }}>
              สลายภาวะสมองฟรีซ (Task Paralysis) และก้าวข้ามกำแพงอารมณ์ <strong>Wall of Awful</strong> ด้วยบันไดกระตุ้น 3 ระดับ (3-Tier Activation Ladder)
              พร้อมหน้าปัดไทม์เมอร์ไร้แรงกดดัน (Tiimo Radial Pacer) และเกราะป้องกันความอาย RSD 100% (Finch Sanctuary)
            </p>
          </div>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(8px)',
              padding: '10px 18px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              textAlign: 'right',
            }}
          >
            <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.8px', opacity: 0.9 }}>
              Sprint 52 Target
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800 }}>Neurodivergent-First 🧠</div>
          </div>
        </div>
      </div>

      {/* 2. Finch-Inspired RSD-Immune Restorative Re-Entry Banner */}
      {showRsdBanner && (
        <div
          style={{
            background: '#fdf4ff',
            border: '2px solid #e879f9',
            borderRadius: '16px',
            padding: '18px 22px',
            boxShadow: '0 4px 16px rgba(232, 121, 249, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ fontSize: '32px' }}>🕊️</span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 800, color: '#86198f', fontSize: '16px' }}>
                  Radical Self-Compassion & Zero-Shame Shield (Finch Sanctuary)
                </span>
                <span
                  style={{
                    background: '#f0abfc',
                    color: '#701a75',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '8px',
                  }}
                >
                  คงสิทธิ์รักษาความคุ้มครอง {Math.round(rsdAssessment.strengthRetentionFactor * 100)}%
                </span>
              </div>
              <p style={{ margin: '4px 0 0 0', color: '#4a044e', fontSize: '14px', lineHeight: 1.4 }}>
                {rsdAssessment.empatheticMessage}
              </p>
              <div style={{ fontSize: '12px', color: '#a21caf', marginTop: '4px', fontWeight: 600 }}>
                💡 คำแนะนำแบบไร้แรงต้าน: {rsdAssessment.suggestedAction}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => {
                if (onAwardPrana) onAwardPrana(10);
                setShowRsdBanner(false);
              }}
              style={{
                background: '#c026d3',
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(192, 38, 211, 0.3)',
              }}
            >
              รับพลังงานใจ +10 Prana ✨
            </button>
            <button
              onClick={() => setShowRsdBanner(false)}
              style={{
                background: 'transparent',
                color: '#701a75',
                border: '1px solid #e879f9',
                padding: '8px 12px',
                borderRadius: '10px',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              ซ่อน
            </button>
          </div>
        </div>
      )}

      {/* 3. Main Two-Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Left Column: Initiation Assessment & Spiciness Engine (goblin.tools + Inflow) */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '22px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>
              1. ประเมินแรงต้าน & ภาวะฟรีซ (Wall of Awful Index)
            </h3>
            <span
              style={{
                background: assessment.isParalyzed ? '#fee2e2' : '#f0fdf4',
                color: assessment.isParalyzed ? '#b91c1c' : '#15803d',
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '12px',
                fontWeight: 800,
              }}
            >
              {assessment.isParalyzed ? '⚠️ ตรวจพบภาวะอัมพาต (Paralyzed)' : '🟢 ภาวะพร้อมทำงาน (Nominal)'}
            </span>
          </div>

          {/* Habit Selection from Prebuilts */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
              เลือกเป้าหมายนิสัยที่รู้สึกยากหรือผัดวันประกันพรุ่ง:
            </label>
            <select
              value={selectedLadderIndex}
              onChange={(e) => setSelectedLadderIndex(Number(e.target.value))}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '14px',
                fontWeight: 600,
                color: '#0f172a',
                background: '#f8fafc',
              }}
            >
              {prebuiltList.map((lad, idx) => (
                <option key={lad.habitId} value={idx}>
                  {lad.habitTitle}
                </option>
              ))}
            </select>
          </div>

          {/* Interactive Sliders for Bio-State */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                <span>ความยาก/แรงเสียดทานของงาน (Friction: {habitFriction.toFixed(1)}/5.0)</span>
                <span>{habitFriction >= 4 ? 'สูงมาก 🔥' : 'ปานกลาง'}</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="5.0"
                step="0.1"
                value={habitFriction}
                onChange={(e) => setHabitFriction(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#0d9488' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                <span>ระดับพลังงานใจขณะนี้ (Energy: {userEnergy.toFixed(1)}/5.0)</span>
                <span>{userEnergy <= 2 ? 'หมดไฟ/ล้า 🔋' : 'พร้อม'}</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="5.0"
                step="0.5"
                value={userEnergy}
                onChange={(e) => setUserEnergy(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#0284c7' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                <span>ดองงานเลยเวลามาแล้ว ({delayHours} ชั่วโมง) & เลื่อนไป ({snoozeCount} ครั้ง)</span>
                <span style={{ color: delayHours > 2 ? '#b91c1c' : '#64748b' }}>
                  {delayHours > 2 ? 'ความเฉื่อยสูง' : 'ปกติ'}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="1"
                value={delayHours}
                onChange={(e) => setDelayHours(parseInt(e.target.value, 10))}
                style={{ width: '100%', accentColor: '#f59e0b' }}
              />
            </div>
          </div>

          {/* Assessment Output Gauge */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '14px',
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '10px',
              textAlign: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>กำแพงแรงต้าน (E_init)</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                {assessment.activationBarrier}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>โดปามีนพร้อมใช้ (E_avail)</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#0284c7', marginTop: '2px' }}>
                {assessment.availableDopamine}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>ความเสี่ยงฟรีซ (Risk)</div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: 800,
                  color: assessment.paralysisRisk >= 0.6 ? '#dc2626' : '#16a34a',
                  marginTop: '2px',
                }}
              >
                {Math.round(assessment.paralysisRisk * 100)}%
              </div>
            </div>
          </div>

          {/* Spiciness Level Deconstruction (goblin.tools) */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
              ระดับความเผ็ดของการย่อยงาน (goblin.tools Deconstruct Spiciness):
            </label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              {([1, 2, 3, 4, 5] as DopamineSpicinessLevel[]).map((level) => (
                <button
                  key={level}
                  onClick={() => setSpiciness(level)}
                  style={{
                    flex: 1,
                    padding: '8px 0',
                    borderRadius: '8px',
                    border: spiciness === level ? '2px solid #0d9488' : '1px solid #cbd5e1',
                    background: spiciness === level ? '#ccfbf1' : '#ffffff',
                    fontWeight: 800,
                    fontSize: '14px',
                    cursor: 'pointer',
                    color: spiciness === level ? '#0f766e' : '#64748b',
                  }}
                >
                  {level} 🌶️
                </button>
              ))}
            </div>
            <div
              style={{
                fontSize: '12px',
                background: '#f0fdfa',
                color: '#115e59',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #99f6e4',
                lineHeight: 1.4,
              }}
            >
              <strong>{SPICINESS_DESCRIPTIONS[spiciness].label}</strong>: {SPICINESS_DESCRIPTIONS[spiciness].desc}
            </div>
          </div>

          {/* Dopamine Anchor Pairing (Premack's Principle & Inflow Body Double) */}
          <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                จับคู่สมอโดปามีน (Dopamine Anchor Pairing):
              </span>
              <span style={{ fontSize: '11px', color: '#0d9488', fontWeight: 700 }}>
                ลดแรงต้าน -{anchorPairing.netBarrierReduction}
              </span>
            </div>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <span style={{ fontSize: '24px' }}>
                {CATEGORY_ICONS[anchorPairing.anchor.category] || '✨'}
              </span>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>
                  {anchorPairing.anchor.title} {anchorPairing.anchor.isVirtualBodyDouble && '👥 (สหายทำงานเสมือน)'}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  {anchorPairing.couplingInstructions}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: 3-Tier Activation Ladder & Tiimo Visual Pacer */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: '16px',
            padding: '22px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>
              2. บันไดกระตุ้น 3 ระดับ (3-Tier Activation Ladder)
            </h3>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
              ขั้นปัจจุบัน: ขั้นที่ {currentLadder.currentRung}/3
            </span>
          </div>

          {/* Ladder Rung Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {currentLadder.rungs.map((rung) => {
              const isCurrent = currentLadder.currentRung === rung.rung;
              const isDone = currentLadder.completedRungs.includes(rung.rung);

              let borderColor = '#e2e8f0';
              let bgColor = '#f8fafc';
              if (isDone) {
                borderColor = '#86efac';
                bgColor = '#f0fdf4';
              } else if (isCurrent) {
                borderColor = '#38bdf8';
                bgColor = '#f0f9ff';
              }

              return (
                <div
                  key={rung.rung}
                  style={{
                    border: `2px solid ${borderColor}`,
                    background: bgColor,
                    borderRadius: '12px',
                    padding: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        background: isDone ? '#22c55e' : isCurrent ? '#0284c7' : '#cbd5e1',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        fontWeight: 800,
                      }}
                    >
                      {isDone ? '✓' : rung.rung}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>
                          {rung.title}
                        </span>
                        {rung.isGateway && (
                          <span
                            style={{
                              background: '#fef08a',
                              color: '#854d0e',
                              fontSize: '10px',
                              fontWeight: 800,
                              padding: '2px 6px',
                              borderRadius: '6px',
                            }}
                          >
                            🪄 30s Gateway Step
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                        ⏱️ ~{rung.estimatedSeconds}s • แรงต้าน: {rung.frictionScore.toFixed(1)}/5.0 • {rung.description}
                      </div>
                    </div>
                  </div>

                  <div>
                    {isDone ? (
                      <span style={{ color: '#16a34a', fontWeight: 800, fontSize: '12px' }}>สำเร็จแล้ว 🎉</span>
                    ) : (
                      <button
                        onClick={() => {
                          setActiveRungSeconds(rung.estimatedSeconds);
                          setActiveRungTitle(rung.title);
                          setPacerElapsedSeconds(0);
                          setIsPacerActive(true);
                        }}
                        style={{
                          background: isCurrent ? '#0284c7' : '#e2e8f0',
                          color: isCurrent ? '#ffffff' : '#475569',
                          border: 'none',
                          padding: '6px 14px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {isCurrent ? 'เริ่มขั้นนี้ ⏱️' : 'สลับ'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3. Tiimo-Inspired Radial Visual Pacer Dial */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: '#334155' }}>
                Tiimo Visual Time-Blindness Pacer
              </span>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                🎵 60 BPM Subtle Cadence Pulse
              </span>
            </div>

            {/* Radial SVG Dial */}
            <div style={{ position: 'relative', width: '160px', height: '160px' }}>
              <svg width="160" height="160" viewBox="0 0 160 160">
                {/* Background Ring */}
                <circle cx="80" cy="80" r="68" stroke="#e2e8f0" strokeWidth="12" fill="none" />
                {/* Progress Ring with Gentle Color Transition */}
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  stroke={pacerState.currentColorTheme === 'calm_teal' ? '#0d9488' : '#0284c7'}
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray={2 * Math.PI * 68}
                  strokeDashoffset={(2 * Math.PI * 68) * (1 - pacerState.progressPct)}
                  strokeLinecap="round"
                  transform="rotate(-90 80 80)"
                  style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.5s ease' }}
                />
              </svg>

              {/* Inner Dial Metrics */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a' }}>
                  {activeRungSeconds - pacerElapsedSeconds}s
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>
                  {Math.round(pacerState.progressPct * 100)}% เสร็จสิ้น
                </div>
              </div>
            </div>

            {/* Active Task Details & Timer Controls */}
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>
                {activeRungTitle}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                ไร้เลขนับถอยหลังสีแดง • แสดงความก้าวหน้าแบบ Visual Area
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setIsPacerActive(!isPacerActive)}
                style={{
                  background: isPacerActive ? '#eab308' : '#0d9488',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 20px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(13, 148, 136, 0.25)',
                }}
              >
                {isPacerActive ? 'พักชั่วคราว ⏸️' : 'เริ่มเดินเวลา ⏱️'}
              </button>
              <button
                onClick={() => {
                  handleAdvanceRung(currentLadder.currentRung);
                }}
                style={{
                  background: '#22c55e',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(34, 197, 94, 0.25)',
                }}
              >
                เสร็จขั้นนี้ทันที (+15 Prana) ✨
              </button>
            </div>
          </div>

          {/* Ambient Co-Working Presence Banner (Inflow / Focusmate Body Double) */}
          <div
            style={{
              background: '#faf5ff',
              border: '1px dashed #c084fc',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '20px' }}>🐱</span>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#6b21a8' }}>
                  สหายร่วมเรียนรู้ (Virtual Body Double): ไครอส (Kairos)
                </div>
                <div style={{ fontSize: '11px', color: '#9333ea' }}>
                  กำลังนั่งทำงานอย่างสงบอยู่เคียงข้างคุณ • ปราศจากการตัดสิน
                </div>
              </div>
            </div>
            <span
              style={{
                background: '#e9d5ff',
                color: '#581c87',
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              Active Presence 🟢
            </span>
          </div>
        </div>
      </div>

      {/* 4. Celebratory Micro-Reward Modal / Toast */}
      {hasCelebratedWin && (
        <div
          style={{
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#ffffff',
            borderRadius: '12px',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 4px 16px rgba(16, 185, 129, 0.3)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '24px' }}>🏆</span>
            <div>
              <div style={{ fontWeight: 800, fontSize: '14px' }}>
                ยอดเยี่ยมมาก! คุณก้าวข้ามกำแพง Wall of Awful สำเร็จแล้ว 🎉
              </div>
              <div style={{ fontSize: '12px', opacity: 0.9 }}>
                ได้รับ +15 Prana และบันทึกก้าวเล็กนี้สู่ความสำเร็จที่แท้จริง
              </div>
            </div>
          </div>
          <button
            onClick={() => setHasCelebratedWin(false)}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: '#ffffff',
              padding: '6px 12px',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            ปิด
          </button>
        </div>
      )}
    </div>
  );
};
