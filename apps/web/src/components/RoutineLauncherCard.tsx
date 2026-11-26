import React, { useState } from 'react';
import { type RoutineDefinition } from '@habit/core/routineFlow';
import { RoutinePlayerModal } from './RoutinePlayerModal';

interface RoutineLauncherCardProps {
  routine?: RoutineDefinition;
  onSessionComplete?: (checkins: Array<{ habitId: string; date: string; value: number }>, awardedXP: number) => void;
}

const defaultMorningRoutine: RoutineDefinition = {
  id: 'r_morning_momentum',
  name: 'Morning Momentum Ritual',
  description: 'Hydration, mindful breathwork & body mobilization flow',
  category: 'morning',
  diurnalZone: 'morning_peak',
  icon: '🌅',
  totalPlannedDurationSeconds: 900, // 15 mins
  steps: [
    {
      habitId: 'h_water',
      name: 'Hydrate (500ml Water)',
      targetDurationSeconds: 120, // 2m
      minDurationSeconds: 60,
      autoAdvance: true,
      transitionBufferSeconds: 15,
      isQuantitative: true,
      targetValue: 500,
      unit: 'ml',
    },
    {
      habitId: 'h_breathe',
      name: 'Diaphragmatic Breathing',
      targetDurationSeconds: 300, // 5m
      minDurationSeconds: 120,
      autoAdvance: true,
      transitionBufferSeconds: 15,
    },
    {
      habitId: 'h_stretch',
      name: 'Spinal Mobility Stretch',
      targetDurationSeconds: 480, // 8m
      minDurationSeconds: 180,
      autoAdvance: true,
      transitionBufferSeconds: 15,
    },
  ],
};

export const RoutineLauncherCard: React.FC<RoutineLauncherCardProps> = ({
  routine = defaultMorningRoutine,
  onSessionComplete,
}) => {
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [compressSeconds, setCompressSeconds] = useState<number | undefined>(undefined);

  const totalMinutes = Math.round(routine.totalPlannedDurationSeconds / 60);
  const minExpressMinutes = Math.round(
    routine.steps.reduce((sum, s) => sum + s.minDurationSeconds, 0) / 60
  );

  const startNormal = () => {
    setCompressSeconds(undefined);
    setIsPlayerOpen(true);
  };

  const startExpress = () => {
    const minTotal = routine.steps.reduce((sum, s) => sum + s.minDurationSeconds, 0);
    setCompressSeconds(minTotal);
    setIsPlayerOpen(true);
  };

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 border border-indigo-500/25 p-5 shadow-xl transition-all hover:border-indigo-500/40">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-2xl border border-indigo-500/30">
              {routine.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-950/80 px-2 py-0.5 rounded-full border border-indigo-500/20">
                  {routine.category} Flow
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {routine.steps.length} Habits • {totalMinutes}m
                </span>
              </div>
              <h3 className="text-base font-bold text-white tracking-tight mt-0.5">
                {routine.name}
              </h3>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-4 line-clamp-1">
          {routine.description}
        </p>

        {/* Step Preview Pills */}
        <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1 text-[11px] text-slate-300">
          {routine.steps.map((step, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 bg-slate-800/80 px-2.5 py-1 rounded-xl whitespace-nowrap border border-slate-700/50"
            >
              <span className="text-slate-500 font-bold">{idx + 1}.</span> {step.name}
              <span className="text-slate-400 text-[10px]">({Math.round(step.targetDurationSeconds / 60)}m)</span>
            </span>
          ))}
        </div>

        {/* Action Dock */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={startNormal}
            className="flex-1 py-2.5 px-4 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <span>▶ Start Guided Flow</span>
            <span className="text-indigo-200 text-[10px] font-normal">({totalMinutes}m)</span>
          </button>

          <button
            onClick={startExpress}
            className="py-2.5 px-3 bg-slate-800/90 hover:bg-slate-700/90 text-amber-300 font-semibold text-xs rounded-xl border border-amber-500/30 flex items-center gap-1 transition-all cursor-pointer"
            title={`Compress to ${minExpressMinutes} min Minimum Viable Dose`}
          >
            <span>⚡ Express</span>
            <span className="text-[10px] text-amber-400/80">({minExpressMinutes}m)</span>
          </button>
        </div>
      </div>

      <RoutinePlayerModal
        routine={routine}
        isOpen={isPlayerOpen}
        onClose={() => setIsPlayerOpen(false)}
        onSessionComplete={onSessionComplete}
        initialCompressToSeconds={compressSeconds}
      />
    </>
  );
};
