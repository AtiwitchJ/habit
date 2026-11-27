// apps/web/src/components/PostCheckinFlowPrompt.tsx
import React, { useState } from 'react';
import type { FlowRating } from '@habit/core/adaptiveFlow';

interface PostCheckinFlowPromptProps {
  habitName: string;
  onRate: (rating: FlowRating) => void;
  onDismiss: () => void;
}

export const PostCheckinFlowPrompt: React.FC<PostCheckinFlowPromptProps> = ({
  habitName,
  onRate,
  onDismiss,
}) => {
  const [selected, setSelected] = useState<FlowRating | null>(null);

  const handleSelect = (rating: FlowRating) => {
    setSelected(rating);
    onRate(rating);
    setTimeout(onDismiss, 500);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        padding: '14px',
        borderRadius: '16px',
        background: 'var(--surface, #fff)',
        border: '1px solid var(--border-color, rgba(0,0,0,0.1))',
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        animation: 'springPop 0.25s ease',
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '420px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: '0 4px',
        }}
      >
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted, #666)' }}>
          รู้สึกอย่างไรกับ <strong style={{ color: 'var(--text, #111)' }}>{habitName}</strong> วันนี้?
        </span>
        <button
          type="button"
          onClick={onDismiss}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted, #999)',
            fontSize: '0.9rem',
            cursor: 'pointer',
            padding: '2px 6px',
          }}
        >
          ✕
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          width: '100%',
        }}
      >
        {/* Rating 1: Too Easy */}
        <button
          type="button"
          onClick={() => handleSelect(1)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '10px 6px',
            borderRadius: '12px',
            border: selected === 1 ? '2px solid #3b82f6' : '1px solid rgba(0,0,0,0.08)',
            background: selected === 1 ? 'rgba(59, 130, 246, 0.15)' : 'var(--surface-sunken, rgba(0,0,0,0.03))',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <span style={{ fontSize: '1.4rem' }}>😴</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: '4px', color: '#1d4ed8' }}>
            ง่ายเกินไป
          </span>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted, #777)' }}>Boredom</span>
        </button>

        {/* Rating 2: Flow Sweet Spot */}
        <button
          type="button"
          onClick={() => handleSelect(2)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '10px 6px',
            borderRadius: '12px',
            border: selected === 2 ? '2px solid #10b981' : '1px solid rgba(0,0,0,0.08)',
            background: selected === 2 ? 'rgba(16, 185, 129, 0.15)' : 'var(--surface-sunken, rgba(0,0,0,0.03))',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <span style={{ fontSize: '1.4rem' }}>🎯</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: '4px', color: '#047857' }}>
            โฟลว์พอดี
          </span>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted, #777)' }}>Optimal Flow</span>
        </button>

        {/* Rating 3: Overwhelmed */}
        <button
          type="button"
          onClick={() => handleSelect(3)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '10px 6px',
            borderRadius: '12px',
            border: selected === 3 ? '2px solid #ef4444' : '1px solid rgba(0,0,0,0.08)',
            background: selected === 3 ? 'rgba(239, 68, 68, 0.15)' : 'var(--surface-sunken, rgba(0,0,0,0.03))',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <span style={{ fontSize: '1.4rem' }}>🥵</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, marginTop: '4px', color: '#b91c1c' }}>
            หนักเกินไป
          </span>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted, #777)' }}>Struggle</span>
        </button>
      </div>
    </div>
  );
};
