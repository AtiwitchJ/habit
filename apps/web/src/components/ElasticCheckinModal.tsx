import React, { useState } from 'react';
import {
  type ElasticHabitDefinition,
  type HabitModality,
  type ElasticTierLevel,
  type ElasticCheckinRecord,
  type CognitiveDownshiftingContext,
  createElasticCheckin,
  evaluateDownshiftAdvice,
  calculateElasticRewards,
} from '@habit/core/elasticHabit';

interface ElasticCheckinModalProps {
  habit: ElasticHabitDefinition;
  isOpen: boolean;
  onClose: () => void;
  onCheckinComplete: (record: ElasticCheckinRecord) => void;
  downshiftContext?: CognitiveDownshiftingContext;
  currentStreak?: number;
}

export const ElasticCheckinModal: React.FC<ElasticCheckinModalProps> = ({
  habit,
  isOpen,
  onClose,
  onCheckinComplete,
  downshiftContext = {},
  currentStreak = 0,
}) => {
  const [selectedModalityId, setSelectedModalityId] = useState<string>(
    habit.defaultModalityId || habit.modalities[0]?.id || ''
  );
  const [customValue, setCustomValue] = useState<number | ''>('');
  const [selectedTier, setSelectedTier] = useState<ElasticTierLevel | null>(null);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const currentModality =
    habit.modalities.find((m) => m.id === selectedModalityId) || habit.modalities[0];

  const downshiftAdvice = evaluateDownshiftAdvice(
    {
      currentHour: new Date().getHours(),
      ...downshiftContext,
    },
    habit
  );

  const handleSelectTierPreset = (tier: ElasticTierLevel) => {
    setSelectedTier(tier);
    if (tier === 'mini') setCustomValue(currentModality.miniTarget);
    else if (tier === 'plus') setCustomValue(currentModality.plusTarget);
    else if (tier === 'elite') setCustomValue(currentModality.eliteTarget);
    else if (tier === 'rest') setCustomValue(0);
  };

  const handleCommitCheckin = () => {
    if (!currentModality) return;

    let targetTier: ElasticTierLevel = selectedTier || 'plus';
    const numVal = typeof customValue === 'number' ? customValue : currentModality.plusTarget;

    const record = createElasticCheckin({
      habit,
      date: new Date().toISOString().split('T')[0],
      modalityId: currentModality.id,
      achievedValue: numVal,
      currentStreak,
      notes: notes.trim() || undefined,
      forceTier: selectedTier || undefined,
    });

    onCheckinComplete(record);
    onClose();
  };

  const miniRewards = calculateElasticRewards('mini', currentStreak);
  const plusRewards = calculateElasticRewards('plus', currentStreak);
  const eliteRewards = calculateElasticRewards('elite', currentStreak);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        style={{
          backgroundColor: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '540px',
          padding: '24px',
          color: '#f8fafc',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600, textTransform: 'uppercase' }}>
              🎯 Stephen Guise 3x3 Elastic Matrix
            </span>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '4px 0 0 0', color: '#fff' }}>
              {habit.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#334155',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
            }}
          >
            ✕
          </button>
        </div>

        {/* Cognitive Downshifting Advisor Banner */}
        {downshiftAdvice.shouldDownshift && (
          <div
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              borderRadius: '12px',
              padding: '12px 14px',
              marginBottom: '18px',
              display: 'flex',
              gap: '10px',
              alignItems: 'flex-start',
            }}
          >
            <span style={{ fontSize: '1.2rem' }}>⚡</span>
            <div style={{ fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 600, color: '#fbbf24' }}>คำแนะนำปรับลดความฝืด (Cognitive Downshift)</div>
              <div style={{ color: '#cbd5e1', marginTop: '2px' }}>{downshiftAdvice.reasonMessage}</div>
              <div style={{ color: '#38bdf8', marginTop: '4px', fontStyle: 'italic' }}>
                💡 {downshiftAdvice.compassionateNudge}
              </div>
            </div>
          </div>
        )}

        {/* Lateral Modality Selector Tabs */}
        <div style={{ marginBottom: '18px' }}>
          <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '8px' }}>
            เลือกรูปแบบการทำ (Lateral Modality)
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {habit.modalities.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  setSelectedModalityId(mod.id);
                  setSelectedTier(null);
                  setCustomValue('');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: selectedModalityId === mod.id ? '2px solid #38bdf8' : '1px solid #334155',
                  backgroundColor: selectedModalityId === mod.id ? 'rgba(56, 189, 248, 0.15)' : '#0f172a',
                  color: selectedModalityId === mod.id ? '#38bdf8' : '#cbd5e1',
                  fontWeight: selectedModalityId === mod.id ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {mod.name}
              </button>
            ))}
          </div>
        </div>

        {/* 3-Tier Execution Cards (Mini, Plus, Elite) */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ fontSize: '0.82rem', color: '#94a3b8', display: 'block', marginBottom: '8px' }}>
            เลือกระดับเป้าหมายที่ต้องการทำในวันนี้ (3-Tier Execution Matrix)
          </label>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* 1. Mini Tier */}
            <div
              onClick={() => handleSelectTierPreset('mini')}
              style={{
                border: selectedTier === 'mini' ? '2px solid #10b981' : '1px solid #334155',
                backgroundColor: selectedTier === 'mini' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                borderRadius: '14px',
                padding: '14px 16px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      backgroundColor: '#064e3b',
                      color: '#34d399',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    MINI (MED)
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: '#34d399' }}>
                    {currentModality.miniTarget} {currentModality.unit}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
                  เป้าหมายขั้นต่ำสุด (ชนะ 100% รักษา Streak ป้องกันนิสัยหลุด)
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#34d399' }}>+{miniRewards.xp} XP</div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>+{miniRewards.gold} Gold · 1 pt</div>
              </div>
            </div>

            {/* 2. Plus Tier */}
            <div
              onClick={() => handleSelectTierPreset('plus')}
              style={{
                border: selectedTier === 'plus' ? '2px solid #38bdf8' : '1px solid #334155',
                backgroundColor: selectedTier === 'plus' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                borderRadius: '14px',
                padding: '14px 16px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      backgroundColor: '#0c4a6e',
                      color: '#38bdf8',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    PLUS (CORE)
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: '#38bdf8' }}>
                    {currentModality.plusTarget} {currentModality.unit}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
                  เป้าหมายมาตรฐาน (ความเข้มข้นสมดุล เติบโตอย่างมั่นคง)
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#38bdf8' }}>+{plusRewards.xp} XP</div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  +{plusRewards.gold} Gold · 🛡️ +{plusRewards.shieldShards} Shard · 3 pts
                </div>
              </div>
            </div>

            {/* 3. Elite Tier */}
            <div
              onClick={() => handleSelectTierPreset('elite')}
              style={{
                border: selectedTier === 'elite' ? '2px solid #a855f7' : '1px solid #334155',
                backgroundColor: selectedTier === 'elite' ? 'rgba(168, 85, 247, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                borderRadius: '14px',
                padding: '14px 16px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      backgroundColor: '#581c87',
                      color: '#c084fc',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    ELITE (OVERDRIVE)
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: '#c084fc' }}>
                    {currentModality.eliteTarget} {currentModality.unit}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
                  เป้าหมายท้าทายสูงสุด (วันที่พลังล้นเหลือ สปริ้นท์ทำลายสถิติ)
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#c084fc' }}>+{eliteRewards.xp} XP</div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  +{eliteRewards.gold} Gold · 🌿 +{eliteRewards.animaPrana} Prana · 6 pts
                </div>
              </div>
            </div>

            {/* 4. Rest Day Option */}
            <div
              onClick={() => handleSelectTierPreset('rest')}
              style={{
                border: selectedTier === 'rest' ? '2px solid #64748b' : '1px dashed #334155',
                backgroundColor: selectedTier === 'rest' ? 'rgba(100, 116, 139, 0.2)' : 'transparent',
                borderRadius: '14px',
                padding: '10px 16px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1rem' }}>🛌</span>
                <span style={{ fontSize: '0.85rem', color: '#cbd5e1', fontWeight: 600 }}>
                  วันพักฟื้นอย่างมีสติ (Conscious Rest Day)
                </span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>+5 XP · ป้องกัน Streak ไม่ขาด</span>
            </div>
          </div>
        </div>

        {/* Custom Value & Note Input */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '12px' }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
              จำนวนจริงที่ทำได้ ({currentModality.unit})
            </label>
            <input
              type="number"
              value={customValue}
              onChange={(e) => {
                const val = e.target.value === '' ? '' : parseFloat(e.target.value);
                setCustomValue(val);
                if (typeof val === 'number') {
                  if (val >= currentModality.eliteTarget) setSelectedTier('elite');
                  else if (val >= currentModality.plusTarget) setSelectedTier('plus');
                  else if (val >= currentModality.miniTarget) setSelectedTier('mini');
                  else setSelectedTier('rest');
                }
              }}
              placeholder={`เช่น ${currentModality.plusTarget}`}
              style={{
                width: '100%',
                backgroundColor: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '10px',
                padding: '10px 12px',
                color: '#fff',
                fontSize: '0.9rem',
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
              โน้ตสะท้อนความรู้สึก (Reflection)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="เช่น วันนี้สดชื่นมาก วิดพื้นคล่องตัว"
              style={{
                width: '100%',
                backgroundColor: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '10px',
                padding: '10px 12px',
                color: '#fff',
                fontSize: '0.9rem',
              }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#94a3b8',
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleCommitCheckin}
            style={{
              padding: '10px 24px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
              color: '#0f172a',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(56, 189, 248, 0.4)',
            }}
          >
            ✓ บันทึกเช็คอินยืดหยุ่น ({selectedTier ? selectedTier.toUpperCase() : 'PLUS'})
          </button>
        </div>
      </div>
    </div>
  );
};
