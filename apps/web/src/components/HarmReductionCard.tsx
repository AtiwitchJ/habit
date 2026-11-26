import React from 'react';
import type { HarmReductionMetrics } from '@habit/core/harmReduction';

export interface HarmReductionCardProps {
  habitTitle: string;
  unitName: string;
  metrics: HarmReductionMetrics;
  onRideWaveClick: () => void;
  onLogSlipClick: () => void;
}

export const HarmReductionCard: React.FC<HarmReductionCardProps> = ({
  habitTitle,
  unitName,
  metrics,
  onRideWaveClick,
  onLogSlipClick,
}) => {
  const moneySavedFormatted = (metrics.totalMoneySavedCents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });

  return (
    <article
      className="card harm-reduction-card"
      aria-label={`Harm reduction status for ${habitTitle}`}
      style={{
        borderRadius: '16px',
        border: '1px solid #334155',
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        padding: '1.5rem',
        boxShadow: '0 4px 18px rgba(0, 0, 0, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
      }}
    >
      {/* Header with Clean Index Gauge */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: '#38bdf8', letterSpacing: '1px', fontWeight: 700 }}>
            Harm Reduction & Sovereignty
          </span>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0.25rem 0' }}>
            {habitTitle}
          </h3>
        </div>

        {/* Clean Index Badge (Anti-AVE Equity) */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
        }}>
          <div style={{
            backgroundColor: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid #0284c7',
            padding: '0.35rem 0.75rem',
            borderRadius: '12px',
            color: '#38bdf8',
            fontWeight: 800,
            fontSize: '1.1rem',
          }}>
            {metrics.cleanIndexPercentage}%
          </div>
          <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.2rem' }}>
            Clean Index (Non-linear)
          </span>
        </div>
      </header>

      {/* Metrics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '0.75rem',
        backgroundColor: '#1e293b',
        padding: '1rem',
        borderRadius: '12px',
        textAlign: 'center',
      }}>
        <div>
          <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#4ade80' }}>
            {metrics.consecutiveCleanDays}
          </span>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
            Days Clean
          </p>
        </div>

        <div>
          <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#fbbf24' }}>
            {metrics.totalUnitsPrevented}
          </span>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
            Prevented {unitName}
          </p>
        </div>

        <div>
          <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#38bdf8' }}>
            {moneySavedFormatted}
          </span>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
            Saved
          </p>
        </div>

        <div>
          <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#c084fc' }}>
            {metrics.totalHoursReclaimed}h
          </span>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: '#94a3b8' }}>
            Reclaimed
          </p>
        </div>
      </div>

      {/* Biological / Cognitive Milestone Progress */}
      {metrics.unlockedMilestones.length > 0 && (
        <div style={{
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          padding: '0.75rem 1rem',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}>
          <span style={{ fontSize: '1.5rem' }}>🧬</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#4ade80' }}>
              Latest Biological Milestone: {metrics.unlockedMilestones[metrics.unlockedMilestones.length - 1].title}
            </div>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: '#cbd5e1' }}>
              {metrics.unlockedMilestones[metrics.unlockedMilestones.length - 1].medicalDescription}
            </p>
          </div>
        </div>
      )}

      {/* Action Footer */}
      <footer style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
        <button
          type="button"
          onClick={onRideWaveClick}
          style={{
            flex: 2,
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            backgroundColor: '#0284c7',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '0.9rem',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)',
          }}
        >
          <span>🌊</span>
          <span>Ride Craving Wave (10m)</span>
        </button>

        <button
          type="button"
          onClick={onLogSlipClick}
          style={{
            flex: 1,
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            backgroundColor: '#334155',
            color: '#cbd5e1',
            fontWeight: 600,
            fontSize: '0.85rem',
            border: '1px solid #475569',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.35rem',
          }}
        >
          <span>🛡️</span>
          <span>Log Slip (No Shame)</span>
        </button>
      </footer>
    </article>
  );
};
