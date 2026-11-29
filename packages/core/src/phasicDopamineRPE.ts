/**
 * Sprint 70: Phasic Dopamine Reward Prediction Error (RPE) & Habit Rescorla-Wagner Engine
 * The "Wolfram Schultz Phasic Dopamine Wave, Variable Ratio Surprise & Anti-Anhedonia Momentum Dynamo"
 *
 * Grounded in:
 * - Dr. Wolfram Schultz (University of Cambridge, Science 1997): Phasic dopamine firing in VTA/SNc
 *   encodes Reward Prediction Error (δ_RPE = R - V(s)), shifting from reward to conditioned cue.
 * - The Day 21–45 Habit Anhedonia Trap: Habit consolidation leads to δ_RPE ≈ 0, dropping phasic dopamine
 *   and causing spontaneous abandonment of consistent habits despite high automaticity.
 * - Rescorla-Wagner Associative Learning Model: ΔV(s) = α * β * (λ - V(s)), driving neuroplastic synaptic updates.
 * - Variable Ratio (VR) Reinforcement Dynamics: Periodic intermittent micro-surprises, golden prana pulses,
 *   and celestial epiphany jackpots that sustain long-term striatal dopamine tone.
 * - Phasic Dopamine Momentum Gauge (PDMG \in [0.00, 1.00]): Quantifies habit behavioral vitality and flags anhedonia threat.
 * - Anti-Monotony Micro-Novelty Injector: Subtle sensory, spatial, sequencing, and tempo shifts to refresh habit salience.
 */

export type DopamineMomentumStatus =
  | 'anhedonia_danger'    // PDMG < 0.35 or Monotony > 0.70: Habit is biologically stale, high abandonment risk
  | 'monotony_slump'      // 0.35 <= PDMG < 0.55: Routine is mechanical, waning emotional engagement
  | 'healthy_rhythm'      // 0.55 <= PDMG < 0.75: Stable dopamine firing, resilient consistency
  | 'peak_phasic_flow';   // PDMG >= 0.75: Exhilarating momentum, optimal VTA/striatal neuroplastic surge

export type VariableSurgeTier =
  | 'baseline'            // 1.0x: Standard anticipated outcome
  | 'mild_spark'          // 1.35x: Pleasant minor surprise (VR-3)
  | 'golden_surge'        // 2.00x: Golden dopamine surge (VR-5 / VR-7)
  | 'celestial_jackpot';  // 3.50x: Critical RPE spike & rare Epiphany Relic drop (VR-15)

export type MicroNoveltyCategory =
  | 'sensory'             // Acoustic (binaural 40Hz, lo-fi), lighting, aromatherapy
  | 'spatial'             // Workspace location, direction, standing/sitting posture
  | 'sequencing'          // Inverting pre-habit order, novel pairing
  | 'challenge_tempo'     // 3-minute sprint cadence, tabata pacing, rhythmic timing
  | 'social_environmental';// Co-working presence, natural environment change

export type EpiphanyRelicType =
  | 'vta_prismatic_crystal'      // Ventral Tegmental Area surge stabilizer
  | 'schultz_wave_resonator'     // Phasic dopamine wave amplifier
  | 'striatal_momentum_prism'    // Dorsal striatum habit crystallization booster
  | 'rescorla_synaptic_key';     // Associative plasticity unlocking artifact

export interface MicroNoveltyPrompt {
  id: string;
  category: MicroNoveltyCategory;
  titleTh: string;
  titleEn: string;
  instructionTh: string;
  instructionEn: string;
  dopamineBoostMultiplier: number; // 1.15 - 1.50x
  recommendedContext: string;
}

export interface EpiphanyRelic {
  id: string;
  type: EpiphanyRelicType;
  nameTh: string;
  nameEn: string;
  flavorTextTh: string;
  dopamineBuffBonus: number; // e.g. +0.05 PDMG passive floor
  unlockedAt: string;
}

export interface HabitRPEProfile {
  habitId: string;
  habitNameTh: string;
  habitNameEn: string;
  baseValue: number;              // Standard reward baseline (typically 50)
  expectedValue: number;          // V(s) \in [10, 100], current expectation
  associativeLearningRate: number;// α \in [0.05, 0.40], default 0.20
  currentPDMG: number;            // PDMG \in [0.00, 1.00]
  monotonyIndex: number;          // Monotony \in [0.00, 1.00]
  daysWithoutNovelty: number;     // Days consecutive without applying micro-novelty
  streakDays: number;
  totalSurgeEvents: number;
  criticalSurgesCount: number;
  recentRpeHistory: number[];     // Recent δ_RPE deltas (up to 10)
  unlockedRelics: EpiphanyRelic[];
  momentumStatus: DopamineMomentumStatus;
  lastCompletionDate?: string;
}

export interface RPESessionResult {
  habitId: string;
  timestamp: string;
  expectedValueBefore: number;
  actualReward: number;
  rpeDelta: number;               // δ_RPE = R - V(s)
  surgeTier: VariableSurgeTier;
  multiplier: number;
  isCriticalSurge: boolean;
  expectedValueAfter: number;
  updatedPDMG: number;
  updatedMonotonyIndex: number;
  pranaAwarded: number;
  microNoveltyApplied?: MicroNoveltyPrompt;
  epiphanyRelicUnlocked?: EpiphanyRelic;
  neuroSummaryTh: string;
}

/**
 * Pre-built catalog of psychology-backed Micro-Novelties
 */
export const PREBUILT_MICRO_NOVELTIES: MicroNoveltyPrompt[] = [
  {
    id: 'sensory-binaural-gamma',
    category: 'sensory',
    titleTh: 'เปิดคลื่นสมอง 40Hz Gamma Soundscape',
    titleEn: '40Hz Gamma Binaural Soundscape',
    instructionTh: 'ใส่หูฟังแล้วเปิดคลื่นเสียง 40Hz ขณะทำนิสัย เพื่อกระตุ้น Locus Coeruleus และ VTA ให้ตื่นตัวสูงสุด',
    instructionEn: 'Listen to 40Hz gamma soundscape via headphones to stimulate VTA and locus coeruleus.',
    dopamineBoostMultiplier: 1.30,
    recommendedContext: 'โฟกัส สมาธิ หรือการอ่านหนังสือ',
  },
  {
    id: 'spatial-peripatetic-switch',
    category: 'spatial',
    titleTh: 'เปลี่ยนพิกัดพื้นที่หรือทิศทางการนั่ง/ยืน',
    titleEn: 'Spatial Anchor Switch',
    instructionTh: 'ย้ายจุดทำนิสัยไปยังระเบียง สวน หรือหันหน้าเข้าหาแสงธรรมชาติ 180 องศาเพื่อรีเซ็ต Spatial Place Cells',
    instructionEn: 'Rotate workstation 180 degrees or move near natural light to reset hippocampal place cells.',
    dopamineBoostMultiplier: 1.25,
    recommendedContext: 'การเขียนโค้ด งานสร้างสรรค์ วางแผน',
  },
  {
    id: 'challenge-3min-sprint',
    category: 'challenge_tempo',
    titleTh: '3-Minute Power Micro-Sprint',
    titleEn: '3-Minute Power Micro-Sprint',
    instructionTh: 'ตั้งเวลานับถอยหลัง 3 นาที แล้วทำขั้นตอนแรกของนิสัยด้วยความเร็วระดับ Tabata เพื่อเร่ง Sympathetic Drive',
    instructionEn: 'Engage in a 3-minute intense micro-sprint for the first sub-task to trigger sympathetic engagement.',
    dopamineBoostMultiplier: 1.40,
    recommendedContext: 'การออกกำลังกาย หรือการจัดโต๊ะทำงาน',
  },
  {
    id: 'sequencing-reverse-ritual',
    category: 'sequencing',
    titleTh: 'สลับลำดับพิธีกรรมก่อนเริ่ม (Reverse Micro-Cue)',
    titleEn: 'Reverse Micro-Cue Sequencing',
    instructionTh: 'หากเคยดื่มกาแฟก่อนอ่านหนังสือ ให้ดื่มน้ำเย็นจัด ลุกยืดเส้น 30 วินาที แล้วอ่านก่อนค่อยดื่มกาแฟ',
    instructionEn: 'Invert cue sequence to prevent basal ganglia automaticity crystallization from causing boredom.',
    dopamineBoostMultiplier: 1.20,
    recommendedContext: 'รูทีนช่วงเช้า หรือพิธีกรรมก่อนเริ่มงาน',
  },
  {
    id: 'social-nature-ambient',
    category: 'social_environmental',
    titleTh: 'แวดล้อมธรรมชาติหรือเปิด Co-Working Sound',
    titleEn: 'Ambient Biophilic & Social Audio',
    instructionTh: 'เปิดเสียงฝนตกในป่าสนหรือเสียงแอมเบียนต์คาเฟ่ในเบื้องหลัง เพื่อสร้าง Social Co-presence จำลอง',
    instructionEn: 'Layer biophilic rain or cafe ambient sound to simulate low-friction social co-presence.',
    dopamineBoostMultiplier: 1.22,
    recommendedContext: 'การอ่านหนังสือ ทบทวนเอกสาร หรือเขียนบันทึก',
  },
];

/**
 * Pre-built Epiphany Relics catalog
 */
export const PREBUILT_EPIPHANY_RELICS: EpiphanyRelic[] = [
  {
    id: 'relic-vta-crystal',
    type: 'vta_prismatic_crystal',
    nameTh: 'ผลึกปริซึม VTA สุริยะ (VTA Prismatic Crystal)',
    nameEn: 'Solar VTA Prismatic Crystal',
    flavorTextTh: 'อัญมณีชีวภาพที่สะท้อนการหลั่งโดพามีนแบบเป็นจังหวะ ป้องกันไม่ให้แรงบันดาลใจแห้งเหือด',
    dopamineBuffBonus: 0.05,
    unlockedAt: '',
  },
  {
    id: 'relic-schultz-resonator',
    type: 'schultz_wave_resonator',
    nameTh: 'ตัวสะท้อนคลื่นโดพามีนของชูลต์ซ (Schultz Wave Resonator)',
    nameEn: 'Schultz Dopamine Resonator',
    flavorTextTh: 'รักษาค่า Reward Prediction Error ในระดับบวกแม้จะทำนิสัยต่อเนื่องเกิน 30 วัน',
    dopamineBuffBonus: 0.08,
    unlockedAt: '',
  },
  {
    id: 'relic-striatal-prism',
    type: 'striatal_momentum_prism',
    nameTh: 'ปริซึมสไตรเอตัมนิรันดร์ (Striatal Momentum Prism)',
    nameEn: 'Striatal Momentum Prism',
    flavorTextTh: 'ผสานวงจร Dorsal Striatum ทำให้พฤติกรรมทรงพลังโดยไม่ต้องพึ่งพาแรงใจชั่วคราว',
    dopamineBuffBonus: 0.06,
    unlockedAt: '',
  },
  {
    id: 'relic-rescorla-key',
    type: 'rescorla_synaptic_key',
    nameTh: 'กุญแจไซแนปส์เรสคอร์ลา-วากเนอร์ (Rescorla Synaptic Key)',
    nameEn: 'Rescorla Synaptic Key',
    flavorTextTh: 'เปิดรับการเรียนรู้และปรับอัตราการเชื่อมต่อของเซลล์ประสาทให้อ่อนไหวต่อความสุขใหม่ๆ เสมอ',
    dopamineBuffBonus: 0.10,
    unlockedAt: '',
  },
];

/**
 * 1. Compute Expected Reward V(s) based on base value, automaticity and streak
 */
export function calculateExpectedReward(
  baseValue: number = 50,
  streakDays: number = 0,
  automaticityIndex: number = 0.50
): number {
  const boundedBase = Math.max(10, Math.min(100, baseValue));
  const boundedAuto = Math.max(0, Math.min(1, automaticityIndex));
  // As habit becomes more automatic and streak grows, brain expects reward with high certainty:
  // V(s) climbs toward ceiling
  const streakFactor = Math.min(1.4, 1.0 + Math.log10(Math.max(1, streakDays + 1)) * 0.18);
  const autoFactor = 1.0 + (boundedAuto * 0.25);
  const rawExpected = boundedBase * streakFactor * autoFactor;
  return Math.min(95, Math.round(rawExpected * 10) / 10);
}

/**
 * 2. Deterministic or Pseudorandom Variable Ratio (VR) Surge Tier evaluation
 */
export function determineVariableSurgeTier(
  rollValue: number, // 0.00 to 1.00
  streakDays: number = 0
): { tier: VariableSurgeTier; multiplier: number; isCriticalSurge: boolean } {
  const clampedRoll = Math.max(0, Math.min(1, rollValue));
  
  // High streak slightly enhances chance of rare epiphany jackpot
  const streakBonus = Math.min(0.04, (streakDays / 100) * 0.04);
  const effectiveRoll = clampedRoll + streakBonus;

  if (effectiveRoll >= 0.94) {
    // Top ~6%: Celestial Jackpot (3.5x multiplier, critical surge)
    return { tier: 'celestial_jackpot', multiplier: 3.50, isCriticalSurge: true };
  } else if (effectiveRoll >= 0.75) {
    // Next 19%: Golden Surge (2.0x multiplier)
    return { tier: 'golden_surge', multiplier: 2.00, isCriticalSurge: false };
  } else if (effectiveRoll >= 0.45) {
    // Next 30%: Mild Spark (1.35x multiplier)
    return { tier: 'mild_spark', multiplier: 1.35, isCriticalSurge: false };
  }
  // Bottom 45%: Baseline (1.00x multiplier)
  return { tier: 'baseline', multiplier: 1.00, isCriticalSurge: false };
}

/**
 * 3. Compute Reward Prediction Error δ_RPE
 * δ_RPE = R - V(s)
 */
export function computeRPEDelta(actualReward: number, expectedReward: number): number {
  const delta = actualReward - expectedReward;
  return Math.round(delta * 100) / 100;
}

/**
 * 4. Update Rescorla-Wagner Associative Value:
 * V_{t+1}(s) = V_t(s) + α * δ_RPE
 */
export function updateRescorlaWagnerValue(
  priorV: number,
  rpeDelta: number,
  alpha: number = 0.20
): number {
  const boundedAlpha = Math.max(0.05, Math.min(0.50, alpha));
  const newV = priorV + boundedAlpha * rpeDelta;
  // Keep within physiological bounds [10, 100]
  const clamped = Math.max(10, Math.min(100, newV));
  return Math.round(clamped * 10) / 10;
}

/**
 * 5. Compute Monotony Index based on days without novelty and repetitions
 */
export function calculateMonotonyIndex(daysWithoutNovelty: number, streakDays: number): number {
  if (streakDays <= 3) return 0.10; // Early honeymoon stage, novelty is naturally high
  
  // Monotony grows logarithmically with days without novelty
  const stagnationRatio = daysWithoutNovelty / Math.max(5, streakDays);
  const rawIndex = 0.20 + (stagnationRatio * 0.70) + Math.min(0.30, (daysWithoutNovelty / 14) * 0.30);
  return Math.max(0.05, Math.min(0.95, Math.round(rawIndex * 100) / 100));
}

/**
 * 6. Compute Phasic Dopamine Momentum Gauge (PDMG \in [0.00, 1.00])
 */
export function calculatePDMG(
  recentRpeHistory: number[],
  monotonyIndex: number,
  baseValue: number = 50,
  relicsCount: number = 0
): number {
  const boundedBase = Math.max(10, baseValue);
  let averageRpeScore = 0.50; // Neutral default

  if (recentRpeHistory.length > 0) {
    const sumNormalized = recentRpeHistory.reduce((acc, delta) => {
      // Normalize delta against baseValue: +baseValue delta -> 1.0, -baseValue delta -> 0.0
      const normalized = 0.50 + (delta / (2 * boundedBase));
      return acc + Math.max(0, Math.min(1, normalized));
    }, 0);
    averageRpeScore = sumNormalized / recentRpeHistory.length;
  }

  // PDMG integrates positive RPE momentum (60%), anti-monotony freshness (30%), and relic buffs (10%)
  const antiMonotonyScore = 1.0 - monotonyIndex;
  const relicBuff = Math.min(0.15, relicsCount * 0.03);

  const rawPDMG = (averageRpeScore * 0.60) + (antiMonotonyScore * 0.30) + relicBuff;
  const clamped = Math.max(0.00, Math.min(1.00, rawPDMG));
  return Math.round(clamped * 100) / 100;
}

/**
 * 7. Determine Dopamine Momentum Status
 */
export function determineMomentumStatus(pdmg: number, monotonyIndex: number): DopamineMomentumStatus {
  if (pdmg < 0.35 || monotonyIndex >= 0.75) {
    return 'anhedonia_danger';
  }
  if (pdmg < 0.55 || monotonyIndex >= 0.50) {
    return 'monotony_slump';
  }
  if (pdmg >= 0.75 && monotonyIndex < 0.35) {
    return 'peak_phasic_flow';
  }
  return 'healthy_rhythm';
}

/**
 * 8. Create a default Habit RPE Profile
 */
export function createHabitRPEProfile(
  habitId: string,
  habitNameTh: string,
  habitNameEn: string = 'Habit Routine',
  baseValue: number = 50,
  streakDays: number = 0
): HabitRPEProfile {
  const initialV = calculateExpectedReward(baseValue, streakDays, 0.40);
  const initialMonotony = streakDays > 14 ? 0.45 : 0.20;
  const initialPDMG = calculatePDMG([], initialMonotony, baseValue);
  const status = determineMomentumStatus(initialPDMG, initialMonotony);

  return {
    habitId,
    habitNameTh,
    habitNameEn,
    baseValue,
    expectedValue: initialV,
    associativeLearningRate: 0.20,
    currentPDMG: initialPDMG,
    monotonyIndex: initialMonotony,
    daysWithoutNovelty: streakDays > 7 ? 7 : 1,
    streakDays,
    totalSurgeEvents: 0,
    criticalSurgesCount: 0,
    recentRpeHistory: [],
    unlockedRelics: [],
    momentumStatus: status,
  };
}

/**
 * 9. Execute Habit Completion with RPE & Variable Surge calculation
 */
export function executeRPECompletionSession(params: {
  profile: HabitRPEProfile;
  microNovelty?: MicroNoveltyPrompt;
  manualRoll?: number; // Optional deterministic roll (0.00 - 1.00) for testing
  timestamp?: string;
}): { profile: HabitRPEProfile; result: RPESessionResult } {
  const { profile, microNovelty, manualRoll } = params;
  const now = params.timestamp || new Date().toISOString();

  // 1. Roll variable surge
  const roll = typeof manualRoll === 'number' ? manualRoll : Math.random();
  const surge = determineVariableSurgeTier(roll, profile.streakDays);

  // 2. Micro-novelty multiplier boost
  const noveltyMultiplier = microNovelty ? microNovelty.dopamineBoostMultiplier : 1.00;
  const effectiveMultiplier = Math.round(surge.multiplier * noveltyMultiplier * 100) / 100;

  // 3. Compute Actual Reward R
  const actualReward = Math.round(profile.baseValue * effectiveMultiplier * 10) / 10;

  // 4. Compute RPE delta: δ_RPE = R - V(s)
  const rpeDelta = computeRPEDelta(actualReward, profile.expectedValue);

  // 5. Rescorla-Wagner associative update
  const updatedExpectedValue = updateRescorlaWagnerValue(
    profile.expectedValue,
    rpeDelta,
    profile.associativeLearningRate
  );

  // 6. Update recent history
  const updatedHistory = [...profile.recentRpeHistory, rpeDelta].slice(-10);

  // 7. Update Monotony & Days without novelty
  const daysWithoutNovelty = microNovelty ? 0 : profile.daysWithoutNovelty + 1;
  const updatedStreak = profile.streakDays + 1;
  const updatedMonotony = calculateMonotonyIndex(daysWithoutNovelty, updatedStreak);

  // 8. Epiphany Relic Check
  let unlockedRelic: EpiphanyRelic | undefined;
  const updatedRelics = [...profile.unlockedRelics];
  if (surge.isCriticalSurge || (rpeDelta >= 35 && updatedRelics.length < PREBUILT_EPIPHANY_RELICS.length)) {
    // Find next locked relic
    const nextRelic = PREBUILT_EPIPHANY_RELICS.find(
      (r) => !updatedRelics.some((existing) => existing.id === r.id)
    );
    if (nextRelic) {
      unlockedRelic = { ...nextRelic, unlockedAt: now };
      updatedRelics.push(unlockedRelic);
    }
  }

  // 9. Update PDMG
  const updatedPDMG = calculatePDMG(
    updatedHistory,
    updatedMonotony,
    profile.baseValue,
    updatedRelics.length
  );
  const updatedStatus = determineMomentumStatus(updatedPDMG, updatedMonotony);

  // 10. Prana points awarded (base 20 * multiplier + bonus for novelty)
  const noveltyBonus = microNovelty ? 15 : 0;
  const criticalBonus = surge.isCriticalSurge ? 50 : 0;
  const pranaAwarded = Math.round(20 * effectiveMultiplier) + noveltyBonus + criticalBonus;

  // Summary message in Thai
  let summaryTh = `บันทึกการทำนิสัยสำเร็จ! RPE Delta: ${rpeDelta >= 0 ? '+' : ''}${rpeDelta}`;
  if (surge.isCriticalSurge) {
    summaryTh = `🎉 มหัศจรรย์! เกิด Celestial Jackpot Surge (${effectiveMultiplier}x) โดพามีนพุ่งทะยาน +${pranaAwarded} ปราณ!`;
  } else if (surge.tier === 'golden_surge') {
    summaryTh = `✨ ยอดเยี่ยม! เกิด Golden Dopamine Surge (${effectiveMultiplier}x) เสริมสร้างแรงจูงใจ VTA +${pranaAwarded} ปราณ!`;
  } else if (microNovelty) {
    summaryTh = `🌱 ทลายความจำเจด้วย Micro-Novelty "${microNovelty.titleTh}" รับโบนัสความสดใหม่ +${pranaAwarded} ปราณ!`;
  }

  const updatedProfile: HabitRPEProfile = {
    ...profile,
    expectedValue: updatedExpectedValue,
    currentPDMG: updatedPDMG,
    monotonyIndex: updatedMonotony,
    daysWithoutNovelty,
    streakDays: updatedStreak,
    totalSurgeEvents: profile.totalSurgeEvents + 1,
    criticalSurgesCount: surge.isCriticalSurge ? profile.criticalSurgesCount + 1 : profile.criticalSurgesCount,
    recentRpeHistory: updatedHistory,
    unlockedRelics: updatedRelics,
    momentumStatus: updatedStatus,
    lastCompletionDate: now.slice(0, 10),
  };

  const sessionResult: RPESessionResult = {
    habitId: profile.habitId,
    timestamp: now,
    expectedValueBefore: profile.expectedValue,
    actualReward,
    rpeDelta,
    surgeTier: surge.tier,
    multiplier: effectiveMultiplier,
    isCriticalSurge: surge.isCriticalSurge,
    expectedValueAfter: updatedExpectedValue,
    updatedPDMG,
    updatedMonotonyIndex: updatedMonotony,
    pranaAwarded,
    microNoveltyApplied: microNovelty,
    epiphanyRelicUnlocked: unlockedRelic,
    neuroSummaryTh: summaryTh,
  };

  return { profile: updatedProfile, result: sessionResult };
}

/**
 * 10. Generate Anti-Anhedonia Diagnostic & Micro-Novelty Prescription
 */
export function generateAntiAnhedoniaPrescription(profile: HabitRPEProfile): {
  status: DopamineMomentumStatus;
  riskLevelTh: string;
  suggestedNovelties: MicroNoveltyPrompt[];
  recommendationTh: string;
} {
  const status = profile.momentumStatus;
  const suggestions = [...PREBUILT_MICRO_NOVELTIES];

  if (status === 'anhedonia_danger') {
    return {
      status,
      riskLevelTh: 'ระดับวิกฤต (ความเสี่ยงเลิกทำนิสัยสูงมาก)',
      suggestedNovelties: suggestions.slice(0, 3),
      recommendationTh:
        'นิสัยของคุณเริ่มตกอยู่ในภาวะความจำเจสะสม (Habit Anhedonia) เนื่องจากสมองคาดเดารางวัลได้ 100% ทำให้ VTA หยุดหลั่งโดพามีน แนะนำให้ใช้ Micro-Novelty ทันทีเพื่อฉีดความแปลกใหม่และกระตุ้นคลื่น RPE อีกครั้ง',
    };
  }

  if (status === 'monotony_slump') {
    return {
      status,
      riskLevelTh: 'เฝ้าระวัง (เริ่มมีความจำเจ)',
      suggestedNovelties: suggestions.slice(1, 4),
      recommendationTh:
        'นิสัยเริ่มเข้าสู่โหมดกลไกอัตโนมัติที่ไร้สีสัน แม้จะทำต่อเนื่องได้ดีแต่ขาดประกายความสุข แนะนำให้ปรับสภาพแวดล้อมหรือจังหวะความเร็วเล็กน้อย',
    };
  }

  if (status === 'peak_phasic_flow') {
    return {
      status,
      riskLevelTh: 'สมบูรณ์แบบ (Dopaminergic High Flow)',
      suggestedNovelties: suggestions.slice(0, 2),
      recommendationTh:
        'สมองของคุณกำลังหลั่งโดพามีนในระดับสูง แรงบันดาลใจเต็มเปี่ยมและความเพลิดเพลินต่อเนื่อง รักษาจังหวะและสะสม Epiphany Relics ต่อไป!',
    };
  }

  return {
    status,
    riskLevelTh: 'ปกติและสมดุล',
    suggestedNovelties: suggestions.slice(0, 2),
    recommendationTh:
      'นิสัยมีความมั่นคงสม่ำเสมอ แนะนำให้สลับใช้ Micro-Novelty สัปดาห์ละ 1-2 ครั้ง เพื่อคงความสดใหม่ในระดับเซลล์ประสาท',
  };
}
