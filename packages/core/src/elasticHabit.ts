/**
 * Elastic Habit Architecture, 3-Tier Execution Matrix (Mini/Plus/Elite) & Lateral Modality Selector
 * Sprint 34: Anti-Fragile Habit Elasticity, Dynamic Downshifting & Exertion Density Protocol
 *
 * Reverse-Engineered Benchmarks:
 * - Stephen Guise's Elastic Habits: 3x3 Matrix (Mini/Plus/Elite x 3 Lateral Modalities) to eliminate
 *   the binary all-or-nothing failure trap.
 * - Strides: Multi-tracker types (Streak, Target, Average) deconstructed and unified into an elastic continuum.
 * - Way of Life: Chain visualization elevated from flat binary colors to rich exertion density metrics.
 * - Streaks: Frictionless single-tap execution expanded into tiered completions with dynamic cognitive downshifting.
 */

export type ElasticTierLevel = 'mini' | 'plus' | 'elite' | 'rest';

export interface HabitModality {
  id: string;
  name: string;
  unit: string;
  miniTarget: number;
  plusTarget: number;
  eliteTarget: number;
  description?: string;
  icon?: string;
}

export interface ElasticHabitDefinition {
  id: string;
  userId: string;
  title: string;
  category: 'fitness' | 'mindfulness' | 'learning' | 'creativity' | 'productivity' | 'health';
  modalities: HabitModality[];
  defaultModalityId: string;
  targetDaysPerWeek: number; // typically 5-7
  createdAt: string;
}

export interface ElasticCheckinRecord {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD
  tier: ElasticTierLevel;
  modalityId: string;
  achievedValue: number;
  targetValue: number;
  unit: string;
  exertionScore: number; // mini=1, plus=3, elite=6, rest=0
  xpAwarded: number;
  goldAwarded: number;
  animaPranaAwarded: number;
  shieldShardsAwarded: number;
  notes?: string;
  timestamp: number;
}

export interface ExertionDensityMetrics {
  totalCheckins: number;
  miniCount: number;
  plusCount: number;
  eliteCount: number;
  restCount: number;
  missedCount: number;
  totalExertionScore: number;
  maxBaselineScore: number; // windowDays * 3 (Plus benchmark)
  exertionDensity: number; // totalExertionScore / maxBaselineScore (1.0 = optimal sustainable)
  velocityState: 'preservation' | 'steady_growth' | 'overdrive';
  currentStreakDays: number;
  antiFragileSaveRate: number; // Percentage of active days saved by Mini (0.0 - 1.0)
  tierDistribution: {
    miniRatio: number;
    plusRatio: number;
    eliteRatio: number;
    restRatio: number;
  };
}

export interface CognitiveDownshiftingContext {
  sleepDebtHours?: number;
  currentHour?: number; // 0-23
  consecutiveEliteDays?: number;
  selfReportedEnergy?: number; // 1-5 (1=exhausted, 5=peak)
  isCravingSurge?: boolean;
  timePressureMinutes?: number;
}

export interface DownshiftRecommendation {
  recommendedTier: ElasticTierLevel;
  shouldDownshift: boolean;
  reasonCode: 'HIGH_SLEEP_DEBT' | 'LATE_NIGHT_RUSH' | 'OVERTRAINING_PREVENTION' | 'LOW_ENERGY' | 'CRAVING_ATTENUATION' | 'OPTIMAL_CONDITIONS';
  reasonMessage: string;
  compassionateNudge: string;
  suggestedModalityId: string;
  recommendedTarget: number;
  unit: string;
}

export interface ElasticRewardResult {
  xp: number;
  gold: number;
  animaPrana: number;
  shieldShards: number;
  tierBonusMultiplier: number;
}

/**
 * Tier points weight:
 * - Mini: 1 point (Minimum Effective Dose, baseline identity preservation)
 * - Plus: 3 points (Standard solid effort)
 * - Elite: 6 points (Peak flow state stretch exertion)
 * - Rest: 0 points (Conscious recovery day)
 */
export const TIER_EXERTION_WEIGHTS: Record<ElasticTierLevel, number> = {
  mini: 1,
  plus: 3,
  elite: 6,
  rest: 0,
};

/**
 * Evaluates which tier was achieved based on modality targets and user's logged quantity.
 */
export function evaluateTierCompletion(modality: HabitModality, achievedValue: number): ElasticTierLevel {
  if (achievedValue <= 0) {
    return 'rest';
  }
  if (achievedValue >= modality.eliteTarget) {
    return 'elite';
  }
  if (achievedValue >= modality.plusTarget) {
    return 'plus';
  }
  if (achievedValue >= modality.miniTarget) {
    return 'mini';
  }
  // Below mini target but > 0: count as mini if at least 50% of mini done, otherwise partial/rest
  return achievedValue >= modality.miniTarget * 0.5 ? 'mini' : 'rest';
}

/**
 * Calculates gamification XP, Gold, Anima Prana, and Shield Shards scaled to the achieved tier
 * and current streak length.
 */
export function calculateElasticRewards(tier: ElasticTierLevel, currentStreak: number = 0): ElasticRewardResult {
  const streakBonus = Math.min(2.0, 1.0 + Math.log10(currentStreak + 1) * 0.25);

  switch (tier) {
    case 'elite':
      return {
        xp: Math.round(60 * streakBonus),
        gold: Math.round(35 * streakBonus),
        animaPrana: 15,
        shieldShards: 2,
        tierBonusMultiplier: 5.0,
      };
    case 'plus':
      return {
        xp: Math.round(25 * streakBonus),
        gold: Math.round(15 * streakBonus),
        animaPrana: 5,
        shieldShards: 1,
        tierBonusMultiplier: 2.5,
      };
    case 'mini':
      return {
        xp: Math.round(10 * streakBonus),
        gold: Math.round(5 * streakBonus),
        animaPrana: 2,
        shieldShards: 0,
        tierBonusMultiplier: 1.0,
      };
    case 'rest':
    default:
      return {
        xp: 5, // Small token for conscious rest logging
        gold: 0,
        animaPrana: 1,
        shieldShards: 0,
        tierBonusMultiplier: 0.2,
      };
  }
}

/**
 * Creates an Elastic Checkin Record with computed exertion scores and rewards.
 */
export function createElasticCheckin(params: {
  id?: string;
  habit: ElasticHabitDefinition;
  date: string;
  modalityId?: string;
  achievedValue: number;
  currentStreak?: number;
  notes?: string;
  forceTier?: ElasticTierLevel;
}): ElasticCheckinRecord {
  const modalityId = params.modalityId || params.habit.defaultModalityId;
  const modality = params.habit.modalities.find((m) => m.id === modalityId) || params.habit.modalities[0];

  const tier = params.forceTier ?? evaluateTierCompletion(modality, params.achievedValue);
  const exertionScore = TIER_EXERTION_WEIGHTS[tier];
  const rewards = calculateElasticRewards(tier, params.currentStreak ?? 0);

  let targetValue = modality.plusTarget;
  if (tier === 'mini') targetValue = modality.miniTarget;
  if (tier === 'elite') targetValue = modality.eliteTarget;
  if (tier === 'rest') targetValue = 0;

  return {
    id: params.id || `echk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    habitId: params.habit.id,
    date: params.date,
    tier,
    modalityId: modality.id,
    achievedValue: params.achievedValue,
    targetValue,
    unit: modality.unit,
    exertionScore,
    xpAwarded: rewards.xp,
    goldAwarded: rewards.gold,
    animaPranaAwarded: rewards.animaPrana,
    shieldShardsAwarded: rewards.shieldShards,
    notes: params.notes,
    timestamp: Date.now(),
  };
}

/**
 * Calculates rolling Exertion Density Metrics over a specified day window.
 *
 * Formula:
 * Exertion Density E_d = sum(tierWeight) / (windowDays * weight(Plus))
 * where weight(Plus) = 3.
 */
export function calculateExertionDensity(
  records: ElasticCheckinRecord[],
  windowDays: number = 7,
  currentStreak: number = 0
): ExertionDensityMetrics {
  const validWindow = Math.max(1, windowDays);
  let miniCount = 0;
  let plusCount = 0;
  let eliteCount = 0;
  let restCount = 0;
  let totalExertionScore = 0;

  for (const r of records) {
    totalExertionScore += r.exertionScore;
    if (r.tier === 'mini') miniCount++;
    else if (r.tier === 'plus') plusCount++;
    else if (r.tier === 'elite') eliteCount++;
    else if (r.tier === 'rest') restCount++;
  }

  const totalCheckins = records.length;
  const missedCount = Math.max(0, validWindow - totalCheckins);
  const maxBaselineScore = validWindow * TIER_EXERTION_WEIGHTS.plus; // baseline if all days were Plus (standard)

  const exertionDensity = maxBaselineScore > 0 ? Number((totalExertionScore / maxBaselineScore).toFixed(2)) : 0;

  // Velocity state classification
  let velocityState: 'preservation' | 'steady_growth' | 'overdrive' = 'steady_growth';
  if (exertionDensity < 0.6) {
    velocityState = 'preservation';
  } else if (exertionDensity > 1.15) {
    velocityState = 'overdrive';
  }

  // Anti-fragile save rate: fraction of completions that were Mini (preventing total streak break)
  const activeCheckins = miniCount + plusCount + eliteCount;
  const antiFragileSaveRate = activeCheckins > 0 ? Number((miniCount / activeCheckins).toFixed(2)) : 0;

  const totalEvaluated = totalCheckins > 0 ? totalCheckins : 1;
  const tierDistribution = {
    miniRatio: Number((miniCount / totalEvaluated).toFixed(2)),
    plusRatio: Number((plusCount / totalEvaluated).toFixed(2)),
    eliteRatio: Number((eliteCount / totalEvaluated).toFixed(2)),
    restRatio: Number((restCount / totalEvaluated).toFixed(2)),
  };

  return {
    totalCheckins,
    miniCount,
    plusCount,
    eliteCount,
    restCount,
    missedCount,
    totalExertionScore,
    maxBaselineScore,
    exertionDensity,
    velocityState,
    currentStreakDays: currentStreak,
    antiFragileSaveRate,
    tierDistribution,
  };
}

/**
 * Intelligent Cognitive Downshifting Advisor.
 * Analyzes sleep debt, biological circadian hours, overtraining streaks, and perceived fatigue
 * to recommend whether the user should downshift to Mini or take a conscious Rest day.
 */
export function evaluateDownshiftAdvice(
  context: CognitiveDownshiftingContext,
  habit: ElasticHabitDefinition
): DownshiftRecommendation {
  const defaultModality = habit.modalities.find((m) => m.id === habit.defaultModalityId) || habit.modalities[0];

  // Rule 1: High Sleep Debt (from Circadian Chronobiology engine, e.g. >= 4 hours debt)
  if (context.sleepDebtHours && context.sleepDebtHours >= 4.0) {
    return {
      recommendedTier: 'mini',
      shouldDownshift: true,
      reasonCode: 'HIGH_SLEEP_DEBT',
      reasonMessage: `ตรวจพบหนี้การนอนสะสม ${context.sleepDebtHours} ชม. ร่างกายต้องการการฟื้นฟู`,
      compassionateNudge: `วันนี้ทำระดับ Mini (${defaultModality.miniTarget} ${defaultModality.unit}) เพื่อรักษา Streak โดยไม่สร้างความล้าให้กับระบบประสาท`,
      suggestedModalityId: defaultModality.id,
      recommendedTarget: defaultModality.miniTarget,
      unit: defaultModality.unit,
    };
  }

  // Rule 2: Overtraining / Exhaustion Prevention (3 or more consecutive Elite days)
  if (context.consecutiveEliteDays && context.consecutiveEliteDays >= 3) {
    return {
      recommendedTier: 'mini',
      shouldDownshift: true,
      reasonCode: 'OVERTRAINING_PREVENTION',
      reasonMessage: `คุณทำระดับ Elite ติดต่อกันถึง ${context.consecutiveEliteDays} วันแล้ว ยอดเยี่ยมมาก แต่กล้ามเนื้อและสมองต้องการ Deload`,
      compassionateNudge: `แนะนำลดความเข้มข้นลงเป็น Mini หรือ Plus สั้นๆ เพื่อป้องกัน Burnout และรักษาระดับฮอร์โมนให้เสถียร`,
      suggestedModalityId: defaultModality.id,
      recommendedTarget: defaultModality.miniTarget,
      unit: defaultModality.unit,
    };
  }

  // Rule 3: Late Night Rush (e.g. current hour >= 22:00)
  if (context.currentHour !== undefined && context.currentHour >= 22) {
    return {
      recommendedTier: 'mini',
      shouldDownshift: true,
      reasonCode: 'LATE_NIGHT_RUSH',
      reasonMessage: `ใกล้เวลาเข้านอน (${context.currentHour}:00 น.) การออกแรงหนักอาจรบกวนคลื่นสมองช่วงหลับลึก`,
      compassionateNudge: `ปิดจ็อบด้วยระดับ Mini สั้นๆ 2 นาที (${defaultModality.miniTarget} ${defaultModality.unit}) แล้วเข้านอนอย่างสบายใจ`,
      suggestedModalityId: defaultModality.id,
      recommendedTarget: defaultModality.miniTarget,
      unit: defaultModality.unit,
    };
  }

  // Rule 4: Low Self-Reported Energy (Energy <= 2 on a 1-5 scale)
  if (context.selfReportedEnergy !== undefined && context.selfReportedEnergy <= 2) {
    return {
      recommendedTier: 'mini',
      shouldDownshift: true,
      reasonCode: 'LOW_ENERGY',
      reasonMessage: `ระดับพลังงานประเมินต่ำ (${context.selfReportedEnergy}/5) แรงต้านในการเริ่มจะสูงเป็นพิเศษ`,
      compassionateNudge: `ไม่ต้องกดดันตัวเอง ทำแค่ระดับ Mini (${defaultModality.miniTarget} ${defaultModality.unit}) ก็ถือว่าชนะแล้ว 100%`,
      suggestedModalityId: defaultModality.id,
      recommendedTarget: defaultModality.miniTarget,
      unit: defaultModality.unit,
    };
  }

  // Rule 5: Active Craving / Relapse Recovery State
  if (context.isCravingSurge) {
    return {
      recommendedTier: 'mini',
      shouldDownshift: true,
      reasonCode: 'CRAVING_ATTENUATION',
      reasonMessage: 'อยู่ในช่วงรับมือกับความอยาก (Craving Wave) สมองกำลังใช้พลังงานยับยั้งชั่งใจ',
      compassionateNudge: `ใช้ระดับ Mini (${defaultModality.miniTarget} ${defaultModality.unit}) เป็นสมอเหนี่ยวรั้งสติแบบไม่กดดัน`,
      suggestedModalityId: defaultModality.id,
      recommendedTarget: defaultModality.miniTarget,
      unit: defaultModality.unit,
    };
  }

  // Standard condition: High energy or normal state -> Plus target
  return {
    recommendedTier: 'plus',
    shouldDownshift: false,
    reasonCode: 'OPTIMAL_CONDITIONS',
    reasonMessage: 'สภาวะพลังงานและเวลาพร้อมสำหรับการทำตามเป้าหมายมาตรฐาน',
    compassionateNudge: `มุ่งสู่ระดับ Plus (${defaultModality.plusTarget} ${defaultModality.unit}) หรือเร่งเครื่องสู่ Elite หากมีแรงเหลือ!`,
    suggestedModalityId: defaultModality.id,
    recommendedTarget: defaultModality.plusTarget,
    unit: defaultModality.unit,
  };
}

/**
 * Formats a human-friendly streak and tier breakdown badge summary.
 * e.g.: "🔥 21 วัน (Mini 4 · Plus 14 · Elite 3) | ความหนาแน่น: 1.05 (เติบโตมั่นคง)"
 */
export function formatTierStreakSummary(metrics: ExertionDensityMetrics): string {
  const velocityLabel =
    metrics.velocityState === 'overdrive'
      ? '⚡ โหมดทะลุขีดจำกัด (Overdrive)'
      : metrics.velocityState === 'preservation'
      ? '🛡️ โหมดประคองตัว (Preservation)'
      : '🌱 เติบโตมั่นคง (Sustainable)';

  return `🔥 ${metrics.currentStreakDays} วัน (Mini ${metrics.miniCount} · Plus ${metrics.plusCount} · Elite ${metrics.eliteCount}) | ดัชนีความหนาแน่น: ${metrics.exertionDensity} (${velocityLabel})`;
}

/**
 * Pre-configured Elastic Habit Templates based on Stephen Guise's 3x3 Matrix.
 */
export const PRESET_ELASTIC_TEMPLATES: ElasticHabitDefinition[] = [
  {
    id: 'tpl_elastic_fitness',
    userId: 'system',
    title: 'เคลื่อนไหวร่างกายและสร้างกล้ามเนื้อ (Movement & Strength)',
    category: 'fitness',
    defaultModalityId: 'calisthenics',
    targetDaysPerWeek: 7,
    createdAt: new Date().toISOString(),
    modalities: [
      {
        id: 'calisthenics',
        name: 'วิดพื้นและบอดี้เวท (Calisthenics)',
        unit: 'ครั้ง (reps)',
        miniTarget: 5,
        plusTarget: 25,
        eliteTarget: 60,
        description: 'วิดพื้นหรือสควอท ไม่ต้องใช้อุปกรณ์',
      },
      {
        id: 'cardio',
        name: 'เดินเร็วหรือวิ่ง (Cardio / Run)',
        unit: 'กม. (km)',
        miniTarget: 0.5,
        plusTarget: 3.0,
        eliteTarget: 7.0,
        description: 'ออกไปรับแสงแดดและขยับตัว',
      },
      {
        id: 'yoga',
        name: 'ยืดเหยียดและโยคะ (Mobility & Yoga)',
        unit: 'นาที (mins)',
        miniTarget: 3,
        plusTarget: 15,
        eliteTarget: 35,
        description: 'ฟื้นฟูกล้ามเนื้อและลดความตึงเครียด',
      },
    ],
  },
  {
    id: 'tpl_elastic_reading',
    userId: 'system',
    title: 'อ่านหนังสือและพัฒนาปัญญา (Daily Reading & Wisdom)',
    category: 'learning',
    defaultModalityId: 'book_pages',
    targetDaysPerWeek: 7,
    createdAt: new Date().toISOString(),
    modalities: [
      {
        id: 'book_pages',
        name: 'อ่านหนังสือเล่ม (Physical Book)',
        unit: 'หน้า (pages)',
        miniTarget: 2,
        plusTarget: 15,
        eliteTarget: 40,
        description: 'อ่านแบบจดจ่อ มีสมาธิกับตัวอักษร',
      },
      {
        id: 'audiobook',
        name: 'ฟังพอดแคสต์/ออดิโอบุ๊ค (Audiobook)',
        unit: 'นาที (mins)',
        miniTarget: 5,
        plusTarget: 20,
        eliteTarget: 45,
        description: 'ฟังสาระระหว่างเดินทางหรือทำงานบ้าน',
      },
      {
        id: 'article_note',
        name: 'อ่านบทความวิจัย/สรุปสาระ (Paper / Essay)',
        unit: 'บทความ (articles)',
        miniTarget: 1,
        plusTarget: 2,
        eliteTarget: 4,
        description: 'อ่านเจาะลึกพร้อมจดบันทึก 1 สรุป',
      },
    ],
  },
  {
    id: 'tpl_elastic_mindfulness',
    userId: 'system',
    title: 'ฝึกสติและจัดระเบียบจิตใจ (Mindfulness & Stillness)',
    category: 'mindfulness',
    defaultModalityId: 'breath_meditation',
    targetDaysPerWeek: 7,
    createdAt: new Date().toISOString(),
    modalities: [
      {
        id: 'breath_meditation',
        name: 'ดูลมหายใจ (Breath Awareness)',
        unit: 'นาที (mins)',
        miniTarget: 2,
        plusTarget: 10,
        eliteTarget: 25,
        description: 'นั่งนิ่งๆ รับรู้ลมหายใจเข้าออก',
      },
      {
        id: 'journaling',
        name: 'เขียนไดอารี่บันทึกความรู้สึก (Brain Dump)',
        unit: 'บรรทัด (lines)',
        miniTarget: 3,
        plusTarget: 15,
        eliteTarget: 40,
        description: 'ระบายสิ่งที่กังวลและสิ่งที่ขอบคุณลงบนกระดาษ',
      },
    ],
  },
];
