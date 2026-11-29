/**
 * Sprint 66: Allostatic Load Balancer & Neuro-Adaptive Recovery Buffer
 *
 * Grounded in Bruce McEwen & Peter Sterling's Allostatic Load Theory (1988/1998):
 * - Homeostasis vs. Allostasis: Stability through physiological and behavioral adaptation
 * - Cumulative Allostatic Load Index (ALI \in [0.00, 1.00])
 * - Autonomic Tone Ratio (\Theta_autonomic): Sympathetic Activation vs. Parasympathetic Restoration
 * - Adaptive Deload Protocol: Dynamic target scaling to floor/seed targets (\delta_target \in [0.15, 1.00])
 * - Prana-Powered Allostatic Grace Shield: Zero-guilt streak protection during acute neuro-somatic strain
 */

export type AutonomicBranch =
  | 'sympathetic_activator'
  | 'parasympathetic_restorer'
  | 'neutral_equilibrium';

export type AllostaticTier =
  | 'optimal_homeostasis'
  | 'moderate_strain'
  | 'allostatic_overload'
  | 'critical_exhaustion';

export type AutonomicRatioStatus =
  | 'sympathetic_overdrive'
  | 'balanced_equilibrium'
  | 'parasympathetic_restorative';

export interface AllostaticStressVector {
  habitStrainLoad: number; // 0.0 - 1.0 (cumulative physical/mental demand)
  sleepDebtHours: number; // 0.0 - 8.0+ hours
  subjectiveTensionScore: number; // 1 - 10 (1 = completely calm, 10 = maximum stress/overwhelmed)
  restorativeBufferCredit: number; // 0.0 - 1.0 (parasympathetic activities completed)
  hrvDepressionFactor?: number; // 0.0 - 1.0 (optional wearable/biometric input: higher means depressed HRV)
}

export interface AllostaticWeights {
  habitStrain: number; // Default 0.35
  sleepDebt: number; // Default 0.30
  subjectiveTension: number; // Default 0.25
  restorativeCredit: number; // Default 0.20
  hrvDepression: number; // Default 0.15 (when present)
}

export const DEFAULT_ALLOSTATIC_WEIGHTS: AllostaticWeights = {
  habitStrain: 0.35,
  sleepDebt: 0.30,
  subjectiveTension: 0.25,
  restorativeCredit: 0.20,
  hrvDepression: 0.15,
};

export interface HabitAutonomicProfile {
  habitId: string;
  habitName: string;
  autonomicBranch: AutonomicBranch;
  strainCost: number; // 1 - 10
  restorationYield: number; // 0 - 10
  standardTargetDescriptionTh: string; // e.g. "ออกกำลังกายเข้มข้น 45 นาที"
  floorTargetDescriptionTh: string; // e.g. "ยืดเหยียดโยคะเบาๆ 10 นาที"
  floorTargetRatio: number; // e.g. 0.25 - 0.40 (proportion of normal target)
}

export interface PranaShieldPool {
  currentPrana: number;
  maxCapacity: number;
  absorbedStrainsCount: number;
  lastAbsorbedAt?: string;
}

export interface AllostaticState {
  allostaticLoadIndex: number; // 0.00 - 1.00
  allostaticTier: AllostaticTier;
  tierLabelTh: string;
  tierDescriptionTh: string;
  autonomicRatio: number; // Sympathetic / Parasympathetic
  autonomicRatioStatus: AutonomicRatioStatus;
  sympatheticStrainSum: number;
  parasympatheticRestorationSum: number;
  isDeloadActive: boolean;
  isManualDeload: boolean;
  deloadScalingFactor: number; // 0.15 - 1.00
  shieldBufferPrana: number;
  recommendationsTh: string[];
  suggestedRestorativeHabits: HabitAutonomicProfile[];
}

export interface DeloadExecutionResult {
  habitId: string;
  originalQuantity: number;
  scaledQuantity: number;
  activeTargetDescriptionTh: string;
  isDeloaded: boolean;
  streakProtected: boolean;
  pranaBonusAwarded: number;
}

export interface RestorativeProtocol {
  id: string;
  nameTh: string;
  durationMinutes: number;
  techniqueTh: string;
  autonomicImpactTh: string;
  pranaYield: number;
  icon: string;
}

/**
 * 1. Calculates the Allostatic Load Index (ALI) \in [0.00, 1.00]
 * Quantifies the cumulative biological and cognitive strain on the autonomic nervous system.
 */
export function calculateAllostaticLoadIndex(
  vector: AllostaticStressVector,
  customWeights?: Partial<AllostaticWeights>
): number {
  const w = { ...DEFAULT_ALLOSTATIC_WEIGHTS, ...customWeights };

  // Normalize inputs to [0.0, 1.0]
  const sStrain = Math.max(0.0, Math.min(1.0, vector.habitStrainLoad));
  const sSleep = Math.max(0.0, Math.min(1.0, vector.sleepDebtHours / 6.0));
  const sTension = Math.max(0.0, Math.min(1.0, (vector.subjectiveTensionScore - 1) / 9.0));
  const sRestoration = Math.max(0.0, Math.min(1.0, vector.restorativeBufferCredit));

  let rawLoad =
    w.habitStrain * sStrain +
    w.sleepDebt * sSleep +
    w.subjectiveTension * sTension -
    w.restorativeCredit * sRestoration;

  if (vector.hrvDepressionFactor !== undefined) {
    const sHrv = Math.max(0.0, Math.min(1.0, vector.hrvDepressionFactor));
    rawLoad += w.hrvDepression * sHrv;
  }

  // Clamp within [0.00, 1.00] and round to 3 decimals
  const clamped = Math.max(0.0, Math.min(1.0, rawLoad));
  return Math.round(clamped * 1000) / 1000;
}

/**
 * 2. Resolves Allostatic Tier metadata based on ALI score
 */
export function resolveAllostaticTier(ali: number): {
  tier: AllostaticTier;
  labelTh: string;
  descriptionTh: string;
} {
  if (ali < 0.30) {
    return {
      tier: 'optimal_homeostasis',
      labelTh: 'สมดุลสรีรวิทยาดีเยี่ยม (Optimal Homeostasis)',
      descriptionTh: 'ระบบประสาทอัตโนมัติอยู่ในสภาวะผ่อนคลายและพร้อมรับความท้าทายระดับสูง มีพลังงานสำรองเต็มเปี่ยม',
    };
  }
  if (ali < 0.60) {
    return {
      tier: 'moderate_strain',
      labelTh: 'ภาระความเครียดระดับปานกลาง (Moderate Strain)',
      descriptionTh: 'เริ่มมีแรงกดดันสะสม ร่างกายเริ่มใช้พลังงานสำรอง แนะนำให้คงความเข้มข้นแบบพอดีและเพิ่มกิจกรรมฟื้นฟู',
    };
  }
  if (ali < 0.85) {
    return {
      tier: 'allostatic_overload',
      labelTh: 'ภาระโหลดเกินพิกัด (Allostatic Overload)',
      descriptionTh: 'ระบบประสาทซิมพาเทติกทำงานหนักเกินไป เสี่ยงต่อภาวะหมดไฟ (Burnout) ควรเปิด Deload Shield เพื่อรักษาพลังงาน',
    };
  }
  return {
    tier: 'critical_exhaustion',
    labelTh: 'สภาวะล้าวิกฤต (Critical Exhaustion)',
    descriptionTh: 'สรีรวิทยาเข้าสู่สภาวะหมดแรงฉุกเฉิน เปิดเกราะป้องกันและปรับเป้าหมายเป็น Floor Target ทันทีโดยไม่ต้องรู้สึกผิด',
  };
}

/**
 * 3. Computes Autonomic Tone Ratio (\Theta_autonomic)
 * Compares sympathetic activators (stressors/strain) with parasympathetic restorers.
 */
export function computeAutonomicRatio(
  profiles: HabitAutonomicProfile[],
  completions: Array<{ habitId: string; count: number }>
): {
  ratio: number;
  status: AutonomicRatioStatus;
  sympatheticStrain: number;
  parasympatheticRestoration: number;
} {
  const completionMap = new Map<string, number>();
  for (const c of completions) {
    completionMap.set(c.habitId, (completionMap.get(c.habitId) || 0) + c.count);
  }

  let totalSympatheticStrain = 0;
  let totalParasympatheticRestoration = 0;

  for (const p of profiles) {
    const times = completionMap.get(p.habitId) || 0;
    if (times > 0) {
      if (p.autonomicBranch === 'sympathetic_activator') {
        totalSympatheticStrain += p.strainCost * times;
      } else if (p.autonomicBranch === 'parasympathetic_restorer') {
        totalParasympatheticRestoration += p.restorationYield * times;
      } else {
        // Neutral equilibrium provides a gentle micro-restoration buffer
        totalParasympatheticRestoration += 1.0 * times;
      }
    }
  }

  // Smooth with +0.1 pseudo-counts to avoid division by zero
  const ratio = (totalSympatheticStrain + 0.1) / (totalParasympatheticRestoration + 0.1);
  const roundedRatio = Math.round(ratio * 100) / 100;

  let status: AutonomicRatioStatus;
  if (roundedRatio > 2.5) {
    status = 'sympathetic_overdrive';
  } else if (roundedRatio >= 0.8) {
    status = 'balanced_equilibrium';
  } else {
    status = 'parasympathetic_restorative';
  }

  return {
    ratio: roundedRatio,
    status,
    sympatheticStrain: Math.round(totalSympatheticStrain * 10) / 10,
    parasympatheticRestoration: Math.round(totalParasympatheticRestoration * 10) / 10,
  };
}

/**
 * 4. Calculates Adaptive Deload Scaling Factor (\delta_target \in [0.15, 1.00])
 * Automatically downscales habit friction when Allostatic Load is too high.
 */
export function calculateAdaptiveDeloadFactor(
  ali: number,
  manualDeloadActive: boolean = false
): number {
  if (manualDeloadActive) {
    return 0.30; // Standard Floor Target baseline when manually triggered
  }

  // If in safe green/yellow zone, keep standard 100% target
  if (ali <= 0.60) {
    return 1.00;
  }

  // Scale down smoothly between 0.60 and 1.00 from 1.00 to 0.20
  const normalizedExcess = (ali - 0.60) / 0.40;
  const factor = 1.00 - 0.80 * normalizedExcess;
  const clamped = Math.max(0.15, Math.min(1.00, factor));
  return Math.round(clamped * 100) / 100;
}

/**
 * 5. Applies Adaptive Deload to a specific habit
 * Gracefully scales the required quantity and swaps in the Floor Target description.
 */
export function applyAdaptiveDeloadToHabit(
  profile: HabitAutonomicProfile,
  deloadFactor: number,
  originalQuantity: number
): DeloadExecutionResult {
  const isDeloaded = deloadFactor < 0.95;

  let scaledQuantity: number;
  let activeTargetDescriptionTh: string;

  if (isDeloaded) {
    // Effective ratio is minimum between dynamic deload factor and habit's floor ratio
    const effectiveRatio = Math.max(profile.floorTargetRatio, deloadFactor);
    scaledQuantity = Math.max(1, Math.round(originalQuantity * effectiveRatio));
    activeTargetDescriptionTh = `${profile.floorTargetDescriptionTh} (เป้าหมายปรับลดอัตโนมัติ ${Math.round(effectiveRatio * 100)}%)`;
  } else {
    scaledQuantity = originalQuantity;
    activeTargetDescriptionTh = profile.standardTargetDescriptionTh;
  }

  return {
    habitId: profile.habitId,
    originalQuantity,
    scaledQuantity,
    activeTargetDescriptionTh,
    isDeloaded,
    streakProtected: true, // Crucial: Streak continuity is 100% protected
    pranaBonusAwarded: isDeloaded ? 15 : 25, // Deload still grants proud Prana reward
  };
}

/**
 * 6. Evaluates Prana Shield Absorption
 * Allows the user's stored Prana buffer to absorb acute stress spikes without breaking streaks.
 */
export function evaluatePranaShieldAbsorption(
  pool: PranaShieldPool,
  ali: number,
  costPerPoint: number = 30
): {
  absorbed: boolean;
  remainingPrana: number;
  aliReduction: number;
  messageTh: string;
} {
  if (ali < 0.60) {
    return {
      absorbed: false,
      remainingPrana: pool.currentPrana,
      aliReduction: 0.0,
      messageTh: 'ระดับความเครียดยังอยู่ในเกณฑ์ปกติ ไม่จำเป็นต้องใช้เกราะพรานาสำรอง',
    };
  }

  const strainOverload = ali - 0.60;
  const pointsToAbsorb = Math.ceil(strainOverload * 10);
  const totalCost = pointsToAbsorb * costPerPoint;

  if (pool.currentPrana >= totalCost && totalCost > 0) {
    const remaining = pool.currentPrana - totalCost;
    const reduction = Math.min(strainOverload, pointsToAbsorb * 0.1);
    return {
      absorbed: true,
      remainingPrana: remaining,
      aliReduction: Math.round(reduction * 1000) / 1000,
      messageTh: `เกราะพรานาดูดซับแรงกดดันสำเร็จ (${totalCost} Prana) ลดความเครียดสรีรวิทยาลง ${Math.round(reduction * 100)}% และคุ้มครองสตรีคต่อเนื่อง`,
    };
  }

  // Partial absorption if not enough Prana for full buffer
  if (pool.currentPrana >= costPerPoint) {
    const affordablePoints = Math.floor(pool.currentPrana / costPerPoint);
    const partialCost = affordablePoints * costPerPoint;
    const remaining = pool.currentPrana - partialCost;
    const reduction = affordablePoints * 0.1;
    return {
      absorbed: true,
      remainingPrana: remaining,
      aliReduction: Math.round(reduction * 1000) / 1000,
      messageTh: `เกราะพรานาช่วยดูดซับความเครียดบางส่วน (${partialCost} Prana) บรรเทาภาวะล้าลง ${Math.round(reduction * 100)}%`,
    };
  }

  return {
    absorbed: false,
    remainingPrana: pool.currentPrana,
    aliReduction: 0.0,
    messageTh: 'พรานาในคลังไม่เพียงพอสำหรับการดูดซับ แนะนำให้ทำกิจกรรมฟื้นฟูเบาๆ เพื่อเติมพลังงาน',
  };
}

/**
 * 7. Deposits Prana into Shield Reservoir
 */
export function depositPranaToShield(
  pool: PranaShieldPool,
  amount: number
): PranaShieldPool {
  const safeAmount = Math.max(0, amount);
  const nextPrana = Math.min(pool.maxCapacity, pool.currentPrana + safeAmount);
  return {
    ...pool,
    currentPrana: nextPrana,
  };
}

/**
 * 8. Generates Actionable Clinical Recommendations in Thai
 */
export function generateAllostaticRecommendations(
  tier: AllostaticTier,
  ratioStatus: AutonomicRatioStatus,
  isDeloadActive: boolean
): string[] {
  const recs: string[] = [];

  if (tier === 'critical_exhaustion' || tier === 'allostatic_overload') {
    recs.push('🛡️ ระบบประสาทกำลังรับภาระหนักเกินไป: แนะนำให้เปิดโหมด Deload Shield และทำเพียง Floor Target เพื่อป้องกัน Burnout');
    recs.push('💤 ให้ความสำคัญกับการนอนหลับและการนอนราบพักผ่อนอย่างน้อย 8 ชั่วโมง เพื่อล้างสารพิษในสมอง');
  } else if (tier === 'moderate_strain') {
    recs.push('⚖️ ภาระสรีรวิทยาเริ่มสะสม: ควรสลับนิสัยที่มีความเข้มข้นสูงกับกิจกรรมฟื้นฟูระบบประสาทพาราซิมพาเทติก');
  } else {
    recs.push('✨ สภาวะสรีรวิทยาสมบูรณ์แบบ: ร่างกายและจิตใจพร้อมสำหรับการทำงานเชิงลึก (Deep Work) หรือการออกกำลังกายเข้มข้น');
  }

  if (ratioStatus === 'sympathetic_overdrive') {
    recs.push('⚡ ภาวะซิมพาเทติกทำงานเกินสมดุล (Fight/Flight): หลีกเลี่ยงคาเฟอีนช่วงบ่าย และเสริมการฝึกหายใจแบบ Box Breathing 5 นาที');
  } else if (ratioStatus === 'parasympathetic_restorative') {
    recs.push('🌿 ภาวะพักฟื้นเด่นชัด: เหมาะสำหรับการวางแผนความคิดสร้างสรรค์ การใคร่ครวญ และสะสมพลังงาน');
  }

  if (isDeloadActive) {
    recs.push('🎯 โหมด Deload ทำงานอยู่: ทุกการทำนิสัยแบบขั้นต่ำ (Floor Target) จะถูกนับเป็นความสำเร็จ 100% สตรีคไม่ขาดตอน');
  }

  return recs;
}

/**
 * 9. Comprehensive Allostatic State Evaluator
 * Integrates stress vectors, autonomic habit profiles, and active deload state.
 */
export function computeFullAllostaticState(params: {
  stressVector: AllostaticStressVector;
  habitProfiles: HabitAutonomicProfile[];
  completions: Array<{ habitId: string; count: number }>;
  manualDeloadActive?: boolean;
  shieldPrana?: number;
}): AllostaticState {
  const ali = calculateAllostaticLoadIndex(params.stressVector);
  const tierInfo = resolveAllostaticTier(ali);
  const autonomicInfo = computeAutonomicRatio(params.habitProfiles, params.completions);
  const isDeloadActive = params.manualDeloadActive || ali >= 0.60;
  const deloadScalingFactor = calculateAdaptiveDeloadFactor(ali, params.manualDeloadActive);

  const recommendations = generateAllostaticRecommendations(
    tierInfo.tier,
    autonomicInfo.status,
    isDeloadActive
  );

  const suggestedRestorers = params.habitProfiles.filter(
    (h) => h.autonomicBranch === 'parasympathetic_restorer'
  );

  return {
    allostaticLoadIndex: ali,
    allostaticTier: tierInfo.tier,
    tierLabelTh: tierInfo.labelTh,
    tierDescriptionTh: tierInfo.descriptionTh,
    autonomicRatio: autonomicInfo.ratio,
    autonomicRatioStatus: autonomicInfo.status,
    sympatheticStrainSum: autonomicInfo.sympatheticStrain,
    parasympatheticRestorationSum: autonomicInfo.parasympatheticRestoration,
    isDeloadActive,
    isManualDeload: Boolean(params.manualDeloadActive),
    deloadScalingFactor,
    shieldBufferPrana: params.shieldPrana ?? 100,
    recommendationsTh: recommendations,
    suggestedRestorativeHabits: suggestedRestorers,
  };
}

/**
 * Prebuilt Presets: Evidence-based Autonomic Habits
 */
export const PREBUILT_AUTONOMIC_HABITS: HabitAutonomicProfile[] = [
  {
    habitId: 'habit_hiit_workout',
    habitName: 'ออกกำลังกายแบบเข้มข้น (HIIT / Weight Training)',
    autonomicBranch: 'sympathetic_activator',
    strainCost: 8,
    restorationYield: 1,
    standardTargetDescriptionTh: 'เวทเทรนนิ่ง / คาร์ดิโอเข้มข้น 45 นาที',
    floorTargetDescriptionTh: 'ยืดเหยียดข้อต่อและเดินผ่อนคลาย 10 นาที',
    floorTargetRatio: 0.25,
  },
  {
    habitId: 'habit_deep_work',
    habitName: 'การทำงานเชิงลึกไร้สิ่งรบกวน (Deep Work Sprint)',
    autonomicBranch: 'sympathetic_activator',
    strainCost: 7,
    restorationYield: 1,
    standardTargetDescriptionTh: 'โฟกัสทำงานอย่างเข้มข้น 90 นาที',
    floorTargetDescriptionTh: 'จัดระเบียบโน้ตและงานย่อย 15 นาที',
    floorTargetRatio: 0.20,
  },
  {
    habitId: 'habit_box_breathing',
    habitName: 'การฝึกหายใจกระตุ้นเวกัส (Box Breathing / Pranayama)',
    autonomicBranch: 'parasympathetic_restorer',
    strainCost: 1,
    restorationYield: 9,
    standardTargetDescriptionTh: 'ฝึกการหายใจแบบ 4-4-4-4 ต่อเนื่อง 15 นาที',
    floorTargetDescriptionTh: 'หายใจแบบ Physiological Sigh 3 นาที',
    floorTargetRatio: 0.30,
  },
  {
    habitId: 'habit_nature_walk',
    habitName: 'เดินอาบป่าและรับแสงแดดยามเช้า (Forest Bathing & Sun Gaze)',
    autonomicBranch: 'parasympathetic_restorer',
    strainCost: 2,
    restorationYield: 8,
    standardTargetDescriptionTh: 'เดินทอดน่องในธรรมชาติ 30 นาที',
    floorTargetDescriptionTh: 'ออกไปรับแสงแดดที่ระเบียง 5 นาที',
    floorTargetRatio: 0.20,
  },
  {
    habitId: 'habit_hydration_vitamins',
    habitName: 'ดื่มน้ำแร่ธรรมชาติและเสริมสารอาหารจำเป็น',
    autonomicBranch: 'neutral_equilibrium',
    strainCost: 1,
    restorationYield: 3,
    standardTargetDescriptionTh: 'ดื่มน้ำสะอาด 2.5 ลิตรและวิตามินรวม',
    floorTargetDescriptionTh: 'ดื่มน้ำอุณหภูมิห้อง 1 แก้วใหญ่',
    floorTargetRatio: 0.35,
  },
  {
    habitId: 'habit_sleep_hygiene',
    habitName: 'ปิดหน้าจอก่อนนอนและฝึกคลายกล้ามเนื้อ (Yoga Nidra)',
    autonomicBranch: 'parasympathetic_restorer',
    strainCost: 1,
    restorationYield: 10,
    standardTargetDescriptionTh: 'งดจอสีฟ้า 60 นาทีและทำ Yoga Nidra 20 นาที',
    floorTargetDescriptionTh: 'หรี่ไฟและนอนหลับตานิ่งๆ 10 นาที',
    floorTargetRatio: 0.25,
  },
];

/**
 * Prebuilt 5-Minute Somatic Restorative Protocols
 */
export const RESTORATIVE_PROTOCOLS: RestorativeProtocol[] = [
  {
    id: 'proto_physiological_sigh',
    nameTh: 'การหายใจแบบสองจังหวะคลายเครียดฉับพลัน (Physiological Sigh)',
    durationMinutes: 3,
    techniqueTh: 'สูดลมหายใจเข้าลึกสองครั้งติดต่อกัน (จังหวะสั้นต่อด้วยจังหวะยาว) แล้วผ่อนลมหายใจออกยาวช้าๆ ทางปาก 20-30 รอบ',
    autonomicImpactTh: 'ลดอัตราการเต้นของหัวใจทันที กระตุ้น Parasympathetic Vagal Brake ภายใน 180 วินาที',
    pranaYield: 25,
    icon: '🫁',
  },
  {
    id: 'proto_joint_mobility',
    nameTh: 'การคลายจุดสะสมแรงตึงบริเวณคอบ่าไหล่ (Somatic Tension Release)',
    durationMinutes: 5,
    techniqueTh: 'หมุนคอ ชะโลมลมหายใจลงสู่กระบังลม และยืดเหยียดสะบักเบาๆ โดยไม่เกร็งต้าน',
    autonomicImpactTh: 'สลายกรดแลกติกและกล้ามเนื้อหดเกร็งเรื้อรังจาก Allostatic Strain',
    pranaYield: 30,
    icon: '🧘',
  },
  {
    id: 'proto_panoramic_vision',
    nameTh: 'การผ่อนคลายสายตาแบบมุมมองกว้าง (Panoramic Vision Reset)',
    durationMinutes: 4,
    techniqueTh: 'มองทอดสายตาออกไปที่เส้นขอบฟ้าหรือที่กว้าง สังเกตสิ่งรอบตัวโดยไม่ต้องจดจ่อที่จุดใดจุดหนึ่ง',
    autonomicImpactTh: 'ส่งสัญญาณให้สมองส่วน Amygdala รับรู้ว่าสภาพแวดล้อมปลอดภัย ลดฮอร์โมน Cortisol',
    pranaYield: 20,
    icon: '👁️',
  },
];
