/**
 * Habit Memory Reconsolidation & Extinction Bursts Mitigation Engine
 * Sprint 69: The "Karim Nader / Joseph LeDoux Neuro-Amnestic Extinction, Labile Window & Relapse Shock-Absorber Matrix"
 * 
 * Grounded in:
 * - Dr. Karim Nader (McGill University) & Dr. Joseph LeDoux (NYU): Synaptic protein destabilization & 4-hour Labile Window.
 * - B.F. Skinner & Pavlovian Extinction Dynamics: The Basal Ganglia "Extinction Burst" panic surge at Days 10–14.
 * - Prediction Error Delta (Δ_PE): Neural mismatch during retrieval that forces engram re-encoding or attenuation.
 * - Amygdala-VMPFC Safety Buffering Index (ASBI \in [0.00, 1.00]): Quantifying prefrontal top-down inhibition over somatic panic.
 * - Somatosensory Counter-Conditioning: Mammalian dive reflex, physiological vagal sigh, and bilateral EMDR stimulation.
 * - Relapse Shock-Absorber: Zero-streak loss upon honest surge surfing, +45 Prana rewards, and Abstinence Violation Effect (AVE) inoculation.
 */

export type ExtinctionPhase =
  | 'honeymoon'                 // Days 1 - 7: High prefrontal glycogen, novelty, low conscious craving
  | 'extinction_burst_active'   // Days 8 - 16: Basal ganglia & amygdala panic surge, highest relapse hazard
  | 'synaptic_remodeling'       // Days 17 - 30: Synaptic receptor down-regulation, habit engram pruning
  | 'consolidated_extinction';  // Days 31+: Long-term extinction consolidation, autonomous baseline

export type SomatosensoryModality =
  | 'vagal_reset'               // Physiological sigh, cold dive reflex
  | 'bilateral_stimulation'     // EMDR alternate tapping, bilateral eye saccade
  | 'temperature_shock'         // Ice face immersion, mammalian dive reflex
  | 'pranayama_box'             // 4-7-8 breath, resonance pacing
  | 'somatic_urge_surfing';     // Marlatt non-judgmental visceral wave observation

export interface SomatosensoryCounterAction {
  id: string;
  nameTh: string;
  nameEn: string;
  modality: SomatosensoryModality;
  durationSeconds: number;
  instructionsTh: string[];
  physiologicalMechanismTh: string;
  somaticReliefPotentialScore: number; // 1 - 10
}

export interface ExtinctionBurstProfile {
  habitId: string;
  habitNameTh: string;
  habitNameEn: string;
  targetViceDescriptionTh: string;
  cessationStartDate: string; // ISO string (YYYY-MM-DD)
  daysSinceCessation: number;
  burstRiskProbability: number; // P_burst \in [0.00, 1.00]
  isInsideBurstWindow: boolean; // True during Days 8 - 16
  extinctionPhase: ExtinctionPhase;
  historicalSurgeEventsCount: number;
  successfullySurgedEventsCount: number;
  amygdalaVmpfcSafetyIndex: number; // ASBI \in [0.00, 1.00]
  lastSurgeTimestamp?: number; // ms
  totalPranaHarvestedFromSurges: number;
}

export type ReconsolidationStatus =
  | 'open_labile'             // Active within 4 hours, memory protein synthesis unsealed
  | 'reencoded_attenuated'   // Successfully counter-conditioned with high Prediction Error
  | 'locked_unaltered'       // Window closed without somatic down-regulation
  | 'expired';               // Passed 240 minutes with no logged action

export interface LabileReconsolidationSession {
  sessionId: string;
  habitId: string;
  habitNameTh: string;
  triggerCueDescriptionTh: string;
  reactivationTimestamp: number; // Unix ms
  elapsedMinutes: number;
  currentLabileStrength: number; // L_recon \in [0.00, 1.00]
  isWindowOpen: boolean; // True while elapsedMinutes <= 240
  reconsolidationStatus: ReconsolidationStatus;
  initialUrgeIntensity: number; // 1 - 10
  expectedVicePleasureScore: number; // 1 - 10 (What the old engram expected)
  appliedCounterAction?: SomatosensoryCounterAction;
  postInterventionUrgeIntensity?: number; // 1 - 10
  actualSomaticOutcomeScore?: number; // 1 - 10
  predictionErrorDelta: number; // Expected - Actual Mismatch
  engramAttenuationMultiplier: number; // 1.0x - 2.5x
  pranaEarned: number;
  notesTh?: string;
}

export interface ExtinctionBurstForecastPoint {
  day: number;
  burstHazardProbability: number; // 0.0 - 1.0
  isHistorical: boolean;
  isCurrentDay: boolean;
  phase: ExtinctionPhase;
}

export interface ShockAbsorberAssessment {
  streakProtected: boolean;
  graceApplied: boolean;
  pranaAwarded: number;
  aveInoculationMessageTh: string;
  neurobiologicalExplanationTh: string;
  asbiDelta: number;
  newASBI: number;
}

// -----------------------------------------------------------------------------
// Mathematical Formulations & Biological Models
// -----------------------------------------------------------------------------

/**
 * 1. Extinction Burst Probability Hazard Model: P_burst(t)
 * Skewed Log-Normal Panic Surge Model (Skinner & Basal Ganglia Panic Response)
 * Peak at μ_burst = 12.0 days, σ_burst = 0.28
 */
export function calculateBurstRiskProbability(
  daysSinceCessation: number,
  severityMultiplier = 1.0
): number {
  const t = Math.max(1, daysSinceCessation);
  const baselineRisk = 0.08;
  const mu = 12.0;
  const sigma = 0.28;

  // Amplitude scaled by addiction/vice severity multiplier (0.60 to 0.92)
  const amplitude = Math.min(0.92, Math.max(0.60, 0.78 * severityMultiplier));

  // Log-normal surge distribution: exp( - (ln(t) - ln(mu))^2 / (2 * sigma^2) )
  const logDifference = Math.log(t) - Math.log(mu);
  const surgeFactor = Math.exp(-(Math.pow(logDifference, 2) / (2 * Math.pow(sigma, 2))));

  const totalProbability = baselineRisk + amplitude * surgeFactor;
  return Math.min(1.0, Math.max(0.0, Math.round(totalProbability * 1000) / 1000));
}

/**
 * 2. Labile Reconsolidation Decay Function: L_recon(τ)
 * Measures the physical plasticity of synaptic proteins following cue retrieval.
 * τ = elapsed minutes (0 to 240 min window).
 * - 0 to 15 min: Synaptic destabilization ramp
 * - 15 to 90 min: Prime window of biological re-encoding (1.00)
 * - 90 to 240 min: Exponential re-consolidation lock-in decay
 * - > 240 min: En-gram re-crystallized (0.00)
 */
export function calculateLabileStrength(elapsedMinutes: number): number {
  const tau = Math.max(0, elapsedMinutes);

  if (tau < 15) {
    return Math.round((tau / 15.0) * 1000) / 1000;
  }
  if (tau <= 90) {
    return 1.0;
  }
  if (tau <= 240) {
    const decay = Math.exp(-(tau - 90) / 150.0);
    return Math.round(decay * 1000) / 1000;
  }
  return 0.0;
}

/**
 * 3. Amygdala-VMPFC Safety Buffering Index (ASBI \in [0.00, 1.00])
 * Quantifies prefrontal cortical down-regulation efficiency over subcortical craving panic.
 */
export function calculateAmygdalaVmpfcSafetyIndex(params: {
  urgePeak: number;
  somaticDownregulation: number;
  labileInterventionsCount: number;
}): number {
  const clampedUrge = Math.min(10, Math.max(0, params.urgePeak));
  const clampedSomatic = Math.min(10, Math.max(0, params.somaticDownregulation));
  const clampedCount = Math.min(5, Math.max(0, params.labileInterventionsCount));

  // Term 1: Inverted urge peak (35% weight)
  const term1 = (1.0 - clampedUrge / 10.0) * 0.35;
  // Term 2: Somatosensory down-regulation relief (35% weight)
  const term2 = (clampedSomatic / 10.0) * 0.35;
  // Term 3: Intervention frequency consistency (30% weight)
  const term3 = (clampedCount / 5.0) * 0.30;

  const asbi = Math.min(1.0, Math.max(0.0, term1 + term2 + term3));
  return Math.round(asbi * 1000) / 1000;
}

/**
 * Determine Extinction Phase based on chronological days since habit modification
 */
export function determineExtinctionPhase(daysSinceCessation: number): ExtinctionPhase {
  if (daysSinceCessation < 8) return 'honeymoon';
  if (daysSinceCessation <= 16) return 'extinction_burst_active';
  if (daysSinceCessation <= 30) return 'synaptic_remodeling';
  return 'consolidated_extinction';
}

/**
 * Generate 30-Day Extinction Burst Hazard Forecast Curve
 */
export function generateExtinctionBurstForecast(
  daysSinceCessation: number,
  severityMultiplier = 1.0
): ExtinctionBurstForecastPoint[] {
  const forecast: ExtinctionBurstForecastPoint[] = [];

  for (let day = 1; day <= 30; day++) {
    const hazard = calculateBurstRiskProbability(day, severityMultiplier);
    const phase = determineExtinctionPhase(day);

    forecast.push({
      day,
      burstHazardProbability: hazard,
      isHistorical: day < daysSinceCessation,
      isCurrentDay: day === daysSinceCessation,
      phase,
    });
  }

  return forecast;
}

// -----------------------------------------------------------------------------
// Evidence-Based Somatosensory Counter-Action Arsenal
// -----------------------------------------------------------------------------

export function getSomatosensoryCounterActions(): SomatosensoryCounterAction[] {
  return [
    {
      id: 'dive-reflex-cold',
      nameTh: 'Mammalian Dive Reflex (ประคบเย็นกระตุ้นเส้นประสาทเวกัส)',
      nameEn: 'Mammalian Dive Reflex & Trigeminal Vagal Activation',
      modality: 'temperature_shock',
      durationSeconds: 45,
      instructionsTh: [
        'สูดหายใจเข้าพอประมาณแล้วกลั้นหายใจ',
        'นำผ้าเย็นจัดหรือถุงน้ำแข็งประคบหน้าผาก รอบเบ้าตา และโหนกแก้ม (Trigeminal zone)',
        'รักษาอุณหภูมิเย็นจัดไว้ 30–45 วินาทีจนกระทั่งอัตราการเต้นหัวใจลดลงอัตโนมัติ',
      ],
      physiologicalMechanismTh:
        'ความเย็นจัดที่ผิวหน้ากระตุ้น Ophthalmic/Maxillary branches ของ Trigeminal Nerve ส่งสัญญาณสั่งการ Parasympathetic Bradycardia ลดอัตราเต้นหัวใจฉับพลัน ดับสวิตช์ความตระหนกของ Amygdala ภายใน 30 วินาที',
      somaticReliefPotentialScore: 9.6,
    },
    {
      id: 'physiological-vagal-sigh',
      nameTh: 'Physiological Vagal Sigh (ถอนหายใจคู่ปลดล็อกปอด)',
      nameEn: 'Physiological Vagal Double-Sigh',
      modality: 'vagal_reset',
      durationSeconds: 90,
      instructionsTh: [
        'สูดหายใจเข้าลึกทางจมูก 1 ครั้งจนเกือบเต็มปอด',
        'สูดอากาศอัดสั้นๆ เพิ่มเข้าไปอีก 1 จังหวะเพื่อให้ถุงลมปอด (Alveoli) ขยายตัวสูงสุด',
        'ปล่อยลมหายใจออกยาวช้าๆ ทางปากแบบผ่อนคลายที่สุดจนลมหมดเกลี้ยง',
        'ทำซ้ำ 4–6 รอบติดต่อกัน',
      ],
      physiologicalMechanismTh:
        'การสูดซ้ำจังหวะสองขยายถุงลมที่แฟบ เพิ่มการแลกเปลี่ยนคาร์บอนไดออกไซด์ และการหายใจออกยาวกระตุ้น Baroreceptors ส่งคลื่น Vagal Brake ไปยังหัวใจ ลด Sympathetic Arousal ทันที',
      somaticReliefPotentialScore: 9.2,
    },
    {
      id: 'bilateral-emdr-tap',
      nameTh: 'Bilateral Butterfly Tapping (เคาะกระตุ้นสมองสองซีกสลายภาพเพ้อ)',
      nameEn: 'Bilateral Butterfly EMDR Tapping',
      modality: 'bilateral_stimulation',
      durationSeconds: 120,
      instructionsTh: [
        'ไขว้แขนทั้งสองข้างทาบลงบนหัวไหล่หรือต้นแขนตรงข้าม (ท่าผีเสื้อ)',
        'เคาะฝ่ามือซ้ายและขวาลงบนต้นแขนสลับกันอย่างสม่ำเสมอเป็นจังหวะ 1-2, 1-2',
        'สังเกตภาพหรือความอยากที่ผุดขึ้นในหัวโดยไม่พยายามขับไล่ ปล่อยให้จังหวะเคาะค่อยๆ เจือจางภาพนั้น',
        'ทำต่อเนื่อง 2 นาทีพร้อมหายใจตามธรรมชาติ',
      ],
      physiologicalMechanismTh:
        'การรับรู้สัมผัสสลับซ้าย-ขวาดึงทรัพยากรการประมวลผลของ Working Memory ใน Visuospatial Sketchpad ทำให้สมองไม่สามารถคงสภาพภาพจินตนาการความอยาก (Craving Imagery) ที่คมชัดไว้ได้',
      somaticReliefPotentialScore: 8.7,
    },
    {
      id: 'pranayama-478-box',
      nameTh: 'Pranayama 4-7-8 Resonance (จังหวะลมหายใจกล่อมก้านสมอง)',
      nameEn: '4-7-8 Pranayama Autonomic Reset',
      modality: 'pranayama_box',
      durationSeconds: 180,
      instructionsTh: [
        'สูดลมหายใจเข้าทางจมูกอย่างเงียบๆ เป็นเวลา 4 วินาที',
        'กลั้นลมหายใจไว้อย่างสงบนิ่ง 7 วินาที',
        'พ่นลมหายใจออกทางปากพร้อมเสียงเบาๆ เป็นเวลา 8 วินาที',
        'วนรอบครบ 4 ลูป',
      ],
      physiologicalMechanismTh:
        'การยืดระยะเวลาหายใจออกเป็น 2 เท่าของเวลาเข้าช่วยสะสมไนตริกออกไซด์ กระตุ้น Cholinergic Transmission และยับยั้ง Noradrenaline ใน Locus Coeruleus',
      somaticReliefPotentialScore: 8.9,
    },
    {
      id: 'marlatt-urge-surfing',
      nameTh: 'Mindful Urge Surfing (โต้คลื่นสัญชาตญาณตามแนวทาง Alan Marlatt)',
      nameEn: 'Marlatt Somatic Urge Surfing',
      modality: 'somatic_urge_surfing',
      durationSeconds: 180,
      instructionsTh: [
        'สแกนร่างกายหาตำแหน่งที่ความอยากปรากฏชัดที่สุด (เช่น หน้าอก แน่นท้อง คอแห้ง)',
        'มองความอยากเป็นลูกคลื่นในมหาสมุทร: มันจะค่อยๆ ก่อตัว สูงขึ้นจนถึงจุดพีก แล้วลดระดับลงเสมอ',
        'หายใจประคองและอยู่กับความรู้สึกทางกายนั้นโดยไม่ทำตามและไม่ตัดสิน',
      ],
      physiologicalMechanismTh:
        'ทำลายความเชื่อมโยง Pavlovian Contingency ผ่านการระงับพฤติกรรมตอบสนอง (Extinction with Response Prevention) ช่วยให้สมองส่วนหน้าตระหนักว่าความอยากไม่สามารถทำอันตรายทางกายภาพได้',
      somaticReliefPotentialScore: 9.4,
    },
  ];
}

// -----------------------------------------------------------------------------
// Session Management & Reconsolidation Lifecycle
// -----------------------------------------------------------------------------

/**
 * Initialize an Extinction Burst Profile for a habit under modification
 */
export function createExtinctionBurstProfile(params: {
  habitId: string;
  habitNameTh: string;
  habitNameEn: string;
  targetViceDescriptionTh: string;
  cessationStartDate: string;
  daysSinceCessation: number;
  severityMultiplier?: number;
}): ExtinctionBurstProfile {
  const days = Math.max(1, params.daysSinceCessation);
  const risk = calculateBurstRiskProbability(days, params.severityMultiplier ?? 1.0);
  const phase = determineExtinctionPhase(days);
  const isInsideBurstWindow = days >= 8 && days <= 16;

  return {
    habitId: params.habitId,
    habitNameTh: params.habitNameTh,
    habitNameEn: params.habitNameEn,
    targetViceDescriptionTh: params.targetViceDescriptionTh,
    cessationStartDate: params.cessationStartDate,
    daysSinceCessation: days,
    burstRiskProbability: risk,
    isInsideBurstWindow,
    extinctionPhase: phase,
    historicalSurgeEventsCount: 0,
    successfullySurgedEventsCount: 0,
    amygdalaVmpfcSafetyIndex: 0.50, // Neutral starting baseline
    totalPranaHarvestedFromSurges: 0,
  };
}

/**
 * Trigger an active craving surge reactivation session.
 * Opens the 4-hour (240 minute) biological Labile Reconsolidation Window.
 */
export function openLabileReconsolidationSession(params: {
  habitId: string;
  habitNameTh: string;
  triggerCueDescriptionTh: string;
  initialUrgeIntensity: number; // 1 - 10
  expectedVicePleasureScore: number; // 1 - 10
  reactivationTimestamp?: number;
}): LabileReconsolidationSession {
  const timestamp = params.reactivationTimestamp ?? Date.now();
  const initialUrge = Math.min(10, Math.max(1, params.initialUrgeIntensity));
  const expectedPleasure = Math.min(10, Math.max(1, params.expectedVicePleasureScore));

  return {
    sessionId: `recon-${timestamp}-${Math.random().toString(36).substring(2, 7)}`,
    habitId: params.habitId,
    habitNameTh: params.habitNameTh,
    triggerCueDescriptionTh: params.triggerCueDescriptionTh,
    reactivationTimestamp: timestamp,
    elapsedMinutes: 0,
    currentLabileStrength: 0.0, // Destabilizing in first 15 mins
    isWindowOpen: true,
    reconsolidationStatus: 'open_labile',
    initialUrgeIntensity: initialUrge,
    expectedVicePleasureScore: expectedPleasure,
    predictionErrorDelta: 0,
    engramAttenuationMultiplier: 1.0,
    pranaEarned: 0,
  };
}

/**
 * Apply Somatosensory Counter-Action during the open Labile Window.
 * Calculates Prediction Error Delta (Δ_PE) and En-gram Attenuation Multiplier.
 */
export function applySomaticCounterConditioning(
  session: LabileReconsolidationSession,
  counterAction: SomatosensoryCounterAction,
  postInterventionUrgeIntensity: number,
  actualSomaticOutcomeScore: number,
  currentTimestamp?: number
): LabileReconsolidationSession {
  const now = currentTimestamp ?? Date.now();
  const elapsed = Math.max(0, Math.round((now - session.reactivationTimestamp) / (1000 * 60)));
  const labileStrength = calculateLabileStrength(elapsed);
  const isWindowOpen = elapsed <= 240;

  const clampedPostUrge = Math.min(10, Math.max(1, postInterventionUrgeIntensity));
  const clampedOutcome = Math.min(10, Math.max(1, actualSomaticOutcomeScore));

  // Prediction Error Delta: Mismatch between vice anticipated relief and somatic grounding
  // Positive PE indicates the nervous system discovered safety WITHOUT consuming the vice
  const deltaPE = Math.round((session.expectedVicePleasureScore - (clampedPostUrge - clampedOutcome * 0.5)) * 10) / 10;

  // En-gram Attenuation Multiplier:
  // If intervened while labile strength >= 0.50, plasticity enables up to 2.5x permanent memory attenuation
  let attenuationMultiplier = 1.0;
  if (labileStrength >= 0.50) {
    attenuationMultiplier = Math.round((1.5 + (labileStrength * 1.0)) * 100) / 100;
  } else if (labileStrength > 0.0) {
    attenuationMultiplier = Math.round((1.0 + labileStrength * 0.5) * 100) / 100;
  }

  // Prana rewards: Surfing an urge surge within the labile window grants substantial Prana
  const pranaYield = Math.round(30 + counterAction.somaticReliefPotentialScore * 2 + Math.max(0, deltaPE * 2));

  return {
    ...session,
    elapsedMinutes: elapsed,
    currentLabileStrength: labileStrength,
    isWindowOpen,
    reconsolidationStatus: isWindowOpen ? 'reencoded_attenuated' : 'locked_unaltered',
    appliedCounterAction: counterAction,
    postInterventionUrgeIntensity: clampedPostUrge,
    actualSomaticOutcomeScore: clampedOutcome,
    predictionErrorDelta: deltaPE,
    engramAttenuationMultiplier: attenuationMultiplier,
    pranaEarned: pranaYield,
  };
}

/**
 * Extinction Burst Relapse Shock-Absorber
 * Protects streak continuity, inoculates against Abstinence Violation Effect (AVE),
 * updates the Amygdala-VMPFC Safety Buffering Index (ASBI), and awards Prana.
 */
export function evaluateShockAbsorber(
  profile: ExtinctionBurstProfile,
  session: LabileReconsolidationSession
): {
  updatedProfile: ExtinctionBurstProfile;
  assessment: ShockAbsorberAssessment;
} {
  const isSurgeSuccess = (session.postInterventionUrgeIntensity ?? 10) < session.initialUrgeIntensity;
  const downregulation = Math.max(0, session.initialUrgeIntensity - (session.postInterventionUrgeIntensity ?? session.initialUrgeIntensity));

  // Compute session-level ASBI using post-intervention residual urge and downregulation
  const newInterventionCount = profile.successfullySurgedEventsCount + (isSurgeSuccess ? 1 : 0);
  const sessionASBI = calculateAmygdalaVmpfcSafetyIndex({
    urgePeak: session.postInterventionUrgeIntensity ?? session.initialUrgeIntensity,
    somaticDownregulation: downregulation,
    labileInterventionsCount: newInterventionCount,
  });

  // Smooth Bayesian update of historical safety index with session outcome
  const blendedASBI = Math.min(
    1.0,
    Math.max(0.0, Math.round((profile.amygdalaVmpfcSafetyIndex * 0.55 + sessionASBI * 0.45) * 1000) / 1000)
  );

  const asbiDelta = Math.round((blendedASBI - profile.amygdalaVmpfcSafetyIndex) * 1000) / 1000;
  const pranaBonus = isSurgeSuccess ? 45 : 20;

  let aveInoculationMessageTh =
    'การที่ความอยากพุ่งขึ้นมาในสัปดาห์ที่สอง ไม่ใช่ความล้มเหลวและไม่ใช่ความผิดของคุณ แต่มันคือ "Extinction Burst" (การส่งเสียงร้องครั้งสุดท้ายของ Basal Ganglia) ก่อนที่วงจรสัญชาตญาณเดิมจะฝ่อตัวลงถาวร!';
  
  if (profile.extinctionPhase === 'honeymoon') {
    aveInoculationMessageTh =
      'คุณกำลังอยู่ในช่วง Honeymoon Phase การบันทึกและฝึกรับมือตั้งแต่ตอนนี้คือเกราะกำบังชั้นยอดก่อนเข้าสู่ Extinction Burst Zone!';
  } else if (profile.extinctionPhase === 'synaptic_remodeling') {
    aveInoculationMessageTh =
      'คุณได้ก้าวข้ามจุดพีกสูงสุดมาแล้ว! สมองกำลังอยู่ในช่วง Synaptic Remodeling จัดระเบียบตัวรับโดปามีนใหม่ ความเสี่ยงลดฮวบลงทุกวันที่คุณยืนหยัด';
  }

  const neurobiologicalExplanationTh =
    `การเผชิญหน้ากับความอยากใน Labile Window ด้วย ${session.appliedCounterAction?.nameTh ?? 'สติและการผ่อนคลาย'} ทำให้เกิด Prediction Error (Δ_PE = ${session.predictionErrorDelta}) สมองได้เรียนรู้ว่าร่างกายปลอดภัยได้โดยไม่ต้องพึ่งพฤติกรรมเดิม ความแข็งแกร่งของรอยความจำลดลง ${session.engramAttenuationMultiplier} เท่า`;

  const updatedProfile: ExtinctionBurstProfile = {
    ...profile,
    historicalSurgeEventsCount: profile.historicalSurgeEventsCount + 1,
    successfullySurgedEventsCount: newInterventionCount,
    amygdalaVmpfcSafetyIndex: blendedASBI,
    lastSurgeTimestamp: session.reactivationTimestamp,
    totalPranaHarvestedFromSurges: profile.totalPranaHarvestedFromSurges + pranaBonus,
  };

  const assessment: ShockAbsorberAssessment = {
    streakProtected: true, // Invariant: Zero streak loss upon honest surge logging
    graceApplied: true,
    pranaAwarded: pranaBonus,
    aveInoculationMessageTh,
    neurobiologicalExplanationTh,
    asbiDelta,
    newASBI: blendedASBI,
  };

  return { updatedProfile, assessment };
}

// -----------------------------------------------------------------------------
// Prebuilt Habit Cessation Archetypes & Default Catalog
// -----------------------------------------------------------------------------

export function getPrebuiltExtinctionArchetypes(): ExtinctionBurstProfile[] {
  return [
    {
      habitId: 'archetype-nicotine-vape',
      habitNameTh: 'งดบุหรี่ไฟฟ้า / บุหรี่มวน (Nicotine Cessation)',
      habitNameEn: 'Nicotine / Vape Cessation Protocol',
      targetViceDescriptionTh: 'ความอยากนิโคตินหลังมื้ออาหาร หรือเมื่อเกิดความเครียดจากการทำงาน',
      cessationStartDate: new Date(Date.now() - 11 * 86400000).toISOString().split('T')[0], // Day 11 (Peak Burst)
      daysSinceCessation: 11,
      burstRiskProbability: 0.89,
      isInsideBurstWindow: true,
      extinctionPhase: 'extinction_burst_active',
      historicalSurgeEventsCount: 6,
      successfullySurgedEventsCount: 5,
      amygdalaVmpfcSafetyIndex: 0.74,
      totalPranaHarvestedFromSurges: 245,
    },
    {
      habitId: 'archetype-dopamine-scroll',
      habitNameTh: 'งดเลื่อนฟีดโซเชียลไร้จุดหมาย (Digital Dopamine Fast)',
      habitNameEn: 'Doomscrolling / Infinite Scroll Cessation',
      targetViceDescriptionTh: 'การหยิบมือถือมาไถคลิปสั้นเมื่อต้องทำงานที่ซับซ้อน หรือรู้สึกเบื่อ',
      cessationStartDate: new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0], // Day 4 (Honeymoon)
      daysSinceCessation: 4,
      burstRiskProbability: 0.14,
      isInsideBurstWindow: false,
      extinctionPhase: 'honeymoon',
      historicalSurgeEventsCount: 2,
      successfullySurgedEventsCount: 2,
      amygdalaVmpfcSafetyIndex: 0.62,
      totalPranaHarvestedFromSurges: 90,
    },
    {
      habitId: 'archetype-late-night-sugar',
      habitNameTh: 'งดของหวานและขนมขบเคี้ยวรอบดึก (Midnight Sugar Detox)',
      habitNameEn: 'Late-Night Emotional Sugar Binging',
      targetViceDescriptionTh: 'การเดินไปเปิดตู้เย็นหาขนมหวานหรือไอศกรีมกินตอน 4 ทุ่มเพื่อคลายเหงา',
      cessationStartDate: new Date(Date.now() - 13 * 86400000).toISOString().split('T')[0], // Day 13 (Peak Burst)
      daysSinceCessation: 13,
      burstRiskProbability: 0.88,
      isInsideBurstWindow: true,
      extinctionPhase: 'extinction_burst_active',
      historicalSurgeEventsCount: 7,
      successfullySurgedEventsCount: 6,
      amygdalaVmpfcSafetyIndex: 0.71,
      totalPranaHarvestedFromSurges: 310,
    },
    {
      habitId: 'archetype-procrastination-freeze',
      habitNameTh: 'ละลายสภาวะแช่แข็งผลัดวันประกันพรุ่ง (Task Avoidance Freeze)',
      habitNameEn: 'Procrastination & Freeze Response',
      targetViceDescriptionTh: 'ความรู้สึกอยากวิ่งหนีหรือทำความสะอาดห้องแทนที่จะเริ่มเขียนโค้ด/รายงาน',
      cessationStartDate: new Date(Date.now() - 22 * 86400000).toISOString().split('T')[0], // Day 22 (Remodeling)
      daysSinceCessation: 22,
      burstRiskProbability: 0.22,
      isInsideBurstWindow: false,
      extinctionPhase: 'synaptic_remodeling',
      historicalSurgeEventsCount: 11,
      successfullySurgedEventsCount: 10,
      amygdalaVmpfcSafetyIndex: 0.86,
      totalPranaHarvestedFromSurges: 520,
    },
  ];
}
