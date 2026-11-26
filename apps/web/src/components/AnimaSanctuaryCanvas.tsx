import React from 'react';
import type { AnimaFamiliar, EvolutionStage, ElementalAspect } from '@habit/core/animaSanctuary';

export interface AnimaSanctuaryCanvasProps {
  familiar: AnimaFamiliar;
  onPet?: () => void;
  onDispatchExpedition?: () => void;
  onResolveEpiphany?: () => void;
}

const STAGE_EMOJIS: Record<EvolutionStage, string> = {
  hatchling: '🐣',
  fledgling: '🕊️',
  guardian: '🦅',
  elder_paragon: '✨🦚✨',
};

const ASPECT_COLORS: Record<ElementalAspect, { border: string; glow: string; label: string }> = {
  ignis: { border: '#ef4444', glow: 'rgba(239, 68, 68, 0.25)', label: 'Ignis (Vitality & Grit)' },
  aqua: { border: '#06b6d4', glow: 'rgba(6, 182, 212, 0.25)', label: 'Aqua (Resilience & Calm)' },
  terra: { border: '#10b981', glow: 'rgba(16, 185, 129, 0.25)', label: 'Terra (Discipline & Grounding)' },
  zephyr: { border: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.25)', label: 'Zephyr (Curiosity & Intellect)' },
  aether: { border: '#f59e0b', glow: 'rgba(245, 158, 11, 0.25)', label: 'Aether (Mindfulness & Spirit)' },
};

export const AnimaSanctuaryCanvas: React.FC<AnimaSanctuaryCanvasProps> = ({
  familiar,
  onPet,
  onDispatchExpedition,
  onResolveEpiphany,
}) => {
  const aspectStyle = ASPECT_COLORS[familiar.dominantAspect];
  const isExpedition = familiar.state === 'expedition';
  const isResting = familiar.state === 'resting';
  const isSleeping = familiar.state === 'sleeping';
  const isSlumbering = familiar.state === 'slumbering';

  return (
    <section
      className="card anima-sanctuary-canvas"
      aria-label="Habit Familiar Sanctuary"
      style={{
        borderColor: aspectStyle.border,
        boxShadow: `0 4px 20px ${aspectStyle.glow}`,
        padding: '1.25rem',
        borderRadius: '16px',
        background: 'linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))',
        margin: '1rem 0',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>
            {familiar.name} <span style={{ fontSize: '0.85rem', opacity: 0.8 }}>({familiar.stage})</span>
          </h3>
          <span style={{ fontSize: '0.8rem', color: aspectStyle.border, fontWeight: 600 }}>
            Lv. {familiar.level} • {aspectStyle.label}
          </span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
            🔮 Prana: {familiar.prana} / {familiar.maxPrana}
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem 0',
          cursor: onPet ? 'pointer' : 'default',
        }}
        onClick={onPet}
        title="Tap gently to pet and share warmth"
      >
        <div
          style={{
            fontSize: '3.5rem',
            filter: `drop-shadow(0 0 12px ${aspectStyle.border})`,
            transition: 'transform 0.2s ease',
          }}
        >
          {STAGE_EMOJIS[familiar.stage]}
        </div>
        <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem', fontStyle: 'italic', opacity: 0.85 }}>
          {isSleeping && '💤 Sleeping peacefully under starlight...'}
          {isSlumbering && '🌿 In gentle slumber. Welcome them back with any action!'}
          {isExpedition && '🗺️ Exploring a distant biome...'}
          {isResting && '✨ Returned from expedition with an epiphany!'}
          {!isSleeping && !isSlumbering && !isExpedition && !isResting && '💖 Purring softly in your sanctuary.'}
        </p>
      </div>

      {/* Personality Trait Bars */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem' }}>
        <div>🔍 Curiosity: {familiar.personality.curiosity}%</div>
        <div>🛡️ Resilience: {familiar.personality.resilience}%</div>
        <div>💚 Compassion: {familiar.personality.compassion}%</div>
        <div>⚡ Grit: {familiar.personality.grit}%</div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
        {familiar.state === 'idle' && onDispatchExpedition && (
          <button
            type="button"
            onClick={onDispatchExpedition}
            style={{
              flex: 1,
              padding: '0.5rem',
              borderRadius: '8px',
              border: 'none',
              background: aspectStyle.border,
              color: '#fff',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            🚀 Dispatch Biome Expedition (40 Prana)
          </button>
        )}

        {isResting && onResolveEpiphany && (
          <button
            type="button"
            onClick={onResolveEpiphany}
            style={{
              flex: 1,
              padding: '0.5rem',
              borderRadius: '8px',
              border: 'none',
              background: '#10b981',
              color: '#fff',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            📜 Read Epiphany & Receive Relic
          </button>
        )}
      </div>
    </section>
  );
};
