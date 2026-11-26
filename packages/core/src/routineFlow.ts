// Pure domain logic for Sprint 33: Active Guided Routine Flow Engine, Dynamic Pacing & Audio-Visual Routine Player
// (The "Behavioral Momentum Conductor, Elastic Routine Compressor & Ambient Audio-Visual Pacer Protocol" — Routinery, Fabulous & Tiimo Benchmarks)

export type RoutineCategory = 'morning' | 'evening' | 'deep_work' | 'workout' | 'custom';
export type RoutineDiurnalZone = 'morning_peak' | 'afternoon_dip' | 'evening_peak' | 'wind_down' | 'any';
export type RoutineSessionStatus = 'running' | 'paused' | 'in_transition' | 'completed' | 'abandoned';
export type StepExecutionStatus = 'completed' | 'skipped' | 'in_progress';
export type PacingStatus = 'ahead_of_schedule' | 'on_track' | 'absorbing_overrun' | 'critical_overrun';

export interface RoutineStep {
  habitId: string;
  name: string;
  icon?: string;
  targetDurationSeconds: number; // e.g. 180 (3 min)
  minDurationSeconds: number; // e.g. 60 (1 min) for elastic compression
  autoAdvance: boolean; // auto-progress when countdown finishes
  transitionBufferSeconds: number; // padding to put down props / switch stations (e.g. 15s)
  isQuantitative?: boolean;
  targetValue?: number;
  unit?: string;
}

export interface RoutineDefinition {
  id: string;
  name: string;
  description: string;
  category: RoutineCategory;
  diurnalZone: RoutineDiurnalZone;
  steps: RoutineStep[];
  totalPlannedDurationSeconds: number;
  icon: string;
}

export interface StepExecutionRecord {
  stepIndex: number;
  habitId: string;
  name: string;
  startedAt: number; // epoch ms
  completedAt?: number; // epoch ms
  plannedDurationSeconds: number;
  actualDurationSeconds: number;
  overtimeSeconds: number;
  status: StepExecutionStatus;
}

export interface RoutineSession {
  id: string;
  routineId: string;
  routineName: string;
  startedAt: number; // epoch ms
  currentStepIndex: number;
  currentStepStartedAt: number; // epoch ms
  status: RoutineSessionStatus;
  pausedAt?: number; // epoch ms
  totalPausedDurationMs: number;
  steps: RoutineStep[];
  history: StepExecutionRecord[];
  soundEnabled: boolean;
  compressed: boolean;
  originalTotalDurationSeconds: number;
}

export interface PacingMetrics {
  elapsedSeconds: number;
  currentStepRemainingSeconds: number;
  currentStepOvertimeSeconds: number;
  isCurrentStepOvertime: boolean;
  projectedFinishEpochMs: number;
  pacingDeltaSeconds: number; // <= 0: on track/ahead; > 0: overrun
  pacingStatus: PacingStatus;
  completionPercentage: number; // 0 to 100
  activeStepPill: string;
}

export interface RoutineRewardSummary {
  totalSteps: number;
  completedSteps: number;
  skippedSteps: number;
  completionRate: number; // 0.0 to 1.0
  totalActualDurationSeconds: number;
  baseXP: number;
  flowStreakMultiplier: number;
  totalAwardedXP: number;
  animaPranaBonus: number;
  flowBonusTitle: string;
}

/**
 * Compresses routine steps proportionally to fit an available target time,
 * guaranteeing no step is compressed below its Minimum Viable Dose (minDurationSeconds).
 */
export function compressRoutineSteps(steps: RoutineStep[], targetTotalSeconds: number): RoutineStep[] {
  if (steps.length === 0) return [];
  const currentTotal = steps.reduce((sum, s) => sum + s.targetDurationSeconds, 0);
  if (targetTotalSeconds >= currentTotal) {
    return steps.map(s => ({ ...s }));
  }

  const minTotal = steps.reduce((sum, s) => sum + s.minDurationSeconds, 0);
  const effectiveTarget = Math.max(minTotal, targetTotalSeconds);

  // Scalable surplus over min duration
  const currentCompressible = currentTotal - minTotal;
  const targetCompressible = Math.max(0, effectiveTarget - minTotal);
  const compressionRatio = currentCompressible > 0 ? targetCompressible / currentCompressible : 0;

  return steps.map(step => {
    const compressibleSpan = step.targetDurationSeconds - step.minDurationSeconds;
    const scaledSpan = Math.round(compressibleSpan * compressionRatio);
    const newTarget = Math.max(step.minDurationSeconds, step.minDurationSeconds + scaledSpan);
    return {
      ...step,
      targetDurationSeconds: newTarget,
    };
  });
}

/**
 * Initializes a new guided routine flow session.
 */
export function createRoutineSession(
  routine: RoutineDefinition,
  nowMs: number = Date.now(),
  compressToSeconds?: number
): RoutineSession {
  const stepsToUse = compressToSeconds && compressToSeconds < routine.totalPlannedDurationSeconds
    ? compressRoutineSteps(routine.steps, compressToSeconds)
    : routine.steps.map(s => ({ ...s }));

  const isCompressed = compressToSeconds !== undefined && compressToSeconds < routine.totalPlannedDurationSeconds;

  return {
    id: `rs_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
    routineId: routine.id,
    routineName: routine.name,
    startedAt: nowMs,
    currentStepIndex: 0,
    currentStepStartedAt: nowMs,
    status: 'running',
    totalPausedDurationMs: 0,
    steps: stepsToUse,
    history: [],
    soundEnabled: true,
    compressed: isCompressed,
    originalTotalDurationSeconds: routine.totalPlannedDurationSeconds,
  };
}

/**
 * Computes exact, clock-derived pacing metrics at any timestamp.
 */
export function computePacingMetrics(session: RoutineSession, nowMs: number = Date.now()): PacingMetrics {
  const currentStep = session.steps[session.currentStepIndex];
  if (!currentStep || session.status === 'completed' || session.status === 'abandoned') {
    const totalActual = session.history.reduce((sum, h) => sum + h.actualDurationSeconds, 0);
    return {
      elapsedSeconds: totalActual,
      currentStepRemainingSeconds: 0,
      currentStepOvertimeSeconds: 0,
      isCurrentStepOvertime: false,
      projectedFinishEpochMs: nowMs,
      pacingDeltaSeconds: 0,
      pacingStatus: 'on_track',
      completionPercentage: 100,
      activeStepPill: 'Finished',
    };
  }

  // Active step elapsed time
  let activeElapsedMs = 0;
  if (session.status === 'paused' && session.pausedAt) {
    activeElapsedMs = Math.max(0, session.pausedAt - session.currentStepStartedAt);
  } else {
    activeElapsedMs = Math.max(0, nowMs - session.currentStepStartedAt);
  }
  const activeElapsedSeconds = Math.floor(activeElapsedMs / 1000);

  const targetSec = currentStep.targetDurationSeconds;
  const isOvertime = activeElapsedSeconds > targetSec;
  const currentStepRemaining = Math.max(0, targetSec - activeElapsedSeconds);
  const currentStepOvertime = Math.max(0, activeElapsedSeconds - targetSec);

  // Time spent on past completed steps
  const pastActualSeconds = session.history.reduce((sum, h) => sum + h.actualDurationSeconds, 0);
  const totalElapsedSeconds = pastActualSeconds + activeElapsedSeconds;

  // Remaining duration of future unstarted steps
  let futureRemainingSeconds = 0;
  for (let i = session.currentStepIndex + 1; i < session.steps.length; i++) {
    futureRemainingSeconds += session.steps[i].targetDurationSeconds;
    if (i < session.steps.length - 1) {
      futureRemainingSeconds += session.steps[i].transitionBufferSeconds;
    }
  }

  // Include current step's remaining time and its transition buffer
  const currentStepBuffer = session.currentStepIndex < session.steps.length - 1 ? currentStep.transitionBufferSeconds : 0;
  const projectedRemainingTotalSeconds = currentStepRemaining + currentStepBuffer + futureRemainingSeconds;
  const projectedFinishEpochMs = nowMs + (projectedRemainingTotalSeconds * 1000);

  // Original scheduled total duration
  let plannedTotalSeconds = 0;
  for (let i = 0; i < session.steps.length; i++) {
    plannedTotalSeconds += session.steps[i].targetDurationSeconds;
    if (i < session.steps.length - 1) {
      plannedTotalSeconds += session.steps[i].transitionBufferSeconds;
    }
  }
  const scheduledFinishEpochMs = session.startedAt + (plannedTotalSeconds * 1000) + session.totalPausedDurationMs;
  const pacingDeltaSeconds = Math.round((projectedFinishEpochMs - scheduledFinishEpochMs) / 1000);

  let pacingStatus: PacingStatus = 'on_track';
  if (pacingDeltaSeconds <= -30) {
    pacingStatus = 'ahead_of_schedule';
  } else if (pacingDeltaSeconds <= 60) {
    pacingStatus = 'on_track';
  } else if (pacingDeltaSeconds <= 180) {
    pacingStatus = 'absorbing_overrun';
  } else {
    pacingStatus = 'critical_overrun';
  }

  const totalSteps = session.steps.length;
  const completedCount = session.history.length;
  const stepFraction = targetSec > 0 ? Math.min(1, activeElapsedSeconds / targetSec) : 1;
  const completionPercentage = Math.min(100, Math.round(((completedCount + (stepFraction * 0.9)) / totalSteps) * 100));

  const activeStepPill = `${session.currentStepIndex + 1}/${totalSteps}: ${currentStep.name}`;

  return {
    elapsedSeconds: totalElapsedSeconds,
    currentStepRemainingSeconds: currentStepRemaining,
    currentStepOvertimeSeconds: currentStepOvertime,
    isCurrentStepOvertime: isOvertime,
    projectedFinishEpochMs,
    pacingDeltaSeconds,
    pacingStatus,
    completionPercentage,
    activeStepPill,
  };
}

/**
 * Advances from the current step to the next, recording execution history.
 */
export function advanceRoutineStep(
  session: RoutineSession,
  nowMs: number = Date.now(),
  action: 'complete' | 'skip' = 'complete'
): RoutineSession {
  if (session.status === 'completed' || session.status === 'abandoned') {
    return session;
  }

  const currentStep = session.steps[session.currentStepIndex];
  if (!currentStep) {
    return { ...session, status: 'completed' };
  }

  // Calculate actual elapsed duration
  let actualDurationSeconds = 0;
  if (session.status === 'paused' && session.pausedAt) {
    actualDurationSeconds = Math.max(0, Math.floor((session.pausedAt - session.currentStepStartedAt) / 1000));
  } else {
    actualDurationSeconds = Math.max(0, Math.floor((nowMs - session.currentStepStartedAt) / 1000));
  }

  const overtimeSeconds = Math.max(0, actualDurationSeconds - currentStep.targetDurationSeconds);

  const stepRecord: StepExecutionRecord = {
    stepIndex: session.currentStepIndex,
    habitId: currentStep.habitId,
    name: currentStep.name,
    startedAt: session.currentStepStartedAt,
    completedAt: nowMs,
    plannedDurationSeconds: currentStep.targetDurationSeconds,
    actualDurationSeconds: action === 'skip' ? 0 : actualDurationSeconds,
    overtimeSeconds: action === 'skip' ? 0 : overtimeSeconds,
    status: action === 'complete' ? 'completed' : 'skipped',
  };

  const nextIndex = session.currentStepIndex + 1;
  const isFinished = nextIndex >= session.steps.length;

  return {
    ...session,
    currentStepIndex: nextIndex,
    currentStepStartedAt: nowMs,
    status: isFinished ? 'completed' : 'running',
    history: [...session.history, stepRecord],
    pausedAt: undefined,
  };
}

/**
 * Pauses an active routine flow session.
 */
export function pauseRoutineSession(session: RoutineSession, nowMs: number = Date.now()): RoutineSession {
  if (session.status !== 'running') return session;
  return {
    ...session,
    status: 'paused',
    pausedAt: nowMs,
  };
}

/**
 * Resumes a paused routine flow session, updating paused duration ledger.
 */
export function resumeRoutineSession(session: RoutineSession, nowMs: number = Date.now()): RoutineSession {
  if (session.status !== 'paused' || !session.pausedAt) return session;
  const pausedDelta = Math.max(0, nowMs - session.pausedAt);
  return {
    ...session,
    status: 'running',
    pausedAt: undefined,
    currentStepStartedAt: session.currentStepStartedAt + pausedDelta,
    totalPausedDurationMs: session.totalPausedDurationMs + pausedDelta,
  };
}

/**
 * Extends the target duration of the current step by additional seconds (e.g. +60s / +120s).
 */
export function extendCurrentStep(session: RoutineSession, additionalSeconds: number): RoutineSession {
  if (session.status === 'completed' || session.status === 'abandoned') return session;
  const currentStep = session.steps[session.currentStepIndex];
  if (!currentStep) return session;

  const updatedSteps = session.steps.map((step, idx) => {
    if (idx === session.currentStepIndex) {
      return {
        ...step,
        targetDurationSeconds: step.targetDurationSeconds + additionalSeconds,
      };
    }
    return step;
  });

  return {
    ...session,
    steps: updatedSteps,
  };
}

/**
 * Smart Overrun Absorption: Compresses remaining future steps to absorb accumulated overtime,
 * restoring the target finish time without eliminating any habit.
 */
export function absorbOverrunIntoSubsequentSteps(session: RoutineSession, nowMs: number = Date.now()): RoutineSession {
  const pacing = computePacingMetrics(session, nowMs);
  if (pacing.pacingDeltaSeconds <= 0) return session; // No overrun to absorb

  const overrunToAbsorb = pacing.pacingDeltaSeconds;
  const nextStepsStart = session.currentStepIndex + 1;
  const futureSteps = session.steps.slice(nextStepsStart);

  if (futureSteps.length === 0) return session;

  const currentFuturePlanned = futureSteps.reduce((sum, s) => sum + s.targetDurationSeconds, 0);
  const targetFutureTotal = Math.max(
    futureSteps.reduce((sum, s) => sum + s.minDurationSeconds, 0),
    currentFuturePlanned - overrunToAbsorb
  );

  const compressedFuture = compressRoutineSteps(futureSteps, targetFutureTotal);

  const newSteps = [
    ...session.steps.slice(0, nextStepsStart),
    ...compressedFuture,
  ];

  return {
    ...session,
    steps: newSteps,
    compressed: true,
  };
}

/**
 * Calculates XP and Anima Familiar Prana energy rewards upon routine completion.
 */
export function calculateRoutineCompletionRewards(
  session: RoutineSession,
  currentRoutineStreak: number = 0
): RoutineRewardSummary {
  const totalSteps = session.steps.length;
  const completedSteps = session.history.filter(h => h.status === 'completed').length;
  const skippedSteps = session.history.filter(h => h.status === 'skipped').length;
  const completionRate = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) / 100 : 0;
  const totalActualDurationSeconds = session.history.reduce((sum, h) => sum + h.actualDurationSeconds, 0);

  // Base XP: 15 XP per completed habit step
  const baseXP = completedSteps * 15;

  // Flow Streak Multiplier: Unbroken execution grants up to 1.5x bonus
  // Streak bonus: +5% per streak day up to +25%
  const streakBoost = Math.min(0.25, currentRoutineStreak * 0.05);
  // Zero-skip bonus: +25% if 100% completion
  const zeroSkipBoost = completionRate === 1.0 ? 0.25 : 0;
  const flowStreakMultiplier = Math.round((1.0 + streakBoost + zeroSkipBoost) * 100) / 100;

  const totalAwardedXP = Math.round(baseXP * flowStreakMultiplier);

  // Anima Familiar Prana bonus: 10 base + 5 per completed habit
  const animaPranaBonus = completedSteps > 0 ? 10 + (completedSteps * 5) : 0;

  let flowBonusTitle = 'Ritual Completed';
  if (completionRate === 1.0 && flowStreakMultiplier >= 1.4) {
    flowBonusTitle = '⚡ Perfect Zen Momentum Flow (1.5x)';
  } else if (completionRate === 1.0) {
    flowBonusTitle = '🌟 Flawless Routine Flow (1.25x)';
  } else if (completionRate >= 0.7) {
    flowBonusTitle = '✨ Steady Momentum Flow (1.1x)';
  }

  return {
    totalSteps,
    completedSteps,
    skippedSteps,
    completionRate,
    totalActualDurationSeconds,
    baseXP,
    flowStreakMultiplier,
    totalAwardedXP,
    animaPranaBonus,
    flowBonusTitle,
  };
}

/**
 * Generates batch checkin payloads for completed steps in the routine,
 * ready for atomic insertion into Habit Tracker repository.
 */
export function generateRoutineCheckins(
  session: RoutineSession,
  logicalDate: string
): Array<{ habitId: string; date: string; value: number }> {
  return session.history
    .filter(record => record.status === 'completed')
    .map(record => ({
      habitId: record.habitId,
      date: logicalDate,
      value: 1,
    }));
}
