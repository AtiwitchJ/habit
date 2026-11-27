import React, { useState, useEffect } from 'react';
import {
  type ElasticHabitDefinition,
  type ElasticCheckinRecord,
  type ExertionDensityMetrics,
  calculateExertionDensity,
  evaluateDownshiftAdvice,
  formatTierStreakSummary,
  PRESET_ELASTIC_TEMPLATES,
} from '@habit/core/elasticHabit';
import { ElasticCheckinModal } from './ElasticCheckinModal';

const ELASTIC_STORAGE_KEY = 'habit_elastic_records_v1';

interface ElasticHabitCardProps {
  habit?: ElasticHabitDefinition;
  onCheckinSuccess?: (record: ElasticCheckinRecord) => void;
  sleepDebtHours?: number;
}

export const ElasticHabitCard: React.FC<ElasticHabitCardProps> = ({
  habit = PRESET_ELASTIC_TEMPLATES[0],
  onCheckinSuccess,
  sleepDebtHours,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [records, setRecords] = useState<ElasticCheckinRecord[]>([]);
  const [currentModalityId, setCurrentModalityId] = useState<string>(
    habit.defaultModalityId || habit.modalities[0]?.id || ''
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`${ELASTIC_STORAGE_KEY}_${habit.id}`);
      if (stored) {
        setRecords(JSON.parse(stored));
      }
    } catch {}
  }, [habit.id]);

  const activeModality =
    habit.modalities.find((m) => m.id === currentModalityId) || habit.modalities[0];

  const todayStr = new Date().toISOString().split('T')[0];
  const todayRecord = records.find((r) => r.date === todayStr);

  // Compute metrics over 7-day rolling window
  const metrics: ExertionDensityMetrics = calculateExertionDensity(records, 7, records.length);

  const downshiftAdvice = evaluateDownshiftAdvice(
    {
      sleepDebtHours,
      currentHour: new Date().getHours(),
      consecutiveEliteDays: records.slice(-3).every((r) => r.tier === 'elite') ? 3 : 0,
    },
    habit
  );

  const handleCheckinComplete = (record: ElasticCheckinRecord) => {
    const updated = [record, ...records.filter((r) => r.date !== record.date)];
    setRecords(updated);
    try {
      localStorage.setItem(`${ELASTIC_STORAGE_KEY}_${habit.id}`, JSON.stringify(updated));
    } catch {}

    if (onCheckinSuccess) {
      onCheckinSuccess(record);
    }
  };

  return (
    <div
      style={{
        background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)',
        border: '1px solid #334155',
        borderRadius: '16px',
        padding: '18px 20px',
        color: '#f8fafc',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
      }}
    >
      {/* Header & Badges */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              style={{
                background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
                color: '#0f172a',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '6px',
                letterSpacing: '0.04em',
              }}
            >
              ELASTIC MATRIX 3x3
            </span>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              ต่อต้านความเปราะบาง (Anti-Fragile)
            </span>
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#f8fafc' }}>
            {habit.title}
          </h3>
        </div>

        {/* Status Badge */}
        {todayRecord ? (
          <span
            style={{
              backgroundColor:
                todayRecord.tier === 'elite'
                  ? 'rgba(168, 85, 247, 0.2)'
                  : todayRecord.tier === 'plus'
                  ? 'rgba(56, 189, 248, 0.2)'
                  : todayRecord.tier === 'mini'
                  ? 'rgba(16, 185, 129, 0.2)'
                  : 'rgba(100, 116, 139, 0.2)',
              border: `1px solid ${
                todayRecord.tier === 'elite'
                  ? '#a855f7'
                  : todayRecord.tier === 'plus'
                  ? '#38bdf8'
                  : todayRecord.tier === 'mini'
                  ? '#10b981'
                  : '#64748b'
              }`,
              color:
                todayRecord.tier === 'elite'
                  ? '#c084fc'
                  : todayRecord.tier === 'plus'
                  ? '#38bdf8'
                  : todayRecord.tier === 'mini'
                  ? '#34d399'
                  : '#94a3b8',
              fontSize: '0.78rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '20px',
            }}
          >
            ✓ วันนี้: {todayRecord.tier.toUpperCase()} ({todayRecord.achievedValue} {todayRecord.unit})
          </span>
        ) : (
          <span
            style={{
              backgroundColor: 'rgba(234, 179, 8, 0.15)',
              border: '1px solid rgba(234, 179, 8, 0.4)',
              color: '#facc15',
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '3px 8px',
              borderRadius: '12px',
            }}
          >
            ยังไม่ได้เช็คอิน
          </span>
        )}
      </div>

      {/* Downshift Advice Warning if applicable */}
      {downshiftAdvice.shouldDownshift && !todayRecord && (
        <div
          style={{
            marginTop: '12px',
            backgroundColor: 'rgba(245, 158, 11, 0.1)',
            borderLeft: '3px solid #f59e0b',
            padding: '8px 12px',
            borderRadius: '0 8px 8px 0',
            fontSize: '0.8rem',
            color: '#fde68a',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>⚡</span>
          <span>{downshiftAdvice.compassionateNudge}</span>
        </div>
      )}

      {/* Modality Selector Buttons */}
      <div style={{ marginTop: '14px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        {habit.modalities.map((mod) => (
          <button
            key={mod.id}
            type="button"
            onClick={() => setCurrentModalityId(mod.id)}
            style={{
              padding: '5px 10px',
              borderRadius: '8px',
              border: currentModalityId === mod.id ? '1px solid #38bdf8' : '1px solid #334155',
              backgroundColor: currentModalityId === mod.id ? '#0c4a6e' : '#0f172a',
              color: currentModalityId === mod.id ? '#38bdf8' : '#94a3b8',
              fontSize: '0.78rem',
              fontWeight: currentModalityId === mod.id ? 700 : 500,
              cursor: 'pointer',
            }}
          >
            {mod.name}
          </button>
        ))}
      </div>

      {/* 3-Tier Targets Preview Strip */}
      <div
        style={{
          marginTop: '12px',
          backgroundColor: '#0f172a',
          borderRadius: '12px',
          padding: '10px 14px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '8px',
          textAlign: 'center',
          border: '1px solid #1e293b',
        }}
      >
        <div style={{ borderRight: '1px solid #1e293b' }}>
          <div style={{ fontSize: '0.68rem', color: '#10b981', fontWeight: 700 }}>MINI (MED)</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#34d399', marginTop: '2px' }}>
            {activeModality.miniTarget} {activeModality.unit}
          </div>
          <div style={{ fontSize: '0.65rem', color: '#64748b' }}>+10 XP</div>
        </div>

        <div style={{ borderRight: '1px solid #1e293b' }}>
          <div style={{ fontSize: '0.68rem', color: '#38bdf8', fontWeight: 700 }}>PLUS (CORE)</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#38bdf8', marginTop: '2px' }}>
            {activeModality.plusTarget} {activeModality.unit}
          </div>
          <div style={{ fontSize: '0.65rem', color: '#64748b' }}>+25 XP · 🛡️ Shard</div>
        </div>

        <div>
          <div style={{ fontSize: '0.68rem', color: '#c084fc', fontWeight: 700 }}>ELITE (PEAK)</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#c084fc', marginTop: '2px' }}>
            {activeModality.eliteTarget} {activeModality.unit}
          </div>
          <div style={{ fontSize: '0.65rem', color: '#64748b' }}>+60 XP · 🌿 Prana</div>
        </div>
      </div>

      {/* Exertion Density & Anti-Fragile Telemetry */}
      <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #1e293b' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
          <span style={{ color: '#94a3b8' }}>
            {formatTierStreakSummary(metrics)}
          </span>
          <span
            style={{
              color:
                metrics.velocityState === 'overdrive'
                  ? '#c084fc'
                  : metrics.velocityState === 'preservation'
                  ? '#34d399'
                  : '#38bdf8',
              fontWeight: 700,
            }}
          >
            {Math.round(metrics.exertionDensity * 100)}% Baseline
          </span>
        </div>

        {/* Progress Bar Gauge */}
        <div
          style={{
            height: '6px',
            backgroundColor: '#0f172a',
            borderRadius: '3px',
            marginTop: '8px',
            overflow: 'hidden',
            display: 'flex',
          }}
        >
          <div
            style={{
              width: `${Math.min(100, metrics.exertionDensity * 100)}%`,
              background:
                metrics.velocityState === 'overdrive'
                  ? 'linear-gradient(90deg, #38bdf8, #a855f7)'
                  : metrics.velocityState === 'preservation'
                  ? '#10b981'
                  : 'linear-gradient(90deg, #10b981, #38bdf8)',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {/* Checkin Action Trigger */}
      <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          style={{
            padding: '9px 20px',
            borderRadius: '10px',
            border: 'none',
            background: todayRecord
              ? '#334155'
              : 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
            color: todayRecord ? '#cbd5e1' : '#0f172a',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            boxShadow: todayRecord ? 'none' : '0 4px 14px rgba(56, 189, 248, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span>🎯</span>
          <span>{todayRecord ? 'แก้ไขระดับเช็คอิน' : 'เช็คอินแบบยืดหยุ่น (Elastic Check-in)'}</span>
        </button>
      </div>

      {/* Modal */}
      <ElasticCheckinModal
        habit={habit}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCheckinComplete={handleCheckinComplete}
        downshiftContext={{ sleepDebtHours }}
        currentStreak={metrics.currentStreakDays}
      />
    </div>
  );
};
