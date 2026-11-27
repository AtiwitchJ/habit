/**
 * @file relapsePrevention.ts
 * @description Predictive relapse hazard modeling, check-in temporal entropy,
 * and the 'Never Miss Twice' Compassionate Circuit Breaker for Habit Tracker.
 * Pure TypeScript, zero external dependencies, 100% deterministic & offline-first.
 * 
 * Reverse-Engineered from:
 * - Duolingo: Multi-Armed Bandit Churn Prevention, Half-Life Adherence & Streak Shields
 * - Noom: Marlatt's Cognitive Relapse Prevention Model (Lapse vs Relapse) & Socratic Slip Debriefing
 * - Whoop/Oura: Strain-Capacity Buffer Ratios & Circadian Rest Day Normalization
 * - Habitica & Streaks Anti-Pattern Deconstruction: Eliminating toxic HP guilt & catastrophic zero-reset despair
 */

import { addDays, type LogicalDate } from './logical-date.ts';
import { type HabitRule, type LogRow } from './streak.ts';
import { computeHabitStrength } from './habit-strength.ts';

export type CircuitBreakerState =
  | 'healthy'
  | 'amber_alert'
  | 'slip_shielded'
  | 'recovery_staged'
  | 'compassionate_reset';

export type RelapseHazardTier = 'low' | 'moderate' | 'high' | 'critical';

export type FrictionCategory =
  | 'energy_fatigue'
  | 'time_scheduling'
  | 'environment_social'
  | 'loss_of_meaning'
  | 'illness_travel';

export interface CircadianTimeBuckets {
  morning: number; // 05:00 - 10:59
  midday: number;  // 11:00 - 16:59
  evening: number; // 17:00 - 21:59
  night: number;   // 22:00 - 04:59
}

export interface BehavioralEntropyProfile {
  normalizedEntropy: number; // 0.0 (perfect anchor) to 1.0 (pure chaos)
  dominantBucket: keyof CircadianTimeBuckets;
  averageHour: number;       // Fractional decimal hour (e.g. 14.5 = 14:30)
  latencyDriftHours: number; // Shift compared to baseline (+ is later/procrastination)
  sampleCount: number;
}

export interface RelapseHazardScore {
  probability: number;       // 0.0 to 1.0
  tier: RelapseHazardTier;
  riskFactors: string[];
  recommendedAction: string;
  zScore: number;
}

export interface MinimumViableAction {
  habitId: string;
  originalTarget: number;
  mvaTarget: number;
  unit: string;
  instructions: string;
}

export interface SocraticReframe {
  category: FrictionCategory;
  categoryLabelTh: string;
  reframeTh: string;
  actionableStepTh: string;
}

export interface CircuitBreakerEvaluation {
  habitId: string;
  state: CircuitBreakerState;
  hazardScore: RelapseHazardScore;
  entropyProfile: BehavioralEntropyProfile;
  mva: MinimumViableAction;
  shieldActive: boolean;
  streakProtected: boolean;
  effectiveTargetToday: number;
  socraticReframes: SocraticReframe[];
}

export interface CheckinTimestampLog extends LogRow {
  timestampIso?: string;
  occurredAt?: string;
}

/**
 * Categorizes a decimal hour (0.0 to 24.0) into one of 4 circadian buckets
 */
export function categorizeHourToBucket(decimalHour: number): keyof CircadianTimeBuckets {
  const normHour = ((decimalHour % 24) + 24) % 24;
  if (normHour >= 5 && normHour < 11) return 'morning';
  if (normHour >= 11 && normHour < 17) return 'midday';
  if (normHour >= 17 && normHour < 22) return 'evening';
  return 'night';
}

/**
 * Extracts decimal fractional hour from an ISO string (e.g. "2026-11-27T07:30:00.000Z" -> 7.5)
 */
export function extractDecimalHour(isoString: string): number {
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return 9.0;
  return d.getHours() + d.getMinutes() / 60.0 + d.getSeconds() / 3600.0;
}

/**
 * Calculates Normalized Shannon Entropy and Latency Drift over rolling completion history
 */
export function calculateBehavioralEntropy(
  logs: CheckinTimestampLog[],
  today: LogicalDate,
  windowDays = 14
): BehavioralEntropyProfile {
  const cutoffDate = addDays(today, -windowDays);
  const validCompletions = logs
    .filter(
      (l) => !l.deletedAt && l.kind === 'complete' && l.logicalDate >= cutoffDate && l.logicalDate <= today
    )
    .sort((a, b) => a.logicalDate.localeCompare(b.logicalDate));

  if (validCompletions.length === 0) {
    return {
      normalizedEntropy: 0.5,
      dominantBucket: 'morning',
      averageHour: 9.0,
      latencyDriftHours: 0.0,
      sampleCount: 0,
    };
  }

  const counts: CircadianTimeBuckets = { morning: 0, midday: 0, evening: 0, night: 0 };
  const decimalHours: number[] = [];

  for (const log of validCompletions) {
    const rawTime = log.timestampIso || log.occurredAt;
    const hour = rawTime ? extractDecimalHour(rawTime) : 9.0;
    decimalHours.push(hour);
    const bucket = categorizeHourToBucket(hour);
    counts[bucket]++;
  }

  const total = validCompletions.length;
  const K = 4; // number of circadian buckets
  let entropySum = 0;
  let maxCount = -1;
  let dominantBucket: keyof CircadianTimeBuckets = 'morning';

  for (const [bucket, count] of Object.entries(counts) as [keyof CircadianTimeBuckets, number][]) {
    if (count > maxCount) {
      maxCount = count;
      dominantBucket = bucket;
    }
    if (count > 0) {
      const p = count / total;
      entropySum += p * Math.log(p);
    }
  }

  const normalizedEntropy = total >= 3 ? Math.min(1.0, Math.max(0.0, -entropySum / Math.log(K))) : 0.4;
  const overallAvg = decimalHours.reduce((acc, h) => acc + h, 0) / total;

  // Calculate recent 3-day average vs baseline window average
  const recent3 = decimalHours.slice(-3);
  const recentAvg = recent3.reduce((acc, h) => acc + h, 0) / recent3.length;
  const latencyDriftHours = recent3.length >= 2 ? Math.round((recentAvg - overallAvg) * 10) / 10 : 0.0;

  return {
    normalizedEntropy: Math.round(normalizedEntropy * 100) / 100,
    dominantBucket,
    averageHour: Math.round(overallAvg * 10) / 10,
    latencyDriftHours,
    sampleCount: total,
  };
}

/**
 * Predicts the 48-Hour Relapse Hazard Probability using Bayesian Logistic Formulation
 */
export function calculateRelapseHazard(
  rule: HabitRule,
  logs: CheckinTimestampLog[],
  today: LogicalDate
): RelapseHazardScore {
  const entropyProfile = calculateBehavioralEntropy(logs, today);
  const strengthSummary = computeHabitStrength(rule, logs, today);

  // Analyze recent 5 days for skips/relapses
  const last5DaysCutoff = addDays(today, -5);
  const recentLogs = logs.filter(
    (l) => !l.deletedAt && l.logicalDate >= last5DaysCutoff && l.logicalDate <= today
  );

  const missedOrSkipped = recentLogs.filter((l) => l.kind === 'skip' || l.kind === 'relapse').length;

  // Detect upcoming weekend (Saturday or Sunday)
  const tomorrow = addDays(today, 1);
  const tomorrowDayOfWeek = new Date(tomorrow + 'T12:00:00Z').getUTCDay(); // 0 is Sun, 6 is Sat
  const isWeekendTomorrow = tomorrowDayOfWeek === 0 || tomorrowDayOfWeek === 6 ? 1.0 : 0.0;

  // Logistic Logit coefficients
  const w_latency = 1.8;
  const w_entropy = 1.5;
  const w_strength = 2.2;
  const w_slips = 2.5;
  const w_weekend = 1.2;
  const theta = 2.2;

  const normalizedLatency = Math.min(1.0, Math.max(0.0, entropyProfile.latencyDriftHours / 5.0));
  const inverseStrength = 1.0 - strengthSummary.rawScore;

  const logit =
    w_latency * normalizedLatency +
    w_entropy * entropyProfile.normalizedEntropy +
    w_strength * inverseStrength +
    w_slips * (missedOrSkipped / 3.0) +
    w_weekend * isWeekendTomorrow -
    theta;

  const probability = Math.round((1.0 / (1.0 + Math.exp(-logit))) * 100) / 100;

  const riskFactors: string[] = [];
  if (entropyProfile.latencyDriftHours >= 2.0) {
    riskFactors.push(`เวลาทำเลื่อนช้าลงเฉลี่ย +${entropyProfile.latencyDriftHours} ชม. (Procrastination Drift)`);
  }
  if (entropyProfile.normalizedEntropy >= 0.70) {
    riskFactors.push('ตารางเวลาแปรปรวนสูง ขาดจุดยึดเวลาประจำวัน (Circadian Entropy Spike)');
  }
  if (strengthSummary.rawScore < 0.40) {
    riskFactors.push('ระดับความแข็งแกร่งของนิสัยยังเปราะบาง (Fragile Habit Formation Phase)');
  }
  if (missedOrSkipped > 0) {
    riskFactors.push(`มีการเว้นข้ามหรือล้มเหลว ${missedOrSkipped} ครั้งในรอบ 5 วันที่ผ่านมา`);
  }
  if (isWeekendTomorrow) {
    riskFactors.push('กำลังจะเข้าสู่วันหยุดสุดสัปดาห์ (Weekend Friction Shift)');
  }

  let tier: RelapseHazardTier = 'low';
  let recommendedAction = 'รักษาระดับความสม่ำเสมอและทำตามตารางเวลาเดิม';

  if (probability >= 0.75) {
    tier = 'critical';
    recommendedAction = 'เปิดใช้งานระบบเซฟตี้คัต (Never Miss Twice) ปรับเป้าหมายเป็นระดับ MVA ขั้นต่ำทันที';
  } else if (probability >= 0.50) {
    tier = 'high';
    recommendedAction = 'พิจารณาสวม Streak Shield หรือตั้งเตือนล่วงหน้า 30 นาทีเพื่อตัดวงจรผัดวันประกันพรุ่ง';
  } else if (probability >= 0.30) {
    tier = 'moderate';
    recommendedAction = 'ระวังความล่าช้าในช่วงเย็น พยายามทำนิสัยให้เสร็จก่อนเวลา 18:00 น.';
  }

  return {
    probability,
    tier,
    riskFactors,
    recommendedAction,
    zScore: Math.round(logit * 100) / 100,
  };
}

/**
 * Calculates the dynamic Minimum Viable Action (MVA) for a given habit rule
 */
export function calculateMVA(habitId: string, rule: HabitRule, unit = 'ครั้ง'): MinimumViableAction {
  let mvaTarget = 1;
  let instructions = 'ทำแค่ปริมาณขั้นต่ำเพื่อรักษาความเคยชินของสมองตามกฎ Two-Minute Rule';

  if (rule.target > 1) {
    mvaTarget = Math.max(1, Math.floor(rule.target * 0.15));
    instructions = `ลดหย่อนเป้าหมายเหลือเพียง ${mvaTarget} ${unit} (15% ของเป้าเต็ม) เพื่อก้าวข้ามแรงต้านทาน`;
  }

  return {
    habitId,
    originalTarget: rule.target,
    mvaTarget,
    unit,
    instructions,
  };
}

/**
 * Returns Socratic Cognitive Reframing guides for all friction categories
 */
export function getSocraticReframes(): SocraticReframe[] {
  return [
    {
      category: 'energy_fatigue',
      categoryLabelTh: '🔋 พลังงานหมด / เหนื่อยล้าสะสม',
      reframeTh: 'ความเหนื่อยล้าคือสัญญาณทางสรีรวิทยา ไม่ใช่ความล้มเหลวของวินัย อย่าใช้พลังใจสู้กับความเพลีย',
      actionableStepTh: 'ทำเพียงระดับ MVA ขั้นต่ำ 2 นาทีแล้วเข้านอนพักผ่อนทันทีเพื่อรีเซ็ตความสดชื่น',
    },
    {
      category: 'time_scheduling',
      categoryLabelTh: '⏰ เวลาไม่พอ / มีงานด่วนแทรก',
      reframeTh: 'ตารางชีวิตย่อมมีเหตุฉุกเฉินเสมอ นิสัยที่ดีต้องไม่เปราะบางจนหักเมื่อเวลาหดสั้นลง',
      actionableStepTh: 'ใช้ Micro-burst Action ย่อส่วนนิสัยเหลือ 60 วินาทีก่อนเริ่มทำกิจกรรมถัดไป',
    },
    {
      category: 'environment_social',
      categoryLabelTh: '👥 สภาพแวดล้อม / เพื่อนชวนไปข้างนอก',
      reframeTh: 'การเข้าสังคมเป็นมิติสำคัญของชีวิต ไม่ต้องรู้สึกผิดกับการใช้เวลากับผู้คน',
      actionableStepTh: 'ทำฉบับพกพาหรือเลือกเวลาสั้นๆ ก่อนออกจากบ้านเพื่อรักษาความต่อเนื่อง',
    },
    {
      category: 'loss_of_meaning',
      categoryLabelTh: '💭 ขาดแรงบันดาลใจชั่วคราว',
      reframeTh: 'ความตื่นเต้นเริ่มต้นย่อมจางหายเป็นธรรมดา นิสัยที่แท้จริงดำรงอยู่ด้วย Identity ไม่ใช่แค่อารมณ์ชั่ววูบ',
      actionableStepTh: 'ย้อนรำลึก Core Why และตัวตนที่คุณต้องการเป็น (Identity Statement)',
    },
    {
      category: 'illness_travel',
      categoryLabelTh: '✈️ เจ็บป่วย / เดินทางข้ามพื้นที่',
      reframeTh: 'ร่างกายต้องการการฟื้นฟู สุขภาพกายสำคัญเหนือกว่าตัวเลขสถิติบนหน้าจอ',
      actionableStepTh: 'กดใช้ Rest Day Shield พักผ่อน 100% โดยที่ Streak ยังคงปลอดภัย',
    },
  ];
}

/**
 * Evaluates the full Circuit Breaker State Machine & Generates the Adaptive Plan
 */
export function evaluateCircuitBreaker(
  habitId: string,
  rule: HabitRule,
  logs: CheckinTimestampLog[],
  today: LogicalDate,
  unit = 'ครั้ง'
): CircuitBreakerEvaluation {
  const hazardScore = calculateRelapseHazard(rule, logs, today);
  const entropyProfile = calculateBehavioralEntropy(logs, today);
  const mva = calculateMVA(habitId, rule, unit);
  const socraticReframes = getSocraticReframes();

  // Check completion states of yesterday (T-1) and the day before (T-2)
  const yesterday = addDays(today, -1);
  const dayBeforeYesterday = addDays(today, -2);

  const getLogOn = (date: LogicalDate) => logs.find((l) => !l.deletedAt && l.logicalDate === date);

  const logYesterday = getLogOn(yesterday);
  const logDayBefore = getLogOn(dayBeforeYesterday);

  const missedYesterday = !logYesterday || (logYesterday.kind !== 'complete' && logYesterday.kind !== 'freeze');
  const missedDayBefore = !logDayBefore || (logDayBefore.kind !== 'complete' && logDayBefore.kind !== 'freeze');

  let state: CircuitBreakerState = 'healthy';
  let shieldActive = false;
  let streakProtected = true;
  let effectiveTargetToday = rule.target;

  if (missedYesterday && missedDayBefore) {
    // Two consecutive misses -> Compassionate Reset triggered
    state = 'compassionate_reset';
    shieldActive = false;
    streakProtected = false; // streak resets gracefully with compassionate debrief
    effectiveTargetToday = mva.mvaTarget;
  } else if (missedYesterday) {
    // Single miss yesterday -> RECOVERY_STAGED ("Never Miss Twice")
    state = 'recovery_staged';
    shieldActive = true;
    streakProtected = true; // Shield guards streak if MVA done today
    effectiveTargetToday = mva.mvaTarget;
  } else if (hazardScore.tier === 'critical' || hazardScore.tier === 'high') {
    state = 'amber_alert';
    shieldActive = true;
    effectiveTargetToday = rule.target;
  }

  return {
    habitId,
    state,
    hazardScore,
    entropyProfile,
    mva,
    shieldActive,
    streakProtected,
    effectiveTargetToday,
    socraticReframes,
  };
}
