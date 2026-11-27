// apps/web/src/components/BreathingFrictionOverlay.tsx
import React, { useState, useEffect } from 'react';
import type { MicroHabitOption, InterceptionTarget } from '@habit/core/dopamineReroute';

interface Props {
  target: InterceptionTarget;
  dailyOpenCount: number;
  totalFrictionSeconds: number;
  recommendedHabit?: MicroHabitOption | null;
  onResistedAndClosed: () => void;
  onSwappedForHabit: (habit: MicroHabitOption) => void;
  onContinueToApp: () => void;
  onEmergencyBypass: () => void;
}

export const BreathingFrictionOverlay: React.FC<Props> = ({
  target,
  dailyOpenCount,
  totalFrictionSeconds,
  recommendedHabit,
  onResistedAndClosed,
  onSwappedForHabit,
  onContinueToApp,
  onEmergencyBypass,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(Math.max(1, Math.round(totalFrictionSeconds)));
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [canProceed, setCanProceed] = useState<boolean>(totalFrictionSeconds <= 0);
  const [showEmergencyModal, setShowEmergencyModal] = useState<boolean>(false);

  // 10-second resonant breathing cycle: 4s inhale, 1s hold, 5s exhale (0.1 Hz)
  useEffect(() => {
    const start = Date.now();
    const cycleInterval = setInterval(() => {
      const elapsedSec = (Date.now() - start) / 1000;
      const pos = elapsedSec % 10;
      if (pos < 4) {
        setBreathPhase('inhale');
      } else if (pos < 5) {
        setBreathPhase('hold');
      } else {
        setBreathPhase('exhale');
      }
    }, 200);

    return () => clearInterval(cycleInterval);
  }, []);

  // Main countdown timer
  useEffect(() => {
    if (secondsRemaining <= 0) {
      setCanProceed(true);
      return;
    }

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanProceed(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsRemaining]);

  const total = Math.max(1, Math.round(totalFrictionSeconds));
  const progressPercent = Math.min(100, Math.round(((total - secondsRemaining) / total) * 100));

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(5, 10, 20, 0.96)',
        backdropFilter: 'blur(20px)',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '24px 16px',
        userSelect: 'none',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Top Header */}
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#94a3b8' }}>
          <span style={{ fontSize: 16 }}>🛡️</span>
          <span style={{ fontWeight: 600 }}>Dopamine Re-route Gate</span>
        </div>
        <div
          style={{
            background: 'rgba(251, 191, 36, 0.15)',
            border: '1px solid rgba(251, 191, 36, 0.4)',
            borderRadius: 999,
            padding: '3px 12px',
            fontSize: 12,
            color: '#fcd34d',
            fontWeight: 600,
          }}
        >
          {target.icon || '📱'} Open #{dailyOpenCount + 1} Today
        </div>
      </div>

      {/* Centerpiece: Resonant Breathing Circle */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          maxWidth: 400,
          width: '100%',
          margin: 'auto 0',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 240,
            height: 240,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '20px 0',
          }}
        >
          {/* Outer Pulsing Glow */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              background: 'rgba(16, 185, 129, 0.15)',
              transform:
                breathPhase === 'inhale' ? 'scale(1.25)' : breathPhase === 'hold' ? 'scale(1.15)' : 'scale(0.95)',
              opacity: breathPhase === 'inhale' ? 0.6 : breathPhase === 'hold' ? 0.4 : 0.15,
              transition: 'all 1s ease-in-out',
            }}
          />

          {/* SVG Progress Circle */}
          <svg
            style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}
            viewBox="0 0 240 240"
          >
            <circle
              cx="120"
              cy="120"
              r="100"
              stroke="rgba(51, 65, 85, 0.6)"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="120"
              cy="120"
              r="100"
              stroke="#34d399"
              strokeWidth="7"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 100}
              strokeDashoffset={2 * Math.PI * 100 * (1 - progressPercent / 100)}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>

          {/* Inner Breathing Core */}
          <div
            style={{
              position: 'absolute',
              width: 170,
              height: 170,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 35px rgba(16, 185, 129, 0.35)',
              transform:
                breathPhase === 'inhale' ? 'scale(1.12)' : breathPhase === 'hold' ? 'scale(1.05)' : 'scale(0.92)',
              transition: 'all 1s ease-in-out',
              color: '#ffffff',
            }}
          >
            <div style={{ fontSize: 24, marginBottom: 2 }}>💨</div>
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: 0.5 }}>
              {breathPhase === 'inhale' ? 'Breathe In' : breathPhase === 'hold' ? 'Hold' : 'Breathe Out'}
            </div>
            <div style={{ fontSize: 11, opacity: 0.85, marginTop: 4, fontFamily: 'monospace' }}>
              {secondsRemaining > 0 ? `${secondsRemaining}s pause` : 'Mind Centered ✨'}
            </div>
          </div>
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f1f5f9', margin: '4px 0' }}>
          Mindful pause before {target.name}
        </h2>
        <p style={{ fontSize: 12, color: '#94a3b8', maxWidth: 300, margin: '0 auto 16px', lineHeight: 1.5 }}>
          Give your prefrontal cortex 5.7+ seconds to boot up. Is this a conscious intention or an impulsive dopamine reflex?
        </p>

        {/* Premack Principle Habit-Swap Card */}
        {recommendedHabit && (
          <div
            style={{
              width: '100%',
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(52, 211, 153, 0.4)',
              borderRadius: 18,
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
              textAlign: 'left',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'rgba(16, 185, 129, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                }}
              >
                {recommendedHabit.icon}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#34d399', textTransform: 'uppercase' }}>
                    Dopamine Swap
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      background: 'rgba(6, 78, 59, 0.8)',
                      color: '#a7f3d0',
                      padding: '1px 6px',
                      borderRadius: 4,
                      fontWeight: 600,
                    }}
                  >
                    +{recommendedHabit.dopaminePassMinutesReward}m Screen Pass
                  </span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', marginTop: 2 }}>
                  {recommendedHabit.title}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwappedForHabit(recommendedHabit)}
              style={{
                background: '#10b981',
                color: '#022c22',
                border: 'none',
                fontWeight: 700,
                fontSize: 12,
                padding: '8px 14px',
                borderRadius: 10,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
              }}
            >
              Swap ⚡️
            </button>
          </div>
        )}
      </div>

      {/* Bottom Footer Actions */}
      <div style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Primary Option: Conscious Abandonment */}
        <button
          type="button"
          onClick={onResistedAndClosed}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
            color: '#022c22',
            border: 'none',
            borderRadius: 14,
            padding: '14px 18px',
            fontSize: 15,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(5, 150, 105, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <span>✓</span>
          <span>I Don't Need {target.name} Right Now (+20 Prana)</span>
        </button>

        {/* Secondary: Open deliberately when timer completes */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px' }}>
          <button
            type="button"
            disabled={!canProceed}
            onClick={onContinueToApp}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 12,
              fontWeight: 500,
              color: canProceed ? '#94a3b8' : '#475569',
              cursor: canProceed ? 'pointer' : 'not-allowed',
              textDecoration: canProceed ? 'underline' : 'none',
              padding: '6px 8px',
            }}
          >
            {canProceed ? `Open ${target.name} Deliberately` : `Unlocks in ${secondsRemaining}s...`}
          </button>

          <button
            type="button"
            onClick={() => setShowEmergencyModal(true)}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 11,
              color: '#64748b',
              cursor: 'pointer',
              padding: '6px 8px',
            }}
          >
            Emergency Pass
          </button>
        </div>
      </div>

      {/* Emergency Bypass Confirmation Modal */}
      {showEmergencyModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 20,
              padding: 20,
              maxWidth: 320,
              width: '100%',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
            }}
          >
            <div style={{ fontSize: 28, marginBottom: 8 }}>⚠️</div>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', margin: '0 0 8px' }}>
              Emergency Safety Bypass?
            </h3>
            <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5, margin: '0 0 16px' }}>
              This grants instant bypass without intentional breathing friction. Use strictly for urgent communication or navigation.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowEmergencyModal(false)}
                style={{
                  flex: 1,
                  background: '#1e293b',
                  color: '#94a3b8',
                  border: 'none',
                  borderRadius: 10,
                  padding: '10px 0',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEmergencyModal(false);
                  onEmergencyBypass();
                }}
                style={{
                  flex: 1,
                  background: '#ef4444',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 10,
                  padding: '10px 0',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Confirm Bypass
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
