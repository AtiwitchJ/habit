// packages/core/src/adaptiveFlow.ts
// Sprint 45: Adaptive Progressive Overload, Dynamic Difficulty Adjustment (DDA) & Habit Periodization Engine
// Reverse-engineered from TrainerRoad Adaptive Training (AT), Duolingo BirdBrain Item Response Theory (IRT), and Mihaly Csikszentmihalyi's Flow Channel

import type { LogicalDate } from './logical-date.ts';
import type { HabitRecord, LogRecord } from './repo.ts';

/**
 * Progression Mode for Adaptive Difficulty Calibration
 */
export type ProgressionMode = 'static' | 'linear_overload' | 'tier_ladder' | 'periodized_wave';

/**
 * 1-Tap Subjective Exertion (RPE / Flow Check)
 * 1: BORED (Effortless, too easy) -> Boost capability estimate
 * 2: FLOW (Optimal balance, just right) -> Maintain equilibrium
 * 3: OVERWHELMED (High struggle, exhausting) -> Lower capability estimate, risk of fatigue
 */
export type FlowRating = 1 | 2 | 3;

/**
 * Milestone Tier for Stepwise Ladder Mode
 */
export interface MilestoneTier {
  level: number;
  target: number;
  label: string;
  minDurationDays: number;
}

/**
 * Configuration for Dynamic Difficulty and Periodization
 */
export interface HabitProgressionConfig {
  mode: ProgressionMode;
  progressionLevel: number; // 1.0 to 10.0 (TrainerRoad-style progression level)
  baseTarget: number; // Anchor baseline target
  currentTarget: number; // Active calibrated target for today
  minFloorTarget: number; // Minimum Viable Action (MVA) floor for deload/circuit breaker
  maxCeilingTarget?: number; // Safety upper bound
  stepQuantum: number; // Smallest atomic increment (e.g., 2 reps, 5 mins, 250 ml)
  overloadPercentage: number; // e.g., 0.05 for 5% overload per cycle

  // Periodization Mesocycle Settings
  mesocycleWeeks: number; // Default: 4 weeks (3 load, 1 deload)
  currentMesocycleWeek: 1 | 2 | 3 | 4; // Current position in 4-week wave
  mesocycleStartDate: LogicalDate; // When the current 4-week block started
  deloadFactor: number; // Target multiplier during deload week (default: 0.70 = 70%)

  // Stepwise Ladder Settings
  tiers?: MilestoneTier[];
  currentTierIndex?: number;

  // State tracking
  latentCapability: number; // Estimated theta (0.0 to 10.0)
  acuteFatigueScore: number; // Moving sum of recent high-friction days
  isCircuitBreakerActive: boolean;
  circuitBreakerUntil?: LogicalDate;
}

/**
 * Result of an Adaptive Target Calculation
 */
export interface AdaptiveTargetResolution {
  effectiveTarget: number;
  displayLabel: string;
  phase: 'base' | 'progressive_step' | 'peak_overload' | 'deload_sabbath' | 'circuit_breaker' | 'static';
  progressionLevel: number;
  recommendationNote?: string;
  isDeload: boolean;
  isOverloaded: boolean;
}

/**
 * Closed-form logistic function modeling the probability of habit completion
 * Based on 2PL Item Response Theory (Duolingo BirdBrain model)
 */
export function calculateCompletionProbability(
  latentAbility: number,
  habitDifficulty: number,
  discrimination = 0.8
): number {
  const logit = -discrimination * (latentAbility - habitDifficulty);
  return 1 / (1 + Math.exp(logit));
}

/**
 * Updates latent ability theta using performance ratio and 1-tap subjective exertion
 */
export function updateLatentCapability(
  currentTheta: number,
  completionRatio: number,
  rpeRating?: FlowRating,
  learningRate = 0.15,
  rpeWeight = 0.20
): number {
  // Clamped empirical performance ratio
  const ratio = Math.max(0, Math.min(1.2, completionRatio));
  const expectedSuccess = calculateCompletionProbability(currentTheta, 5.0);

  // If no rating is provided, default to neutral flow (2)
  const ratingDelta = rpeRating ? (2 - rpeRating) : 0;

  const delta = learningRate * (ratio - expectedSuccess) + rpeWeight * ratingDelta;
  const newTheta = currentTheta + delta;

  // Clamp to [0.5, 10.0]
  return Math.max(0.5, Math.min(10.0, Math.round(newTheta * 100) / 100));
}

/**
 * Rounds a target value to the nearest discrete step quantum
 */
export function quantizeTarget(
  value: number,
  quantum: number,
  minFloor: number,
  maxCeiling?: number
): number {
  if (quantum <= 0) return Math.max(minFloor, Math.round(value));
  const rounded = Math.round(value / quantum) * quantum;
  const clamped = Math.max(minFloor, rounded);
  return maxCeiling !== undefined ? Math.min(maxCeiling, clamped) : clamped;
}

/**
 * Computes the active target for a given week in a 4-week 3:1 Mesocycle Wave
 */
export function computeMesocycleTarget(
  baseTarget: number,
  week: 1 | 2 | 3 | 4,
  deloadFactor = 0.70,
  quantum = 1,
  minFloor = 1,
  maxCeiling?: number
): { target: number; phase: AdaptiveTargetResolution['phase']; label: string } {
  switch (week) {
    case 1:
      return {
        target: quantizeTarget(baseTarget * 1.0, quantum, minFloor, maxCeiling),
        phase: 'base',
        label: 'Week 1: Base Conditioning (100%)',
      };
    case 2:
      return {
        target: quantizeTarget(baseTarget * 1.05, quantum, minFloor, maxCeiling),
        phase: 'progressive_step',
        label: 'Week 2: Progression Step (+5%)',
      };
    case 3: {
      // For peak adaptation, round up so overload delivers a real progressive stimulus
      const raw = baseTarget * 1.10;
      const rounded = quantum > 0 ? Math.ceil(raw / quantum) * quantum : Math.ceil(raw);
      const clamped = Math.max(minFloor, rounded);
      const finalTarget = maxCeiling !== undefined ? Math.min(maxCeiling, clamped) : clamped;
      return {
        target: finalTarget,
        phase: 'peak_overload',
        label: 'Week 3: Peak Adaptation (+10%)',
      };
    }
    case 4:
      return {
        target: quantizeTarget(baseTarget * deloadFactor, quantum, minFloor, maxCeiling),
        phase: 'deload_sabbath',
        label: 'Week 4: Deload Sabbath (Consolidation 70%)',
      };
  }
}

/**
 * Evaluates the Acute Fatigue Index and determines whether to trip the Circuit Breaker
 */
export function evaluateFatigueCircuitBreaker(
  recentLogs: Array<{ value: number; target?: number; rpeRating?: FlowRating }>
): { shouldTrip: boolean; fatigueScore: number } {
  if (recentLogs.length === 0) return { shouldTrip: false, fatigueScore: 0 };

  // Evaluate up to the 3 most recent logged days
  const window = recentLogs.slice(-3);
  let fatigueScore = 0;

  for (const log of window) {
    const isMissed = log.value <= 0;
    const isHighStruggle = log.rpeRating === 3;

    if (isHighStruggle) fatigueScore += 1.5;
    if (isMissed) fatigueScore += 1.0;
  }

  return {
    shouldTrip: fatigueScore >= 2.5,
    fatigueScore: Math.round(fatigueScore * 10) / 10,
  };
}

/**
 * Primary Master Resolver: Resolves the dynamic target for a habit on a given date
 */
export function resolveAdaptiveTarget(
  habit: HabitRecord & { progressionConfig?: HabitProgressionConfig },
  recentLogs: LogRecord[] = [],
  currentDateStr: LogicalDate
): AdaptiveTargetResolution {
  const config = habit.progressionConfig;

  // Fallback to static target if no progression configuration is enabled
  if (!config || config.mode === 'static') {
    return {
      effectiveTarget: habit.target,
      displayLabel: `${habit.target} ${habit.unit || ''}`.trim(),
      phase: 'static',
      progressionLevel: 1.0,
      isDeload: false,
      isOverloaded: false,
    };
  }

  // 1. Check Circuit Breaker status
  if (config.isCircuitBreakerActive) {
    if (!config.circuitBreakerUntil || currentDateStr <= config.circuitBreakerUntil) {
      return {
        effectiveTarget: config.minFloorTarget,
        displayLabel: `${config.minFloorTarget} ${habit.unit || ''} (MVA Floor)`.trim(),
        phase: 'circuit_breaker',
        progressionLevel: config.progressionLevel,
        recommendationNote: 'Active Circuit Breaker: Target throttled to maintenance floor to preserve rhythm.',
        isDeload: true,
        isOverloaded: false,
      };
    }
  }

  // 2. Evaluate Mode: Periodized Wave (3:1 Mesocycle)
  if (config.mode === 'periodized_wave') {
    const wave = computeMesocycleTarget(
      config.baseTarget,
      config.currentMesocycleWeek,
      config.deloadFactor,
      config.stepQuantum,
      config.minFloorTarget,
      config.maxCeilingTarget
    );

    return {
      effectiveTarget: wave.target,
      displayLabel: `${wave.target} ${habit.unit || ''}`.trim(),
      phase: wave.phase,
      progressionLevel: config.progressionLevel,
      recommendationNote: wave.label,
      isDeload: wave.phase === 'deload_sabbath',
      isOverloaded: wave.phase === 'progressive_step' || wave.phase === 'peak_overload',
    };
  }

  // 3. Evaluate Mode: Milestone Tier Ladder
  if (config.mode === 'tier_ladder' && config.tiers && config.tiers.length > 0) {
    const tierIdx = config.currentTierIndex ?? 0;
    const tier = config.tiers[tierIdx] || config.tiers[0];

    return {
      effectiveTarget: tier.target,
      displayLabel: `${tier.target} ${habit.unit || ''} (${tier.label})`.trim(),
      phase: 'progressive_step',
      progressionLevel: tier.level,
      recommendationNote: `Milestone Tier ${tier.level}: ${tier.label}`,
      isDeload: false,
      isOverloaded: tierIdx > 0,
    };
  }

  // 4. Default Linear Overload
  return {
    effectiveTarget: config.currentTarget,
    displayLabel: `${config.currentTarget} ${habit.unit || ''}`.trim(),
    phase: config.currentTarget > config.baseTarget ? 'progressive_step' : 'base',
    progressionLevel: config.progressionLevel,
    recommendationNote: `Progression Level ${config.progressionLevel.toFixed(1)}`,
    isDeload: false,
    isOverloaded: config.currentTarget > config.baseTarget,
  };
}

/**
 * Creates a default sensible progression configuration
 */
export function createDefaultProgressionConfig(
  baseTarget: number,
  mode: ProgressionMode = 'periodized_wave',
  unit = ''
): HabitProgressionConfig {
  const quantum = baseTarget >= 1000 ? 250 : baseTarget >= 100 ? 10 : baseTarget >= 20 ? 5 : 1;
  const minFloor = Math.max(1, Math.round(baseTarget * 0.3));

  const sampleTiers: MilestoneTier[] = [
    { level: 1, target: Math.max(1, Math.round(baseTarget * 0.5)), label: `Novice Step`, minDurationDays: 14 },
    { level: 2, target: baseTarget, label: `Standard Baseline`, minDurationDays: 21 },
    { level: 3, target: Math.round(baseTarget * 1.25), label: `Intermediate Challenge`, minDurationDays: 28 },
    { level: 4, target: Math.round(baseTarget * 1.5), label: `Advanced Mastery`, minDurationDays: 30 },
  ];

  return {
    mode,
    progressionLevel: 1.0,
    baseTarget,
    currentTarget: baseTarget,
    minFloorTarget: minFloor,
    maxCeilingTarget: baseTarget * 3,
    stepQuantum: quantum,
    overloadPercentage: 0.05,
    mesocycleWeeks: 4,
    currentMesocycleWeek: 1,
    mesocycleStartDate: '2026-11-01',
    deloadFactor: 0.70,
    tiers: sampleTiers,
    currentTierIndex: 1,
    latentCapability: 5.0,
    acuteFatigueScore: 0,
    isCircuitBreakerActive: false,
  };
}

/**
 * Evaluates whether a user can advance to the next Milestone Tier
 */
export function evaluateTierAdvancement(
  config: HabitProgressionConfig,
  logsInTier: Array<{ value: number; target: number; rpeRating?: FlowRating }>
): { canAdvance: boolean; nextTierIndex?: number; reason?: string } {
  if (config.mode !== 'tier_ladder' || !config.tiers || config.tiers.length === 0) {
    return { canAdvance: false, reason: 'Not in tier ladder mode' };
  }

  const currentIdx = config.currentTierIndex ?? 0;
  if (currentIdx >= config.tiers.length - 1) {
    return { canAdvance: false, reason: 'Already at maximum tier' };
  }

  const currentTier = config.tiers[currentIdx];
  if (logsInTier.length < currentTier.minDurationDays) {
    return {
      canAdvance: false,
      reason: `Requires ${currentTier.minDurationDays} logged days (current: ${logsInTier.length})`,
    };
  }

  // Calculate consistency
  const completedDays = logsInTier.filter((l) => l.value >= l.target).length;
  const consistency = completedDays / logsInTier.length;

  if (consistency < 0.90) {
    return {
      canAdvance: false,
      reason: `Consistency is ${(consistency * 100).toFixed(0)}% (requires >= 90%)`,
    };
  }

  // Check no struggle in last 5 days
  const last5 = logsInTier.slice(-5);
  const hasRecentStruggle = last5.some((l) => l.rpeRating === 3);
  if (hasRecentStruggle) {
    return {
      canAdvance: false,
      reason: 'Recent high struggle (RPE 3) detected in the last 5 days',
    };
  }

  return {
    canAdvance: true,
    nextTierIndex: currentIdx + 1,
    reason: `Promoted to Level ${config.tiers[currentIdx + 1].level}: ${config.tiers[currentIdx + 1].label}`,
  };
}

/**
 * Advances the mesocycle to the next week (1 -> 2 -> 3 -> 4 -> 1 with baseline step-up)
 */
export function advanceMesocycleWeek(
  config: HabitProgressionConfig,
  currentDate: LogicalDate
): HabitProgressionConfig {
  if (config.mode !== 'periodized_wave') return config;

  let nextWeek: 1 | 2 | 3 | 4;
  let newBaseTarget = config.baseTarget;
  let newLevel = config.progressionLevel;

  if (config.currentMesocycleWeek === 4) {
    // Completed deload! Step up baseline for the next 4-week cycle
    nextWeek = 1;
    newBaseTarget = quantizeTarget(
      config.baseTarget * (1 + config.overloadPercentage),
      config.stepQuantum,
      config.minFloorTarget,
      config.maxCeilingTarget
    );
    newLevel = Math.min(10.0, Math.round((config.progressionLevel + 0.5) * 10) / 10);
  } else {
    nextWeek = (config.currentMesocycleWeek + 1) as 1 | 2 | 3 | 4;
  }

  return {
    ...config,
    currentMesocycleWeek: nextWeek,
    baseTarget: newBaseTarget,
    progressionLevel: newLevel,
    mesocycleStartDate: currentDate,
  };
}
