import React, { useState, useEffect } from 'react';
import type { 
  HALTTrigger, 
  SomaticTechnique 
} from '@habit/core/harmReduction';
import { processUrgeSurfingSession } from '@habit/core/harmReduction';

export interface UrgeSurferModalProps {
  isOpen: boolean;
  habitTitle: string;
  onClose: () => void;
  onSessionComplete: (result: {
    durationSeconds: number;
    initialCraving: number;
    finalCraving: number;
    primaryHaltTrigger: HALTTrigger;
    somaticTechnique: SomaticTechnique;
    outcome: 'surfed_successfully' | 'partial_attenuation' | 'interrupted_or_slipped';
    xpAwarded: number;
    prideMessage: string;
  }) => void;
}

export const UrgeSurferModal: React.FC<UrgeSurferModalProps> = ({
  isOpen,
  habitTitle,
  onClose,
  onSessionComplete,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(600); // 10 minutes (600s)
  const [isActive, setIsActive] = useState<boolean>(false);
  const [initialCraving, setInitialCraving] = useState<number>(8);
  const [finalCraving, setFinalCraving] = useState<number>(4);
  const [selectedHalt, setSelectedHalt] = useState<HALTTrigger>('stressed');
  const [technique, setTechnique] = useState<SomaticTechnique>('physiological_sigh_4_7_8');
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');

  // Breathing pacer effect
  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive]);

  // Visual breathing wave cycles
  useEffect(() => {
    if (!isActive) return;

    let cycleTimer: ReturnType<typeof setTimeout>;
    if (technique === 'physiological_sigh_4_7_8') {
      // Inhale 4s -> Hold 7s -> Exhale 8s
      setBreathPhase('inhale');
      cycleTimer = setTimeout(() => {
        setBreathPhase('hold');
        cycleTimer = setTimeout(() => {
          setBreathPhase('exhale');
        }, 7000);
      }, 4000);
    } else {
      // Box breathing 4x4: 4s inhale -> 4s hold -> 4s exhale
      setBreathPhase('inhale');
      cycleTimer = setTimeout(() => {
        setBreathPhase('hold');
        cycleTimer = setTimeout(() => {
          setBreathPhase('exhale');
        }, 4000);
      }, 4000);
    }

    const interval = setInterval(() => {
      setBreathPhase('inhale');
      setTimeout(() => {
        setBreathPhase('hold');
        setTimeout(() => {
          setBreathPhase('exhale');
        }, technique === 'physiological_sigh_4_7_8' ? 7000 : 4000);
      }, 4000);
    }, technique === 'physiological_sigh_4_7_8' ? 19000 : 16000);

    return () => {
      clearTimeout(cycleTimer);
      clearInterval(interval);
    };
  }, [isActive, technique]);

  if (!isOpen) return null;

  const elapsedSeconds = 600 - secondsRemaining;
  const progressPercent = Math.round((elapsedSeconds / 600) * 100);

  const handleFinish = (isInterrupted = false) => {
    const actualDuration = elapsedSeconds;
    const finalIntensity = isInterrupted ? initialCraving : finalCraving;
    
    const evaluation = processUrgeSurfingSession({
      targetDurationSeconds: 600,
      actualDurationSeconds: actualDuration,
      initialCravingIntensity: initialCraving,
      finalCravingIntensity: finalIntensity,
      primaryHaltTrigger: selectedHalt,
      somaticTechnique: technique,
    });

    onSessionComplete({
      durationSeconds: actualDuration,
      initialCraving,
      finalCraving: finalIntensity,
      primaryHaltTrigger: selectedHalt,
      somaticTechnique: technique,
      outcome: evaluation.outcome,
      xpAwarded: evaluation.xpAwarded,
      prideMessage: evaluation.prideMessage,
    });
    onClose();
  };

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem',
    }}>
      <div className="card modal-content" style={{
        maxWidth: '520px',
        width: '100%',
        backgroundColor: '#1e293b',
        color: '#f8fafc',
        borderRadius: '16px',
        padding: '2rem',
        border: '1px solid #38bdf8',
        boxShadow: '0 10px 30px rgba(56, 189, 248, 0.2)',
      }}>
        <header style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <span style={{ fontSize: '2.5rem' }}>🌊</span>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0.5rem 0' }}>
            Urge Surfer: {habitTitle}
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>
            Cravings peak in 10-15 minutes and subside. Breathe with the wave.
          </p>
        </header>

        {/* Breathing Circle Visualization */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '2rem 0',
        }}>
          <div style={{
            width: '140px',
            height: '140px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, #38bdf8 0%, #0284c7 70%, #0369a1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 25px rgba(56, 189, 248, 0.6)',
            transform: breathPhase === 'inhale' ? 'scale(1.25)' : breathPhase === 'hold' ? 'scale(1.2)' : 'scale(0.85)',
            transition: breathPhase === 'inhale' ? 'transform 4s ease-out' : breathPhase === 'hold' ? 'transform 1s ease' : 'transform 7s ease-in',
          }}>
            <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '1px' }}>
              {isActive ? breathPhase : 'Ready'}
            </span>
          </div>

          <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'monospace', color: '#38bdf8' }}>
              {timeFormatted}
            </span>
            <div style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>
              {isActive ? `${progressPercent}% of craving wave traversed` : 'Press start to ride the wave'}
            </div>
          </div>
        </div>

        {/* HALT State Selector */}
        {!isActive && (
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.5rem' }}>
              What is driving this impulse right now? (HALT State):
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {(['stressed', 'tired', 'bored', 'hungry', 'angry', 'lonely', 'social_pressure'] as HALTTrigger[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedHalt(t)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '20px',
                    fontSize: '0.8rem',
                    border: '1px solid',
                    borderColor: selectedHalt === t ? '#38bdf8' : '#475569',
                    backgroundColor: selectedHalt === t ? 'rgba(56, 189, 248, 0.2)' : '#334155',
                    color: selectedHalt === t ? '#38bdf8' : '#e2e8f0',
                    cursor: 'pointer',
                  }}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Craving Intensity Sliders */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8' }}>
              Initial Craving (1-10): <strong style={{ color: '#f87171' }}>{initialCraving}</strong>
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={initialCraving}
              onChange={(e) => setInitialCraving(Number(e.target.value))}
              disabled={isActive}
              style={{ width: '100%' }}
            />
          </div>
          {elapsedSeconds > 30 && (
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8' }}>
                Current/Final Craving: <strong style={{ color: '#4ade80' }}>{finalCraving}</strong>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={finalCraving}
                onChange={(e) => setFinalCraving(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          {!isActive ? (
            <>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '0.6rem 1.2rem',
                  borderRadius: '8px',
                  backgroundColor: 'transparent',
                  border: '1px solid #64748b',
                  color: '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setIsActive(true)}
                style={{
                  padding: '0.6rem 1.4rem',
                  borderRadius: '8px',
                  backgroundColor: '#0284c7',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(2, 132, 199, 0.4)',
                }}
              >
                Start Wave Surfing (10m)
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleFinish(true)}
                style={{
                  padding: '0.6rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  color: '#fca5a5',
                  cursor: 'pointer',
                }}
              >
                Pause / Interrupted
              </button>
              <button
                type="button"
                onClick={() => handleFinish(false)}
                style={{
                  padding: '0.6rem 1.4rem',
                  borderRadius: '8px',
                  backgroundColor: '#10b981',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                }}
              >
                Wave Subsided! (+XP)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
