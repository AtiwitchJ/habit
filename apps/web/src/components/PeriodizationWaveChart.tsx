// apps/web/src/components/PeriodizationWaveChart.tsx
import React from 'react';

interface PeriodizationWaveChartProps {
  currentWeek: 1 | 2 | 3 | 4;
  baseTarget: number;
  unit?: string;
  deloadFactor?: number;
}

export const PeriodizationWaveChart: React.FC<PeriodizationWaveChartProps> = ({
  currentWeek,
  baseTarget,
  unit = '',
  deloadFactor = 0.7,
}) => {
  const weeks = [
    { week: 1, label: 'W1 Base', multiplier: 1.0, desc: 'Conditioning (100%)' },
    { week: 2, label: 'W2 Step', multiplier: 1.05, desc: 'Step (+5%)' },
    { week: 3, label: 'W3 Peak', multiplier: 1.10, desc: 'Peak Overload (+10%)' },
    { week: 4, label: 'W4 Deload', multiplier: deloadFactor, desc: 'Consolidation (70%)' },
  ];

  const maxVal = Math.max(1, baseTarget * 1.15);

  return (
    <div
      style={{
        width: '100%',
        padding: '16px',
        borderRadius: '16px',
        background: 'var(--surface-sunken, rgba(0,0,0,0.03))',
        border: '1px solid var(--border-color, rgba(0,0,0,0.08))',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '14px',
        }}
      >
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: 'var(--text-muted, #888)',
          }}
        >
          🌊 คลื่นฝึก 3:1 Mesocycle Wave (Periodization)
        </span>
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '6px',
            background: 'var(--surface-elevated, rgba(0,0,0,0.06))',
            color: 'var(--text, #333)',
          }}
        >
          สัปดาห์ปัจจุบัน: สัปดาห์ที่ {currentWeek}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '10px',
          alignItems: 'flex-end',
          height: '130px',
          paddingTop: '10px',
        }}
      >
        {weeks.map((w) => {
          const targetVal = Math.round(baseTarget * w.multiplier);
          const heightPercent = Math.max(25, (targetVal / maxVal) * 100);
          const isCurrent = w.week === currentWeek;
          const isDeload = w.week === 4;

          let barBg = 'rgba(120, 113, 108, 0.2)';
          let barColor = 'var(--text, #444)';
          let ringBorder = 'none';

          if (isCurrent) {
            if (isDeload) {
              barBg = 'linear-gradient(180deg, #6366f1 0%, #4f46e5 100%)';
              barColor = '#fff';
              ringBorder = '2px solid #818cf8';
            } else if (w.week === 3) {
              barBg = 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)';
              barColor = '#fff';
              ringBorder = '2px solid #f87171';
            } else {
              barBg = 'linear-gradient(180deg, #10b981 0%, #059669 100%)';
              barColor = '#fff';
              ringBorder = '2px solid #34d399';
            }
          } else if (isDeload) {
            barBg = 'rgba(99, 102, 241, 0.25)';
            barColor = '#4f46e5';
          }

          return (
            <div
              key={w.week}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                height: '100%',
                justifyContent: 'flex-end',
              }}
            >
              <span
                style={{
                  fontSize: '0.7rem',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  color: isCurrent ? 'var(--text, #111)' : 'var(--text-muted, #777)',
                  marginBottom: '4px',
                }}
              >
                {targetVal} {unit}
              </span>
              <div
                style={{
                  width: '100%',
                  height: `${heightPercent}%`,
                  borderRadius: '8px 8px 0 0',
                  background: barBg,
                  color: barColor,
                  border: ringBorder,
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'center',
                  paddingTop: '4px',
                  fontSize: '0.65rem',
                  fontWeight: 800,
                  transition: 'all 0.3s ease',
                  boxShadow: isCurrent ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
                }}
              >
                {isCurrent && <span style={{ animation: 'pulse 1.5s infinite' }}>●</span>}
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: isCurrent ? 800 : 600,
                  marginTop: '6px',
                  color: isCurrent ? 'var(--text, #111)' : 'var(--text-muted, #777)',
                }}
              >
                {w.label}
              </span>
              <span
                style={{
                  fontSize: '0.62rem',
                  color: 'var(--text-muted, #888)',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  width: '100%',
                }}
              >
                {w.desc}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
