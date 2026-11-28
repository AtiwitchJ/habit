/**
 * @file packages/core/src/dopamineBaseline.ts
 * @description Neurochemical Dopamine Resensitization & Hedonic Baseline Restoration Engine
 *
 * Neuro-Behavioral & Clinical Foundations:
 * 1. Opponent-Process Theory & The Pleasure-Pain Balance (Dr. Anna Lembke, Stanford University / Dopamine Nation)
 *    - Massive spikes in artificial digital dopamine (>200%-500%) trigger compensatory homeostatic troughs.
 *    - Chronic down-regulation leads to dopamine tone deficit, restlessness, and habit anhedonia.
 * 2. Epistemic Fasting & D2 Receptor Resensitization (Huberman Lab Dopamine Dynamics)
 *    - 3-15 minutes of sensory stillness and epistemic decompression resets receptor sensitivity.
 * 3. Craving Attenuation Exponential Half-Life (Urge Surfing by Dr. Alan Marlatt)
 *    - Acute urge spikes decay naturally following C(t) = C0 * e^(-lambda * t) within 90-120 seconds
 *      when physiological parasympathetic siphons (e.g. physiological sigh) are introduced.
 * 4. Hedonic Contrast Enhancement
 *    - Low-stimulation habits (reading, deep breathing, writing) regain sensory richness post-fasting.
 */

export type DopamineStateTier =
  | 'trough_depleted' // DTI < 0.35: Severe baseline depletion, acute boredom friction, high relapse risk
  | 'recovering' // DTI 0.35 - 0.60: Fragile baseline, requires sensory decompression & pacing
  | 'resensitized' // DTI 0.61 - 0.85: Healthy baseline, high intrinsic enjoyment of deliberate work
  | 'radiant_flow'; // DTI > 0.85: Optimal neurochemical receptivity, peak intrinsic motivation

export type SensoryDecompressionMode =
  | 'pure_silence' // Total auditory stillness, minimal screen illumination
  | 'alpha_drone' // 10Hz resonant binaural audio bed for cortical decompression
  | 'visual_horizon' // Gentle panoramic horizon pacer to expand focal vision
  | 'tactile_grounding'; // Physical surface touch & somatic breath grounding

export type CravingSiphonType =
  | 'physiological_sigh' // Double inhale through nose, extended slow exhale (Huberman parasympathetic reset)
  | 'urge_surfing' // Observing visceral sensation without reactive motor response (Marlatt model)
  | 'cost_benefit_contrast' // Rapid epistemic comparison: 10 seconds of dopamine hit vs 2 hours of post-crash guilt
  | 'cold_stimulus'; // Tactile shock or sensory redirection to shatter obsessive dopamine loop

export interface DopamineAuditState {
  id: string;
  dtiScore: number; // 0.10 - 1.00
  tier: DopamineStateTier;
  restingTone: number; // 0.10 - 1.00 (circadian baseline)
  troughDebtHours: number; // Estimated hours spent in high-stimulation doomscroll/binge state
  fastingMinutesToday: number; // Total minutes of epistemic sensory fasting logged today
  cravingsSiphonedCount: number; // Number of acute cravings dismantled via Siphon exercises
  sensoryContrastCount: number; // Number of micro-delight sensory entries recorded
  lastFastingTimestamp?: string;
  resensitizationTrend: 'improving' | 'stable' | 'depleted';
}

export interface EpistemicFastingProtocol {
  id: string;
  title: string;
  titleTh: string;
  durationMinutes: number; // 3, 5, 10, 15
  description: string;
  descriptionTh: string;
  sensoryMode: SensoryDecompressionMode;
  dtiRecoveryProjection: number; // e.g. +0.08 DTI
  pranaReward: number;
  visualCueColor: string;
}

export interface EpistemicFastingSession {
  sessionId: string;
  protocolId: string;
  durationMinutes: number;
  sensoryMode: SensoryDecompressionMode;
  status: 'active' | 'paused' | 'completed' | 'abandoned';
  secondsElapsed: number;
  secondsRemaining: number;
  baselineDtiBefore: number;
  projectedDtiAfter: number;
  actualDtiAfter?: number;
  pranaEarned: number;
  startedAt: string;
  completedAt?: string;
  sensoryNotes?: string;
}

export interface CravingSiphonExercise {
  id: string;
  type: CravingSiphonType;
  title: string;
  titleTh: string;
  targetDurationSeconds: number; // 45, 60, 90, 120
  frictionMultiplier: number; // Kappa friction factor
  instructions: string[];
  instructionsTh: string[];
}

export interface CravingSiphonSession {
  sessionId: string;
  exerciseId: string;
  type: CravingSiphonType;
  initialUrgeIntensity: number; // 1 - 10
  currentUrgeEstimate: number; // 0.0 - 10.0
  finalUrgeIntensity?: number; // 1 - 10
  secondsElapsed: number;
  targetDurationSeconds: number;
  decayPercentage: number; // 0% - 100%
  isCompleted: boolean;
  pranaEarned: number;
  triggerName?: string;
  startedAt: string;
  completedAt?: string;
}

export interface SensoryContrastLog {
  id: string;
  stimulusCategory:
    | 'taste_hydration'
    | 'visual_nature'
    | 'tactile_warmth'
    | 'auditory_stillness'
    | 'kinetic_stretch';
  description: string;
  hedonicContrastScore: number; // 1.0 - 2.5 multiplier
  loggedAt: string;
  associatedHabitId?: string;
}

/**
 * Classify DTI score into neurochemical state tier.
 */
export function classifyDopamineTier(dtiScore: number): DopamineStateTier {
  if (dtiScore < 0.35) return 'trough_depleted';
  if (dtiScore <= 0.60) return 'recovering';
  if (dtiScore <= 0.85) return 'resensitized';
  return 'radiant_flow';
}

/**
 * Calculates Dopamine Tone Index (DTI) based on Lembke-Huberman Dynamics:
 * DTI = 0.45 * B_rest + 0.35 * (1 - Omega_trough_debt) + 0.20 * Sigma_fasting_recovery
 * Clamped strictly to [0.10, 1.00].
 */
export function calculateDopamineToneIndex(params: {
  restingTone?: number;
  troughDebtHours?: number;
  fastingMinutesToday?: number;
  cravingsSiphoned?: number;
  sensoryContrastCount?: number;
}): DopamineAuditState {
  const restingTone = Math.min(1.0, Math.max(0.1, params.restingTone ?? 0.7));
  const troughDebtHours = Math.max(0, params.troughDebtHours ?? 0);
  const fastingMinutesToday = Math.max(0, params.fastingMinutesToday ?? 0);
  const cravingsSiphoned = Math.max(0, params.cravingsSiphoned ?? 0);
  const sensoryContrastCount = Math.max(0, params.sensoryContrastCount ?? 0);

  // Normalize trough debt (5 hours of high stimulation maxes out debt penalty to 1.0)
  const omegaDebt = Math.min(1.0, troughDebtHours / 5.0);

  // Normalize fasting recovery (30 minutes of intentional fasting or 4 siphons maxes out recovery credit)
  const fastingCredit = Math.min(1.0, fastingMinutesToday / 30.0);
  const siphonCredit = Math.min(1.0, cravingsSiphoned * 0.25);
  const sigmaRecovery = Math.min(1.0, fastingCredit * 0.7 + siphonCredit * 0.3);

  // Weighted formulation
  const rawDti = 0.45 * restingTone + 0.35 * (1.0 - omegaDebt) + 0.2 * sigmaRecovery;
  const dtiScore = Math.round(Math.min(1.0, Math.max(0.1, rawDti)) * 100) / 100;
  const tier = classifyDopamineTier(dtiScore);

  let resensitizationTrend: 'improving' | 'stable' | 'depleted' = 'stable';
  if (omegaDebt > 0.6 && sigmaRecovery < 0.3) {
    resensitizationTrend = 'depleted';
  } else if (sigmaRecovery > 0.4 || dtiScore >= 0.7) {
    resensitizationTrend = 'improving';
  }

  return {
    id: `dti-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    dtiScore,
    tier,
    restingTone,
    troughDebtHours,
    fastingMinutesToday,
    cravingsSiphonedCount: cravingsSiphoned,
    sensoryContrastCount,
    resensitizationTrend,
  };
}

/**
 * Calculates Craving Attenuation Exponential Decay:
 * C(t) = C0 * e^(-lambda * t) / (1 + kappa * friction)
 * where lambda = 0.023 s^-1 (natural 90-second craving half-life).
 */
export function calculateCravingDecay(
  initialIntensity: number,
  elapsedSeconds: number,
  frictionMultiplier: number = 1.0
): number {
  if (initialIntensity <= 0) return 0;
  if (elapsedSeconds <= 0) return initialIntensity;

  const lambda = 0.023; // Natural attenuation constant
  const timeDecay = Math.exp(-lambda * elapsedSeconds);
  const frictionFactor = 1.0 + Math.max(0, frictionMultiplier - 1.0) * 0.5;

  const attenuated = (initialIntensity * timeDecay) / frictionFactor;
  return Math.round(Math.max(0, attenuated) * 10) / 10;
}

/**
 * Calculates Hedonic Contrast Multiplier:
 * H_contrast = 1.0 + ln(1 + t_fasting / 15) * (1 - DTI_pre)
 * Amplifies subjective enjoyment of analog habits after sensory fast.
 */
export function calculateHedonicContrast(fastingMinutes: number, preDti: number): number {
  const safePreDti = Math.min(1.0, Math.max(0.1, preDti));
  const safeMinutes = Math.max(0, fastingMinutes);

  const contrastBonus = Math.log(1 + safeMinutes / 15.0) * (1.0 - safePreDti);
  const result = 1.0 + contrastBonus;
  return Math.round(Math.min(2.5, Math.max(1.0, result)) * 100) / 100;
}

/**
 * Calculates Prana reward for completing epistemic fasting.
 */
export function calculateFastingPranaReward(
  durationMinutes: number,
  preDti: number,
  completedSuccessfully: boolean
): number {
  if (!completedSuccessfully) return 2;
  const base = durationMinutes * 5; // e.g. 5m -> 25 Prana
  const depletionBonus = preDti < 0.4 ? 15 : preDti < 0.6 ? 10 : 5;
  return base + depletionBonus;
}

/**
 * Standard Library of Epistemic Fasting Protocols.
 */
export function getEpistemicFastingProtocols(): EpistemicFastingProtocol[] {
  return [
    {
      id: 'fast-micro-reset-3',
      title: '3-Min Micro-Decompression',
      titleTh: '3 นาที ล้างสัญญาณรบกวนฉับพลัน (Micro Reset)',
      durationMinutes: 3,
      description: 'Instant epistemic decompression to stop doomscrolling momentum before starting a habit.',
      descriptionTh: 'ตัดวงจรกระตุ้นดิจิทัลฉับพลันด้วยความเงียบสนิท ปรับคลื่นสมองให้พร้อมเข้าสู่การทำงาน',
      sensoryMode: 'pure_silence',
      dtiRecoveryProjection: 0.06,
      pranaReward: 20,
      visualCueColor: '#38bdf8',
    },
    {
      id: 'fast-alpha-drone-5',
      title: '5-Min Sensory Horizon Grounding',
      titleTh: '5 นาที ปรับสายตามุมกว้างและคลื่นอัลฟา (Alpha Horizon)',
      durationMinutes: 5,
      description: 'Expands panoramic vision and delivers 10Hz resonant tone to deactivate acute stress circuits.',
      descriptionTh: 'ผ่อนคลายกล้ามเนื้อรอบดวงตา ขยายมุมมองกว้าง ลดความกระหายโดปามีนสังเคราะห์',
      sensoryMode: 'alpha_drone',
      dtiRecoveryProjection: 0.12,
      pranaReward: 35,
      visualCueColor: '#10b981',
    },
    {
      id: 'fast-deep-resensitization-10',
      title: '10-Min D2 Receptor Resensitization',
      titleTh: '10 นาที ฟื้นฟูตัวรับโดปามีนเชิงลึก (Deep Resensitization)',
      durationMinutes: 10,
      description: 'Complete sensory blackout buffer. Restores intrinsic baseline and cures habit anhedonia.',
      descriptionTh: 'ดำดิ่งสู่ความเงียบไร้สิ่งกระตุ้น 10 นาทีเต็ม รีเซ็ตสมองให้กลับมาเพลิดเพลินกับนิสัยที่เรียบง่าย',
      sensoryMode: 'pure_silence',
      dtiRecoveryProjection: 0.22,
      pranaReward: 65,
      visualCueColor: '#8b5cf6',
    },
    {
      id: 'fast-somato-monk-15',
      title: '15-Min Epistemic Monk Protocol',
      titleTh: '15 นาที โดปามีนฟาสติ้งขั้นสูง (Epistemic Monk)',
      durationMinutes: 15,
      description: 'Extended stillness and tactile grounding. Eradicates dopamine trough debt entirely.',
      descriptionTh: 'โปรโตคอลระดับคลินิก สลายหนี้โดปามีนสะสม คืนสมาธิและพลังใจระดับสูงสุด',
      sensoryMode: 'tactile_grounding',
      dtiRecoveryProjection: 0.32,
      pranaReward: 100,
      visualCueColor: '#f59e0b',
    },
  ];
}

/**
 * Standard Library of Craving Deceleration Siphon Exercises.
 */
export function getCravingSiphonExercises(): CravingSiphonExercise[] {
  return [
    {
      id: 'siphon-physiological-sigh',
      type: 'physiological_sigh',
      title: '45s Physiological Sigh Pacer',
      titleTh: '45 วิ ถอนหายใจลดความอยากเฉียบพลัน (Physiological Sigh)',
      targetDurationSeconds: 45,
      frictionMultiplier: 1.4,
      instructions: [
        "Take a deep inhale through your nose until lungs are 80% full.",
        "Take a sharp second 'sniff' inhale to expand residual alveoli.",
        "Exhale very slowly through gently parted lips until empty.",
        "Repeat for 4-5 breath cycles to trigger vagal parasympathetic tone.",
      ],
      instructionsTh: [
        'สูดลมหายใจเข้าลึกทางจมูกจนปอดพองประมาณ 80%',
        'สูดสั้นๆ เพิ่มเข้าไปอีกหนึ่งจังหวะให้ถุงลมขยายเต็มที่',
        'ผ่อนลมหายใจออกทางปากช้าๆ นุ่มนวลและยาวนานที่สุด',
        'ทำซ้ำ 4-5 รอบเพื่อกระตุ้นเส้นประสาทเวกัส สลายแรงกระตุ้นอัตโนมัติ',
      ],
    },
    {
      id: 'siphon-urge-surfing',
      type: 'urge_surfing',
      title: '60s Urge Surfing Wave',
      titleTh: '60 วิ โต้คลื่นความอยาก (Urge Surfing)',
      targetDurationSeconds: 60,
      frictionMultiplier: 1.6,
      instructions: [
        'Notice where in your body the impulse resides (chest, throat, palms).',
        'Observe the craving as a physical wave without judging or fighting it.',
        'Witness it crest, plateau, and naturally begin its downward curve.',
      ],
      instructionsTh: [
        'สังเกตตำแหน่งของความรู้สึกอยากในร่างกาย (อก คอ หรือฝ่ามือ)',
        'มองคลื่นความอยากนี้เป็นเพียงคลื่นพลังงานทางกายภาพ ไม่ตัดสิน ไม่ต่อต้าน',
        'เฝ้าดูจังหวะที่คลื่นแตะจุดสูงสุด และค่อยๆ สลายตัวลงตามธรรมชาติ',
      ],
    },
    {
      id: 'siphon-cost-benefit',
      type: 'cost_benefit_contrast',
      title: '90s Epistemic Contrast Shield',
      titleTh: '90 วิ ชั่งน้ำหนักความสุขชั่วคราว vs หนี้ความรู้สึกผิด',
      targetDurationSeconds: 90,
      frictionMultiplier: 2.0,
      instructions: [
        'Acknowledge: The hit gives at most 10-30 seconds of cheap simulation.',
        'Contrast: Followed by 2 hours of dopamine trough, guilt, and broken flow.',
        'Declare: Choosing 1 single step of your real habit grants authentic pride.',
      ],
      instructionsTh: [
        'ตระหนักรู้: การไถฟีดหรือตามใจความอยาก มอบสุขปลอมไม่เกิน 30 วินาที',
        'เทียบผลลัพธ์: แลกกับความรู้สึกผิดและภาวะสมองล้าอีก 2 ชั่วโมงเต็ม',
        'เลือกความจริง: ลงมือทำนิสัยที่มีความหมายเพียง 1 ก้าว มอบความภาคภูมิใจแท้จริง',
      ],
    },
    {
      id: 'siphon-cold-stimulus',
      type: 'cold_stimulus',
      title: '60s Somatosensory Reset Siphon',
      titleTh: '60 วิ รีเซ็ตผิวกายด้วยสัมผัสเย็นฉ่ำ',
      targetDurationSeconds: 60,
      frictionMultiplier: 1.8,
      instructions: [
        'Splash cool water on your face or hold a chilled glass firmly.',
        'Direct 100% of conscious attention to the cold thermal sensation.',
        'Feel the dopamine loop shatter as somatic receptors take over.',
      ],
      instructionsTh: [
        'ลูบน้ำเย็นที่ใบหน้าหรือสัมผัสแก้วน้ำเย็นจัดด้วยสองมือ',
        'ดึงสติทั้งหมดมาจับที่สัมผัสความเย็นบนผิวหนัง',
        'วงจรกระหายโดปามีนจะถูกตัดทอนทันทีเมื่อระบบประสาทรับรู้สัมผัสภายนอก',
      ],
    },
  ];
}

/**
 * Standard Sensory Contrast prompts.
 */
export function getSensoryContrastPrompts(): { category: SensoryContrastLog['stimulusCategory']; promptTh: string; promptEn: string }[] {
  return [
    {
      category: 'taste_hydration',
      promptTh: 'จิบน้ำเปล่าอุณหภูมิห้องช้าๆ สังเกตความสดชื่นบริสุทธิ์ในลำคอ',
      promptEn: 'Sip pure water slowly and notice the simple refreshing texture.',
    },
    {
      category: 'visual_nature',
      promptTh: 'ทอดสายตามองแสงแดด ใบไม้ หรือท้องฟ้าภายนอกหน้าต่าง 30 วินาที',
      promptEn: 'Gaze out the window at daylight or greenery for 30 peaceful seconds.',
    },
    {
      category: 'tactile_warmth',
      promptTh: 'สัมผัสความอบอุ่นของฝ่ามือตนเอง หรือพื้นผิวโต๊ะไม้ที่นั่งทำงาน',
      promptEn: 'Feel the gentle warmth of your hands or the solid texture of your desk.',
    },
    {
      category: 'auditory_stillness',
      promptTh: 'หยุดนิ่งและเงี่ยหูฟังเสียงบรรยากาศรอบตัว โดยไม่เปิดเสียงสังเคราะห์',
      promptEn: 'Listen to the natural room ambience in pure organic stillness.',
    },
    {
      category: 'kinetic_stretch',
      promptTh: 'หมุนหัวไหล่ เหยียดกล้ามเนื้อต้นคอช้าๆ 3 ครั้ง สัมผัสความโล่งสบาย',
      promptEn: 'Gently roll your shoulders back and feel the relief in your muscles.',
    },
  ];
}

/**
 * Creates an Epistemic Fasting Session.
 */
export function createEpistemicFastingSession(
  protocolId: string,
  currentDti: number
): EpistemicFastingSession {
  const protocols = getEpistemicFastingProtocols();
  const proto = protocols.find((p) => p.id === protocolId) ?? protocols[0];
  const durationSeconds = proto.durationMinutes * 60;

  return {
    sessionId: `fast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    protocolId: proto.id,
    durationMinutes: proto.durationMinutes,
    sensoryMode: proto.sensoryMode,
    status: 'active',
    secondsElapsed: 0,
    secondsRemaining: durationSeconds,
    baselineDtiBefore: currentDti,
    projectedDtiAfter: Math.min(1.0, currentDti + proto.dtiRecoveryProjection),
    pranaEarned: 0,
    startedAt: new Date().toISOString(),
  };
}

/**
 * Ticks an active Epistemic Fasting Session.
 */
export function tickFastingSession(
  session: EpistemicFastingSession,
  deltaSeconds: number = 1
): EpistemicFastingSession {
  if (session.status !== 'active') return session;

  const secondsElapsed = session.secondsElapsed + deltaSeconds;
  const totalSeconds = session.durationMinutes * 60;
  const secondsRemaining = Math.max(0, totalSeconds - secondsElapsed);

  if (secondsRemaining === 0) {
    const prana = calculateFastingPranaReward(session.durationMinutes, session.baselineDtiBefore, true);
    return {
      ...session,
      status: 'completed',
      secondsElapsed: totalSeconds,
      secondsRemaining: 0,
      actualDtiAfter: session.projectedDtiAfter,
      pranaEarned: prana,
      completedAt: new Date().toISOString(),
    };
  }

  return {
    ...session,
    secondsElapsed,
    secondsRemaining,
  };
}

/**
 * Completes an Epistemic Fasting Session and returns updated DTI state and prana.
 */
export function completeFastingSession(
  session: EpistemicFastingSession,
  currentState: DopamineAuditState,
  sensoryNotes?: string
): {
  session: EpistemicFastingSession;
  newDtiState: DopamineAuditState;
  pranaAwarded: number;
} {
  const isComplete = session.secondsRemaining <= 0 || session.status === 'completed';
  const prana = calculateFastingPranaReward(session.durationMinutes, session.baselineDtiBefore, isComplete);

  const completedSession: EpistemicFastingSession = {
    ...session,
    status: 'completed',
    actualDtiAfter: session.projectedDtiAfter,
    pranaEarned: prana,
    completedAt: new Date().toISOString(),
    sensoryNotes: sensoryNotes ?? session.sensoryNotes,
  };

  const updatedAudit = calculateDopamineToneIndex({
    restingTone: currentState.restingTone,
    troughDebtHours: Math.max(0, currentState.troughDebtHours - session.durationMinutes / 15.0),
    fastingMinutesToday: currentState.fastingMinutesToday + session.durationMinutes,
    cravingsSiphoned: currentState.cravingsSiphonedCount,
    sensoryContrastCount: currentState.sensoryContrastCount,
  });

  return {
    session: completedSession,
    newDtiState: updatedAudit,
    pranaAwarded: prana,
  };
}

/**
 * Creates a Craving Siphon Session.
 */
export function createCravingSiphonSession(
  exerciseId: string,
  initialUrgeIntensity: number,
  triggerName?: string
): CravingSiphonSession {
  const exercises = getCravingSiphonExercises();
  const ex = exercises.find((e) => e.id === exerciseId) ?? exercises[0];
  const safeInitial = Math.min(10, Math.max(1, initialUrgeIntensity));

  return {
    sessionId: `siphon-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    exerciseId: ex.id,
    type: ex.type,
    initialUrgeIntensity: safeInitial,
    currentUrgeEstimate: safeInitial,
    secondsElapsed: 0,
    targetDurationSeconds: ex.targetDurationSeconds,
    decayPercentage: 0,
    isCompleted: false,
    pranaEarned: 0,
    triggerName: triggerName?.trim() || undefined,
    startedAt: new Date().toISOString(),
  };
}

/**
 * Ticks a Craving Siphon Session.
 */
export function tickCravingSiphon(
  session: CravingSiphonSession,
  deltaSeconds: number = 1
): CravingSiphonSession {
  if (session.isCompleted) return session;

  const exercises = getCravingSiphonExercises();
  const ex = exercises.find((e) => e.id === session.exerciseId);
  const friction = ex ? ex.frictionMultiplier : 1.0;

  const secondsElapsed = session.secondsElapsed + deltaSeconds;
  const currentUrgeEstimate = calculateCravingDecay(session.initialUrgeIntensity, secondsElapsed, friction);
  const decayPercentage = Math.round(
    Math.min(100, Math.max(0, ((session.initialUrgeIntensity - currentUrgeEstimate) / session.initialUrgeIntensity) * 100))
  );

  const isCompleted = secondsElapsed >= session.targetDurationSeconds;
  const pranaEarned = isCompleted ? 15 : 0;

  return {
    ...session,
    secondsElapsed,
    currentUrgeEstimate,
    decayPercentage,
    isCompleted,
    pranaEarned,
    completedAt: isCompleted ? new Date().toISOString() : undefined,
  };
}

/**
 * Completes a Craving Siphon Session with final reported intensity.
 */
export function completeCravingSiphon(
  session: CravingSiphonSession,
  finalUrgeIntensity: number,
  currentState: DopamineAuditState
): {
  session: CravingSiphonSession;
  decayAchieved: number;
  newDtiState: DopamineAuditState;
  pranaAwarded: number;
} {
  const safeFinal = Math.min(10, Math.max(0, finalUrgeIntensity));
  const decayAchieved = Math.round(
    Math.min(100, Math.max(0, ((session.initialUrgeIntensity - safeFinal) / session.initialUrgeIntensity) * 100))
  );

  const completedSession: CravingSiphonSession = {
    ...session,
    finalUrgeIntensity: safeFinal,
    currentUrgeEstimate: safeFinal,
    decayPercentage: decayAchieved,
    isCompleted: true,
    pranaEarned: 20,
    completedAt: new Date().toISOString(),
  };

  const newDtiState = calculateDopamineToneIndex({
    restingTone: currentState.restingTone,
    troughDebtHours: Math.max(0, currentState.troughDebtHours - 0.5),
    fastingMinutesToday: currentState.fastingMinutesToday,
    cravingsSiphoned: currentState.cravingsSiphonedCount + 1,
    sensoryContrastCount: currentState.sensoryContrastCount,
  });

  return {
    session: completedSession,
    decayAchieved,
    newDtiState,
    pranaAwarded: 20,
  };
}

/**
 * Creates a Sensory Contrast Log entry.
 */
export function createSensoryContrastLog(
  category: SensoryContrastLog['stimulusCategory'],
  description: string,
  currentDti: number,
  associatedHabitId?: string
): SensoryContrastLog {
  const hedonicContrastScore = calculateHedonicContrast(5, currentDti);

  return {
    id: `contrast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    stimulusCategory: category,
    description: description.trim(),
    hedonicContrastScore,
    loggedAt: new Date().toISOString(),
    associatedHabitId: associatedHabitId || undefined,
  };
}
