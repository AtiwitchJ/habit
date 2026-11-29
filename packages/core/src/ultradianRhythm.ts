/**
 * @file packages/core/src/ultradianRhythm.ts
 * @description Chronobiological Ultradian Rhythm Synchronizer & Diurnal Habit Window Alignment Engine
 *
 * Chronobiology, Neuroscience & Sleep Medicine Foundations:
 * 1. Dr. Nathaniel Kleitman (University of Chicago - Father of Modern Sleep & Circadian Science):
 *    - Basic Rest-Activity Cycle (BRAC): Human cognitive arousal oscillates in 90-minute ultradian
 *      waves, followed by a mandatory 15-20 minute restorative parasympathetic trough (total ~105m).
 *    - Attempting high-demand cognitive tasks during the trough induces acute habit friction,
 *      cognitive depletion, and executive burnout.
 * 2. Dr. Alexander Borbély (University of Zurich - Two-Process Model of Sleep Regulation):
 *    - Process C (Circadian Alerting Signal): A 24.2-hour sinusoidal pacemaker entrained by the
 *      suprachiasmatic nucleus (SCN), featuring the Cortisol Awakening Response (CAR), post-prandial dip,
 *      and evening "second wind".
 *    - Process S (Homeostatic Sleep Pressure): Logarithmic accumulation of neurochemical adenosine
 *      during continuous wakefulness, dampening total cognitive bandwidth.
 *    - Effective Alertness A(t) = C(t) - S(t), adjusted by rolling sleep debt.
 * 3. Dr. Satchin Panda (Salk Institute for Biological Studies - The Circadian Code):
 *    - Zeitgeber Photic Synchronization: Early morning photon absorption (>10,000 lux) resets the
 *      central circadian clock, elevates dopamine tone, and anchors the diurnal habit window.
 * 4. Chronobiological Habit Alignment Index (CHAI):
 *    - Algorithmic matching between habit intrinsic cognitive/physical demand (D_habit) and the
 *      biological capacity envelope (E_effective).
 */

export type UltradianPhase =
  | 'ascending_activation' // Minutes 0-25: Context setting, cognitive priming, ascending beta waves
  | 'peak_flow' // Minutes 25-75: Peak cortical arousal, gamma synchrony, zero-distraction deep execution
  | 'descending_winddown' // Minutes 75-90: Task wrap-up, cognitive consolidation, descending focus
  | 'biological_trough'; // Minutes 90-105: Parasympathetic rebound, vagal reset, mandatory somatic rest

export type CircadianWindowType =
  | 'morning_cortisol_prime' // Wake + 0.5h to 3h: Cortisol Awakening Response (CAR), highest executive willpower
  | 'midday_linear_flow' // Wake + 3h to 6h: High sustained operational execution
  | 'post_prandial_dip' // Wake + 6h to 8.5h: Circadian alertness nadir & digestive diversion (rest / light tasks)
  | 'afternoon_second_wind' // Wake + 8.5h to 12h: Peak core body temperature, motor agility & athletic flow
  | 'evening_melatonin_descent'; // Wake + 12h+: Dim Light Melatonin Onset (DLMO), reflective introspection & wind-down

export type HabitDemandTier =
  | 'high_cognitive' // High executive function: coding, writing, analytical problem solving, deep study
  | 'physical_athletic' // High motor output: resistance training, cardio, intensive sports
  | 'administrative' // Low-to-moderate executive load: emails, organizing, planning, routine maintenance
  | 'parasympathetic_rest'; // Recovery load: meditation, breathwork, light stretching, journaling

export type SleepDebtSeverity = 'optimal' | 'mild' | 'moderate' | 'severe';

export interface UltradianCycleSnapshot {
  cycleNumber: number; // 1 to 8 across waking hours
  cycleMinute: number; // 0 to 104 within 105-minute BRAC wave
  phase: UltradianPhase;
  phaseMinutesRemaining: number;
  phaseProgressPercent: number; // 0 to 100%
  thetaRadians: number; // [0, 2*PI)
  phaseLabelTh: string;
  phaseDescriptionTh: string;
}

export interface CircadianAlertnessSnapshot {
  hoursSinceWake: number;
  circadianDriveC: number; // 0.10 to 1.00
  sleepPressureS: number; // 0.00 to 0.50
  netAlertnessScore: number; // 0.10 to 1.00
  circadianWindow: CircadianWindowType;
  windowLabelTh: string;
  windowAdviceTh: string;
}

export interface SleepDebtProfile {
  baselineDailySleepHours: number; // e.g. 7.5 to 8.5 hours
  pastDaysSleepHours: number[]; // Array of last 7-14 days actual sleep
  accumulatedSleepDebtHours: number; // Positive = deficit, 0 = optimal
  severity: SleepDebtSeverity;
  energyDampeningFactor: number; // 0.70 to 1.00 multiplier applied to alertness
  recoveryRecommendationTh: string;
}

export interface HabitChronotypeAlignment {
  habitId: string;
  habitName: string;
  demandTier: HabitDemandTier;
  chaiScore: number; // 0.00 to 1.00 (Chronobiological Habit Alignment Index)
  isOptimalNow: boolean;
  optimalCircadianWindow: CircadianWindowType;
  recommendedCategory: HabitDemandTier;
  timingVerdictTh: string;
  actionGuidanceTh: string;
}

export interface ZeitgeberSchedule {
  wakeTimeHHMM: string;
  morningSunlightWindow: { start: string; end: string; durationMinutes: number; rationaleTh: string };
  postPrandialDipWindow: { start: string; end: string; durationMinutes: number; rationaleTh: string };
  peakAthleticWindow: { start: string; end: string; durationMinutes: number; rationaleTh: string };
  eveningBlueLightCutoff: { start: string; end: string; rationaleTh: string };
  targetBedtimeHHMM: string;
}

export interface TroughRechargeProtocol {
  id: string;
  name: string;
  nameTh: string;
  durationMinutes: number;
  category: 'vagal_breath' | 'nsdr_somatosensory' | 'sensory_decoupling' | 'ambient_resonance';
  instructionsTh: string[];
  pranaReward: number;
}

export interface UltradianDashboardOverview {
  currentTimeHHMM: string;
  wakeTimeHHMM: string;
  minutesSinceWake: number;
  ultradian: UltradianCycleSnapshot;
  circadian: CircadianAlertnessSnapshot;
  sleepDebt: SleepDebtProfile;
  compositeEffectiveEnergy: number; // 0.10 to 1.00 (harmonizing ultradian wave + circadian curve - sleep debt)
  recommendedCurrentDemand: HabitDemandTier;
  habitAlignments: HabitChronotypeAlignment[];
  zeitgeber: ZeitgeberSchedule;
}

// ==========================================
// CONSTANTS & MATHEMATICAL PARAMETERS
// ==========================================

export const BRAC_CYCLE_MINUTES = 105; // 90 min active flow + 15 min restorative trough
export const ASCENDING_PHASE_END = 25; // 0 - 25m
export const PEAK_FLOW_PHASE_END = 75; // 25 - 75m
export const DESCENDING_PHASE_END = 90; // 75 - 90m
// 90 - 105m = Biological Trough

/**
 * Calculates current Ultradian BRAC Phase based on minutes elapsed since waking up.
 * 
 * Mathematical Formulation:
 * theta = ((minutesSinceWake % BRAC_CYCLE_MINUTES) / BRAC_CYCLE_MINUTES) * 2 * PI
 */
export function calculateUltradianPhase(
  minutesSinceWake: number,
  cycleLengthMinutes: number = BRAC_CYCLE_MINUTES
): UltradianCycleSnapshot {
  const normalizedMinutes = Math.max(0, minutesSinceWake);
  const cycleNumber = Math.floor(normalizedMinutes / cycleLengthMinutes) + 1;
  const cycleMinute = normalizedMinutes % cycleLengthMinutes;
  const thetaRadians = (cycleMinute / cycleLengthMinutes) * 2 * Math.PI;

  let phase: UltradianPhase;
  let phaseMinutesRemaining: number;
  let phaseProgressPercent: number;
  let phaseLabelTh: string;
  let phaseDescriptionTh: string;

  if (cycleMinute < ASCENDING_PHASE_END) {
    phase = 'ascending_activation';
    phaseMinutesRemaining = ASCENDING_PHASE_END - cycleMinute;
    phaseProgressPercent = Math.round((cycleMinute / ASCENDING_PHASE_END) * 100);
    phaseLabelTh = 'ระยะเร่งเร้าคลื่นสมอง (Ascending Activation)';
    phaseDescriptionTh = 'เตรียมบริบท จัดโต๊ะทำงาน กำหนดเป้าหมายไมโครเพื่อเข้าสู่สมาธิลึก';
  } else if (cycleMinute < PEAK_FLOW_PHASE_END) {
    phase = 'peak_flow';
    const phaseDuration = PEAK_FLOW_PHASE_END - ASCENDING_PHASE_END; // 50m
    const elapsedInPhase = cycleMinute - ASCENDING_PHASE_END;
    phaseMinutesRemaining = PEAK_FLOW_PHASE_END - cycleMinute;
    phaseProgressPercent = Math.round((elapsedInPhase / phaseDuration) * 100);
    phaseLabelTh = 'จุดยอดคลื่นสมาธิสูงสุด (Peak Cortical Flow)';
    phaseDescriptionTh = 'คลื่นเบต้า/แกมมาประสานกันเต็มที่ ปิดการแจ้งเตือนและลุยงานยากที่สุด';
  } else if (cycleMinute < DESCENDING_PHASE_END) {
    phase = 'descending_winddown';
    const phaseDuration = DESCENDING_PHASE_END - PEAK_FLOW_PHASE_END; // 15m
    const elapsedInPhase = cycleMinute - PEAK_FLOW_PHASE_END;
    phaseMinutesRemaining = DESCENDING_PHASE_END - cycleMinute;
    phaseProgressPercent = Math.round((elapsedInPhase / phaseDuration) * 100);
    phaseLabelTh = 'ระยะผ่อนคลายและรวบยอด (Descending Wind-down)';
    phaseDescriptionTh = 'สรุปงาน จดบันทึกสิ่งที่ค้างไว้ และเตรียมเข้าสู่ห้องพักพลังงาน';
  } else {
    phase = 'biological_trough';
    const phaseDuration = cycleLengthMinutes - DESCENDING_PHASE_END; // 15m
    const elapsedInPhase = cycleMinute - DESCENDING_PHASE_END;
    phaseMinutesRemaining = cycleLengthMinutes - cycleMinute;
    phaseProgressPercent = Math.round((elapsedInPhase / phaseDuration) * 100);
    phaseLabelTh = 'ร่องคลื่นชีวภาพฟื้นฟู (Restorative Biological Trough)';
    phaseDescriptionTh = 'ระบบประสาทพาราซิมพาเทติกทำงาน ห้ามฝืนเค้นงานสมอง ให้ดื่มน้ำและพักสายตา 15 นาที';
  }

  return {
    cycleNumber,
    cycleMinute,
    phase,
    phaseMinutesRemaining,
    phaseProgressPercent: Math.min(100, Math.max(0, phaseProgressPercent)),
    thetaRadians,
    phaseLabelTh,
    phaseDescriptionTh,
  };
}

/**
 * Calculates continuous circadian alertness based on Dr. Alexander Borbély's Two-Process Model.
 *
 * Process C (Circadian Drive):
 *   C(t) = 0.50 + 0.35 * sin(2*PI/24 * (t - 2)) + 0.15 * cos(4*PI/24 * t)
 * Process S (Adenosine Sleep Pressure):
 *   S(t) = 0.30 * (1 - exp(-t / 14))
 * Net Alertness A(t) = C(t) - S(t), clamped to [0.10, 1.00]
 */
export function calculateBorbelyAlertness(
  hoursSinceWake: number,
  sleepDebtHours: number = 0
): CircadianAlertnessSnapshot {
  const t = Math.max(0, Math.min(24, hoursSinceWake));

  // Circadian Drive (Process C) - sinusoidal model with CAR and afternoon second wind
  const cHarmonic1 = 0.30 * Math.sin(((2 * Math.PI) / 24) * (t - 2));
  const cHarmonic2 = 0.12 * Math.cos(((4 * Math.PI) / 24) * t);
  // Cortisol Awakening Response (CAR) peak in hours 0.5 to 3.5
  const carBoost = t <= 4.0 ? 0.18 * Math.sin((Math.PI / 4) * Math.max(0, t)) : 0;
  const circadianDriveC = Math.min(1.0, Math.max(0.1, 0.52 + cHarmonic1 + cHarmonic2 + carBoost));

  // Homeostatic Sleep Pressure (Process S) - exponential saturation of adenosine
  const sleepPressureS = 0.32 * (1 - Math.exp(-t / 14));

  // Sleep debt dampens alertness further
  const debtPenalty = Math.min(0.25, (Math.max(0, sleepDebtHours) / 10) * 0.20);
  const rawNetAlertness = circadianDriveC - sleepPressureS - debtPenalty;
  const netAlertnessScore = Number(Math.min(1.0, Math.max(0.1, rawNetAlertness)).toFixed(3));

  let circadianWindow: CircadianWindowType;
  let windowLabelTh: string;
  let windowAdviceTh: string;

  if (t < 3.0) {
    circadianWindow = 'morning_cortisol_prime';
    windowLabelTh = 'ช่วงคอร์ติซอลไพรม์ยามเช้า (+0h ถึง +3h)';
    windowAdviceTh = 'รับแสงแดดเช้า พลังเจตจำนงและการโฟกัสสูง เหมาะสำหรับนิสัยระดับยาก/งานใช้สมองขั้นสูง';
  } else if (t < 6.0) {
    circadianWindow = 'midday_linear_flow';
    windowLabelTh = 'ช่วงกระแสสมาธิต่อเนื่อง (+3h ถึง +6h)';
    windowAdviceTh = 'พลังงานคงที่ เหมาะสำหรับการจัดการงานระบบ งานเขียน หรืองานบริหารประจำวัน';
  } else if (t < 8.5) {
    circadianWindow = 'post_prandial_dip';
    windowLabelTh = 'ช่วงร่องพลังงานย่อยอาหาร (+6h ถึง +8.5h)';
    windowAdviceTh = 'อุณหภูมิแกนกลางลดลงตามธรรมชาติ เลี่ยงงานเครียดสูง เหมาะกับงานธุรการเบาๆ หรือการงีบสั้น 15-20 นาที';
  } else if (t < 12.0) {
    circadianWindow = 'afternoon_second_wind';
    windowLabelTh = 'ช่วงพลังระลอกสองบ่ายแก่ (+8.5h ถึง +12h)';
    windowAdviceTh = 'อุณหภูมิร่างกายและความยืดหยุ่นกล้ามเนื้อสูงสุด เหมาะแก่ออกกำลังกาย เวทเทรนนิ่ง และงานคิดสร้างสรรค์';
  } else {
    circadianWindow = 'evening_melatonin_descent';
    windowLabelTh = 'ช่วงผ่อนคลายสู่เมลาโทนิน (+12h เป็นต้นไป)';
    windowAdviceTh = 'หรี่แสงไฟ งดหน้าจอสีฟ้า เหมาะสำหรับการอ่านหนังสือ จดบันทึก และเตรียมพร้อมสู่การนอนหลับลึก';
  }

  return {
    hoursSinceWake: t,
    circadianDriveC: Number(circadianDriveC.toFixed(3)),
    sleepPressureS: Number(sleepPressureS.toFixed(3)),
    netAlertnessScore,
    circadianWindow,
    windowLabelTh,
    windowAdviceTh,
  };
}

/**
 * Computes composite effective energy combining the 90m ultradian phase oscillation
 * and the 24h diurnal Borbély alertness curve.
 *
 * Composite Equation:
 * Effective = (0.60 * BorbelyAlertness) + (0.30 * UltradianWave) + (0.10 * Baseline)
 * Where UltradianWave oscillates between [-1.0, +1.0] as cos(theta - PI)
 */
export function computeEffectiveAlertness(
  ultradianTheta: number,
  borbelyAlertness: number
): number {
  // cos(theta - PI) gives -1 at theta = 0, +1 at theta = PI (peak flow), -1 at theta = 2*PI
  const ultradianWave = Math.cos(ultradianTheta - Math.PI);
  const scaledWave = ultradianWave * 0.18; // Oscillates +/- 0.18 around circadian baseline
  const composite = borbelyAlertness + scaledWave;
  return Number(Math.min(1.0, Math.max(0.1, composite)).toFixed(3));
}

/**
 * Evaluates rolling sleep debt over the past 7-14 days.
 */
export function computeSleepDebtProfile(
  baselineHours: number = 8.0,
  pastDaysSleepHours: number[] = [7.5, 7.0, 8.0, 6.5, 7.5, 8.0, 7.0]
): SleepDebtProfile {
  const safeBaseline = Math.max(5.0, Math.min(10.0, baselineHours));
  const validHistory = pastDaysSleepHours.length > 0 ? pastDaysSleepHours : [safeBaseline];

  let accumulatedDebt = 0;
  for (const daySleep of validHistory) {
    const deficit = safeBaseline - daySleep;
    if (deficit > 0) {
      accumulatedDebt += deficit;
    } else {
      // Small repayment recovery credit (max 50% recovery efficiency)
      accumulatedDebt = Math.max(0, accumulatedDebt + deficit * 0.5);
    }
  }

  const roundedDebt = Number(Math.max(0, accumulatedDebt).toFixed(1));

  let severity: SleepDebtSeverity;
  let energyDampeningFactor: number;
  let recoveryRecommendationTh: string;

  if (roundedDebt <= 1.5) {
    severity = 'optimal';
    energyDampeningFactor = 1.0;
    recoveryRecommendationTh = 'หนี้การนอนสมบูรณ์แบบ ระบบชีวภาพพร้อมรองรับนิสัยความยากสูงได้เต็มประสิทธิภาพ';
  } else if (roundedDebt <= 4.0) {
    severity = 'mild';
    energyDampeningFactor = 0.92;
    recoveryRecommendationTh = 'มีหนี้การนอนสะสมเล็กน้อย แนะนำนอนเร็วขึ้น 30 นาที และเสริมแสงแดดยามเช้า';
  } else if (roundedDebt <= 7.0) {
    severity = 'moderate';
    energyDampeningFactor = 0.82;
    recoveryRecommendationTh = 'หนี้การนอนระดับปานกลาง ส่งผลต่อสมองส่วนหน้า แนะนำพักฟื้นและลดความหนักของนิสัยลง 20%';
  } else {
    severity = 'severe';
    energyDampeningFactor = 0.70;
    recoveryRecommendationTh = 'หนี้การนอนวิกฤติ! อัตราหมดพลังใจสูงมาก แนะนำจัดลำดับการนอนหลับเป็นนิสัยเร่งด่วนสูงสุด';
  }

  return {
    baselineDailySleepHours: safeBaseline,
    pastDaysSleepHours: validHistory,
    accumulatedSleepDebtHours: roundedDebt,
    severity,
    energyDampeningFactor,
    recoveryRecommendationTh,
  };
}

/**
 * Calculates the Chronobiological Habit Alignment Index (CHAI in [0.0, 1.0]).
 * Matches habit demand requirements against current biological alertness.
 */
export function calculateCHAI(
  demandTier: HabitDemandTier,
  effectiveAlertness: number
): {
  chaiScore: number;
  isOptimal: boolean;
  optimalWindow: CircadianWindowType;
  recommendedCategory: HabitDemandTier;
  verdictTh: string;
  guidanceTh: string;
} {
  // Map demand tier to target optimal alertness level
  let targetDemandAlertness: number;
  let optimalWindow: CircadianWindowType;

  switch (demandTier) {
    case 'high_cognitive':
      targetDemandAlertness = 0.85;
      optimalWindow = 'morning_cortisol_prime';
      break;
    case 'physical_athletic':
      targetDemandAlertness = 0.75;
      optimalWindow = 'afternoon_second_wind';
      break;
    case 'administrative':
      targetDemandAlertness = 0.50;
      optimalWindow = 'midday_linear_flow';
      break;
    case 'parasympathetic_rest':
      targetDemandAlertness = 0.30;
      optimalWindow = 'evening_melatonin_descent';
      break;
  }

  // Determine what demand tier current alertness best supports
  let recommendedCategory: HabitDemandTier;
  if (effectiveAlertness >= 0.75) {
    recommendedCategory = 'high_cognitive';
  } else if (effectiveAlertness >= 0.60) {
    recommendedCategory = 'physical_athletic';
  } else if (effectiveAlertness >= 0.40) {
    recommendedCategory = 'administrative';
  } else {
    recommendedCategory = 'parasympathetic_rest';
  }

  // Distance penalty formula: CHAI = 1.0 - |demand - effective| * 1.3
  const delta = Math.abs(targetDemandAlertness - effectiveAlertness);
  const chaiScore = Number(Math.min(1.0, Math.max(0.05, 1.0 - delta * 1.3)).toFixed(2));
  const isOptimal = chaiScore >= 0.75;

  let verdictTh: string;
  let guidanceTh: string;

  if (isOptimal) {
    verdictTh = '🟢 สอดคล้องทางชีวภาพยอดเยี่ยม (Optimal Window)';
    guidanceTh = `ระดับพลังงานปัจจุบัน (${(effectiveAlertness * 100).toFixed(0)}%) สอดคล้องกับความต้องการของนิสัยนี้อย่างสมบูรณ์แบบ`;
  } else if (chaiScore >= 0.50) {
    verdictTh = '🟡 พอใช้ได้แต่มีแรงต้าน (Sub-optimal Alignment)';
    guidanceTh = `พลังงานปัจจุบันเบี่ยงเบนจากจุดเหมาะสมเล็กน้อย หากจำเป็นต้องทำ ให้ลดขนาดสโคปหรือใช้ไมโครเกต 20 วินาที`;
  } else {
    verdictTh = '🔴 ฝืนจังหวะชีววิทยา (High Biological Friction)';
    guidanceTh = `ช่วงเวลานี้ร่างกายต้องการ "${recommendedCategory}" การเค้นทำนิสัยนี้จะทำให้หมดพลังใจ แนะนำเลื่อนไปช่วง ${optimalWindow}`;
  }

  return {
    chaiScore,
    isOptimal,
    optimalWindow,
    recommendedCategory,
    verdictTh,
    guidanceTh,
  };
}

/**
 * Computes Zeitgeber photic and behavioural alignment schedules based on wake-up time.
 */
export function calculateZeitgeberAnchors(wakeTimeHHMM: string = '07:00'): ZeitgeberSchedule {
  const [hourStr, minStr] = wakeTimeHHMM.split(':');
  const wakeH = parseInt(hourStr || '7', 10);
  const wakeM = parseInt(minStr || '0', 10);
  const wakeTotalMinutes = wakeH * 60 + wakeM;

  const formatHM = (totalMins: number): string => {
    const wrapped = (totalMins % (24 * 60) + 24 * 60) % (24 * 60);
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  const sunlightStart = formatHM(wakeTotalMinutes + 15);
  const sunlightEnd = formatHM(wakeTotalMinutes + 60);

  const dipStart = formatHM(wakeTotalMinutes + 6 * 60 + 30);
  const dipEnd = formatHM(wakeTotalMinutes + 8 * 60);

  const athleticStart = formatHM(wakeTotalMinutes + 9 * 60);
  const athleticEnd = formatHM(wakeTotalMinutes + 11 * 60 + 30);

  const blueLightCutoff = formatHM(wakeTotalMinutes + 14 * 60);
  const targetBedtime = formatHM(wakeTotalMinutes + 16 * 60);

  return {
    wakeTimeHHMM,
    morningSunlightWindow: {
      start: sunlightStart,
      end: sunlightEnd,
      durationMinutes: 45,
      rationaleTh: 'รับแสงแดดเช้า 10,000+ Lux ทันทีหลังตื่นเพื่อตั้งเวลา Circadian Clock และกระตุ้นโดปามีน',
    },
    postPrandialDipWindow: {
      start: dipStart,
      end: dipEnd,
      durationMinutes: 90,
      rationaleTh: 'อุณหภูมิแกนกลางลดลงตามธรรมชาติ หลีกเลี่ยงการเค้นสมองหนัก งดกาเฟอีนบ่ายแก่',
    },
    peakAthleticWindow: {
      start: athleticStart,
      end: athleticEnd,
      durationMinutes: 150,
      rationaleTh: 'อุณหภูมิร่างกายและสมรรถนะปอด-หัวใจสูงสุด เหมาะแก่ออกกำลังกายหนักและสร้างกล้ามเนื้อ',
    },
    eveningBlueLightCutoff: {
      start: blueLightCutoff,
      end: targetBedtime,
      rationaleTh: 'ลดแสงหน้าจอและสวมแว่นกรองแสงฟ้าเพื่อเปิดทางให้ฮอร์โมนเมลาโทนินหลั่งตามธรรมชาติ',
    },
    targetBedtimeHHMM: targetBedtime,
  };
}

/**
 * Prebuilt scientifically grounded habit templates classified by chronobiological demand tier.
 */
export function getPrebuiltChronotypeHabitTemplates(): Array<{
  name: string;
  nameTh: string;
  demandTier: HabitDemandTier;
  optimalWindow: CircadianWindowType;
  durationMinutes: number;
  reasonTh: string;
}> {
  return [
    {
      name: 'Deep Cognitive Focus & Code Architecture',
      nameTh: 'เขียนโค้ดสถาปัตยกรรม & ทำงานลึก 90 นาที',
      demandTier: 'high_cognitive',
      optimalWindow: 'morning_cortisol_prime',
      durationMinutes: 90,
      reasonTh: 'ช่วงคอร์ติซอลและโดปามีนยามเช้าสูงสุด สมองมีพลังเจตจำนงในการแก้ปัญหาซับซ้อนที่สุด',
    },
    {
      name: 'Intensive Resistance Hypertrophy Workout',
      nameTh: 'เวทเทรนนิ่ง & เสริมสร้างกล้ามเนื้อ',
      demandTier: 'physical_athletic',
      optimalWindow: 'afternoon_second_wind',
      durationMinutes: 60,
      reasonTh: 'อุณหภูมิร่างกายสูงสุด ความยืดหยุ่นของข้อต่อและแรงระเบิดกล้ามเนื้อทำได้ดีที่สุดช่วงบ่ายแก่',
    },
    {
      name: 'Email Triage & Sprint Administrative Standup',
      nameTh: 'จัดการอีเมล ธุรการ & สรุปงานประจำวัน',
      demandTier: 'administrative',
      optimalWindow: 'midday_linear_flow',
      durationMinutes: 30,
      reasonTh: 'ใช้สมองปานกลาง เหมาะสำหรับช่วงพลังงานระดับกลางหลังมื้อกลางวันเพื่อเคลียร์งานค้าง',
    },
    {
      name: 'Sensory Deprivation & Vagal Reset Breathing',
      nameTh: 'ฝึกการหายใจกะบังลม & นั่งสมาธิปรับระบบประสาท',
      demandTier: 'parasympathetic_rest',
      optimalWindow: 'post_prandial_dip',
      durationMinutes: 15,
      reasonTh: 'ดึงระบบประสาทเข้าสู่พาราซิมพาเทติกเพื่อฟื้นฟูก่อนเริ่มคลื่นพลังงานรอบถัดไป',
    },
    {
      name: 'Evening Epistemic Journaling & Analog Reading',
      nameTh: 'จดบันทึกสะท้อนคิด & อ่านหนังสืออนาล็อก',
      demandTier: 'parasympathetic_rest',
      optimalWindow: 'evening_melatonin_descent',
      durationMinutes: 30,
      reasonTh: 'ปราศจากแสงกระตุ้น ช่วยกระตุ้นคลื่นอัลฟ่าและเตรียมสมองสู่การนอนหลับสเตจ 3-4',
    },
  ];
}

/**
 * Prebuilt 15-Minute Trough Recharge Protocols for restorative biological troughs.
 */
export function getPrebuiltTroughProtocols(): TroughRechargeProtocol[] {
  return [
    {
      id: 'vagal-sigh-reset',
      name: 'Huberman Physiological Double-Sigh Reset',
      nameTh: 'การหายใจระบายก๊าซคาร์บอนไดออกไซด์ (Physiological Sigh)',
      durationMinutes: 5,
      category: 'vagal_breath',
      instructionsTh: [
        'สูดลมหายใจเข้าลึกทางจมูก 1 ครั้งจนปอดเกือบเต็ม',
        'สูดสั้นๆ เติมเข้าไปอีกหนึ่งเฮือกเพื่อเปิดถุงลมปอดที่ยุบตัว',
        'ผ่อนลมหายใจออกยาวๆ ช้าๆ ทางปากจนหมด',
        'ทำซ้ำ 5-7 รอบเพื่อลดอัตราการเต้นของหัวใจทันที',
      ],
      pranaReward: 12,
    },
    {
      id: 'nsdr-body-scan',
      name: 'Non-Sleep Deep Rest (NSDR) Somatosensory Scan',
      nameTh: 'การผ่อนคลายลึกโดยไม่หลับ (NSDR Yoga Nidra)',
      durationMinutes: 12,
      category: 'nsdr_somatosensory',
      instructionsTh: [
        'เอนหลังในท่าสบาย ปิดเปลือกตาลงอย่างนุ่มนวล',
        'กำหนดความรู้สึกระลึกถึงจุดสัมผัสของเท้า หลัง และศีรษะ',
        'ผ่อนคลายกล้ามเนื้อรอบดวงตา ขากรรไกร และลำคอ',
        'ปล่อยให้คลื่นสมองชะลอลงสู่ธีต้าโดยไม่ต้องพยายามคิดสิ่งใด',
      ],
      pranaReward: 20,
    },
    {
      id: 'sensory-decoupling',
      name: 'Photic Sensory Decoupling & Eye Muscle Release',
      nameTh: 'พักสายตาตัดขาดการมองเห็น 20-20-20 & ปาล์มมิ่ง',
      durationMinutes: 8,
      category: 'sensory_decoupling',
      instructionsTh: [
        'ละสายตาจากหน้าจอทั้งหมด',
        'ถูกฝ่ามือทั้งสองให้อุ่นแล้วนำมาประกบเบาๆ เหนือดวงตา',
        'เพ่งมองความมืดสนิทเป็นเวลา 2 นาทีเพื่อคลายกล้ามเนื้อ Ciliary',
        'ลืมตามองวัตถุที่อยู่ไกลเกิน 6 เมตรเพื่อปรับโฟกัสสายตา',
      ],
      pranaReward: 15,
    },
    {
      id: 'ambient-binaural-flow',
      name: 'Theta Wave 6Hz Ambient Acoustic Recovery',
      nameTh: 'ฟังเสียงคลื่นบิโนรัลบีตส์ 6Hz เพื่อฟื้นฟูเยื่อหุ้มสมอง',
      durationMinutes: 15,
      category: 'ambient_resonance',
      instructionsTh: [
        'สวมหูฟังสเตอริโอ ปรับระดับเสียงให้อยู่ในระดับสบายหู',
        'เปิดรับเสียงคลื่นธรรมชาติผสมความถี่ 6Hz คลื่นธีต้า',
        'งดการตอบแชทหรือพิมพ์งานระหว่างช่วงพัก 15 นาทีนี้อย่างเด็ดขาด',
        'เมื่อครบเวลา ลุกขึ้นยืดเหยียด ดื่มน้ำ 1 แก้วเพื่อเริ่มคลื่นถัดไป',
      ],
      pranaReward: 25,
    },
  ];
}

/**
 * Computes complete high-level dashboard state for the frontend UI.
 */
export function computeUltradianDashboardState(
  wakeTimeHHMM: string = '07:00',
  currentTimeHHMM?: string,
  sleepDebtHours: number = 2.0,
  habits: Array<{ id: string; name: string; demandTier?: HabitDemandTier }> = []
): UltradianDashboardOverview {
  let nowHHMM = currentTimeHHMM;
  if (!nowHHMM) {
    const d = new Date();
    nowHHMM = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  }

  const [wakeH, wakeM] = wakeTimeHHMM.split(':').map((x) => parseInt(x, 10));
  const [nowH, nowM] = nowHHMM.split(':').map((x) => parseInt(x, 10));

  const wakeTotal = wakeH * 60 + wakeM;
  let nowTotal = nowH * 60 + nowM;

  // Handle midnight wrap if current time is past midnight
  if (nowTotal < wakeTotal && nowTotal < 4 * 60) {
    nowTotal += 24 * 60;
  }

  const minutesSinceWake = Math.max(0, nowTotal - wakeTotal);
  const hoursSinceWake = Number((minutesSinceWake / 60).toFixed(2));

  const ultradian = calculateUltradianPhase(minutesSinceWake);
  const circadian = calculateBorbelyAlertness(hoursSinceWake, sleepDebtHours);
  const sleepDebt = computeSleepDebtProfile(8.0, [8.0 - sleepDebtHours, 7.5, 7.0, 7.5, 8.0, 7.5, 8.0]);
  const compositeEffectiveEnergy = computeEffectiveAlertness(ultradian.thetaRadians, circadian.netAlertnessScore);

  let recommendedCurrentDemand: HabitDemandTier;
  if (ultradian.phase === 'biological_trough') {
    recommendedCurrentDemand = 'parasympathetic_rest';
  } else if (
    compositeEffectiveEnergy >= 0.68 ||
    (ultradian.phase === 'peak_flow' && compositeEffectiveEnergy >= 0.60)
  ) {
    recommendedCurrentDemand = 'high_cognitive';
  } else if (compositeEffectiveEnergy >= 0.55) {
    recommendedCurrentDemand = 'physical_athletic';
  } else if (compositeEffectiveEnergy >= 0.38) {
    recommendedCurrentDemand = 'administrative';
  } else {
    recommendedCurrentDemand = 'parasympathetic_rest';
  }

  const habitAlignments: HabitChronotypeAlignment[] = habits.map((h) => {
    const demand = h.demandTier || 'high_cognitive';
    const align = calculateCHAI(demand, compositeEffectiveEnergy);
    return {
      habitId: h.id,
      habitName: h.name,
      demandTier: demand,
      chaiScore: align.chaiScore,
      isOptimalNow: align.isOptimal,
      optimalCircadianWindow: align.optimalWindow,
      recommendedCategory: align.recommendedCategory,
      timingVerdictTh: align.verdictTh,
      actionGuidanceTh: align.guidanceTh,
    };
  });

  const zeitgeber = calculateZeitgeberAnchors(wakeTimeHHMM);

  return {
    currentTimeHHMM: nowHHMM,
    wakeTimeHHMM,
    minutesSinceWake,
    ultradian,
    circadian,
    sleepDebt,
    compositeEffectiveEnergy,
    recommendedCurrentDemand,
    habitAlignments,
    zeitgeber,
  };
}
