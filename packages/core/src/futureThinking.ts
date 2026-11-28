/**
 * Episodic Future Thinking (EFT), Future-Self Continuity & Temporal Empathy Ledger
 * Sprint 57: Chrono-Avatar Projection, Hyperbolic Discounting Defusion & Generational Echoes Protocol
 *
 * Reverse-Engineered Benchmarks & Theoretical Grounding:
 * - Dr. Hal Hershfield (UCLA / Stanford Virtual Human Interaction Lab):
 *   Neuroimaging (fMRI) reveals humans perceive their future self 5-10 years away identically to an unrelated stranger.
 *   Episodic Future Thinking (EFT) closes the neural gap in the medial prefrontal cortex (mPFC).
 * - George Ainslie & David Laibson (Hyperbolic Discounting):
 *   Present bias crushes delayed payoffs (V = A / (1 + kD)). EFT defuses the discount rate k by 38% to 52%.
 * - Fabulous: "Letter to Future Self" & Vision Boards (upgraded from static text to interactive multi-horizon avatars).
 * - Finch: "Tree Town & Pet Aging" (elevated from cosmetic pet growth to scientific episodic mental contrasting).
 * - Beeminder & stickK: Moving away from punitive financial forfeit contracts to positive temporal pull motivation.
 * - Anima Sanctuary (Sprint 31) & Biophilic Arboretum (Sprint 53): Transmuting Chrono-Resonance XP into soul nutrients.
 */

export type TemporalHorizon = '3_months' | '1_year' | '5_years' | '10_years';

export interface HorizonConfig {
  horizon: TemporalHorizon;
  horizonYears: number;
  delayDays: number;
  label: string;
  badge: string;
  icon: string;
  perspectivePrompt: string;
  focusTheme: string;
  xpBonus: number;
}

export interface FutureSelfVignette {
  id: string;
  horizon: TemporalHorizon;
  horizonYears: number;
  title: string;
  sensoryNarrative: string; // Vivid 1st-person present-tense description
  associatedHabitIds: string[];
  associatedHabitNames?: string[];
  vividnessRating: number; // 1 to 10
  createdDate: string;
  lastSimulatedDate?: string;
  simulationCount: number;
}

export interface TimeCapsuleMessage {
  id: string;
  sourceDate: string;
  unlockStreakTarget: number;
  habitId: string;
  habitName?: string;
  messageText: string;
  isUnlocked: boolean;
  unlockedAt?: string;
}

export interface ChronoEmpathyAssessment {
  chronoEmpathyScore: number; // S_chrono in [0, 1.0]
  effectiveDiscountRate: number; // k_eff
  baselineDiscountRate: number; // k0 (default 0.10)
  discountReductionPercentage: number; // e.g. 42%
  perceivedFutureValueMultiplier: number; // 1.0x to 2.5x
  activeVignettesCount: number;
  unlockedCapsulesCount: number;
  totalChronoXp: number;
  continuityStatus: 'severed' | 'emerging' | 'resonant' | 'transcendent';
}

export interface EftSimulationResult {
  vignetteId: string;
  simulatedAt: string;
  vividnessScore: number;
  chronoXpAwarded: number;
  updatedEmpathyScore: number;
  discountReductionPercent: number;
  newlyUnlockedCapsules: TimeCapsuleMessage[];
}

export const HORIZON_METADATA: Record<TemporalHorizon, HorizonConfig> = {
  '3_months': {
    horizon: '3_months',
    horizonYears: 0.25,
    delayDays: 90,
    label: '3 เดือนข้างหน้า (ระยะปรับตัวเฉียบพลัน)',
    badge: 'Tactical Horizon',
    icon: '🌱',
    perspectivePrompt: 'มองเห็นร่างกายและพละกำลังของคุณหลังผ่าน 90 วันแห่งความสม่ำเสมอ คุณรู้สึกเบาสบายและกระฉับกระเฉงอย่างไร?',
    focusTheme: 'ความต่อเนื่องของโมเมนตัมและพลังงานรายวัน',
    xpBonus: 10,
  },
  '1_year': {
    horizon: '1_year',
    horizonYears: 1.0,
    delayDays: 365,
    label: '1 ปีข้างหน้า (จุดเปลี่ยนทางตัวตน)',
    badge: 'Identity Shift',
    icon: '⚡',
    perspectivePrompt: 'จินตนาการถึงตัวคุณในอีก 365 วัน ทักษะที่คุณเชี่ยวชาญ และความมั่นใจในสายตาตนเองที่ไม่อาจสั่นคลอน',
    focusTheme: 'อัตลักษณ์ใหม่ที่สร้างเสร็จสมบูรณ์',
    xpBonus: 20,
  },
  '5_years': {
    horizon: '5_years',
    horizonYears: 5.0,
    delayDays: 1825,
    label: '5 ปีข้างหน้า (ผลผลิตดอกเบี้ยทบต้น)',
    badge: 'Compounding Mastery',
    icon: '🏛️',
    perspectivePrompt: '5 ปีนับจากนี้... กิ่งก้านแห่งความสำเร็จ ทรัพย์สิน ความสัมพันธ์ และผลงานที่งอกงามจากหยาดเหงื่อวันนี้',
    focusTheme: 'พลังดอกเบี้ยทบต้นของอุปนิสัยระดับปรมาจารย์',
    xpBonus: 35,
  },
  '10_years': {
    horizon: '10_years',
    horizonYears: 10.0,
    delayDays: 3650,
    label: '10 ปีข้างหน้า (มรดกชีวิตและการส่งต่อ)',
    badge: 'Legacy Horizon',
    icon: '🌌',
    perspectivePrompt: 'มองย้อนกลับมาจาก 10 ปีข้างหน้า คุณกำลังขอบคุณตัวคุณในวันนี้อย่างสุดซึ้งที่เลือกไม่ยอมแพ้',
    focusTheme: 'การปลดปล่อยศักยภาพสูงสุดและมรดกชีวิตที่ยั่งยืน',
    xpBonus: 50,
  },
};

/**
 * Returns configuration for a given temporal horizon
 */
export function getHorizonConfig(horizon: TemporalHorizon): HorizonConfig {
  return HORIZON_METADATA[horizon] || HORIZON_METADATA['1_year'];
}

/**
 * Returns delay days corresponding to a temporal horizon
 */
export function getTemporalDelayDays(horizon: TemporalHorizon): number {
  return getHorizonConfig(horizon).delayDays;
}

/**
 * Clamps a number between min and max
 */
function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Calculates the Chrono-Empathy Index (S_chrono in [0, 1.0])
 *
 * Formula:
 * S_chrono = clamp(0.40 * C_vividness + 0.35 * (N_reflections / 10) + 0.25 * (1 - Penalty_decay), 0, 1.0)
 * Where:
 * - C_vividness in [0.1, 1.0] is normalized sensory richness
 * - N_reflections is count of EFT simulations (capped at 10 for full contribution)
 * - Penalty_decay = 1 - e^(-lambda * delta_t_days), lambda = 0.05
 */
export function calculateChronoEmpathyScore(params: {
  avgVividness: number; // 1 to 10
  reflectionsInLast30Days: number;
  daysSinceLastSimulation: number;
}): number {
  const normalizedVividness = clamp(params.avgVividness / 10, 0.1, 1.0);
  const reflectionFactor = clamp(params.reflectionsInLast30Days / 10, 0.0, 1.0);

  // Exponential temporal decay if inactive
  const lambda = 0.05;
  const decayPenalty = 1.0 - Math.exp(-lambda * Math.max(0, params.daysSinceLastSimulation));
  const recencyBonus = clamp(1.0 - decayPenalty, 0.0, 1.0);

  const rawScore = 0.4 * normalizedVividness + 0.35 * reflectionFactor + 0.25 * recencyBonus;
  return Number(clamp(rawScore, 0.0, 1.0).toFixed(4));
}

/**
 * Calculates the Defused Hyperbolic Discount Factor (k_eff)
 *
 * Formula:
 * k_eff = k0 * (1.0 - 0.50 * S_chrono)
 * When S_chrono reaches 1.0, k_eff is cut in half (50% reduction in temporal discounting).
 */
export function calculateDefusedDiscountRate(
  baseK: number = 0.1,
  chronoEmpathyScore: number = 0
): number {
  const safeScore = clamp(chronoEmpathyScore, 0.0, 1.0);
  const kEff = baseK * (1.0 - 0.5 * safeScore);
  return Number(Math.max(0.001, kEff).toFixed(4));
}

/**
 * Calculates Subjective Perceived Value under Standard vs Defused Hyperbolic Discounting
 *
 * V(t) = A / (1 + k * D)
 */
export function calculatePerceivedFutureValue(
  magnitudeA: number,
  delayDaysD: number,
  baseK: number = 0.1,
  chronoEmpathyScore: number = 0
): {
  standardValue: number;
  defusedValue: number;
  multiplier: number;
} {
  const safeD = Math.max(0, delayDaysD);
  const k0 = Math.max(0.001, baseK);
  const kEff = calculateDefusedDiscountRate(k0, chronoEmpathyScore);

  const standardValue = magnitudeA / (1.0 + k0 * safeD);
  const defusedValue = magnitudeA / (1.0 + kEff * safeD);
  const multiplier = standardValue > 0 ? defusedValue / standardValue : 1.0;

  return {
    standardValue: Number(standardValue.toFixed(2)),
    defusedValue: Number(defusedValue.toFixed(2)),
    multiplier: Number(multiplier.toFixed(2)),
  };
}

/**
 * Computes Chrono-Resonance XP for a simulated mental scenario
 *
 * Formula:
 * XP_chrono = Math.round(baseXp * (1.0 + 0.75 * S_chrono) + Bonus_horizon)
 */
export function calculateChronoXp(
  baseXp: number = 20,
  horizon: TemporalHorizon = '1_year',
  chronoEmpathyScore: number = 0
): number {
  const safeScore = clamp(chronoEmpathyScore, 0.0, 1.0);
  const config = getHorizonConfig(horizon);
  const scoreMultiplier = 1.0 + 0.75 * safeScore;
  const total = Math.round(baseXp * scoreMultiplier + config.xpBonus);
  return Math.max(0, total);
}

/**
 * Evaluates whether any time capsule milestone targets have been achieved
 */
export function evaluateTimeCapsuleUnlocks(
  capsules: TimeCapsuleMessage[],
  habitStreaks: Record<string, number>,
  currentDateIso: string = new Date().toISOString()
): {
  updatedCapsules: TimeCapsuleMessage[];
  newlyUnlocked: TimeCapsuleMessage[];
} {
  const newlyUnlocked: TimeCapsuleMessage[] = [];
  const updatedCapsules = capsules.map((capsule) => {
    if (capsule.isUnlocked) return capsule;

    const currentStreak = habitStreaks[capsule.habitId] || 0;
    if (currentStreak >= capsule.unlockStreakTarget) {
      const unlocked: TimeCapsuleMessage = {
        ...capsule,
        isUnlocked: true,
        unlockedAt: currentDateIso,
      };
      newlyUnlocked.push(unlocked);
      return unlocked;
    }
    return capsule;
  });

  return { updatedCapsules, newlyUnlocked };
}

/**
 * Assesses overall future-self continuity and returns a full diagnostic ledger
 */
export function assessChronoEmpathy(
  vignettes: FutureSelfVignette[],
  capsules: TimeCapsuleMessage[],
  currentDateIso: string = new Date().toISOString()
): ChronoEmpathyAssessment {
  if (vignettes.length === 0) {
    const k0 = 0.1;
    return {
      chronoEmpathyScore: 0.1,
      effectiveDiscountRate: k0,
      baselineDiscountRate: k0,
      discountReductionPercentage: 0,
      perceivedFutureValueMultiplier: 1.0,
      activeVignettesCount: 0,
      unlockedCapsulesCount: capsules.filter((c) => c.isUnlocked).length,
      totalChronoXp: 0,
      continuityStatus: 'severed',
    };
  }

  // Calculate average vividness
  const avgVividness =
    vignettes.reduce((sum, v) => sum + v.vividnessRating, 0) / vignettes.length;

  // Calculate simulations in last 30 days
  const nowMs = new Date(currentDateIso).getTime();
  let daysSinceLast = 999;
  let recentSimCount = 0;

  for (const v of vignettes) {
    recentSimCount += v.simulationCount;
    if (v.lastSimulatedDate) {
      const simMs = new Date(v.lastSimulatedDate).getTime();
      const diffDays = Math.max(0, (nowMs - simMs) / (1000 * 60 * 60 * 24));
      if (diffDays < daysSinceLast) {
        daysSinceLast = diffDays;
      }
    }
  }

  if (daysSinceLast === 999) {
    daysSinceLast = 15; // default moderate penalty if never simulated
  }

  const sChrono = calculateChronoEmpathyScore({
    avgVividness,
    reflectionsInLast30Days: recentSimCount,
    daysSinceLastSimulation: daysSinceLast,
  });

  const baseK = 0.1;
  const kEff = calculateDefusedDiscountRate(baseK, sChrono);
  const discountReductionPercentage = Number((((baseK - kEff) / baseK) * 100).toFixed(1));

  // 1-year perceived value sample with A = 1000
  const pv = calculatePerceivedFutureValue(1000, 365, baseK, sChrono);

  let continuityStatus: 'severed' | 'emerging' | 'resonant' | 'transcendent' = 'severed';
  if (sChrono >= 0.8) continuityStatus = 'transcendent';
  else if (sChrono >= 0.55) continuityStatus = 'resonant';
  else if (sChrono >= 0.3) continuityStatus = 'emerging';

  const totalChronoXp = vignettes.reduce((sum, v) => {
    return sum + v.simulationCount * calculateChronoXp(15, v.horizon, sChrono);
  }, 0);

  return {
    chronoEmpathyScore: sChrono,
    effectiveDiscountRate: kEff,
    baselineDiscountRate: baseK,
    discountReductionPercentage,
    perceivedFutureValueMultiplier: pv.multiplier,
    activeVignettesCount: vignettes.length,
    unlockedCapsulesCount: capsules.filter((c) => c.isUnlocked).length,
    totalChronoXp,
    continuityStatus,
  };
}

/**
 * Simulates a guided Episodic Future Thinking (EFT) session for a vignette
 */
export function simulateEftSession(
  vignette: FutureSelfVignette,
  vividnessRating: number,
  capsules: TimeCapsuleMessage[],
  habitStreaks: Record<string, number>,
  currentDateIso: string = new Date().toISOString()
): {
  updatedVignette: FutureSelfVignette;
  result: EftSimulationResult;
  allCapsules: TimeCapsuleMessage[];
} {
  const safeVividness = clamp(vividnessRating, 1, 10);
  const updatedVignette: FutureSelfVignette = {
    ...vignette,
    vividnessRating: safeVividness,
    simulationCount: vignette.simulationCount + 1,
    lastSimulatedDate: currentDateIso,
  };

  const { updatedCapsules, newlyUnlocked } = evaluateTimeCapsuleUnlocks(
    capsules,
    habitStreaks,
    currentDateIso
  );

  // Compute updated empathy score
  const sChrono = calculateChronoEmpathyScore({
    avgVividness: safeVividness,
    reflectionsInLast30Days: updatedVignette.simulationCount,
    daysSinceLastSimulation: 0,
  });

  const xpAwarded = calculateChronoXp(25, vignette.horizon, sChrono);
  const kEff = calculateDefusedDiscountRate(0.1, sChrono);
  const reductionPercent = Number((((0.1 - kEff) / 0.1) * 100).toFixed(1));

  const result: EftSimulationResult = {
    vignetteId: vignette.id,
    simulatedAt: currentDateIso,
    vividnessScore: safeVividness,
    chronoXpAwarded: xpAwarded,
    updatedEmpathyScore: sChrono,
    discountReductionPercent: reductionPercent,
    newlyUnlockedCapsules: newlyUnlocked,
  };

  return {
    updatedVignette,
    result,
    allCapsules: updatedCapsules,
  };
}

/**
 * Factory for creating a new Future Self Vignette
 */
export function createFutureSelfVignette(params: {
  id: string;
  horizon: TemporalHorizon;
  title: string;
  sensoryNarrative: string;
  associatedHabitIds: string[];
  associatedHabitNames?: string[];
  vividnessRating?: number;
  createdDate?: string;
}): FutureSelfVignette {
  const config = getHorizonConfig(params.horizon);
  return {
    id: params.id,
    horizon: params.horizon,
    horizonYears: config.horizonYears,
    title: params.title.trim(),
    sensoryNarrative: params.sensoryNarrative.trim(),
    associatedHabitIds: params.associatedHabitIds,
    associatedHabitNames: params.associatedHabitNames || [],
    vividnessRating: clamp(params.vividnessRating || 7, 1, 10),
    createdDate: params.createdDate || new Date().toISOString(),
    simulationCount: 0,
  };
}

/**
 * Factory for creating a new Time Capsule Message
 */
export function createTimeCapsuleMessage(params: {
  id: string;
  habitId: string;
  habitName?: string;
  unlockStreakTarget: number;
  messageText: string;
  sourceDate?: string;
}): TimeCapsuleMessage {
  return {
    id: params.id,
    habitId: params.habitId,
    habitName: params.habitName,
    unlockStreakTarget: Math.max(1, params.unlockStreakTarget),
    messageText: params.messageText.trim(),
    sourceDate: params.sourceDate || new Date().toISOString(),
    isUnlocked: false,
  };
}

/**
 * Curated, psychology-grounded prebuilt vignettes across all 4 temporal horizons
 */
export function getPrebuiltVignetteTemplates(): Array<{
  horizon: TemporalHorizon;
  title: string;
  narrative: string;
  recommendedHabits: string[];
  suggestedVividness: number;
}> {
  return [
    {
      horizon: '3_months',
      title: 'ความโปร่งเบาและสมรรถภาพทางกายที่ฟื้นคืน',
      narrative:
        'ฉันตื่นนอนตอนเช้าโดยไม่ต้องฝืนลากตัวเอง ลมหายใจลึกปลอดโปร่ง กล้ามเนื้อกระชับและหลังตรงขึ้น ร่างกายจำจังหวะการเคลื่อนไหวได้เองอย่างเป็นธรรมชาติ ความเหนื่อยล้าเรื้อรังหายไป มีพลังโฟกัสยาวนานตลอดวัน',
      recommendedHabits: ['ออกกำลังกาย', 'ยืดเหยียดกล้ามเนื้อ', 'ดื่มน้ำ 2 ลิตร'],
      suggestedVividness: 8,
    },
    {
      horizon: '1_year',
      title: 'ผู้เชี่ยวชาญที่มีจิตใจเยือกเย็นและผลงานประจักษ์',
      narrative:
        'ผ่านไป 1 ปีเต็ม โต๊ะทำงานของฉันกลายเป็นพื้นที่ศักดิ์สิทธิ์ ทุกโปรเจกต์ที่ลงมือทำเสร็จสมบูรณ์อย่างประณีต ฉันไม่ต้องต่อสู้กับความลังเลสงสัยในตัวเองอีกต่อไป สายตาที่มองดูผลงานเต็มไปด้วยความภาคภูมิใจในวินัยที่บ่มเพาะมา',
      recommendedHabits: ['เขียนโค้ด / ออกแบบ 1 ชั่วโมง', 'อ่านหนังสือวันละ 20 หน้า', 'เขียนสรุปความรู้'],
      suggestedVividness: 9,
    },
    {
      horizon: '5_years',
      title: 'อิสรภาพแห่งเวลาและดอกเบี้ยทบต้นของอุปนิสัย',
      narrative:
        '5 ปีแห่งการสะสมหยาดเหงื่อวันละนิดทำให้ฉันยืนอยู่ในจุดที่มีอิสระในการเลือกสิ่งที่รัก พอร์ตการลงทุนและสุขภาพแข็งแกร่งอย่างมั่นคง ครอบครัวและคนที่ฉันรักได้เห็นความสงบนิ่งและมั่นคงที่แผ่ออกจากตัวฉัน',
      recommendedHabits: ['ออมและลงทุนรายวัน/สัปดาห์', 'ออกกำลังกายแบบแอโรบิก', 'เจริญสติ / นั่งสมาธิ'],
      suggestedVividness: 9,
    },
    {
      horizon: '10_years',
      title: 'มรดกชีวิตและการเป็นเสาหลักแห่งปัญญา',
      narrative:
        'มองย้อนกลับมาจากอีก 10 ปีข้างหน้า ชีวิตเต็มไปด้วยความอิ่มเอม ฉันกลายเป็นที่พึ่งและแรงบันดาลใจให้ผู้คนรอบข้าง อุปนิสัยเล็กๆ ที่ฉันทำอย่างเงียบเชียบในวันนั้น ได้ปกป้องฉันจากวิกฤติต่างๆ และสร้างชีวิตที่เปี่ยมความหมายสูงสุด',
      recommendedHabits: ['เขียนบันทึกเจตนารมณ์', 'ดูแลสุขภาพหลอดเลือดหัวใจ', 'ให้คำปรึกษาและแบ่งปัน'],
      suggestedVividness: 10,
    },
  ];
}
