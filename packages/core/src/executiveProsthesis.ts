// Neurodivergent-Adaptive Executive Function Engine & Dopamine Ramp Architecture (Sprint 25)
// Pure TypeScript domain logic: task initiation paralysis dissolution, 3-tier activation ladder,
// synchronic visual time-blindness pacer, temptation bundling, and RSD-immune restorative re-entry.

export type DopamineSpicinessLevel = 1 | 2 | 3 | 4 | 5;

export interface ActivationRung {
  rung: 1 | 2 | 3;
  title: string;
  estimatedSeconds: number;
  frictionScore: number; // 0.5 to 5.0
  description: string;
  isGateway: boolean;
}

export interface ActivationLadder {
  habitId: string;
  habitTitle: string;
  rungs: [ActivationRung, ActivationRung, ActivationRung];
  currentRung: 1 | 2 | 3;
  completedRungs: number[];
}

export interface ExecutiveStateInput {
  /** Baseline cognitive/physical friction of the habit [1.0 .. 5.0] */
  habitFriction: number;
  /** Self-reported or inferred executive energy [1.0 (exhausted) .. 5.0 (energized)] */
  userReportedEnergy: number;
  /** Procrastination delay past scheduled window in hours [0 .. 24] */
  delayHours?: number;
  /** Number of times habit was postponed or snoozed today */
  consecutivePostponements?: number;
  /** Sensory or cognitive overload index [0.0 (calm) .. 1.0 (overwhelmed)] */
  sensoryOverloadScore?: number;
}

export type InterventionType =
  | 'standard_start'
  | 'gateway_ramp'
  | 'temptation_bundle'
  | 'somatic_reset'
  | 'compassionate_pause';

export interface InitiationParalysisAssessment {
  activationBarrier: number;
  availableDopamine: number;
  paralysisRisk: number; // 0.0 to 1.0
  isParalyzed: boolean;
  recommendedIntervention: InterventionType;
  recommendedSpiciness: DopamineSpicinessLevel;
  diagnosticReason: string;
}

export type PacerColorTheme = 'calm_teal' | 'amber_focus' | 'gentle_lilac' | 'soft_glow';
export type HapticCueType = 'tick' | 'halfway_chime' | 'gentle_arrival' | null;

export interface VisualPacerState {
  totalSeconds: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  progressPct: number; // 0.0 to 1.0
  sweepAngleDegrees: number; // 0 to 360
  currentColorTheme: PacerColorTheme;
  metronomeBpm: number;
  hapticCue: HapticCueType;
  isCompleted: boolean;
}

export type DopamineMenuCategory = 'sensory' | 'social' | 'novelty' | 'movement' | 'comfort';

export interface DopamineAnchor {
  id: string;
  category: DopamineMenuCategory;
  title: string;
  description: string;
  /** Effective reduction in initiation friction [0.1 .. 1.5] */
  activationBoost: number;
  audioTrackUrl?: string;
  isVirtualBodyDouble?: boolean;
}

export interface TemptationBundle {
  habitId: string;
  anchor: DopamineAnchor;
  netBarrierReduction: number;
  effectiveFriction: number;
  couplingInstructions: string;
}

export interface RsdReentryAssessment {
  habitId: string;
  streakCount: number;
  daysInactive: number;
  reentryState: 'restorative_rest' | 'gateway_salvage' | 'compassionate_reset';
  strengthRetentionFactor: number; // [0.80 .. 0.98]
  empatheticMessage: string;
  suggestedAction: string;
}

/**
 * Evaluates the user's executive cognitive state against habit friction to quantify
 * the task initiation barrier, available executive reserve, and paralysis risk.
 */
export function assessInitiationParalysis(input: ExecutiveStateInput): InitiationParalysisAssessment {
  const delayHours = Math.max(0, input.delayHours ?? 0);
  const postponements = Math.max(0, input.consecutivePostponements ?? 0);
  const sensoryOverload = Math.min(1, Math.max(0, input.sensoryOverloadScore ?? 0));
  const friction = Math.min(5, Math.max(1, input.habitFriction));
  const energy = Math.min(5, Math.max(1, input.userReportedEnergy));

  // Activation barrier grows with procrastination drift and repeated snoozing
  const driftFactor = 1 + 0.12 * Math.min(delayHours, 12);
  const snoozeFactor = 1 + 0.18 * Math.min(postponements, 5);
  const activationBarrier = Number((friction * driftFactor * snoozeFactor).toFixed(2));

  // Available executive reserve shrinks with fatigue and sensory overload
  const drainPenalty = 1 - 0.45 * sensoryOverload;
  const availableDopamine = Number((energy * drainPenalty).toFixed(2));

  // Logistic sigmoid formula over net gap
  const netGap = activationBarrier - availableDopamine;
  const rawSigmoid = 1 / (1 + Math.exp(-netGap / 1.1));
  const paralysisRisk = Number(Math.min(1, Math.max(0, rawSigmoid)).toFixed(2));

  const isParalyzed = paralysisRisk >= 0.65;

  let recommendedIntervention: InterventionType = 'standard_start';
  let recommendedSpiciness: DopamineSpicinessLevel = 5;
  let diagnosticReason = 'Executive reserve is sufficient for direct habit engagement.';

  if (sensoryOverload > 0.75) {
    recommendedIntervention = 'somatic_reset';
    recommendedSpiciness = 1;
    diagnosticReason = 'Sensory and cognitive overload detected. Somatic nervous system reset recommended before task attempt.';
  } else if (isParalyzed) {
    if (availableDopamine <= 1.5) {
      recommendedIntervention = 'compassionate_pause';
      recommendedSpiciness = 1;
      diagnosticReason = 'Severe dopamine and energy depletion. Forgiveness shield recommended to prevent burnout and RSD spiral.';
    } else {
      recommendedIntervention = 'gateway_ramp';
      recommendedSpiciness = 1;
      diagnosticReason = 'Acute task initiation paralysis detected (Wall of Awful). Auto-deconstructing to sub-60s Gateway Action.';
    }
  } else if (paralysisRisk >= 0.45) {
    recommendedIntervention = 'temptation_bundle';
    recommendedSpiciness = 2;
    diagnosticReason = 'Moderate initiation resistance. Pair with sensory or body-doubling dopamine anchor to cross activation threshold.';
  } else {
    recommendedSpiciness = 4;
  }

  return {
    activationBarrier,
    availableDopamine,
    paralysisRisk,
    isParalyzed,
    recommendedIntervention,
    recommendedSpiciness,
    diagnosticReason,
  };
}

/**
 * Builds a 3-tier atomic activation ladder for any habit, decomposing an intimidating
 * monolithic target into a sub-60-second gateway step, a low-friction launchpad, and the standard target.
 */
export function constructActivationLadder(
  habitId: string,
  habitTitle: string,
  standardTarget: string,
  standardSeconds: number,
  habitFriction: number,
  customGatewayTitle?: string,
): ActivationLadder {
  const gatewayTitle = customGatewayTitle || `Touch & Prepare: 30s setup for ${habitTitle}`;
  const gatewayFriction = Number(Math.min(1.0, habitFriction * 0.25).toFixed(1));
  const launchpadFriction = Number(Math.min(2.2, habitFriction * 0.55).toFixed(1));

  const rung1: ActivationRung = {
    rung: 1,
    title: gatewayTitle,
    estimatedSeconds: 45,
    frictionScore: gatewayFriction,
    description: 'Zero-pressure gateway micro-step. Can be finished in under 60 seconds with near-zero prefrontal effort.',
    isGateway: true,
  };

  const launchpadSeconds = Math.min(180, Math.max(90, Math.round(standardSeconds * 0.15)));
  const rung2: ActivationRung = {
    rung: 2,
    title: `Momentum Launchpad: 2 minutes of ${habitTitle}`,
    estimatedSeconds: launchpadSeconds,
    frictionScore: launchpadFriction,
    description: 'Low-friction entry window. Engages the Zeigarnik effect to overcome task hesitation.',
    isGateway: false,
  };

  const rung3: ActivationRung = {
    rung: 3,
    title: `Full Engagement: ${standardTarget}`,
    estimatedSeconds: standardSeconds,
    frictionScore: habitFriction,
    description: 'Standard habit completion target.',
    isGateway: false,
  };

  return {
    habitId,
    habitTitle,
    rungs: [rung1, rung2, rung3],
    currentRung: 1,
    completedRungs: [],
  };
}

/**
 * Advances the activation ladder upon completing a rung, unlocking a micro-dopamine spark
 * and offering a low-pressure choice to continue or bank the current win.
 */
export function advanceLadderRung(
  ladder: ActivationLadder,
  completedRung: 1 | 2 | 3,
): {
  updatedLadder: ActivationLadder;
  isFinished: boolean;
  unlockedDopamineSpark: boolean;
  promptMessage: string;
} {
  const completedRungs = Array.from(new Set([...ladder.completedRungs, completedRung])).sort((a, b) => a - b);
  const isFinished = completedRung === 3;
  const nextRung = (Math.min(3, completedRung + 1) as 1 | 2 | 3);

  const updatedLadder: ActivationLadder = {
    ...ladder,
    currentRung: isFinished ? 3 : nextRung,
    completedRungs,
  };

  let promptMessage = '';
  if (completedRung === 1) {
    promptMessage = '🌟 Gateway conquered! The hardest step was starting. Want to ride the momentum for 2 minutes, or bank today\'s win?';
  } else if (completedRung === 2) {
    promptMessage = '🔥 Momentum unlocked! You are already in motion. Ready for the full target, or wrap up with pride?';
  } else {
    promptMessage = '🎉 Full completion achieved! Subconscious habit loop reinforced with zero friction trauma.';
  }

  return {
    updatedLadder,
    isFinished,
    unlockedDopamineSpark: true,
    promptMessage,
  };
}

/**
 * Computes the real-time visual progress geometry, sweep angle, and sensory cues
 * for the Synchronic Visual Time-Blindness Pacer.
 */
export function computeVisualPacerStep(
  totalSeconds: number,
  elapsedSeconds: number,
  metronomeBpm = 60,
): VisualPacerState {
  const safeTotal = Math.max(1, totalSeconds);
  const safeElapsed = Math.max(0, Math.min(safeTotal, elapsedSeconds));
  const remainingSeconds = safeTotal - safeElapsed;
  const progressPct = Number((safeElapsed / safeTotal).toFixed(4));
  const sweepAngleDegrees = Number((progressPct * 360).toFixed(1));
  const isCompleted = safeElapsed >= safeTotal;

  // Calming, non-threatening color transitions without alarming red flashes
  let currentColorTheme: PacerColorTheme = 'calm_teal';
  if (progressPct >= 0.9) {
    currentColorTheme = 'soft_glow';
  } else if (progressPct >= 0.7) {
    currentColorTheme = 'gentle_lilac';
  } else if (progressPct >= 0.4) {
    currentColorTheme = 'amber_focus';
  }

  // Sensory haptic and auditory cues at pivotal milestones
  let hapticCue: HapticCueType = null;
  if (isCompleted) {
    hapticCue = 'gentle_arrival';
  } else if (Math.abs(progressPct - 0.5) < 0.015) {
    hapticCue = 'halfway_chime';
  } else if (safeElapsed % Math.max(1, Math.round(60 / metronomeBpm * 10)) === 0) {
    hapticCue = 'tick';
  }

  return {
    totalSeconds: safeTotal,
    elapsedSeconds: safeElapsed,
    remainingSeconds,
    progressPct,
    sweepAngleDegrees,
    currentColorTheme,
    metronomeBpm,
    hapticCue,
    isCompleted,
  };
}

/**
 * Default curated library of dopamine anchors based on Premack's Principle.
 */
export const DEFAULT_DOPAMINE_ANCHORS: DopamineAnchor[] = [
  {
    id: 'lofi_binaural',
    category: 'sensory',
    title: 'Warm Lo-Fi & 40Hz Gamma Focus Beats',
    description: 'Gentle auditory scaffolding that stabilizes wandering prefrontal attention.',
    activationBoost: 0.8,
    audioTrackUrl: '/audio/lofi-gamma-40hz.mp3',
  },
  {
    id: 'virtual_body_double',
    category: 'social',
    title: 'Silent Virtual Body Double (Co-worker Avatar)',
    description: 'Simulated ambient presence that neutralizes executive isolation paralysis.',
    activationBoost: 1.2,
    isVirtualBodyDouble: true,
  },
  {
    id: 'somatic_tea_ritual',
    category: 'comfort',
    title: 'Hot Beverage & Tactile Warmth Anchor',
    description: 'Somatic grounding trigger signaling safety to an overstimulated nervous system.',
    activationBoost: 0.6,
  },
  {
    id: 'mystery_reward_box',
    category: 'novelty',
    title: 'Novelty Micro-Chest Unlock',
    description: 'Variable reward drop triggered immediately upon gateway completion.',
    activationBoost: 0.9,
  },
  {
    id: 'shakeout_micro_movement',
    category: 'movement',
    title: '30-Second Somatic Tremor & Spinal Shakeout',
    description: 'Discharges stagnant freeze response and releases physical muscle bracing.',
    activationBoost: 0.7,
  },
];

/**
 * Pairs a high-friction habit with an optimal dopamine anchor using Premack's Principle,
 * reducing net activation resistance.
 */
export function pairDopamineAnchor(
  habitId: string,
  habitFriction: number,
  paralysisRisk: number,
  availableAnchors: DopamineAnchor[] = DEFAULT_DOPAMINE_ANCHORS,
  preferredCategories?: DopamineMenuCategory[],
): TemptationBundle {
  if (availableAnchors.length === 0) {
    throw new Error('No dopamine anchors available for bundling.');
  }

  // Filter by user preference if specified and valid
  let candidates = availableAnchors;
  if (preferredCategories && preferredCategories.length > 0) {
    const filtered = availableAnchors.filter((a) => preferredCategories.includes(a.category));
    if (filtered.length > 0) {
      candidates = filtered;
    }
  }

  // For high paralysis risk, prioritize social body doubling or high sensory boost
  let selected: DopamineAnchor;
  if (paralysisRisk >= 0.7) {
    selected =
      candidates.find((a) => a.isVirtualBodyDouble) ||
      candidates.reduce((best, curr) => (curr.activationBoost > best.activationBoost ? curr : best));
  } else {
    // Balanced selection
    selected = candidates.reduce((best, curr) => (curr.activationBoost > best.activationBoost ? curr : best));
  }

  const netBarrierReduction = Number(selected.activationBoost.toFixed(2));
  const effectiveFriction = Number(Math.max(0.5, habitFriction - netBarrierReduction).toFixed(2));

  const couplingInstructions = `Pair "${selected.title}" synchronously with this habit. Do not start the task without the anchor active.`;

  return {
    habitId,
    anchor: selected,
    netBarrierReduction,
    effectiveFriction,
    couplingInstructions,
  };
}

/**
 * Rejection Sensitive Dysphoria (RSD) Immune Re-Entry Calculator:
 * Completely eliminates shame spirals, punitive red marks, and broken chains.
 * Protects habit strength retention and frames missed sessions as legitimate restorative recovery.
 */
export function calculateRsdImmuneReentry(
  habitId: string,
  streakCount: number,
  daysInactive: number,
  isSensoryOverload = false,
): RsdReentryAssessment {
  const safeDaysInactive = Math.max(1, daysInactive);

  let reentryState: 'restorative_rest' | 'gateway_salvage' | 'compassionate_reset' = 'restorative_rest';
  let strengthRetentionFactor = 0.95;
  let empatheticMessage = '';
  let suggestedAction = '';

  if (safeDaysInactive === 1) {
    reentryState = 'restorative_rest';
    strengthRetentionFactor = 0.92;
    empatheticMessage =
      'Rest is not failure—it is maintenance. Your neuro-pathway remains primed and intact. Zero streak broken.';
    suggestedAction = 'Start with a 30-second Gateway Micro-Step today when ready.';
  } else if (safeDaysInactive <= 3 || isSensoryOverload) {
    reentryState = 'gateway_salvage';
    strengthRetentionFactor = 0.88;
    empatheticMessage =
      'Your nervous system took a necessary executive pause. You are not starting from scratch; you are resuming from mastery.';
    suggestedAction = 'Activate the 2-minute Low-Friction Launchpad with Lo-Fi focus sound.';
  } else {
    reentryState = 'compassionate_reset';
    strengthRetentionFactor = 0.82;
    empatheticMessage =
      'Welcome back. Life shifted, and your priority was survival. Today is Day 1 of the next expansion cycle, completely guilt-free.';
    suggestedAction = 'Claim a Fresh Start Crest and try a 1-tap Gateway Step.';
  }

  return {
    habitId,
    streakCount,
    daysInactive: safeDaysInactive,
    reentryState,
    strengthRetentionFactor,
    empatheticMessage,
    suggestedAction,
  };
}

/**
 * Prebuilt Activation Ladders for Common High-Friction Habits:
 * Provides scientifically tailored 3-tier rungs for neurodivergent individuals
 * to bypass task paralysis and effortlessly trigger the Zeigarnik effect.
 */
export function getPrebuiltActivationLadders(): ActivationLadder[] {
  return [
    constructActivationLadder(
      'habit-deep-coding',
      'เขียนโค้ด & พัฒนาระบบ (Deep Work 45m)',
      'โฟกัสสมาธิเขียนโค้ดหรือศึกษา Technical Docs 45 นาที',
      2700,
      4.2,
      'เปิด VS Code / Terminal แล้วพิมพ์แค่ 1 คำสั่ง หรือเปิดโปรเจกต์ทิ้งไว้ (30 วินาที)',
    ),
    constructActivationLadder(
      'habit-strength-workout',
      'ออกกำลังกาย & เวทเทรนนิ่ง (30m)',
      'บริหารกล้ามเนื้อและคาร์ดิโอครบเซ็ต 30 นาที',
      1800,
      4.5,
      'สวมรองเท้ากีฬา หรือหยิบดัมเบลมาวางข้างโต๊ะ 1 ชิ้น (30 วินาที)',
    ),
    constructActivationLadder(
      'habit-reading-synthesis',
      'อ่านหนังสือสาระ & พัฒนาตนเอง (20m)',
      'อ่านหนังสือต่อเนื่อง 20 นาทีพร้อมจดสรุป 1 ประเด็น',
      1200,
      3.5,
      'หยิบหนังสือมาเปิดหน้าที่คั่นไว้ แล้วอ่านประโยคแรกเพียง 1 ประโยค (30 วินาที)',
    ),
    constructActivationLadder(
      'habit-mindful-breathing',
      'ฝึกสมาธิ & กำหนดลมหายใจ (15m)',
      'นั่งสมาธิและบริกรรมกำหนดลมหายใจเข้าออก 15 นาที',
      900,
      3.2,
      'นั่งลงบนเก้าอี้ หลับตาแล้วสูดลมหายใจเข้าลึกๆ 3 ครั้ง (30 วินาที)',
    ),
    constructActivationLadder(
      'habit-desk-declutter',
      'จัดระเบียบโต๊ะทำงาน & ขจัดสิ่งรบกวน (15m)',
      'เก็บของเข้าที่และเช็ดทำความสะอาดพื้นผิวโต๊ะ 15 นาที',
      900,
      3.8,
      'หยิบขยะ แก้วน้ำ หรือกระดาษที่ไม่ได้ใช้ 1 ชิ้นไปทิ้งลงถัง (20 วินาที)',
    ),
  ];
}

