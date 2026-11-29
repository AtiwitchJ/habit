/**
 * Sprint 67: Orbitofrontal Cortex (OFC) Reward Value Re-Weighting & Mindful Craving Disenchantment Engine
 *
 * Grounded in Dr. Judson Brewer's Neurobiology of Craving & Mindful Addiction Research (Brown University):
 * - The Prefrontal Cortex (PFC) Willpower Depletion Myth: Willpower is biologically fragile during stress.
 * - Orbitofrontal Cortex (OFC) Relative Reward Value: The brain acts based on an internal reward hierarchy.
 * - Mindful Somatosensory Disenchantment: Direct observation of visceral outcomes rewrites OFC reward value.
 * - Behavioral Value Rating (BVR \in [-10.0, +10.0]): Dynamic tracking of behavioral reward expectations.
 * - The Bigger Better Offer (BBO): Seamlessly substituting cravings with biologically superior intrinsic somatic rewards.
 * - RAIN Craving Surfer (Recognize, Allow, Investigate, Note): Non-judgmental ride of 3-5 minute craving waves.
 */

export type DisenchantmentStatus =
  | 'entrenched_craving'       // BVR >= 6.0: High craving compulsion, brain perceives high reward
  | 'incipient_doubt'          // 2.0 <= BVR < 6.0: Beginning to question the habit's true benefit
  | 'neutral_equilibrium'      // -2.0 <= BVR < 2.0: Habit is losing magnetic pull; indifference
  | 'somatic_disenchantment'   // -6.0 <= BVR < -2.0: Body viscerally feels the negative somatic cost
  | 'neuroplastic_extinction'; // BVR < -6.0: Extinguished; brain spontaneously favors superior alternatives

export type BBOCategory =
  | 'somatic_reset'            // Physiological Sigh, cold water shock, postural reset
  | 'curiosity_airlock'        // Body-scan inquiry ("What does the craving feel like in my chest?")
  | 'sensory_nourishment'      // Herbal tea ritual, deep stretching, mindful sensory engagement
  | 'compassionate_presence';  // Soothing hand on chest, self-compassion anchor

export type RainCravingStage =
  | 'recognize'   // Stage 1: 0 - 45s (Acknowledge urge without self-blame)
  | 'allow'       // Stage 2: 45 - 105s (Let it be; step out of fighting/resisting)
  | 'investigate' // Stage 3: 105 - 210s (Somatosensory curiosity: Where is the sensation?)
  | 'note'        // Stage 4: 210 - 300s (Gentle labeling: "tightness", "heat", "dissolving")
  | 'completed';  // Surfed successfully

export interface SomatosensoryAuditInput {
  gutComfortScore: number;       // -10 (nausea, sinking tightness) to +10 (deep digestive ease)
  headClarityScore: number;      // -10 (heavy mental fog, agitation) to +10 (crystalline clarity, calmness)
  emotionalValenceScore: number; // -10 (regret, hollow shame, guilt) to +10 (authentic joy, pride)
  mindfulPresence: number;       // 0.0 (mindless trance) to 1.0 (fully anchored awareness)
  visceralNotesTh?: string;      // Optional somatic description (e.g. "แสบตา คอแห้ง รู้สึกผิด")
}

export interface BiggerBetterOffer {
  id: string;
  category: BBOCategory;
  titleTh: string;
  titleEn: string;
  durationSeconds: number;       // 30 - 180 seconds
  somaticInstructionTh: string;  // Visceral guidance
  intrinsicRewardValue: number;  // 1.0 - 10.0 (intrinsic pleasure/satisfaction score)
  pranaYield: number;            // 15 - 45 Prana
  isFavorite?: boolean;
}

export interface DisenchantmentAuditRecord {
  id: string;
  habitLoopId: string;
  timestamp: string;
  somatosensoryInput: SomatosensoryAuditInput;
  calculatedSomaticScore: number; // R_somatic \in [-10.0, +10.0]
  priorBvr: number;
  posteriorBvr: number;
  predictionErrorDelta: number;   // delta_PE = R_somatic - ExpectedReward
  pranaEarned: number;
}

export interface HabitLoopMapping {
  id: string;
  habitNameTh: string;
  habitNameEn: string;
  triggerCueTh: string;           // Cue: e.g. "เครียดจากงาน / เบื่อช่วงบ่าย 3 / รู้สึกเหงา"
  compulsiveBehaviorTh: string;   // Behavior: e.g. "ไถโซเชียล / สั่งชานมไข่มุก / สูบพอต / ผัดวันประกันพรุ่ง"
  illusoryRewardTh: string;       // What brain THOUGHT it gets: "ความสนุก ผ่อนคลาย โดปามีนเร็ว"
  illusoryExpectedValue: number;  // 1.0 to 10.0
  actualSomaticOutcomeTh: string; // What body ACTUALLY gets: "ปวดตา มึนหัว รู้สึกผิด เสียเวลา"
  currentBvr: number;             // -10.0 to +10.0
  disenchantmentAuditsCount: number;
  consecutiveUrgesSurfed: number;
  status: DisenchantmentStatus;
  matchedBboIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RainCravingState {
  id: string;
  habitLoopId: string;
  startTime: string;
  elapsedSeconds: number;
  totalDurationSeconds: number;   // Default 300s (5 mins)
  stage: RainCravingStage;
  currentUrgeIntensity: number;   // 1 - 10 (Dynamic urge wave height)
  peakUrgeIntensity: number;      // Maximum urge reached
  somatosensoryNotesTh: string[]; // Observations recorded during surf
  isCompleted: boolean;
  pranaAwarded: number;
}

export interface BBOExecutionResult {
  bboId: string;
  habitLoopId: string;
  executionTimestamp: string;
  durationCompletedSeconds: number;
  subjectiveSatisfactionScore: number; // 1 - 10
  efficacyQuotient: number;             // Q_BBO \in [0.10, 1.00]
  pranaEarned: number;
}

// -------------------------------------------------------------------------
// Constants & Scientific Weightings
// -------------------------------------------------------------------------

export const SOMATOSENSORY_WEIGHTS = {
  gutComfort: 0.35,
  headClarity: 0.35,
  emotionalValence: 0.30,
} as const;

export const LEARNING_RATE_CONSTANTS = {
  baseAlpha: 0.18,
  mindfulPresenceMultiplier: 0.22, // Max alpha = 0.18 + 0.22 = 0.40
} as const;

export const OFC_PRANA_REWARDS = {
  DISENCHANTMENT_AUDIT: 20,
  BBO_SUBSTITUTION: 25,
  RAIN_CRAVING_SURF_BASE: 30,
  RAIN_CRAVING_SURF_BONUS_HIGH_URGE: 15, // if peak urge >= 7
  EXTINCTION_MILESTONE: 100,
} as const;

// -------------------------------------------------------------------------
// Core Neuro-Computational Functions
// -------------------------------------------------------------------------

/**
 * Calculates visceral somatic outcome score R_somatic \in [-10.0, +10.0]
 * Weighted combination of gut comfort, head clarity, and emotional valence.
 */
export function calculateSomaticFeedbackScore(input: SomatosensoryAuditInput): number {
  const gut = Math.max(-10, Math.min(10, input.gutComfortScore));
  const head = Math.max(-10, Math.min(10, input.headClarityScore));
  const valence = Math.max(-10, Math.min(10, input.emotionalValenceScore));

  const score =
    gut * SOMATOSENSORY_WEIGHTS.gutComfort +
    head * SOMATOSENSORY_WEIGHTS.headClarity +
    valence * SOMATOSENSORY_WEIGHTS.emotionalValence;

  return Math.round(score * 100) / 100;
}

/**
 * Calculates adaptive neuroplastic learning rate alpha \in [0.18, 0.40].
 * High mindful presence sharpens awareness, accelerating OFC synaptic weight updates.
 */
export function calculateNeuroplasticAlpha(mindfulPresence: number): number {
  const presenceClamped = Math.max(0, Math.min(1, mindfulPresence));
  const alpha =
    LEARNING_RATE_CONSTANTS.baseAlpha +
    presenceClamped * LEARNING_RATE_CONSTANTS.mindfulPresenceMultiplier;
  return Math.round(alpha * 1000) / 1000;
}

/**
 * Updates OFC Behavioral Value Rating (BVR \in [-10.0, +10.0])
 * BVR_{t+1} = BVR_t + \alpha * (R_somatic - BVR_t)
 */
export function updateOFCBehavioralValueRating(
  currentBvr: number,
  somaticFeedbackScore: number,
  mindfulPresence: number
): {
  newBvr: number;
  delta: number;
  alpha: number;
  status: DisenchantmentStatus;
} {
  const alpha = calculateNeuroplasticAlpha(mindfulPresence);
  const clampedCurrent = Math.max(-10, Math.min(10, currentBvr));
  const clampedSomatic = Math.max(-10, Math.min(10, somaticFeedbackScore));

  const updatedBvr = clampedCurrent + alpha * (clampedSomatic - clampedCurrent);
  const roundedBvr = Math.round(Math.max(-10, Math.min(10, updatedBvr)) * 100) / 100;
  const delta = Math.round((roundedBvr - clampedCurrent) * 100) / 100;

  return {
    newBvr: roundedBvr,
    delta,
    alpha,
    status: classifyDisenchantmentStatus(roundedBvr),
  };
}

/**
 * Classifies Disenchantment Status based on current OFC Behavioral Value Rating.
 */
export function classifyDisenchantmentStatus(bvr: number): DisenchantmentStatus {
  if (bvr >= 6.0) return 'entrenched_craving';
  if (bvr >= 2.0) return 'incipient_doubt';
  if (bvr >= -2.0) return 'neutral_equilibrium';
  if (bvr >= -6.0) return 'somatic_disenchantment';
  return 'neuroplastic_extinction';
}

/**
 * Calculates Reward Prediction Error (RPE): delta_PE = R_somatic - ExpectedReward
 * When negative, dopamine signaling shifts downward, weakening habit automaticity.
 */
export function calculatePredictionError(
  illusoryExpectedValue: number,
  actualSomaticScore: number
): {
  predictionErrorDelta: number;
  isNegativePredictionError: boolean;
  interpretationTh: string;
} {
  const delta = Math.round((actualSomaticScore - illusoryExpectedValue) * 100) / 100;
  const isNegative = delta < 0;

  let interpretationTh: string;
  if (delta <= -8) {
    interpretationTh = 'ความจริงทางกายย่ำแย่กว่าที่สมองคาดหวังอย่างมหาศาล (เกิด Disenchantment รวดเร็ว)';
  } else if (delta < 0) {
    interpretationTh = 'สมองได้รับผลลัพธ์ต่ำกว่าความเพ้อฝัน (Negative Prediction Error บั่นทอนความอยาก)';
  } else if (delta === 0) {
    interpretationTh = 'ผลลัพธ์ตรงตามความคาดหวัง ไม่มีการเปลี่ยนแปลงของค่านิยมสมอง';
  } else {
    interpretationTh = 'สมองได้รับความพึงพอใจเกินคาด (ระวังการเสพติดเพิ่มขึ้น)';
  }

  return {
    predictionErrorDelta: delta,
    isNegativePredictionError: isNegative,
    interpretationTh,
  };
}

/**
 * Calculates The Bigger Better Offer (BBO) Efficacy Quotient:
 * Q_BBO = clamp(((Value_substitute - BVR_craving + 10) / 20) * (1.0 + 0.2 * MindfulPresence), 0.10, 1.00)
 */
export function calculateBBOEfficacyQuotient(
  substituteIntrinsicValue: number,
  cravingBvr: number,
  mindfulPresence: number = 0.5
): {
  efficacyQuotient: number;
  isHighProbabilitySuccess: boolean;
  recommendationTh: string;
} {
  const clampedVal = Math.max(1, Math.min(10, substituteIntrinsicValue));
  const clampedBvr = Math.max(-10, Math.min(10, cravingBvr));
  const clampedPresence = Math.max(0, Math.min(1, mindfulPresence));

  const rawQuotient =
    ((clampedVal - clampedBvr + 10) / 20) * (1.0 + 0.2 * clampedPresence);
  const efficacyQuotient =
    Math.round(Math.max(0.1, Math.min(1.0, rawQuotient)) * 100) / 100;

  const isHigh = efficacyQuotient >= 0.7;
  let recommendationTh: string;
  if (efficacyQuotient >= 0.85) {
    recommendationTh = 'ข้อเสนอทางเลือกดีเลิศ สมองจะเปลี่ยนพฤติกรรมได้อย่างนุ่มนวลไร้แรงต้าน';
  } else if (efficacyQuotient >= 0.7) {
    recommendationTh = 'ข้อเสนอเหนือกว่าอย่างชัดเจน มีความพร้อมสูงที่จะตัดวงจรความอยาก';
  } else if (efficacyQuotient >= 0.45) {
    recommendationTh = 'ข้อเสนออยู่ในเกณฑ์ปานกลาง แนะนำให้ทำ Mindful Breathing เพิ่มเติม 30 วินาที';
  } else {
    recommendationTh = 'ความอยากเดิมยังฝังแน่น แนะนำให้ทำ RAIN Wave Surfing ดักความอยากก่อน';
  }

  return {
    efficacyQuotient,
    isHighProbabilitySuccess: isHigh,
    recommendationTh,
  };
}

/**
 * Simulates a 300-second urge wave profile (Bell-curve / Skewed peak around 90-120s)
 * Urge intensity(t) \in [0.5, peakUrge]
 */
export function simulateCravingWaveTrajectory(
  elapsedSeconds: number,
  peakUrgeIntensity: number
): {
  instantaneousUrge: number;
  currentStage: RainCravingStage;
  stageGuidanceTh: string;
} {
  const t = Math.max(0, Math.min(300, elapsedSeconds));
  const peak = Math.max(1, Math.min(10, peakUrgeIntensity));

  // Gaussian-like peak centered at 100s with standard deviation 65s
  const center = 100;
  const spread = 65;
  const bell = Math.exp(-Math.pow(t - center, 2) / (2 * Math.pow(spread, 2)));

  // Instantaneous urge scales with bell curve plus gentle baseline floor
  const rawUrge = 1.0 + (peak - 1.0) * bell;
  const instantaneousUrge = Math.round(rawUrge * 10) / 10;

  let currentStage: RainCravingStage;
  let stageGuidanceTh: string;

  if (t < 45) {
    currentStage = 'recognize';
    stageGuidanceTh = 'R - Recognize: รับรู้ว่าความอยากเกิดขึ้น โดยไม่ต้องตัดสินหรือตำหนิตนเอง';
  } else if (t < 105) {
    currentStage = 'allow';
    stageGuidanceTh = 'A - Allow: ยอมรับและเปิดพื้นที่ให้ความอยากอยู่ตรงนี้ ไม่ต้องต่อสู้หรือผลักไส';
  } else if (t < 210) {
    currentStage = 'investigate';
    stageGuidanceTh = 'I - Investigate: สังเกตความรู้สึกในร่างกายด้วยความอยากรู้ (แน่นตรงไหน ร้อนหรือเย็น?)';
  } else if (t < 300) {
    currentStage = 'note';
    stageGuidanceTh = 'N - Note: แปะป้ายความรู้สึกอย่างแผ่วเบา ("ตึง", "เต้นตุบๆ", "กำลังจางหาย")';
  } else {
    currentStage = 'completed';
    stageGuidanceTh = 'คลื่นความอยากสลายตัวเรียบร้อย สมองได้ฝึกฝนกล้ามเนื้อสติอันแข็งแกร่ง!';
  }

  return {
    instantaneousUrge,
    currentStage,
    stageGuidanceTh,
  };
}

/**
 * Advances RAIN Craving Surf progress and calculates completion rewards
 */
export function progressRainCravingSurf(
  state: RainCravingState,
  secondsStep: number,
  newNoteTh?: string
): RainCravingState {
  const newElapsed = Math.min(
    state.totalDurationSeconds,
    state.elapsedSeconds + secondsStep
  );
  const wave = simulateCravingWaveTrajectory(newElapsed, state.peakUrgeIntensity);

  const updatedNotes = [...state.somatosensoryNotesTh];
  if (newNoteTh && newNoteTh.trim().length > 0) {
    updatedNotes.push(newNoteTh.trim());
  }

  const isCompleted = newElapsed >= state.totalDurationSeconds;
  let pranaAwarded = state.pranaAwarded;

  if (isCompleted && !state.isCompleted) {
    pranaAwarded = OFC_PRANA_REWARDS.RAIN_CRAVING_SURF_BASE;
    if (state.peakUrgeIntensity >= 7) {
      pranaAwarded += OFC_PRANA_REWARDS.RAIN_CRAVING_SURF_BONUS_HIGH_URGE;
    }
  }

  return {
    ...state,
    elapsedSeconds: newElapsed,
    stage: wave.currentStage,
    currentUrgeIntensity: wave.instantaneousUrge,
    somatosensoryNotesTh: updatedNotes,
    isCompleted,
    pranaAwarded,
  };
}

/**
 * Creates a new Habit Loop Mapping with default values.
 */
export function createHabitLoopMapping(params: {
  id: string;
  habitNameTh: string;
  habitNameEn: string;
  triggerCueTh: string;
  compulsiveBehaviorTh: string;
  illusoryRewardTh: string;
  illusoryExpectedValue?: number;
  actualSomaticOutcomeTh: string;
  initialBvr?: number;
  matchedBboIds?: string[];
}): HabitLoopMapping {
  const now = new Date().toISOString();
  const initBvr = params.initialBvr ?? 8.0;

  return {
    id: params.id,
    habitNameTh: params.habitNameTh,
    habitNameEn: params.habitNameEn,
    triggerCueTh: params.triggerCueTh,
    compulsiveBehaviorTh: params.compulsiveBehaviorTh,
    illusoryRewardTh: params.illusoryRewardTh,
    illusoryExpectedValue: params.illusoryExpectedValue ?? 8.5,
    actualSomaticOutcomeTh: params.actualSomaticOutcomeTh,
    currentBvr: initBvr,
    disenchantmentAuditsCount: 0,
    consecutiveUrgesSurfed: 0,
    status: classifyDisenchantmentStatus(initBvr),
    matchedBboIds: params.matchedBboIds ?? ['bbo-sigh', 'bbo-curiosity', 'bbo-tea'],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Executes a Somatosensory Disenchantment Audit on a habit loop mapping.
 */
export function performSomatosensoryAudit(
  habit: HabitLoopMapping,
  auditId: string,
  input: SomatosensoryAuditInput
): {
  updatedHabit: HabitLoopMapping;
  auditRecord: DisenchantmentAuditRecord;
  pranaEarned: number;
} {
  const calculatedSomaticScore = calculateSomaticFeedbackScore(input);
  const peResult = calculatePredictionError(
    habit.illusoryExpectedValue,
    calculatedSomaticScore
  );

  const updateResult = updateOFCBehavioralValueRating(
    habit.currentBvr,
    calculatedSomaticScore,
    input.mindfulPresence
  );

  let pranaEarned = OFC_PRANA_REWARDS.DISENCHANTMENT_AUDIT;
  if (
    updateResult.status === 'neuroplastic_extinction' &&
    habit.status !== 'neuroplastic_extinction'
  ) {
    pranaEarned += OFC_PRANA_REWARDS.EXTINCTION_MILESTONE;
  }

  const now = new Date().toISOString();
  const auditRecord: DisenchantmentAuditRecord = {
    id: auditId,
    habitLoopId: habit.id,
    timestamp: now,
    somatosensoryInput: input,
    calculatedSomaticScore,
    priorBvr: habit.currentBvr,
    posteriorBvr: updateResult.newBvr,
    predictionErrorDelta: peResult.predictionErrorDelta,
    pranaEarned,
  };

  const updatedHabit: HabitLoopMapping = {
    ...habit,
    currentBvr: updateResult.newBvr,
    disenchantmentAuditsCount: habit.disenchantmentAuditsCount + 1,
    status: updateResult.status,
    updatedAt: now,
  };

  return {
    updatedHabit,
    auditRecord,
    pranaEarned,
  };
}

/**
 * Finds the top Bigger Better Offer matches for a specific habit loop.
 */
export function matchOptimalBBO(
  habit: HabitLoopMapping,
  availableBbos: BiggerBetterOffer[],
  mindfulPresence: number = 0.5
): Array<{
  bbo: BiggerBetterOffer;
  efficacyQuotient: number;
  recommendationTh: string;
}> {
  return availableBbos
    .map((bbo) => {
      const efficacy = calculateBBOEfficacyQuotient(
        bbo.intrinsicRewardValue,
        habit.currentBvr,
        mindfulPresence
      );
      return {
        bbo,
        efficacyQuotient: efficacy.efficacyQuotient,
        recommendationTh: efficacy.recommendationTh,
      };
    })
    .sort((a, b) => b.efficacyQuotient - a.efficacyQuotient);
}

// -------------------------------------------------------------------------
// Pre-built Neuroscience Arsenals & Habit Loops (Thai & English)
// -------------------------------------------------------------------------

export function getPrebuiltBBOArsenal(): BiggerBetterOffer[] {
  return [
    {
      id: 'bbo-sigh',
      category: 'somatic_reset',
      titleTh: 'Physiological Sigh (หายใจสองจังหวะคลายเครียด)',
      titleEn: 'Cyclic Physiological Sigh',
      durationSeconds: 45,
      somaticInstructionTh:
        'สูดลมหายใจเข้าลึกทางจมูก 2 ครั้ง (ยาว 1 สั้น 1) แล้วผ่อนออกทางปากช้าๆ 3 รอบ รีเซ็ตระบบประสาทอัตโนมัติทันที',
      intrinsicRewardValue: 8.8,
      pranaYield: OFC_PRANA_REWARDS.BBO_SUBSTITUTION,
      isFavorite: true,
    },
    {
      id: 'bbo-curiosity',
      category: 'curiosity_airlock',
      titleTh: 'Curiosity Airlock (สำรวจกายเนื้อแห่งความอยาก)',
      titleEn: 'Somatosensory Curiosity Airlock',
      durationSeconds: 60,
      somaticInstructionTh:
        'หลับตาแล้วถามตนเอง: "ความอยากนี้อยู่ที่ไหนในร่างกาย? แน่น ร้อน ชา หรือบีบรัด?" มองดูมันอย่างนักวิทยาศาสตร์',
      intrinsicRewardValue: 9.0,
      pranaYield: OFC_PRANA_REWARDS.BBO_SUBSTITUTION,
      isFavorite: true,
    },
    {
      id: 'bbo-tea',
      category: 'sensory_nourishment',
      titleTh: 'Warm Tea / Water Savoring (สัมผัสน้ำอุ่นชะล้างอารมณ์)',
      titleEn: 'Warm Water / Herbal Infusion Savoring',
      durationSeconds: 90,
      somaticInstructionTh:
        'จิบน้ำอุ่นหรือชาสมุนไพรช้าๆ รับรู้อุณหภูมิที่ไหลผ่านคอและหน้าอก ปลดปล่อยความตึงเครียดของกระเพาะอาหาร',
      intrinsicRewardValue: 8.5,
      pranaYield: OFC_PRANA_REWARDS.BBO_SUBSTITUTION,
    },
    {
      id: 'bbo-posture-reset',
      category: 'somatic_reset',
      titleTh: 'Spine & Shoulder Drop (ทิ้งไหล่ ยืดกระดูกสันหลัง)',
      titleEn: 'Spine Decompression & Shoulder Drop',
      durationSeconds: 40,
      somaticInstructionTh:
        'ยกไหล่ขึ้นชิดใบหู หายใจเข้า แล้วทิ้งไหล่ลงเต็มที่พร้อมถอนหายใจ 3 ครั้ง รับรู้ความผ่อนคลายรอบคอบ่า',
      intrinsicRewardValue: 8.2,
      pranaYield: OFC_PRANA_REWARDS.BBO_SUBSTITUTION,
    },
    {
      id: 'bbo-hand-heart',
      category: 'compassionate_presence',
      titleTh: 'Soothing Hand on Heart (วางมือบนหัวใจโอบกอดตนเอง)',
      titleEn: 'Soothing Chest Touch & Self-Compassion Anchor',
      durationSeconds: 60,
      somaticInstructionTh:
        'วางฝ่ามืออุ่นๆ ทาบบนกลางหน้าอก รับรู้จังหวะชีพจรเต้น สัมผัสความอบอุ่นและส่งความเมตตาให้ตนเอง',
      intrinsicRewardValue: 9.2,
      pranaYield: OFC_PRANA_REWARDS.BBO_SUBSTITUTION,
      isFavorite: true,
    },
  ];
}

export function getPrebuiltHabitLoops(): HabitLoopMapping[] {
  return [
    createHabitLoopMapping({
      id: 'loop-social-doomscroll',
      habitNameTh: 'ไถฟีดโซเชียลคลายเบื่อ',
      habitNameEn: 'Social Media Doomscrolling',
      triggerCueTh: 'รู้สึกเบื่องานหรือสมองล้าช่วงบ่าย 3',
      compulsiveBehaviorTh: 'หยิบสมาร์ทโฟนเปิดไถฟีดไม่รู้จบ 45 นาที',
      illusoryRewardTh: 'ความตื่นเต้นเพลิดเพลิน ได้พักผ่อนหย่อนใจ',
      illusoryExpectedValue: 8.5,
      actualSomaticOutcomeTh: 'แสบตา ปวดต้นคอ มึนหัว รู้สึกผิด และงานค้างคา',
      initialBvr: 8.2,
      matchedBboIds: ['bbo-sigh', 'bbo-curiosity', 'bbo-tea'],
    }),
    createHabitLoopMapping({
      id: 'loop-sweet-boba',
      habitNameTh: 'สั่งชานมไข่มุก/ของหวานยามบ่าย',
      habitNameEn: 'Sugar & Sweet Drink Compulsion',
      triggerCueTh: 'รู้สึกหมดพลัง ง่วงเหงาหาวนอนตอน 14:30',
      compulsiveBehaviorTh: 'กดแอปสั่งชานมหวาน 100% ดื่มรวดเดียว',
      illusoryRewardTh: 'สดชื่นกระปรี้กระเปร่า หายง่วง อารมณ์ดี',
      illusoryExpectedValue: 9.0,
      actualSomaticOutcomeTh: 'น้ำตาลพุ่งแล้ววูบหนัก (Sugar Crash) ท้องอืด และง่วงกว่าเดิม',
      initialBvr: 8.8,
      matchedBboIds: ['bbo-tea', 'bbo-posture-reset', 'bbo-sigh'],
    }),
    createHabitLoopMapping({
      id: 'loop-late-night-screen',
      habitNameTh: 'ไถมือถือบนเตียงดึกดื่น',
      habitNameEn: 'Bedtime Revenge Bedtime Procrastination',
      triggerCueTh: 'รู้สึกว่ายังไม่ได้ใช้เวลาส่วนตัวเลยตลอดทั้งวัน',
      compulsiveBehaviorTh: 'นอนดูคลิปสั้น/ซีรีส์บนเตียงจนเลยเที่ยงคืน',
      illusoryRewardTh: 'รู้สึกมีอิสรภาพ ทวงคืนเวลาชีวิตตนเอง',
      illusoryExpectedValue: 8.0,
      actualSomaticOutcomeTh: 'นอนไม่หลับ หลับไม่ลึก ตื่นมาเพลียร่างพัง สมองเบลอตลอดวัน',
      initialBvr: 7.9,
      matchedBboIds: ['bbo-hand-heart', 'bbo-sigh', 'bbo-curiosity'],
    }),
    createHabitLoopMapping({
      id: 'loop-imposter-avoidance',
      habitNameTh: 'หนีงานยากไปจัดโต๊ะ/ตอบเมลจุกจิก',
      habitNameEn: 'Productive Procrastination & Avoidance',
      triggerCueTh: 'เผชิญหน้ากับงานท้าทายที่มีความไม่แน่นอนสูง',
      compulsiveBehaviorTh: 'สลับไปจัดเอกสาร เช็กเมล ล้างแก้วน้ำ 2 ชั่วโมง',
      illusoryRewardTh: 'รู้สึกว่ากำลังทำสิ่งมีประโยชน์ ไม่ต้องเจ็บปวดกับงานยาก',
      illusoryExpectedValue: 7.5,
      actualSomaticOutcomeTh: 'ความกังวลสะสม เดดไลน์กระชั้นชิด ความเครียดยิ่งเพิ่มทวีคูณ',
      initialBvr: 7.0,
      matchedBboIds: ['bbo-curiosity', 'bbo-hand-heart', 'bbo-sigh'],
    }),
  ];
}
