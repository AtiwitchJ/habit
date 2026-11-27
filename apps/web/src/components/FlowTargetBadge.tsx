// apps/web/src/components/FlowTargetBadge.tsx
import React from 'react';
import type { AdaptiveTargetResolution } from '@habit/core/adaptiveFlow';

interface FlowTargetBadgeProps {
  resolution: AdaptiveTargetResolution;
  unit?: string;
  onClick?: () => void;
}

export const FlowTargetBadge: React.FC<FlowTargetBadgeProps> = ({ resolution, unit, onClick }) => {
  const { phase, effectiveTarget, progressionLevel, isDeload, isOverloaded } = resolution;

  let badgeStyle: React.CSSProperties = {
    background: 'rgba(120, 113, 108, 0.12)',
    color: 'var(--text, #333)',
    border: '1px solid rgba(120, 113, 108, 0.25)',
  };
  let icon = '🎯';
  let badgeText = `${effectiveTarget} ${unit || ''}`.trim();

  if (phase === 'circuit_breaker') {
    badgeStyle = {
      background: 'rgba(245, 158, 11, 0.16)',
      color: '#b45309',
      border: '1px solid rgba(245, 158, 11, 0.4)',
    };
    icon = '🛡️';
    badgeText = `MVA: ${effectiveTarget} ${unit || ''}`.trim();
  } else if (isDeload) {
    badgeStyle = {
      background: 'rgba(99, 102, 241, 0.16)',
      color: '#4338ca',
      border: '1px solid rgba(99, 102, 241, 0.4)',
    };
    icon = '🌊';
    badgeText = `Deload: ${effectiveTarget} ${unit || ''}`.trim();
  } else if (phase === 'peak_overload') {
    badgeStyle = {
      background: 'rgba(239, 68, 68, 0.16)',
      color: '#b91c1c',
      border: '1px solid rgba(239, 68, 68, 0.4)',
    };
    icon = '⚡';
    badgeText = `Peak: ${effectiveTarget} ${unit || ''}`.trim();
  } else if (isOverloaded) {
    badgeStyle = {
      background: 'rgba(16, 185, 129, 0.16)',
      color: '#047857',
      border: '1px solid rgba(16, 185, 129, 0.4)',
    };
    icon = '📈';
    badgeText = `+${effectiveTarget} ${unit || ''}`.trim();
  }

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '3px 10px',
        borderRadius: '999px',
        fontSize: '0.75rem',
        fontWeight: 700,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s ease',
        ...badgeStyle,
      }}
      title={resolution.recommendationNote || `Progression Level ${progressionLevel.toFixed(1)}`}
    >
      <span>{icon}</span>
      <span>{badgeText}</span>
      <span style={{ opacity: 0.65, fontSize: '0.65rem', fontFamily: 'monospace' }}>
        Lv.{progressionLevel.toFixed(1)}
      </span>
    </button>
  );
};
