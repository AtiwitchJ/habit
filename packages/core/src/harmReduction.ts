/**
 * @file packages/core/src/harmReduction.ts
 * @description Harm Reduction, Urge-Surfing Crisis Intervention & Non-Linear Relapse Resilience Engine
 * Benchmark: I Am Sober, Streaks (Negative Habits), Quit That!, Grounded & Marlatt's Cognitive Relapse Prevention
 */

export type HabitCompulsionType = 
  | 'substance' 
  | 'digital_doomscroll' 
  | 'behavioral_impulse' 
  | 'dietary_binge' 
  | 'financial_splurge';

export type HarmReductionStrategy = 
  | 'cold_turkey_abstinence' 
  | 'harm_reduction_titration' 
  | 'frequency_ceiling';

export type HALTTrigger = 
  | 'hungry' 
  | 'angry' 
  | 'lonely' 
  | 'tired' 
  | 'bored' 
  | 'stressed' 
  | 'social_pressure';

export type SomaticTechnique = 
  | 'box_breathing_4x4' 
  | 'physiological_sigh_4_7_8' 
  | 'sensory_grounding_5_4_3_2_1' 
  | 'cold_water_dive_reflex';

export interface TitrationStep {
  targetWeek: number;
  maxDailyUnits: number;
}

export interface HarmReductionHabitConfig {
  id: string;
  habitId: string;
  userId: string;
  compulsionType: HabitCompulsionType;
  strategy: HarmReductionStrategy;
  unitName: string; // e.g. 'cigarettes', 'drinks', 'hours_doomscroll', 'junk_snacks'
  unitCostCents: number; // Cost per unit in cents (e.g. 500 for $5.00/drink or snack)
  unitTimeCostMinutes: number; // Time consumed per unit (e.g. 45 mins per session)
  startDate: string; // ISO Date YYYY-MM-DD
  initialBaselineDailyUnits: number; // Baseline daily consumption before start
  titrationSteps?: TitrationStep[];
  ceilingDailyUnits?: number;
}

export interface UrgeSurfingSession {
  id: string;
  configId: string;
  startedAt: string;
  durationSeconds: number;
  targetDurationSeconds: number;
  initialCravingIntensity: number; // 1 to 10
  finalCravingIntensity: number; // 1 to 10
  primaryHaltTrigger: HALTTrigger;
  somaticTechnique: SomaticTechnique;
  outcome: 'surfed_successfully' | 'partial_attenuation' | 'interrupted_or_slipped';
  xpAwarded: number;
}

export interface SlipIncident {
  id: string;
  configId: string;
  timestamp: string;
  unitsConsumed: number;
  haltTriggers: HALTTrigger[];
  notes?: string;
  radicalHonestyBonusXp: number;
  counterMeasurePlanned: string;
}

export interface RecoveryMilestone {
  id: string;
  requiredCleanHours: number;
  title: string;
  systemCategory: 'circulatory' | 'dopaminergic' | 'cognitive' | 'metabolic' | 'financial';
  medicalDescription: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface HarmReductionMetrics {
  totalDaysObserved: number;
  cleanDaysCount: number;
  cleanIndexPercentage: number; // Resilience score, e.g. 96.5% (Never zeroed completely)
  consecutiveCleanDays: number;
  slipsCount: number;
  totalUnitsPrevented: number;
  totalMoneySavedCents: number;
  totalHoursReclaimed: number;
  successfulUrgeSurfsCount: number;
  averageCravingDrop: number;
  unlockedMilestones: RecoveryMilestone[];
}

/**
 * Standard clinical milestones based on neuroplasticity & physiological recovery timelines (WHO/CDC)
 */
export const STANDARD_RECOVERY_TIMELINES: Record<HabitCompulsionType, Omit<RecoveryMilestone, 'unlocked' | 'unlockedAt'>[]> = {
  substance: [
    {
      id: 'sub_8h',
      requiredCleanHours: 8,
      title: 'Blood Oxygen & Carbon Monoxide Clearance',
      systemCategory: 'circulatory',
      medicalDescription: 'Blood carbon monoxide levels drop to normal, allowing hemoglobin oxygen carrying capacity to normalize.',
    },
    {
      id: 'sub_24h',
      requiredCleanHours: 24,
      title: 'Cardiac Spasm & Acute Arrhythmia Risk Drop',
      systemCategory: 'circulatory',
      medicalDescription: 'Acute stimulant vascular stress declines significantly; resting heart rate begins stabilizing.',
    },
    {
      id: 'sub_72h',
      requiredCleanHours: 72,
      title: 'Acute Physical Clearance Peak Passed',
      systemCategory: 'metabolic',
      medicalDescription: 'Primary chemical metabolites clear bloodstream; bronchial tubes and sensory nerve endings start regenerating.',
    },
    {
      id: 'sub_168h',
      requiredCleanHours: 168, // 7 days
      title: 'Sleep Architecture (REM Phase) Stabilization',
      systemCategory: 'cognitive',
      medicalDescription: 'Neurotransmitters begin natural synthesis; deep slow-wave and REM sleep cycles re-emerge without substance sedation.',
    },
    {
      id: 'sub_720h',
      requiredCleanHours: 720, // 30 days
      title: 'Prefrontal Cortical Control & Cravings Drop',
      systemCategory: 'dopaminergic',
      medicalDescription: 'Dopamine D2 receptor sensitivity upregulates by 30-40%; acute intrusive cravings drop significantly.',
    },
    {
      id: 'sub_2160h',
      requiredCleanHours: 2160, // 90 days
      title: 'Neurochemical Baseline Restoration',
      systemCategory: 'dopaminergic',
      medicalDescription: 'Striatal dopamine transporter availability reaches near non-dependent baseline, establishing long-term behavioral autonomy.',
    },
  ],
  digital_doomscroll: [
    {
      id: 'dig_4h',
      requiredCleanHours: 4,
      title: 'Continuous Partial Attention Relief',
      systemCategory: 'cognitive',
      medicalDescription: 'Cessation of rapid micro-switch dopamine spikes; working memory cognitive buffer clears.',
    },
    {
      id: 'dig_24h',
      requiredCleanHours: 24,
      title: 'Melatonin Synthesis & Circadian Alignment',
      systemCategory: 'cognitive',
      medicalDescription: 'Absence of late-night high-intensity blue light restores pineal melatonin rhythm and sleep onset latency.',
    },
    {
      id: 'dig_72h',
      requiredCleanHours: 72,
      title: 'Default Mode Network De-cluttering',
      systemCategory: 'cognitive',
      medicalDescription: 'Internal chatter and FOMO anxiety attenuate; sustained deep reading ability recovers.',
    },
    {
      id: 'dig_168h',
      requiredCleanHours: 168,
      title: 'Novelty Receptor Normalization',
      systemCategory: 'dopaminergic',
      medicalDescription: 'Everyday offline activities (nature, conversation, reading) regain intrinsic hedonic value.',
    },
    {
      id: 'dig_720h',
      requiredCleanHours: 720,
      title: 'Neuro-Executive Attention Sovereignty',
      systemCategory: 'cognitive',
      medicalDescription: 'Prefrontal gray matter density in anterior cingulate cortex stabilizes against algorithmic persuasion loops.',
    },
    {
      id: 'dig_2160h',
      requiredCleanHours: 2160,
      title: 'Deep Work Flow Capacity Reclaimed',
      systemCategory: 'cognitive',
      medicalDescription: 'Uninterrupted creative deep work stamina exceeds 90 minutes without phantom vibration or distraction impulses.',
    },
  ],
  behavioral_impulse: [
    {
      id: 'beh_24h',
      requiredCleanHours: 24,
      title: 'Impulse Brake Engagement',
      systemCategory: 'cognitive',
      medicalDescription: 'Prefrontal inhibition activates over compulsive automatic motor loops.',
    },
    {
      id: 'beh_72h',
      requiredCleanHours: 72,
      title: 'Stress-Response Basal Attenuation',
      systemCategory: 'metabolic',
      medicalDescription: 'Cortisol baseline adjusts without relying on compulsive soothing rituals.',
    },
    {
      id: 'beh_168h',
      requiredCleanHours: 168,
      title: 'Cognitive Reframing Habituation',
      systemCategory: 'cognitive',
      medicalDescription: 'Alternative healthy replacement behaviors begin routing through basal ganglia pathways.',
    },
    {
      id: 'beh_720h',
      requiredCleanHours: 720,
      title: 'Neural Pathway Extinction Phase',
      systemCategory: 'dopaminergic',
      medicalDescription: 'Compulsive trigger-response synaptic connection weakens through long-term depression (LTD).',
    },
    {
      id: 'beh_2160h',
      requiredCleanHours: 2160,
      title: 'Autonomous Emotional Self-Regulation',
      systemCategory: 'dopaminergic',
      medicalDescription: 'Endogenous resilience handles high-stress environments without triggering ancient impulse loops.',
    },
  ],
  dietary_binge: [
    {
      id: 'diet_12h',
      requiredCleanHours: 12,
      title: 'Insulin Sensitivity & Glycemic Flatline',
      systemCategory: 'metabolic',
      medicalDescription: 'Postprandial insulin spikes clear, shifting metabolism into gentle lipid utilization.',
    },
    {
      id: 'diet_24h',
      requiredCleanHours: 24,
      title: 'Ghrelin Hunger Hormone Reset',
      systemCategory: 'metabolic',
      medicalDescription: 'Circadian ghrelin pulses align with biological need rather than emotional hyper-palatable cues.',
    },
    {
      id: 'diet_72h',
      requiredCleanHours: 72,
      title: 'Taste Bud Papillae Resensitization',
      systemCategory: 'metabolic',
      medicalDescription: 'Sugar and salt taste receptors regain acuity; whole, unprocessed foods taste naturally sweet and rich.',
    },
    {
      id: 'diet_168h',
      requiredCleanHours: 168,
      title: 'Gut Microbiome & Gut-Brain Axis Shift',
      systemCategory: 'metabolic',
      medicalDescription: 'Bacterial populations feeding on refined sugars decrease; systemic inflammation markers trend downward.',
    },
    {
      id: 'diet_720h',
      requiredCleanHours: 720,
      title: 'Leptin Satiety Signaling Restored',
      systemCategory: 'metabolic',
      medicalDescription: 'Hypothalamic leptin resistance decreases, allowing genuine fullness signals to register cleanly.',
    },
    {
      id: 'diet_2160h',
      requiredCleanHours: 2160,
      title: 'Metabolic & Emotional Food Independence',
      systemCategory: 'cognitive',
      medicalDescription: 'Emotional eating compulsion decouples from food reward centers, cultivating serene intuitive nourishment.',
    },
  ],
  financial_splurge: [
    {
      id: 'fin_24h',
      requiredCleanHours: 24,
      title: 'Cooling-Off Deliberation Window',
      systemCategory: 'financial',
      medicalDescription: 'Dopamine-driven checkout euphoria dissipates, allowing prefrontal cost-benefit logic to prevail.',
    },
    {
      id: 'fin_72h',
      requiredCleanHours: 72,
      title: 'Cart Abandonment Clarity',
      systemCategory: 'financial',
      medicalDescription: 'Ephemeral urgency created by marketing countdowns and scarcity cues completely evaporates.',
    },
    {
      id: 'fin_168h',
      requiredCleanHours: 168,
      title: 'Liquidity Preservation Buffer',
      systemCategory: 'financial',
      medicalDescription: 'Saved discretionary cash remains intact in reserves rather than converting to depreciating clutter.',
    },
    {
      id: 'fin_720h',
      requiredCleanHours: 720,
      title: 'Hedonic Treadmill Resistance',
      systemCategory: 'cognitive',
      medicalDescription: 'Satisfaction derives from intentional wealth accumulation and financial freedom rather than novel packaging.',
    },
    {
      id: 'fin_2160h',
      requiredCleanHours: 2160,
      title: 'Compound Sovereign Wealth Momentum',
      systemCategory: 'financial',
      medicalDescription: 'Sustained avoidance of impulse debt redirects capital into generative investments and peace of mind.',
    },
  ],
};

/**
 * Calculates the Non-Linear "Clean Index" Resilience Percentage.
 * Crucial Behavioral Feature: Overcomes the Abstinence Violation Effect (AVE).
 * Unlike Streaks or Loop Habit Tracker which resets a 60-day streak to 0 upon 1 slip,
 * this calculates retention equity so the user never suffers the "What-the-Hell Effect".
 */
export function calculateCleanIndex(
  daysObserved: number, 
  slipsCount: number, 
  recentSlipPenaltyWeight: number = 0.5
): number {
  if (daysObserved <= 0) return 100;
  if (slipsCount <= 0) return 100;

  // Each slip reduces equity, with slight penalty for frequency, but never obliterates history.
  // Formula: EffectiveCleanDays = DaysObserved - (SlipsCount * (1 + 0.2 * recentSlipPenaltyWeight))
  const weightedSlipCost = slipsCount * (1 + Math.min(1, Math.max(0, recentSlipPenaltyWeight)) * 0.2);
  const effectiveCleanDays = Math.max(0, daysObserved - weightedSlipCost);
  const ratio = (effectiveCleanDays / daysObserved) * 100;
  
  return Math.max(0, Math.min(100, Math.round(ratio * 10) / 10));
}

/**
 * Evaluates an interactive Urge Surfing Session.
 * Alan Marlatt & Jon Kabat-Zinn Urge Surfing Protocol:
 * Cravings peak neurochemically within 10-15 minutes and naturally attenuate if delayed.
 */
export function processUrgeSurfingSession(params: {
  targetDurationSeconds: number;
  actualDurationSeconds: number;
  initialCravingIntensity: number;
  finalCravingIntensity: number;
  primaryHaltTrigger: HALTTrigger;
  somaticTechnique: SomaticTechnique;
}): {
  outcome: 'surfed_successfully' | 'partial_attenuation' | 'interrupted_or_slipped';
  cravingDelta: number;
  xpAwarded: number;
  prideMessage: string;
} {
  const {
    targetDurationSeconds,
    actualDurationSeconds,
    initialCravingIntensity,
    finalCravingIntensity,
    primaryHaltTrigger,
    somaticTechnique,
  } = params;

  const validTarget = Math.max(60, targetDurationSeconds);
  const durationRatio = actualDurationSeconds / validTarget;
  const cravingDelta = Math.max(0, initialCravingIntensity - finalCravingIntensity);

  let outcome: 'surfed_successfully' | 'partial_attenuation' | 'interrupted_or_slipped';
  let xpAwarded = 0;
  let prideMessage = '';

  if (durationRatio >= 0.8 && cravingDelta >= 2) {
    outcome = 'surfed_successfully';
    // Base 60 XP + 15 XP per point of craving drop + technique mastery bonus
    xpAwarded = 60 + cravingDelta * 15 + (actualDurationSeconds >= validTarget ? 20 : 10);
    prideMessage = `You rode the neurochemical wave! Craving plummeted from ${initialCravingIntensity}/10 to ${finalCravingIntensity}/10 without giving in.`;
  } else if (durationRatio >= 0.5 || cravingDelta >= 1) {
    outcome = 'partial_attenuation';
    xpAwarded = 35 + cravingDelta * 10;
    prideMessage = `Good fight! You delayed the impulse and blunted the spike by ${cravingDelta} points. Every pause strengthens prefrontal wiring.`;
  } else {
    outcome = 'interrupted_or_slipped';
    // Even an interrupted surf earns compassion XP for initiating the pause!
    xpAwarded = 15;
    prideMessage = `The wave was intense. Pausing even for ${Math.round(actualDurationSeconds)}s shows courage. Review your ${primaryHaltTrigger.toUpperCase()} state.`;
  }

  return {
    outcome,
    cravingDelta,
    xpAwarded,
    prideMessage,
  };
}

/**
 * Radical Honesty Slip Evaluation.
 * Habitica and typical apps punish slips by subtracting HP or resetting streaks,
 * which psychologically incentivizes users to lie or stop logging!
 * Our protocol AWARDS "Radical Honesty XP" and conducts non-judgmental HALT triage.
 */
export function evaluateSlipWithRadicalHonesty(
  slipData: {
    unitsConsumed: number;
    haltTriggers: HALTTrigger[];
    notes?: string;
    counterMeasurePlanned: string;
  },
  priorMetrics: {
    totalDaysObserved: number;
    slipsCount: number;
    cleanDaysCount: number;
  }
): {
  incident: SlipIncident;
  radicalHonestyXp: number;
  compassionNudge: string;
  updatedCleanIndex: number;
} {
  const radicalHonestyXp = 45; // Guaranteed reward for telling the truth
  const newSlipsCount = priorMetrics.slipsCount + 1;
  const updatedCleanIndex = calculateCleanIndex(
    Math.max(1, priorMetrics.totalDaysObserved),
    newSlipsCount,
    0.6
  );

  const primaryHalt = slipData.haltTriggers[0] || 'stressed';
  
  const haltGuidance: Record<HALTTrigger, string> = {
    hungry: 'Your body was depleted of physical fuel. Prioritize a grounding, protein-rich meal before evaluating tomorrow.',
    angry: 'Strong emotional turbulence triggered the impulse. Journal the resentment or practice a physical release.',
    lonely: 'The craving sought connection or warmth. Reach out to a trusted companion or your guild.',
    tired: 'Exhaustion dismantled your prefrontal executive control. Go straight to sleep—do not stay awake dwelling on this.',
    bored: 'Your dopamine baseline was seeking stimulation. Schedule an engaging physical hobby or creative task.',
    stressed: 'Sympathetic nervous overload. Run warm water over your hands or take 3 physiological sighs.',
    social_pressure: 'Environmental cue or peer pressure hijacked your boundaries. Rehearse a graceful refusal phrase.',
  };

  const compassionNudge = `Slip acknowledged with Radical Honesty (+${radicalHonestyXp} Truth XP). A single slip does NOT erase your ${priorMetrics.cleanDaysCount} clean days (Clean Index remains ${updatedCleanIndex}%). HALT Insight: ${haltGuidance[primaryHalt]}`;

  const incident: SlipIncident = {
    id: `slip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    configId: 'config',
    timestamp: new Date().toISOString(),
    unitsConsumed: slipData.unitsConsumed,
    haltTriggers: slipData.haltTriggers,
    notes: slipData.notes,
    radicalHonestyBonusXp: radicalHonestyXp,
    counterMeasurePlanned: slipData.counterMeasurePlanned,
  };

  return {
    incident,
    radicalHonestyXp,
    compassionNudge,
    updatedCleanIndex,
  };
}

/**
 * Calculates Tangible Reclaimed Capital (Money Saved, Hours Spared, and Units Prevented).
 * Inspired by Quit That! and I Am Sober, providing vivid dopamine reinforcement of tangible life gains.
 */
export function calculateReclaimedCapital(
  config: HarmReductionHabitConfig,
  totalDaysActive: number,
  actualUnitsConsumed: number
): {
  totalUnitsPrevented: number;
  totalMoneySavedCents: number;
  totalHoursReclaimed: number;
  dailyAverageSavingsCents: number;
} {
  const days = Math.max(1, totalDaysActive);
  const counterfactualExpectedUnits = config.initialBaselineDailyUnits * days;
  const totalUnitsPrevented = Math.max(0, counterfactualExpectedUnits - actualUnitsConsumed);
  
  const totalMoneySavedCents = Math.round(totalUnitsPrevented * config.unitCostCents);
  const totalHoursReclaimed = Math.round((totalUnitsPrevented * config.unitTimeCostMinutes / 60) * 10) / 10;
  const dailyAverageSavingsCents = Math.round(totalMoneySavedCents / days);

  return {
    totalUnitsPrevented,
    totalMoneySavedCents,
    totalHoursReclaimed,
    dailyAverageSavingsCents,
  };
}

/**
 * Evaluates Harm Reduction Titration (Step-down deceleration vs cold turkey).
 * For habits where cold-turkey is dangerous or triggers severe rebellion (e.g. caffeine, smoking, screentime).
 */
export function evaluateTitrationProgress(
  config: HarmReductionHabitConfig,
  currentWeek: number,
  todayUnitsLogged: number
): {
  isWithinTarget: boolean;
  maxAllowedUnits: number;
  reductionPercentage: number;
  statusMessage: string;
} {
  let maxAllowedUnits = config.initialBaselineDailyUnits;

  if (config.strategy === 'frequency_ceiling' && config.ceilingDailyUnits !== undefined) {
    maxAllowedUnits = config.ceilingDailyUnits;
  } else if (config.strategy === 'harm_reduction_titration' && config.titrationSteps && config.titrationSteps.length > 0) {
    // Find the step corresponding to currentWeek or closest prior step
    const sortedSteps = [...config.titrationSteps].sort((a, b) => a.targetWeek - b.targetWeek);
    const applicableStep = sortedSteps.filter(s => s.targetWeek <= currentWeek).pop();
    if (applicableStep) {
      maxAllowedUnits = applicableStep.maxDailyUnits;
    }
  } else if (config.strategy === 'cold_turkey_abstinence') {
    maxAllowedUnits = 0;
  }

  const isWithinTarget = todayUnitsLogged <= maxAllowedUnits;
  const rawReduction = ((config.initialBaselineDailyUnits - todayUnitsLogged) / Math.max(1, config.initialBaselineDailyUnits)) * 100;
  const reductionPercentage = Math.max(0, Math.round(rawReduction));

  const statusMessage = isWithinTarget
    ? `Target met! Logged ${todayUnitsLogged}/${maxAllowedUnits} ${config.unitName} (${reductionPercentage}% drop from baseline).`
    : `Over quota by ${todayUnitsLogged - maxAllowedUnits} ${config.unitName}. Activate Urge Surfing for remaining impulses.`;

  return {
    isWithinTarget,
    maxAllowedUnits,
    reductionPercentage,
    statusMessage,
  };
}

/**
 * Evaluates and unlocks Biological & Cognitive Recovery Milestones based on clean hours.
 */
export function evaluateRecoveryMilestones(
  compulsionType: HabitCompulsionType,
  totalCleanHours: number,
  existingUnlockedIds: Set<string> = new Set()
): {
  milestones: RecoveryMilestone[];
  newlyUnlocked: RecoveryMilestone[];
  nextMilestone: RecoveryMilestone | null;
} {
  const templates = STANDARD_RECOVERY_TIMELINES[compulsionType] || STANDARD_RECOVERY_TIMELINES.behavioral_impulse;
  const newlyUnlocked: RecoveryMilestone[] = [];
  let nextMilestone: RecoveryMilestone | null = null;

  const milestones: RecoveryMilestone[] = templates.map((tmpl) => {
    const isUnlocked = totalCleanHours >= tmpl.requiredCleanHours;
    const wasAlreadyUnlocked = existingUnlockedIds.has(tmpl.id);
    
    const milestone: RecoveryMilestone = {
      ...tmpl,
      unlocked: isUnlocked,
      unlockedAt: isUnlocked ? (wasAlreadyUnlocked ? 'previously_unlocked' : new Date().toISOString()) : undefined,
    };

    if (isUnlocked && !wasAlreadyUnlocked) {
      newlyUnlocked.push(milestone);
    }

    if (!isUnlocked && (!nextMilestone || tmpl.requiredCleanHours < nextMilestone.requiredCleanHours)) {
      nextMilestone = milestone;
    }

    return milestone;
  });

  return {
    milestones,
    newlyUnlocked,
    nextMilestone,
  };
}

/**
 * Synthesizes aggregate telemetry for the Harm Reduction Dashboard.
 */
export function aggregateHarmReductionMetrics(params: {
  config: HarmReductionHabitConfig;
  totalDaysObserved: number;
  cleanDaysCount: number;
  consecutiveCleanDays: number;
  slipsCount: number;
  totalUnitsConsumed: number;
  surfingSessions: UrgeSurfingSession[];
  existingUnlockedMilestoneIds?: string[];
}): HarmReductionMetrics {
  const {
    config,
    totalDaysObserved,
    cleanDaysCount,
    consecutiveCleanDays,
    slipsCount,
    totalUnitsConsumed,
    surfingSessions,
    existingUnlockedMilestoneIds = [],
  } = params;

  const cleanIndexPercentage = calculateCleanIndex(totalDaysObserved, slipsCount);
  const capital = calculateReclaimedCapital(config, totalDaysObserved, totalUnitsConsumed);
  
  const successfulSurfs = surfingSessions.filter(s => s.outcome === 'surfed_successfully');
  const totalCravingDrop = surfingSessions.reduce((acc, s) => acc + (s.initialCravingIntensity - s.finalCravingIntensity), 0);
  const averageCravingDrop = surfingSessions.length > 0 
    ? Math.round((totalCravingDrop / surfingSessions.length) * 10) / 10 
    : 0;

  const cleanHours = consecutiveCleanDays * 24;
  const milestoneResult = evaluateRecoveryMilestones(
    config.compulsionType,
    cleanHours,
    new Set(existingUnlockedMilestoneIds)
  );

  return {
    totalDaysObserved,
    cleanDaysCount,
    cleanIndexPercentage,
    consecutiveCleanDays,
    slipsCount,
    totalUnitsPrevented: capital.totalUnitsPrevented,
    totalMoneySavedCents: capital.totalMoneySavedCents,
    totalHoursReclaimed: capital.totalHoursReclaimed,
    successfulUrgeSurfsCount: successfulSurfs.length,
    averageCravingDrop,
    unlockedMilestones: milestoneResult.milestones.filter(m => m.unlocked),
  };
}
