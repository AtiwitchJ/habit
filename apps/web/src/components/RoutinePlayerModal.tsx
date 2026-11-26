import React, { useState, useEffect, useRef } from 'react';
import {
  type RoutineDefinition,
  type RoutineSession,
  type PacingMetrics,
  createRoutineSession,
  computePacingMetrics,
  advanceRoutineStep,
  pauseRoutineSession,
  resumeRoutineSession,
  extendCurrentStep,
  absorbOverrunIntoSubsequentSteps,
  calculateRoutineCompletionRewards,
  generateRoutineCheckins,
} from '@habit/core/routineFlow';

interface RoutinePlayerModalProps {
  routine: RoutineDefinition;
  isOpen: boolean;
  onClose: () => void;
  onSessionComplete?: (checkins: Array<{ habitId: string; date: string; value: number }>, awardedXP: number) => void;
  initialCompressToSeconds?: number;
}

// Procedural zero-asset Web Audio API chime synthesizer
class ChimeSynthesizer {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Harmonic chord chime for step start / advance (E5 -> G#5 -> B5)
  playStepAdvance() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [659.25, 830.61, 987.77];

    freqs.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.8);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.85);
    });
  }

  // Soft halfway cue (440Hz + 659.25Hz)
  playHalfwayCue() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 659.25].forEach(freq => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.65);
    });
  }

  // Grand celebration fanfare on routine completion (528Hz Solfeggio transformation arpeggio)
  playCompletionFanfare() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const arpeggio = [528, 660, 792, 1056];

    arpeggio.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);

      gain.gain.setValueAtTime(0, now + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.22, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 1.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 1.3);
    });
  }
}

const chimeSynth = new ChimeSynthesizer();

export const RoutinePlayerModal: React.FC<RoutinePlayerModalProps> = ({
  routine,
  isOpen,
  onClose,
  onSessionComplete,
  initialCompressToSeconds,
}) => {
  const [session, setSession] = useState<RoutineSession>(() =>
    createRoutineSession(routine, Date.now(), initialCompressToSeconds)
  );
  const [pacing, setPacing] = useState<PacingMetrics>(() =>
    computePacingMetrics(session, Date.now())
  );
  const [soundMuted, setSoundMuted] = useState(false);
  const hasTriggeredHalfway = useRef<boolean>(false);

  // High-frequency clock tick (100ms) to ensure smooth second updates
  useEffect(() => {
    if (!isOpen || session.status === 'completed' || session.status === 'abandoned') return;

    const interval = setInterval(() => {
      const now = Date.now();
      const updatedPacing = computePacingMetrics(session, now);
      setPacing(updatedPacing);

      // Check for halfway cue
      const currentStep = session.steps[session.currentStepIndex];
      if (
        currentStep &&
        session.status === 'running' &&
        !hasTriggeredHalfway.current &&
        updatedPacing.currentStepRemainingSeconds <= Math.floor(currentStep.targetDurationSeconds / 2) &&
        !updatedPacing.isCurrentStepOvertime
      ) {
        hasTriggeredHalfway.current = true;
        if (!soundMuted) chimeSynth.playHalfwayCue();
      }

      // Auto-advance if step timer reaches zero and autoAdvance is true
      if (
        currentStep &&
        currentStep.autoAdvance &&
        session.status === 'running' &&
        updatedPacing.isCurrentStepOvertime &&
        updatedPacing.currentStepOvertimeSeconds >= 1
      ) {
        // Step complete, trigger advance
        handleAdvance('complete');
      }
    }, 150);

    return () => clearInterval(interval);
  }, [isOpen, session, soundMuted]);

  if (!isOpen) return null;

  const currentStep = session.steps[session.currentStepIndex];
  const isFinished = session.status === 'completed';

  const handleAdvance = (action: 'complete' | 'skip') => {
    hasTriggeredHalfway.current = false;
    const now = Date.now();
    if (!soundMuted && action === 'complete') {
      chimeSynth.playStepAdvance();
    }
    const nextSession = advanceRoutineStep(session, now, action);
    setSession(nextSession);
    setPacing(computePacingMetrics(nextSession, now));

    if (nextSession.status === 'completed') {
      if (!soundMuted) chimeSynth.playCompletionFanfare();
      const rewards = calculateRoutineCompletionRewards(nextSession, 3);
      const checkins = generateRoutineCheckins(nextSession, new Date().toISOString().slice(0, 10));
      if (onSessionComplete) {
        onSessionComplete(checkins, rewards.totalAwardedXP);
      }
    }
  };

  const handlePauseResume = () => {
    const now = Date.now();
    if (session.status === 'running') {
      setSession(pauseRoutineSession(session, now));
    } else if (session.status === 'paused') {
      setSession(resumeRoutineSession(session, now));
    }
  };

  const handleExtend = (sec: number) => {
    setSession(extendCurrentStep(session, sec));
  };

  const handleAbsorbOverrun = () => {
    const now = Date.now();
    const updated = absorbOverrunIntoSubsequentSteps(session, now);
    setSession(updated);
    setPacing(computePacingMetrics(updated, now));
  };

  // Completion Celebration View
  if (isFinished) {
    const rewards = calculateRoutineCompletionRewards(session, 3);
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-3xl p-8 max-w-lg w-full text-center shadow-2xl animate-in fade-in zoom-in-95">
          <div className="text-6xl mb-3 animate-bounce">🎉</div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight mb-1">
            {rewards.flowBonusTitle}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            Completed in {Math.round(rewards.totalActualDurationSeconds / 60)} minutes with uninterrupted momentum!
          </p>

          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/20 rounded-2xl p-3">
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                +{rewards.totalAwardedXP}
              </div>
              <div className="text-xs font-semibold text-slate-500">Flow XP</div>
            </div>
            <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-500/20 rounded-2xl p-3">
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                +{rewards.animaPranaBonus}
              </div>
              <div className="text-xs font-semibold text-slate-500">Anima Prana 🌟</div>
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-500/20 rounded-2xl p-3">
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {rewards.flowStreakMultiplier}x
              </div>
              <div className="text-xs font-semibold text-slate-500">Flow Multiplier</div>
            </div>
          </div>

          <div className="text-left bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 mb-6 max-h-48 overflow-y-auto space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Habit Execution Logs</div>
            {session.history.map((record, i) => (
              <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {record.status === 'completed' ? '✓' : '⏭'} {record.name}
                </span>
                <span className="text-slate-400">
                  {record.status === 'completed' ? `${Math.round(record.actualDurationSeconds)}s` : 'Skipped'}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={onClose}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
          >
            Claim Rewards & Return to Today
          </button>
        </div>
      </div>
    );
  }

  // Active Flow Player Screen
  const targetSec = currentStep ? currentStep.targetDurationSeconds : 1;
  const progressRatio = pacing.isCurrentStepOvertime
    ? 1
    : Math.min(1, Math.max(0, 1 - pacing.currentStepRemainingSeconds / targetSec));
  const strokeDashoffset = 283 - 283 * progressRatio;

  const finishDate = new Date(pacing.projectedFinishEpochMs);
  const finishTimeStr = finishDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col justify-between p-6 select-none animate-in fade-in">
      {/* Header Bar */}
      <div className="flex items-center justify-between max-w-xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{routine.icon}</span>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">{routine.name}</h3>
            <span className="text-xs text-slate-400 font-medium">{pacing.activeStepPill}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundMuted(!soundMuted)}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-sm cursor-pointer transition-colors"
            title={soundMuted ? 'Unmute Audio Chimes' : 'Mute Audio Chimes'}
          >
            {soundMuted ? '🔇' : '🔔'}
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-sm cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Central Visual Focus Ring */}
      <div className="flex flex-col items-center justify-center max-w-md mx-auto w-full my-auto text-center">
        <div className="relative w-72 h-72 flex items-center justify-center mb-6">
          <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
            {/* Background Ring */}
            <circle
              cx="50"
              cy="50"
              r="45"
              className="stroke-slate-800 fill-none"
              strokeWidth="6"
            />
            {/* Animated Progress Ring */}
            <circle
              cx="50"
              cy="50"
              r="45"
              className={`fill-none transition-all duration-300 ${
                pacing.isCurrentStepOvertime ? 'stroke-amber-400' : 'stroke-emerald-400'
              }`}
              strokeWidth="6"
              strokeDasharray="283"
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>

          {/* Time Digits */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`text-5xl font-black tracking-tight font-mono ${
                pacing.isCurrentStepOvertime ? 'text-amber-400 animate-pulse' : 'text-white'
              }`}
            >
              {pacing.isCurrentStepOvertime
                ? `+${Math.floor(pacing.currentStepOvertimeSeconds / 60)}:${String(
                    pacing.currentStepOvertimeSeconds % 60
                  ).padStart(2, '0')}`
                : `${Math.floor(pacing.currentStepRemainingSeconds / 60)}:${String(
                    pacing.currentStepRemainingSeconds % 60
                  ).padStart(2, '0')}`}
            </span>
            <span className="text-xs uppercase tracking-widest text-slate-400 font-semibold mt-1">
              {pacing.isCurrentStepOvertime ? 'Overtime Buffer' : 'Time Remaining'}
            </span>
          </div>
        </div>

        {/* Step Habit Title */}
        <h1 className="text-2xl font-black text-white mb-2 tracking-tight">
          {currentStep?.name}
        </h1>

        {currentStep?.isQuantitative && (
          <span className="inline-block px-3 py-1 bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 text-xs font-semibold rounded-full mb-3">
            Target: {currentStep.targetValue} {currentStep.unit}
          </span>
        )}

        {/* Dynamic Pacing Status Banner */}
        <div className="flex items-center gap-2 mt-2 px-4 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/60 text-xs">
          <span className="text-slate-400">Projected Finish:</span>
          <strong className="text-slate-200">{finishTimeStr}</strong>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              pacing.pacingStatus === 'ahead_of_schedule'
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                : pacing.pacingStatus === 'on_track'
                ? 'bg-sky-950 text-sky-400 border border-sky-500/30'
                : 'bg-amber-950 text-amber-400 border border-amber-500/30'
            }`}
          >
            {pacing.pacingDeltaSeconds <= 0
              ? 'On Schedule'
              : `+${Math.round(pacing.pacingDeltaSeconds / 60)}m`}
          </span>
        </div>

        {pacing.pacingStatus === 'absorbing_overrun' && (
          <button
            onClick={handleAbsorbOverrun}
            className="mt-3 text-xs text-amber-400 hover:text-amber-300 underline font-medium cursor-pointer"
          >
            ⚡ Absorb Overrun into Future Steps
          </button>
        )}
      </div>

      {/* Dock Controls */}
      <div className="max-w-md mx-auto w-full flex items-center justify-between gap-3">
        <button
          onClick={() => handleAdvance('skip')}
          className="flex-1 py-3 px-4 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
        >
          Skip ⏭
        </button>

        <button
          onClick={handlePauseResume}
          className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-white font-bold text-sm transition-colors cursor-pointer"
          title={session.status === 'running' ? 'Pause Routine' : 'Resume Routine'}
        >
          {session.status === 'running' ? '⏸' : '▶'}
        </button>

        <button
          onClick={() => handleExtend(60)}
          className="py-3 px-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
          title="Add 1 minute"
        >
          +1m
        </button>

        <button
          onClick={() => handleAdvance('complete')}
          className="flex-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
        >
          Done ✓
        </button>
      </div>
    </div>
  );
};
