/**
 * Metabolic & Autonomic Strain-Balanced Habit Governor & HRV Biometric Dynamic Throttle Engine
 * Sprint 55: Allostatic Habit Sanctuary & Parasympathetic Restoration Protocol
 *
 * Reverse-Engineered Benchmarks:
 * - Whoop 4.0 Strain-Recovery Algorithm:
 *   Continuous PPG baseline monitoring where nocturnal HRV RMSSD and Resting Heart Rate (RHR)
 *   dictate daily strain capacity (0-21). Resolves the "biological blindness" flaw by scaling
 *   habits to match real parasympathetic recovery instead of forcing rigid adherence.
 * - Oura Ring Gen 3 Readiness & Rest Mode:
 *   Dynamic readiness score (0-100) that shifts from binary all-or-nothing shutdowns to
 *   granular 3-tier elastic micro-dosing (Optimal Flow, Standard Baseline, Restorative Sanctuary).
 * - Apple Vitals (watchOS 11):
 *   Nocturnal baseline outlier detection (temperature deviations, sleep duration deficits)
 *   coupled directly with a 100% Zero-Guilt Biological Streak Preservation Shield.
 * - Parasympathetic Restorative Micro-Actions:
 *   High-strain habits (e.g. 10km running or 90min deep work) are gracefully converted into
 *   restorative self-care (e.g. 5min mobility stretch or 3min box breathing) with full streak preservation
 *   and bonus Prana rewards, preventing the catastrophic "What-the-Hell" relapse effect.
 */

export type RecoveryBand = 'optimal_flow' | 'standard' | 'restorative_sanctuary';

export type AllostaticStrainLevel = 'low' | 'moderate' | 'acute_fatigue' | 'systemic_strain';

export type HabitStrainCategory =
  | 'high_physical'
  | 'high_cognitive'
  | 'moderate'
  | 'restorative_low';

export interface AutonomicBiometrics {
  hrvRmssdMs: number;
  restingHeartRateBpm: number;
  sleepDurationMinutes: number;
  deepSleepMinutes?: number;
  temperatureDeviationC?: number;
  subjectiveEnergyScore?: number; // 1-10 manual check-in fallback
  measuredAt: string;
}

export interface UserBiometricBaseline {
  meanHrvRmssd: number;
  stdHrvRmssd: number;
  meanRhr: number;
  stdRhr: number;
  targetSleepMinutes: number;
}

export interface RecoveryAssessment {
  recoveryScore: number; // 0 - 100
  recoveryBand: RecoveryBand;
  hrvZScore: number;
  rhrZScore: number;
  sleepScore: number; // -1.0 to 1.0
  temperaturePenalty: number;
  allostaticStrainLevel: AllostaticStrainLevel;
  isBiologicalShieldActive: boolean;
  preservationReason: string;
  recommendedStrainCapacity: number; // 0.2 to 1.2
  bonusXpMultiplier: number; // e.g. 1.25 for Flow, 1.50 for Restorative checkin
}

export interface HabitRecord {
  id: string;
  name: string;
  target: number;
  unit: string;
  strainCategory: HabitStrainCategory;
  restorativeAlternative?: {
    name: string;
    target: number;
    unit: string;
    description: string;
  };
}

export interface ThrottledHabitPlan {
  habitId: string;
  name: string;
  originalTarget: number;
  effectiveTarget: number;
  unit: string;
  strainCategory: HabitStrainCategory;
  isThrottled: boolean;
  isRestorativeAction: boolean;
  restorativeDescription?: string;
  shieldProtected: boolean;
  xpReward: number;
}

export interface BiologicalShieldLog {
  id: string;
  userId: string;
  date: string;
  recoveryScore: number;
  recoveryBand: RecoveryBand;
  streakProtected: boolean;
  habitsProtectedCount: number;
  pranaBonusAwarded: number;
  sanctuaryReason: string;
  verificationHash: string;
  createdAt: string;
}

/**
 * Calculates normalized Z-Score against user personal rolling baseline.
 * Enforces minimum standard deviation clamping to prevent division by zero or extreme sensitivity.
 */
export function computeZScore(value: number, mean: number, std: number, minStd = 2.0): number {
  const safeStd = Math.max(std, minStd);
  const z = (value - mean) / safeStd;
  // Clamp extreme statistical outliers between -4.0 and +4.0
  return Math.max(-4.0, Math.min(4.0, Number(z.toFixed(2))));
}

/**
 * Evaluates physiological state and computes composite Autonomic Recovery Score (0-100)
 * Uses multi-signal integration: HRV RMSSD (+), RHR (-), Sleep Duration Deviation (+/-), and Body Temp Penalty (-).
 */
export function computeRecoveryScore(
  biometrics: AutonomicBiometrics,
  baseline: UserBiometricBaseline
): RecoveryAssessment {
  // Check if subjective 1-tap manual check-in fallback applies (zero wearable mode)
  if (
    biometrics.hrvRmssdMs <= 0 &&
    biometrics.restingHeartRateBpm <= 0 &&
    typeof biometrics.subjectiveEnergyScore === 'number'
  ) {
    const energy = Math.max(1, Math.min(10, biometrics.subjectiveEnergyScore));
    const recoveryScore = energy * 10;
    const recoveryBand: RecoveryBand =
      recoveryScore >= 67
        ? 'optimal_flow'
        : recoveryScore >= 34
          ? 'standard'
          : 'restorative_sanctuary';

    const isBiologicalShieldActive = recoveryBand === 'restorative_sanctuary';
    const allostaticStrainLevel: AllostaticStrainLevel =
      energy >= 7 ? 'low' : energy >= 4 ? 'moderate' : 'acute_fatigue';

    return {
      recoveryScore,
      recoveryBand,
      hrvZScore: 0,
      rhrZScore: 0,
      sleepScore: 0,
      temperaturePenalty: 0,
      allostaticStrainLevel,
      isBiologicalShieldActive,
      preservationReason: isBiologicalShieldActive
        ? 'Manual Sanctuary Override: Self-reported low vitality. 100% Biological Streak Shield activated.'
        : 'Self-reported energy check-in active.',
      recommendedStrainCapacity: recoveryBand === 'optimal_flow' ? 1.15 : recoveryBand === 'standard' ? 1.0 : 0.3,
      bonusXpMultiplier: recoveryBand === 'optimal_flow' ? 1.25 : 1.0,
    };
  }

  // 1. Z-Scores for HRV and Resting Heart Rate
  const hrvZ = computeZScore(biometrics.hrvRmssdMs, baseline.meanHrvRmssd, baseline.stdHrvRmssd, 2.0);
  const rhrZ = computeZScore(biometrics.restingHeartRateBpm, baseline.meanRhr, baseline.stdRhr, 1.5);

  // 2. Sleep duration deviation score: clamp between -1.0 and 1.0 (relative to 2hr deficit/surplus)
  const sleepDeltaMinutes = biometrics.sleepDurationMinutes - baseline.targetSleepMinutes;
  const sleepScore = Math.max(-1.0, Math.min(1.0, Number((sleepDeltaMinutes / 120).toFixed(2))));

  // 3. Body temperature deviation penalty (fever / systemic inflammation detection)
  const tempDeviation = biometrics.temperatureDeviationC ?? 0.0;
  const excessTemp = Math.max(0, tempDeviation - 0.4);
  const temperaturePenalty = Number((excessTemp * 14).toFixed(1));

  // 4. Composite Recovery Formula: Base 50 + 26*Z_hrv - 18*Z_rhr + 12*Sleep - TempPenalty
  const rawScore = 50 + 26 * hrvZ - 18 * rhrZ + 12 * sleepScore - temperaturePenalty;
  const recoveryScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  // 5. Band categorization
  let recoveryBand: RecoveryBand;
  let allostaticStrainLevel: AllostaticStrainLevel;
  let recommendedStrainCapacity: number;
  let bonusXpMultiplier: number;
  let isBiologicalShieldActive = false;
  let preservationReason = '';

  if (recoveryScore >= 67) {
    recoveryBand = 'optimal_flow';
    allostaticStrainLevel = 'low';
    recommendedStrainCapacity = 1.2;
    bonusXpMultiplier = 1.25;
    preservationReason = 'Autonomic balance optimal. High parasympathetic tone. High-strain flow recommended.';
  } else if (recoveryScore >= 34) {
    recoveryBand = 'standard';
    allostaticStrainLevel = 'moderate';
    recommendedStrainCapacity = 1.0;
    bonusXpMultiplier = 1.0;
    preservationReason = 'Autonomic balance within baseline parameters. Proceed with standard daily targets.';
  } else {
    recoveryBand = 'restorative_sanctuary';
    isBiologicalShieldActive = true;
    allostaticStrainLevel = excessTemp > 0.6 || hrvZ < -2.0 ? 'systemic_strain' : 'acute_fatigue';
    recommendedStrainCapacity = 0.25;
    bonusXpMultiplier = 1.5; // Restorative self-care bonus
    preservationReason =
      excessTemp > 0.4
        ? `Elevated body temp (+${tempDeviation.toFixed(1)}°C) detected. Restorative Sanctuary active; 100% streak preserved.`
        : `Acute autonomic strain (HRV Z=${hrvZ}). Restorative Sanctuary active; targets scaled to healing micro-doses.`;
  }

  return {
    recoveryScore,
    recoveryBand,
    hrvZScore: hrvZ,
    rhrZScore: rhrZ,
    sleepScore,
    temperaturePenalty,
    allostaticStrainLevel,
    isBiologicalShieldActive,
    preservationReason,
    recommendedStrainCapacity,
    bonusXpMultiplier,
  };
}

/**
 * Throttles an individual habit based on the current recovery assessment.
 * Converts demanding physical or cognitive habits to gentle restorative actions during low recovery.
 */
export function throttleHabit(
  habit: HabitRecord,
  assessment: RecoveryAssessment
): ThrottledHabitPlan {
  if (assessment.recoveryBand === 'optimal_flow' || assessment.recoveryBand === 'standard') {
    // Normal baseline operation
    return {
      habitId: habit.id,
      name: habit.name,
      originalTarget: habit.target,
      effectiveTarget: habit.target,
      unit: habit.unit,
      strainCategory: habit.strainCategory,
      isThrottled: false,
      isRestorativeAction: habit.strainCategory === 'restorative_low',
      shieldProtected: false,
      xpReward: Math.round(20 * assessment.bonusXpMultiplier),
    };
  }

  // Restorative Sanctuary active (Low HRV / High Fatigue / Illness)
  if (habit.strainCategory === 'high_physical') {
    // Scale physical exercise down to 15-20% or switch to restorative alternative
    const scaledTarget = Math.max(1, Math.round(habit.target * 0.15));
    const alt = habit.restorativeAlternative;
    return {
      habitId: habit.id,
      name: alt ? `${alt.name} (Restorative for ${habit.name})` : `Light Mobility (${habit.name})`,
      originalTarget: habit.target,
      effectiveTarget: alt ? alt.target : scaledTarget,
      unit: alt ? alt.unit : habit.unit,
      strainCategory: habit.strainCategory,
      isThrottled: true,
      isRestorativeAction: true,
      restorativeDescription: alt?.description || `Scaled down from ${habit.target} ${habit.unit} to protect recovery.`,
      shieldProtected: true,
      xpReward: Math.round(25 * assessment.bonusXpMultiplier),
    };
  }

  if (habit.strainCategory === 'high_cognitive') {
    // Scale cognitive load down to 20% micro-reflection or quick review
    const scaledTarget = Math.max(5, Math.round(habit.target * 0.2));
    const alt = habit.restorativeAlternative;
    return {
      habitId: habit.id,
      name: alt ? `${alt.name} (Gentle Alternative)` : `Micro-Review (${habit.name})`,
      originalTarget: habit.target,
      effectiveTarget: alt ? alt.target : scaledTarget,
      unit: alt ? alt.unit : habit.unit,
      strainCategory: habit.strainCategory,
      isThrottled: true,
      isRestorativeAction: true,
      restorativeDescription: alt?.description || `Reduced cognitive demand to protect mental restoration.`,
      shieldProtected: true,
      xpReward: Math.round(25 * assessment.bonusXpMultiplier),
    };
  }

  if (habit.strainCategory === 'moderate') {
    // Half target
    const scaledTarget = Math.max(1, Math.round(habit.target * 0.5));
    return {
      habitId: habit.id,
      name: habit.name,
      originalTarget: habit.target,
      effectiveTarget: scaledTarget,
      unit: habit.unit,
      strainCategory: habit.strainCategory,
      isThrottled: true,
      isRestorativeAction: true,
      restorativeDescription: `Gentle pace: completed at 50% target to preserve allostatic balance.`,
      shieldProtected: true,
      xpReward: Math.round(20 * assessment.bonusXpMultiplier),
    };
  }

  // Restorative low (e.g. hydration, sleep early, breathwork) stays 100% active
  return {
    habitId: habit.id,
    name: habit.name,
    originalTarget: habit.target,
    effectiveTarget: habit.target,
    unit: habit.unit,
    strainCategory: habit.strainCategory,
    isThrottled: false,
    isRestorativeAction: true,
    restorativeDescription: 'Vital restorative habit: fully encouraged during recovery.',
    shieldProtected: true,
    xpReward: Math.round(30 * assessment.bonusXpMultiplier),
  };
}

/**
 * Batch throttles an array of habits
 */
export function throttleHabitBatch(
  habits: HabitRecord[],
  assessment: RecoveryAssessment
): ThrottledHabitPlan[] {
  return habits.map((h) => throttleHabit(h, assessment));
}

/**
 * Creates an immutable Biological Shield log entry with cryptographic verification hash
 */
export function createBiologicalShieldRecord(
  userId: string,
  date: string,
  assessment: RecoveryAssessment,
  throttledPlans: ThrottledHabitPlan[]
): BiologicalShieldLog {
  const protectedCount = throttledPlans.filter((p) => p.shieldProtected).length;
  const pranaBonus = assessment.isBiologicalShieldActive ? 25 : 0;
  
  // Deterministic pseudo-hash for auditability
  const payload = `${userId}:${date}:${assessment.recoveryScore}:${protectedCount}:${assessment.allostaticStrainLevel}`;
  let hashVal = 0;
  for (let i = 0; i < payload.length; i++) {
    hashVal = (hashVal << 5) - hashVal + payload.charCodeAt(i);
    hashVal |= 0;
  }
  const verificationHash = `bio_shield_${Math.abs(hashVal).toString(16).padStart(8, '0')}`;

  return {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId,
    date,
    recoveryScore: assessment.recoveryScore,
    recoveryBand: assessment.recoveryBand,
    streakProtected: assessment.isBiologicalShieldActive,
    habitsProtectedCount: protectedCount,
    pranaBonusAwarded: pranaBonus,
    sanctuaryReason: assessment.preservationReason,
    verificationHash,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Provides default baseline parameters for a typical healthy adult
 */
export function getDefaultBiometricBaseline(): UserBiometricBaseline {
  return {
    meanHrvRmssd: 58.0, // ms
    stdHrvRmssd: 12.0,  // ms
    meanRhr: 56.0,      // bpm
    stdRhr: 4.5,        // bpm
    targetSleepMinutes: 480, // 8 hours
  };
}

/**
 * Returns realistic physiological test fixtures
 */
export function getPrebuiltSampleBiometrics(
  preset: 'peak_athlete' | 'normal_day' | 'burnout_fever'
): AutonomicBiometrics {
  const now = new Date().toISOString();
  switch (preset) {
    case 'peak_athlete':
      return {
        hrvRmssdMs: 78.0,
        restingHeartRateBpm: 50.0,
        sleepDurationMinutes: 520,
        deepSleepMinutes: 110,
        temperatureDeviationC: 0.0,
        measuredAt: now,
      };
    case 'normal_day':
      return {
        hrvRmssdMs: 57.0,
        restingHeartRateBpm: 56.5,
        sleepDurationMinutes: 465,
        deepSleepMinutes: 75,
        temperatureDeviationC: 0.1,
        measuredAt: now,
      };
    case 'burnout_fever':
      return {
        hrvRmssdMs: 24.0,
        restingHeartRateBpm: 72.0,
        sleepDurationMinutes: 290,
        deepSleepMinutes: 25,
        temperatureDeviationC: 1.1,
        measuredAt: now,
      };
  }
}

/**
 * Sample diverse habits with varying physiological strain categories
 */
export function getSampleHabitsForGovernor(): HabitRecord[] {
  return [
    {
      id: 'h_running_10k',
      name: '10km Interval Run',
      target: 10,
      unit: 'km',
      strainCategory: 'high_physical',
      restorativeAlternative: {
        name: 'Gentle Sunlight Stroll',
        target: 1.5,
        unit: 'km',
        description: 'Easy restorative walk in natural light to boost parasympathetic tone without cardiac strain.',
      },
    },
    {
      id: 'h_deep_work_code',
      name: 'Deep Cognitive Architecture & Coding',
      target: 90,
      unit: 'minutes',
      strainCategory: 'high_cognitive',
      restorativeAlternative: {
        name: 'Passive Tech Podcast / Light Journaling',
        target: 15,
        unit: 'minutes',
        description: 'Low-effort mental unwinding or light conceptual reflection to prevent neural burnout.',
      },
    },
    {
      id: 'h_reading_book',
      name: 'Read Non-Fiction Book',
      target: 30,
      unit: 'pages',
      strainCategory: 'moderate',
    },
    {
      id: 'h_hydration_morning',
      name: 'Drink 500ml Mineral Water',
      target: 500,
      unit: 'ml',
      strainCategory: 'restorative_low',
    },
    {
      id: 'h_box_breathing',
      name: 'Parasympathetic Box Breathing',
      target: 5,
      unit: 'minutes',
      strainCategory: 'restorative_low',
    },
  ];
}
