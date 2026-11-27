// apps/web/src/components/CostOfDistractionWidget.tsx
import React from 'react';
import type { CostOfDistractionMetrics } from '@habit/core/dopamineReroute';

interface Props {
  metrics: CostOfDistractionMetrics;
}

export const CostOfDistractionWidget: React.FC<Props> = ({ metrics }) => {
  const hoursSaved = (metrics.minutesSavedEstimated / 60).toFixed(1);

  return (
    <div
      style={{
        background: '#0f172a',
        border: '1px solid #1e293b',
        borderRadius: 24,
        padding: 20,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.25)',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Widget Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              padding: 8,
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              fontSize: 18,
            }}
          >
            🛡️
          </div>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#f1f5f9' }}>
              Life Reclaimed Ledger
            </h3>
            <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>
              Distraction impulses successfully transformed into life gains
            </p>
          </div>
        </div>
        <div
          style={{
            background: 'rgba(6, 78, 59, 0.6)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            color: '#34d399',
            padding: '4px 10px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <span>✨</span>
          <span>{metrics.resistedPercentage}% Resisted</span>
        </div>
      </div>

      {/* Hero Stat: Hours Saved */}
      <div
        style={{
          background: 'rgba(2, 6, 23, 0.7)',
          border: '1px solid #1e293b',
          borderRadius: 18,
          padding: 16,
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <span
            style={{
              fontSize: 10,
              textTransform: 'uppercase',
              fontWeight: 700,
              letterSpacing: 0.8,
              color: '#94a3b8',
            }}
          >
            Total Time Reclaimed
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
            <span style={{ fontSize: 36, fontWeight: 800, color: '#34d399', letterSpacing: -0.5 }}>
              {hoursSaved}
            </span>
            <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>hours of your life</span>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>Interventions</span>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0', marginTop: 2 }}>
            {metrics.successfulResistCount + metrics.habitsSwappedCount}
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>
              {' '}/ {metrics.totalInterventionsCount}
            </span>
          </div>
        </div>
      </div>

      {/* Equivalency Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {/* Book Equivalent */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            borderRadius: 14,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ fontSize: 20 }}>📖</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
            {metrics.booksEquivalentEstimated}
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>Books Equivalent</div>
        </div>

        {/* Workout Equivalent */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            borderRadius: 14,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ fontSize: 20 }}>💪</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
            {metrics.workoutsEquivalentEstimated}
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>Workouts Saved</div>
        </div>

        {/* Deep Work Equivalent */}
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            border: '1px solid rgba(51, 65, 85, 0.6)',
            borderRadius: 14,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ fontSize: 20 }}>🎯</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#f8fafc' }}>
            {metrics.deepWorkHoursEstimated}h
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>Deep Work Focus</div>
        </div>
      </div>

      {/* Footer Habit Swap Counter */}
      <div
        style={{
          marginTop: 14,
          paddingTop: 12,
          borderTop: '1px solid #1e293b',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 11,
          color: '#94a3b8',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>⚡️</span>
          <span>Premack Habit Swaps Executed:</span>
        </div>
        <span style={{ fontWeight: 700, color: '#34d399' }}>
          {metrics.habitsSwappedCount} habits completed
        </span>
      </div>
    </div>
  );
};
