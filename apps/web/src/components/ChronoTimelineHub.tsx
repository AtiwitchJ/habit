// apps/web/src/components/ChronoTimelineHub.tsx
import React, { useState, useMemo } from 'react';
import {
  type ImplementationIntention,
  type CalendarCommitment,
  type DayTimelineSchedule,
  type TimelineSlot,
  type TimeWindow,
  type SpatialContext,
  type EnergyTier,
  resolveDayTimelineSchedule,
  bumpTimelineSlot,
  compressSlotToMini,
  completeTimelineSlot,
  getPrebuiltImplementationTemplates,
  timeToMinutes,
} from '@habit/core/chronoSlotting';

const SPATIAL_ICONS: Record<SpatialContext, { label: string; icon: string }> = {
  home: { label: 'Home Sanctuary', icon: '🏠' },
  work_office: { label: 'Work / Office', icon: '🏢' },
  gym_fitness: { label: 'Gym & Fitness', icon: '🏋️' },
  outdoors: { label: 'Outdoors Nature', icon: '🌳' },
  transit: { label: 'Transit / Commute', icon: '🚌' },
  digital_anywhere: { label: 'Anywhere Digital', icon: '💻' },
};

const ENERGY_COLORS: Record<EnergyTier, { label: string; bg: string; text: string; icon: string }> = {
  deep_focus: { label: 'Deep Focus', bg: '#eff6ff', text: '#1d4ed8', icon: '🧠' },
  moderate_physical: { label: 'Physical Strain', bg: '#fef2f2', text: '#b91c1c', icon: '⚡' },
  light_cognitive: { label: 'Light Cognitive', bg: '#f0fdf4', text: '#15803d', icon: '💡' },
  restorative_winddown: { label: 'Restorative Down', bg: '#faf5ff', text: '#7e22ce', icon: '🌙' },
};

interface Props {
  onCheckinHabit?: (habitId: string, durationMin: number) => void;
  onAwardPrana?: (amount: number) => void;
}

export const ChronoTimelineHub: React.FC<Props> = ({ onCheckinHabit, onAwardPrana }) => {
  const [intentions, setIntentions] = useState<ImplementationIntention[]>(() =>
    getPrebuiltImplementationTemplates()
  );

  const [commitments, setCommitments] = useState<CalendarCommitment[]>([
    {
      id: 'comm_standup',
      title: 'Daily Team Sync & Sprint Standup',
      startTime: '09:30',
      endTime: '10:00',
      isExternal: true,
      spatialContext: 'work_office',
    },
    {
      id: 'comm_client_call',
      title: 'Client Roadmap Review & Q&A',
      startTime: '14:30',
      endTime: '15:30',
      isExternal: true,
      spatialContext: 'work_office',
    },
  ]);

  const [simulatedTime, setSimulatedTime] = useState<string>('08:35');
  const [earnedPranaTotal, setEarnedPranaTotal] = useState<number>(0);
  const [celebrationToast, setCelebrationToast] = useState<string | null>(null);

  // Compute reactive timeline schedule
  const currentSchedule: DayTimelineSchedule = useMemo(() => {
    return resolveDayTimelineSchedule({
      logicalDate: '2026-11-28',
      wakeTime: '06:30',
      sleepTime: '23:00',
      intentions,
      commitments,
    });
  }, [intentions, commitments]);

  // Action: Add an impromptu conflicting meeting (test Reclaim-style defensive shifting)
  const handleSimulateConflict = () => {
    const newCommitment: CalendarCommitment = {
      id: `comm_${Date.now()}`,
      title: '⚠️ Urgent Executive Firefight',
      startTime: '08:30',
      endTime: '09:30',
      isExternal: true,
      spatialContext: 'work_office',
    };
    setCommitments((prev) => [...prev, newCommitment]);
    setCelebrationToast('⚡ Reclaim Defense Activated: Deep Work habit dynamically re-slotted to next free gap!');
  };

  // Action: Bump a slot +15m
  const handleBumpSlot = (slotId: string) => {
    const bumped = bumpTimelineSlot(currentSchedule, slotId, 15);
    // Sync back modified slot timing
    const bumpedSlot = bumped.slots.find((s) => s.id === slotId);
    if (bumpedSlot && bumpedSlot.habitId) {
      setIntentions((prev) =>
        prev.map((i) =>
          i.habitId === bumpedSlot.habitId ? { ...i, preferredTime: bumpedSlot.startTime } : i
        )
      );
    }
    setCelebrationToast(`⏩ Slot bumped by +15m to ${bumpedSlot?.startTime}`);
  };

  // Action: Compress to Mini Dose
  const handleCompressMini = (slotId: string) => {
    const targetSlot = currentSchedule.slots.find((s) => s.id === slotId);
    if (targetSlot && targetSlot.habitId) {
      setIntentions((prev) =>
        prev.map((i) =>
          i.habitId === targetSlot.habitId
            ? { ...i, durationMinutes: i.elasticMiniDuration || Math.floor(i.durationMinutes / 2) }
            : i
        )
      );
      setCelebrationToast(`🤏 Scaled to Elastic Mini-Dose to safeguard your streak!`);
    }
  };

  // Action: Complete slot
  const handleCompleteSlot = (slotId: string) => {
    const { punctualityPrana, completedSlot } = completeTimelineSlot(
      currentSchedule,
      slotId,
      simulatedTime
    );

    setEarnedPranaTotal((prev) => prev + punctualityPrana);
    if (onAwardPrana) onAwardPrana(punctualityPrana);
    if (onCheckinHabit && completedSlot.habitId) {
      onCheckinHabit(completedSlot.habitId, completedSlot.durationMinutes);
    }

    setCelebrationToast(
      `🎉 Check-In Complete! Punctuality Score: ${completedSlot.punctualityScore}% (+${punctualityPrana} Focus Prana)`
    );
  };

  return (
    <div
      style={{
        padding: '24px',
        backgroundColor: '#f8fafc',
        borderRadius: '16px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#1e293b',
        maxWidth: '920px',
        margin: '0 auto',
      }}
    >
      {/* Header Banner */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 4px 0', fontSize: '24px', fontWeight: '700' }}>
            📅 Chrono-Spatial Implementation Intentions & Time-Boxer
          </h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>
            Sprint 51 • Peter Gollwitzer "When & Where" Algorithmic Defense • Zero Schedule Bankruptcy
          </p>
        </div>
        <div
          style={{
            backgroundColor: '#ede9fe',
            color: '#6d28d9',
            padding: '8px 16px',
            borderRadius: '9999px',
            fontWeight: '600',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span>✨</span>
          <span>+{earnedPranaTotal} Focus Prana</span>
        </div>
      </div>

      {/* Capacity & Workload Guardrail */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          padding: '16px 20px',
          marginBottom: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          border: currentSchedule.isOvercommitted ? '1px solid #f87171' : '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '14px', fontWeight: '600' }}>
            Waking Capacity: {currentSchedule.scheduledMinutes}m scheduled / {currentSchedule.wakingMinutes}m total (
            {Math.round(currentSchedule.overcommitRatio * 100)}%)
          </span>
          <span
            style={{
              fontSize: '13px',
              fontWeight: '600',
              color: currentSchedule.isOvercommitted ? '#dc2626' : '#16a34a',
            }}
          >
            {currentSchedule.isOvercommitted
              ? '⚠️ High Friction: Overcommit Risk (>85%)'
              : '✅ Balanced Friction Buffer'}
          </span>
        </div>
        <div
          style={{
            width: '100%',
            height: '8px',
            backgroundColor: '#e2e8f0',
            borderRadius: '9999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.min(100, Math.round(currentSchedule.overcommitRatio * 100))}%`,
              height: '100%',
              backgroundColor: currentSchedule.isOvercommitted ? '#ef4444' : '#3b82f6',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {/* Simulation Controls & Stress Test */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          marginBottom: '20px',
          backgroundColor: '#ffffff',
          padding: '12px 16px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        <span style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Simulate Current Clock:</span>
        <input
          type="time"
          value={simulatedTime}
          onChange={(e) => setSimulatedTime(e.target.value)}
          style={{
            padding: '6px 10px',
            borderRadius: '6px',
            border: '1px solid #cbd5e1',
            fontSize: '14px',
          }}
        />
        <button
          onClick={handleSimulateConflict}
          style={{
            marginLeft: 'auto',
            padding: '8px 14px',
            backgroundColor: '#fee2e2',
            color: '#b91c1c',
            border: '1px solid #fca5a5',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          💥 Simulate Surprise Meeting Overrun
        </button>
      </div>

      {/* Toast Banner */}
      {celebrationToast && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#ecfdf5',
            color: '#065f46',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
            fontWeight: '500',
            border: '1px solid #a7f3d0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{celebrationToast}</span>
          <button
            onClick={() => setCelebrationToast(null)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#065f46',
              fontWeight: 'bold',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Vertical Interactive Day Timeline */}
      <div
        style={{
          position: 'relative',
          paddingLeft: '60px',
          borderLeft: '2px dashed #cbd5e1',
          marginLeft: '40px',
        }}
      >
        {currentSchedule.slots.map((slot) => {
          const isHabit = slot.type === 'habit';
          const energy = slot.energyRequirement
            ? ENERGY_COLORS[slot.energyRequirement]
            : null;
          const spatial = SPATIAL_ICONS[slot.spatialContext];

          return (
            <div
              key={slot.id}
              style={{
                position: 'relative',
                marginBottom: '16px',
              }}
            >
              {/* Time Label on left */}
              <div
                style={{
                  position: 'absolute',
                  left: '-95px',
                  top: '12px',
                  width: '50px',
                  textAlign: 'right',
                  fontSize: '13px',
                  fontWeight: '700',
                  color: isHabit ? '#2563eb' : '#64748b',
                }}
              >
                {slot.startTime}
              </div>

              {/* Node Dot on Timeline */}
              <div
                style={{
                  position: 'absolute',
                  left: '-67px',
                  top: '16px',
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: slot.status === 'completed' ? '#10b981' : isHabit ? '#3b82f6' : '#94a3b8',
                  border: '2px solid #ffffff',
                  boxShadow: '0 0 0 2px #cbd5e1',
                }}
              />

              {/* Card Container */}
              <div
                style={{
                  backgroundColor: slot.status === 'completed' ? '#f0fdf4' : '#ffffff',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                  border:
                    slot.status === 'completed'
                      ? '1px solid #86efac'
                      : slot.isCompressed
                      ? '1px solid #fed7aa'
                      : '1px solid #e2e8f0',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '8px',
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '16px',
                        fontWeight: '700',
                        color: slot.status === 'completed' ? '#166534' : '#0f172a',
                      }}
                    >
                      {slot.title}
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        marginTop: '6px',
                        alignItems: 'center',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12px',
                          color: '#64748b',
                          backgroundColor: '#f1f5f9',
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        ⏱️ {slot.startTime} - {slot.endTime} ({slot.durationMinutes}m)
                      </span>
                      <span
                        style={{
                          fontSize: '12px',
                          color: '#475569',
                          backgroundColor: '#f8fafc',
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        {spatial.icon} {spatial.label}
                      </span>
                      {energy && (
                        <span
                          style={{
                            fontSize: '12px',
                            color: energy.text,
                            backgroundColor: energy.bg,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontWeight: '600',
                          }}
                        >
                          {energy.icon} {energy.label}
                        </span>
                      )}
                      {slot.isCompressed && (
                        <span
                          style={{
                            fontSize: '11px',
                            color: '#c2410c',
                            backgroundColor: '#ffedd5',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontWeight: '700',
                          }}
                        >
                          Mini-Dose Mode
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  {isHabit && slot.status !== 'completed' && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleBumpSlot(slot.id)}
                        style={{
                          padding: '6px 10px',
                          fontSize: '12px',
                          backgroundColor: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                        title="Bump forward 15 minutes"
                      >
                        ⏩ +15m
                      </button>
                      {!slot.isCompressed && (
                        <button
                          onClick={() => handleCompressMini(slot.id)}
                          style={{
                            padding: '6px 10px',
                            fontSize: '12px',
                            backgroundColor: '#fff7ed',
                            color: '#c2410c',
                            border: '1px solid #fed7aa',
                            borderRadius: '6px',
                            cursor: 'pointer',
                          }}
                          title="Scale to Mini Dose"
                        >
                          🤏 Mini
                        </button>
                      )}
                      <button
                        onClick={() => handleCompleteSlot(slot.id)}
                        style={{
                          padding: '6px 12px',
                          fontSize: '12px',
                          fontWeight: '600',
                          backgroundColor: '#22c55e',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        ✓ Check-In
                      </button>
                    </div>
                  )}

                  {slot.status === 'completed' && (
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: '700',
                        color: '#15803d',
                        backgroundColor: '#dcfce7',
                        padding: '4px 10px',
                        borderRadius: '9999px',
                      }}
                    >
                      Punctual: {slot.punctualityScore}% (+{slot.awardedPrana} Prana)
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default ChronoTimelineHub;
