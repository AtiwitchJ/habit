// Context Chameleon & Executive Reserve Governor Engine (Sprint 23)
// Pure TypeScript domain logic: models contextual life shifts, habit friction vectors,
// daily executive capacity budgeting, and streak preservation shields.

import type { LogicalDate } from './logical-date.ts';
import type { LogRow, StreakResult, HabitRule } from './streak.ts';

export type ContextMode = 'nominal' | 'low_battery' | 'sick_bay' | 'nomad_travel' | 'fresh_start';

export type SpatialAnchor = 'home' | 'office' | 'gym' | 'outdoors' | 'ubiquitous';

export interface FrictionVector {
  /** Cognitive / Executive demand: 1 (trivial/automatic) to 5 (heavy prefrontal deep work) */
  executive: number;
  /** Somatic / Physical exertion: 1 (sedentary) to 5 (high intensity / exhaustion) */
  physical: number;
  /** Inhibitory control demand: 1 (simple action) to 5 (resisting severe temptation / addiction) */
  inhibition: number;
  /** Spatial dependence: 1 (must be in specific room/location) to 0 (can be done anywhere) */
  spatial: number;
}

export interface ChameleonSubstitution {
  targetMode: ContextMode;
  substituteTitle: string;
  substituteTarget: number;
  substituteUnit: string;
  reducedFriction: FrictionVector;
}

export interface HabitFrictionProfile {
  id: string;
  title: string;
  rule: HabitRule;
  friction: FrictionVector;
  spatialAnchor: SpatialAnchor;
  substitutions?: ChameleonSubstitution[];
  /** Behavior during severe context mismatch */
  unsupportedModeAction: 'pause_and_shield' | 'substitute' | 'scale_to_mva';
  /** Flag for restorative habits that only activate in recovery/sick bay */
  isRestorativeOnly?: boolean;
}

export interface ContextProfile {
  mode: ContextMode;
  modeReason: string;
  startedAtDate: LogicalDate;
  expectedEndDate?: LogicalDate;
  /** Explicit capacity multiplier override (0.1 to 1.0) */
  capacityMultiplier?: number;
  /** Currently active location tag */
  currentLocation?: 'home' | 'away' | 'transit' | 'hotel';
}

export interface DailyExecutiveBudget {
  baseCapacity: number;
  effectiveCapacity: number;
  totalScheduledFriction: number;
  capacityUtilizationPct: number;
  isOverloaded: boolean;
  recommendedMode: ContextMode;
}

export interface ChameleonScheduledHabit {
  habitId: string;
  originalTitle: string;
  effectiveTitle: string;
  effectiveTarget: number;
  effectiveUnit: string;
  effectiveFriction: number;
  status: 'active' | 'substituted' | 'scaled_mva' | 'paused_shielded' | 'suppressed';
  statusReason: string;
}

export interface ChameleonScheduleResult {
  date: LogicalDate;
  contextMode: ContextMode;
  budget: DailyExecutiveBudget;
  habits: ChameleonScheduledHabit[];
  activeHabitCount: number;
  shieldedHabitCount: number;
}

// Weights for computing scalar friction score from FrictionVector
const FRICTION_WEIGHTS = {
  executive: 0.35,
  physical: 0.25,
  inhibition: 0.25,
  spatial: 0.15,
};

/**
 * Calculates a single scalar friction score [1.0 .. 5.0] from a 4-dimensional friction vector.
 */
export function calculateHabitFriction(vector: FrictionVector): number {
  const raw =
    vector.executive * FRICTION_WEIGHTS.executive +
    vector.physical * FRICTION_WEIGHTS.physical +
    vector.inhibition * FRICTION_WEIGHTS.inhibition +
    vector.spatial * 5.0 * FRICTION_WEIGHTS.spatial;

  return Math.round(Math.max(1.0, Math.min(5.0, raw)) * 10) / 10;
}

/**
 * Derives the effective executive energy capacity budget based on the context profile.
 */
export function computeExecutiveCapacity(context: ContextProfile, baseCapacity = 100): number {
  if (context.capacityMultiplier !== undefined) {
    return Math.round(baseCapacity * Math.max(0.1, Math.min(1.0, context.capacityMultiplier)));
  }

  switch (context.mode) {
    case 'nominal':
      return baseCapacity; // 100%
    case 'low_battery':
      return Math.round(baseCapacity * 0.4); // 40%
    case 'sick_bay':
      return Math.round(baseCapacity * 0.2); // 20%
    case 'nomad_travel':
      return Math.round(baseCapacity * 0.55); // 55%
    case 'fresh_start':
      return Math.round(baseCapacity * 0.85); // 85%
    default:
      return baseCapacity;
  }
}

/**
 * Evaluates the dynamic Chameleon schedule for a list of habits under an active context profile.
 */
export function evaluateChameleonSchedule(
  habits: HabitFrictionProfile[],
  context: ContextProfile,
  date: LogicalDate,
  baseCapacity = 100
): ChameleonScheduleResult {
  const effectiveCapacity = computeExecutiveCapacity(context, baseCapacity);
  const scheduled: ChameleonScheduledHabit[] = [];

  for (const habit of habits) {
    // If habit is restorative-only (e.g. hydrate with electrolyte, dark room sleep),
    // it is suppressed in nominal/nomad mode and only active in sick_bay or extreme low_battery.
    if (habit.isRestorativeOnly) {
      if (context.mode === 'sick_bay' || context.mode === 'low_battery') {
        const friction = calculateHabitFriction(habit.friction);
        scheduled.push({
          habitId: habit.id,
          originalTitle: habit.title,
          effectiveTitle: habit.title,
          effectiveTarget: habit.rule.target,
          effectiveUnit: 'times',
          effectiveFriction: friction,
          status: 'active',
          statusReason: 'Restorative therapy habit activated for recovery',
        });
      } else {
        scheduled.push({
          habitId: habit.id,
          originalTitle: habit.title,
          effectiveTitle: habit.title,
          effectiveTarget: habit.rule.target,
          effectiveUnit: 'times',
          effectiveFriction: 0,
          status: 'suppressed',
          statusReason: 'Restorative habit inactive during normal performance mode',
        });
      }
      continue;
    }

    // Context Mode: SICK_BAY
    if (context.mode === 'sick_bay') {
      // Any medium/high physical or executive habit is automatically shielded and paused
      if (habit.friction.physical >= 3 || habit.friction.executive >= 3) {
        scheduled.push({
          habitId: habit.id,
          originalTitle: habit.title,
          effectiveTitle: habit.title,
          effectiveTarget: habit.rule.target,
          effectiveUnit: 'times',
          effectiveFriction: 0,
          status: 'paused_shielded',
          statusReason: 'Medical Grace Shield: Paused to prioritize physiological recovery',
        });
        continue;
      }
    }

    // Context Mode: NOMAD_TRAVEL
    if (context.mode === 'nomad_travel') {
      // Check spatial anchor mismatch
      const isSpatialMismatch =
        habit.spatialAnchor !== 'ubiquitous' &&
        habit.spatialAnchor !== 'outdoors' &&
        context.currentLocation !== 'home';

      if (isSpatialMismatch) {
        // Look for matching travel substitution
        const travelSub = habit.substitutions?.find((s) => s.targetMode === 'nomad_travel');
        if (travelSub) {
          const subFriction = calculateHabitFriction(travelSub.reducedFriction);
          scheduled.push({
            habitId: habit.id,
            originalTitle: habit.title,
            effectiveTitle: travelSub.substituteTitle,
            effectiveTarget: travelSub.substituteTarget,
            effectiveUnit: travelSub.substituteUnit,
            effectiveFriction: subFriction,
            status: 'substituted',
            statusReason: `Location adapted: Replaced spatial dependency with travel alternative`,
          });
          continue;
        }

        // No substitution available: pause and shield or scale
        if (habit.unsupportedModeAction === 'pause_and_shield') {
          scheduled.push({
            habitId: habit.id,
            originalTitle: habit.title,
            effectiveTitle: habit.title,
            effectiveTarget: habit.rule.target,
            effectiveUnit: 'times',
            effectiveFriction: 0,
            status: 'paused_shielded',
            statusReason: 'Travel Grace Shield: Paused due to location anchor absence',
          });
          continue;
        }
      }
    }

    // Context Mode: LOW_BATTERY
    if (context.mode === 'low_battery') {
      // Heavy executive or physical tasks scaled to Minimum Viable Action (MVA)
      if (habit.friction.executive >= 4 || habit.friction.physical >= 4) {
        const mvaSub = habit.substitutions?.find((s) => s.targetMode === 'low_battery');
        if (mvaSub) {
          const subFriction = calculateHabitFriction(mvaSub.reducedFriction);
          scheduled.push({
            habitId: habit.id,
            originalTitle: habit.title,
            effectiveTitle: mvaSub.substituteTitle,
            effectiveTarget: mvaSub.substituteTarget,
            effectiveUnit: mvaSub.substituteUnit,
            effectiveFriction: subFriction,
            status: 'scaled_mva',
            statusReason: 'Executive fatigue: Scaled down to Minimum Viable Action (MVA)',
          });
          continue;
        }

        // Automatic generic MVA scaling: 20% of target (minimum 1)
        const mvaTarget = Math.max(1, Math.round(habit.rule.target * 0.2));
        const rawFriction = calculateHabitFriction(habit.friction);
        const reducedFriction = Math.round(Math.max(1.0, rawFriction * 0.4) * 10) / 10;
        scheduled.push({
          habitId: habit.id,
          originalTitle: habit.title,
          effectiveTitle: `${habit.title} (MVA ⚡)`,
          effectiveTarget: mvaTarget,
          effectiveUnit: 'units',
          effectiveFriction: reducedFriction,
          status: 'scaled_mva',
          statusReason: 'Auto-scaled to 20% MVA to prevent ego depletion collapse',
        });
        continue;
      }
    }

    // Default / Nominal: Habit stays in standard form
    const baseFriction = calculateHabitFriction(habit.friction);
    scheduled.push({
      habitId: habit.id,
      originalTitle: habit.title,
      effectiveTitle: habit.title,
      effectiveTarget: habit.rule.target,
      effectiveUnit: 'times',
      effectiveFriction: baseFriction,
      status: 'active',
      statusReason: 'Nominal execution',
    });
  }

  // Calculate total friction load and capacity utilization
  const totalFriction = scheduled
    .filter((h) => h.status === 'active' || h.status === 'substituted' || h.status === 'scaled_mva')
    .reduce((sum, h) => sum + h.effectiveFriction * 10, 0); // Scale friction to points (10-50 per habit)

  const utilizationPct = Math.round((totalFriction / effectiveCapacity) * 100);
  const isOverloaded = totalFriction > effectiveCapacity;

  let recommendedMode = context.mode;
  if (isOverloaded && context.mode === 'nominal') {
    recommendedMode = 'low_battery';
  }

  const budget: DailyExecutiveBudget = {
    baseCapacity,
    effectiveCapacity,
    totalScheduledFriction: totalFriction,
    capacityUtilizationPct: utilizationPct,
    isOverloaded,
    recommendedMode,
  };

  const activeCount = scheduled.filter(
    (h) => h.status === 'active' || h.status === 'substituted' || h.status === 'scaled_mva'
  ).length;

  const shieldedCount = scheduled.filter((h) => h.status === 'paused_shielded').length;

  return {
    date,
    contextMode: context.mode,
    budget,
    habits: scheduled,
    activeHabitCount: activeCount,
    shieldedHabitCount: shieldedCount,
  };
}

/**
 * Evaluates whether an automated 'freeze' log should be generated for a shielded habit on a given date.
 * If a habit is 'paused_shielded', a freeze log is injected so the core streak engine treats it as excused.
 */
export function generateContextShieldLogs(
  scheduleResult: ChameleonScheduleResult,
  existingLogs: LogRow[]
): LogRow[] {
  const newLogs: LogRow[] = [];
  const existingSet = new Set(existingLogs.map((l) => `${l.logicalDate}:${l.kind}`));

  for (const habit of scheduleResult.habits) {
    if (habit.status === 'paused_shielded') {
      const key = `${scheduleResult.date}:freeze`;
      if (!existingSet.has(key)) {
        newLogs.push({
          logicalDate: scheduleResult.date,
          kind: 'freeze',
          value: 0,
        });
      }
    }
  }

  return newLogs;
}
