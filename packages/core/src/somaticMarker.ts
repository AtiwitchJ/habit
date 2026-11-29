/**
 * Sprint 71: Interoceptive Attunement & Somatic Marker Visceral Feedback Engine
 * The "Antonio Damasio Somatic Marker, Anterior Insula Body-State Feedback & Visceral Resistance Decoupler"
 *
 * Grounded in:
 * - Dr. Antonio Damasio (USC / Salk Institute, Descartes' Error 1994; The Feeling of What Happens 1999):
 *   Somatic Marker Hypothesis - Visceral emotional states unconsciously tag prospective choices and habits
 *   via the Anterior Insular Cortex (AIC) and Ventromedial Prefrontal Cortex (VMPFC) long before conscious reasoning.
 * - Dr. A.D. (Bud) Craig (Nature Reviews Neuroscience 2009): Interoceptive spinothalamic pathway mapping
 *   how lamina I spinothalamic inputs continuously generate the subjective sense of physiological feeling.
 * - Dr. Stephen Porges (Polyvagal Theory, 2011): Ventral vagal brake engagement vs. sympathetic freeze/fight/flight
 *   in habit initiation and social engagement systems.
 * - Dr. Andrew Huberman & Dr. David Spiegel (Cell Reports Medicine 2023): Physiological double-sigh breathwork
 *   inducing rapid parasympathetic autonomic down-regulation and vagal tone elevation in <45 seconds.
 *
 * Mathematical Formulations:
 * 1. Visceral Resistance Coefficient (VRC \in [0.00, 1.00]):
 *    VRC = w_thoracic * T_thoracic + w_enteric * T_enteric + w_muscular * T_muscular
 *    Weights: thoracic: 0.40, enteric: 0.35, muscular: 0.25
 *    Threshold: VRC >= 0.65 flags an Acute Somatic Blockade, gating habit execution until decoupled.
 * 2. Somatic Marker Valence Shift (ΔSMV = SMV_post - SMV_pre):
 *    SMV \in [-5.0, +5.0], where negative values denote visceral aversion/constriction and positive denote expansiveness.
 *    Decoupling success threshold: ΔSMV >= +2.0 or postVRC <= 0.35.
 * 3. Interoceptive Coherence Gauge (ICG \in [0.00, 1.00]):
 *    ICG = (1.0 - VRC) * 0.60 + VagalResonanceScore * 0.40
 *    ICG >= 0.80 signals optimal mind-body coherence for effortless habit initiation.
 * 4. Vagal Resonance Prana Bonus:
 *    PranaBonus = round(max(0, ΔSMV) * 10 * ICG)
 */

export interface VisceralTensionVector {
  thoracic: number; // 0.0 - 1.0: chest tightness, shallow breath, clavicular bracing
  enteric: number;  // 0.0 - 1.0: gut sinking, knot in stomach, solar plexus constriction
  muscular: number; // 0.0 - 1.0: clenched jaw, elevated shoulders, cervical spine tension
}

export interface VisceralResistanceWeights {
  thoracic: number;
  enteric: number;
  muscular: number;
}

export const DEFAULT_VISCERAL_WEIGHTS: VisceralResistanceWeights = {
  thoracic: 0.40,
  enteric: 0.35,
  muscular: 0.25,
};

export type SomaticBlockadeStatus =
  | 'acute_blockade'     // VRC >= 0.65: Severe visceral dread/constriction, immediate decoupling intervention required
  | 'moderate_friction'  // 0.40 <= VRC < 0.65: Mild resistance, micro-reset recommended
  | 'somatic_ease'       // 0.20 <= VRC < 0.40: Neutral to open bodily readiness
  | 'frictionless_flow'; // VRC < 0.20: High vagal tone, optimal interoceptive green light

export type SomaticModality =
  | 'thoracic_sigh'             // Double nasal inhale + long unforced oral sigh (pulmonary stretch vagal trigger)
  | 'enteric_grounding'         // Diaphragmatic solar-plexus warmth & intra-abdominal pressure release
  | 'muscular_tremor_release'   // Micro-shaking / progressive jaw & shoulder unwinding
  | 'vagal_humming'             // 432Hz auditory humming stimulating recurrent laryngeal vagal nerve
  | 'coherent_heart_rate';      // 0.1Hz resonant cardiopulmonary pacing (5.5s inhale / 5.5s exhale)

export type AudioGuidanceType =
  | 'resonant_drone_432hz'
  | 'vagal_hum'
  | 'heartbeat_pacer'
  | 'binaural_theta_6hz';

export type TensionZone = 'thoracic' | 'enteric' | 'muscular' | 'systemic';

export interface SomaticDecouplerProtocol {
  id: string;
  nameTh: string;
  nameEn: string;
  durationSeconds: number; // 30 - 90s
  targetModality: SomaticModality;
  audioGuidanceType: AudioGuidanceType;
  targetTensionZone: TensionZone;
  vagalToneExpectedShift: number; // e.g. 0.20 - 0.50
  stepsTh: string[];
  stepsEn: string[];
  physiologicalRationale: string;
}

export interface SomaticInterventionSession {
  sessionId: string;
  habitId: string;
  timestamp: string;
  preTension: VisceralTensionVector;
  preVRC: number;
  preSMV: number; // -5.0 to +5.0
  protocolUsed: SomaticDecouplerProtocol;
  postTension: VisceralTensionVector;
  postVRC: number;
  postSMV: number; // -5.0 to +5.0
  deltaSMV: number; // postSMV - preSMV
  decouplingSuccess: boolean;
  vagalResonanceScore: number; // 0.00 - 1.00
  icg: number; // Interoceptive Coherence Gauge 0.00 - 1.00
  pranaBonus: number;
  reflectionNotes?: string;
}

export interface SomaticMarkerProfile {
  habitId: string;
  totalDecouplingSessions: number;
  successfulDecouplings: number;
  successRate: number; // 0.00 - 1.00
  averagePreVRC: number;
  averagePostVRC: number;
  averageDeltaSMV: number;
  predominantTensionZone: 'thoracic' | 'enteric' | 'muscular' | 'balanced';
  interoceptiveSensitivityIndex: number; // 0.00 - 1.00
  coherenceGaugeScore: number; // 0.00 - 1.00
  readinessStatus: SomaticBlockadeStatus;
  recommendedProtocolId: string;
}

/**
 * Standard Catalog of Clinically Proven Somato-Vagal Decoupler Protocols
 */
export const SOMATIC_PROTOCOLS_CATALOG: SomaticDecouplerProtocol[] = [
  {
    id: 'proto_thoracic_sigh',
    nameTh: 'การถอนหายใจทางสรีรวิทยา (Physiological Double-Sigh)',
    nameEn: 'Physiological Double-Sigh Vagal Brake',
    durationSeconds: 45,
    targetModality: 'thoracic_sigh',
    audioGuidanceType: 'heartbeat_pacer',
    targetTensionZone: 'thoracic',
    vagalToneExpectedShift: 0.38,
    stepsTh: [
      'สูดลมหายใจเข้าลึกทางจมูก 1 ครั้งจนปอดเกือบเต็ม',
      'สูดลมหายใจสั้นๆ ซ้ำอีก 1 จังหวะเพื่อเปิดถุงลมที่แฟบ (alveoli)',
      'ผ่อนลมหายใจออกทางปากช้าๆ อย่างนุ่มนวลเป็น 2 เท่าของเวลาหายใจเข้า',
      'ทำซ้ำ 3-5 รอบเพื่อปลดเบรกหัวใจและกระตุ้นเส้นประสาทเวกัสทันที'
    ],
    stepsEn: [
      'Take a deep inhalation through your nose until lungs are 80% full',
      'Take a sharp second top-off sip of air to re-inflate collapsed alveoli',
      'Release a long, smooth, unforced exhale through your mouth for double the inhale duration',
      'Repeat for 3-5 cycles to engage the cardiac vagal brake instantly'
    ],
    physiologicalRationale: 'Maximizes alveolar recruitment, elevates blood CO2 clearance, and engages baroreceptor vagal reflex within 3 breath cycles.'
  },
  {
    id: 'proto_enteric_grounding',
    nameTh: 'การผ่อนคลายกะบังลมและช่องท้อง (Solar Plexus Enteric Reset)',
    nameEn: 'Enteric Solar Plexus Grounding',
    durationSeconds: 60,
    targetModality: 'enteric_grounding',
    audioGuidanceType: 'resonant_drone_432hz',
    targetTensionZone: 'enteric',
    vagalToneExpectedShift: 0.32,
    stepsTh: [
      'วางมือหนึ่งข้างเบาๆ เหนือสะดือและลิ้นปี่',
      'สูดหายใจให้หน้าท้องพองออกอย่างนุ่มนวล โดยไม่ยกหน้าอกหรือไหล่',
      'จินตนาการถึงความอบอุ่นแผ่ซ่านคลายปมเกร็งในกระเพาะและลำไส้',
      'กลืนน้ำลาย 1 ครั้งและรู้สึกถึงการคลายตัวของหลอดอาหาร'
    ],
    stepsEn: [
      'Rest one palm gently over your solar plexus above the navel',
      'Inhale allowing the belly to expand softly like a balloon without chest elevation',
      'Visualize warm circulation unwinding knot sensations in the digestive tract',
      'Swallow once smoothly and feel the esophagus relax completely'
    ],
    physiologicalRationale: 'De-activates splanchnic sympathetic vasoconstriction and re-establishes enteric nervous system blood flow.'
  },
  {
    id: 'proto_muscular_jaw_release',
    nameTh: 'การปลดพันธนาการกรามและสะบักคอ (Cervico-Masseter Unwinding)',
    nameEn: 'Cervico-Masseter & Shoulder Tremor Release',
    durationSeconds: 45,
    targetModality: 'muscular_tremor_release',
    audioGuidanceType: 'binaural_theta_6hz',
    targetTensionZone: 'muscular',
    vagalToneExpectedShift: 0.30,
    stepsTh: [
      'อ้าปากเล็กน้อยให้ฟันบนและล่างไม่สัมผัสกัน แล้ววางปลายลิ้นแนบเพดานปาก',
      'ยกไหล่ทั้งสองข้างขึ้นชิดใบหูค้างไว้ 3 วินาที',
      'ทิ้งไหล่ลงทันทีพร้อมถอนหายใจยาว เพื่อปล่อยความตึงเครียดของกล้ามเนื้อทราพีเซียส',
      'ส่ายศีรษะซ้าย-ขวาอย่างอ่อนโยนเพื่อคลายข้อต่อคอ'
    ],
    stepsEn: [
      'Part your teeth slightly and rest your tongue softly on the roof of your mouth',
      'Shrug both shoulders up toward your ears and hold tension for 3 seconds',
      'Drop your shoulders instantly on a long exhale, releasing trapezius bracing',
      'Gently micro-sway the head side to side to liberate the cervical spine'
    ],
    physiologicalRationale: 'Interrupts motor cortex efferent bracing patterns and triggers neurogenic tremor release of chronic jaw/neck clenching.'
  },
  {
    id: 'proto_vagal_humming_resonance',
    nameTh: 'คลื่นเสียงสะท้อนความถี่เวกัส (432Hz Resonant Humming)',
    nameEn: '432Hz Vagal Humming & Laryngeal Resonance',
    durationSeconds: 50,
    targetModality: 'vagal_humming',
    audioGuidanceType: 'vagal_hum',
    targetTensionZone: 'systemic',
    vagalToneExpectedShift: 0.42,
    stepsTh: [
      'สูดหายใจเข้าลึกทางจมูกอย่างเงียบสงบ',
      'เปล่งเสียงฮัม "อืมมม..." ในลำคอพร้อมเม้มริมฝีปากเบาๆ ตลอดช่วงหายใจออก',
      'รับรู้แรงสั่นสะเทือน (vibration) บริเวณโพรงจมูก คอหอย และกึ่งกลางหน้าอก',
      'ทำซ้ำ 4 รอบเพื่อให้แรงสั่นสะเทือนนวดเส้นประสาทเวกัสโดยตรง'
    ],
    stepsEn: [
      'Inhale deeply and quietly through both nostrils',
      'Hum a steady low "Mmmmm..." tone behind closed lips throughout the entire exhalation',
      'Feel the physical acoustic vibration buzzing through nasal cavity, throat, and sternum',
      'Repeat 4 times to mechanically stimulate the auricular and recurrent laryngeal vagal branches'
    ],
    physiologicalRationale: 'Acoustic vibration mechanically activates nitric oxide synthesis in nasal sinuses and directly stimulates recurrent laryngeal vagal branches.'
  },
  {
    id: 'proto_coherent_heart_rate',
    nameTh: 'การหายใจจังหวะหัวใจสอดคล้อง (0.1Hz Cardiopulmonary Coherence)',
    nameEn: '0.1Hz Cardiopulmonary Coherence Pacer',
    durationSeconds: 66,
    targetModality: 'coherent_heart_rate',
    audioGuidanceType: 'heartbeat_pacer',
    targetTensionZone: 'systemic',
    vagalToneExpectedShift: 0.45,
    stepsTh: [
      'หายใจเข้าสม่ำเสมอเป็นเวลา 5.5 วินาที',
      'หายใจออกสม่ำเสมอเป็นเวลา 5.5 วินาที อย่างต่อเนื่องไม่มีการกลั้น',
      'จินตนาการว่าลมหายใจไหลเข้าและออกจากใจกลางหัวใจโดยตรง',
      'ครบ 6 รอบ (1 นาที) เพื่อสร้าง Respiratory Sinus Arrhythmia สูงสุด'
    ],
    stepsEn: [
      'Inhale smoothly for a continuous 5.5 seconds',
      'Exhale smoothly for a continuous 5.5 seconds with zero breath holding',
      'Visualize breathing in and out directly through the heart center',
      'Complete 6 full cycles (1 minute) to achieve maximum Respiratory Sinus Arrhythmia (RSA)'
    ],
    physiologicalRationale: 'Aligns heart rate variability (HRV) with respiration at the baroreflex resonant frequency (~0.1Hz), producing peak cardiac coherence.'
  }
];

/**
 * Clamps a numerical value into [min, max]
 */
export function clamp(val: number, min: number = 0.0, max: number = 1.0): number {
  if (Number.isNaN(val)) return min;
  return Math.min(Math.max(val, min), max);
}

/**
 * Calculates Visceral Resistance Coefficient (VRC \in [0.00, 1.00])
 * VRC = w_t * T_t + w_e * T_e + w_m * T_m
 */
export function calculateVisceralResistanceCoefficient(
  tension: VisceralTensionVector,
  weights: Partial<VisceralResistanceWeights> = {}
): number {
  const w: VisceralResistanceWeights = {
    ...DEFAULT_VISCERAL_WEIGHTS,
    ...weights,
  };

  const tThoracic = clamp(tension.thoracic, 0.0, 1.0);
  const tEnteric = clamp(tension.enteric, 0.0, 1.0);
  const tMuscular = clamp(tension.muscular, 0.0, 1.0);

  const rawScore = (w.thoracic * tThoracic) + (w.enteric * tEnteric) + (w.muscular * tMuscular);
  return Number(clamp(rawScore, 0.0, 1.0).toFixed(4));
}

/**
 * Maps VRC to SomaticBlockadeStatus
 */
export function getSomaticBlockadeStatus(vrc: number): SomaticBlockadeStatus {
  if (vrc >= 0.65) return 'acute_blockade';
  if (vrc >= 0.40) return 'moderate_friction';
  if (vrc >= 0.20) return 'somatic_ease';
  return 'frictionless_flow';
}

/**
 * Calculates Somatic Marker Valence Shift (ΔSMV = postSMV - preSMV)
 * Clamped between -10.0 and +10.0
 */
export function calculateSomaticValenceShift(preSMV: number, postSMV: number): number {
  const clampedPre = clamp(preSMV, -5.0, 5.0);
  const clampedPost = clamp(postSMV, -5.0, 5.0);
  return Number((clampedPost - clampedPre).toFixed(2));
}

/**
 * Calculates Interoceptive Coherence Gauge (ICG \in [0.00, 1.00])
 * ICG = (1.0 - VRC) * 0.60 + VagalResonanceScore * 0.40
 */
export function calculateInteroceptiveCoherenceGauge(
  vrc: number,
  vagalResonanceScore: number = 0.50
): number {
  const safeVrc = clamp(vrc, 0.0, 1.0);
  const safeVagal = clamp(vagalResonanceScore, 0.0, 1.0);
  const icg = ((1.0 - safeVrc) * 0.60) + (safeVagal * 0.40);
  return Number(clamp(icg, 0.0, 1.0).toFixed(4));
}

/**
 * Calculates Vagal Resonance Prana Bonus:
 * PranaBonus = round(max(0, ΔSMV) * 10 * ICG)
 * Bonus is zero if valence shift is non-positive.
 */
export function calculateVagalResonancePranaBonus(deltaSMV: number, icg: number): number {
  if (deltaSMV <= 0) return 0;
  const safeIcg = clamp(icg, 0.0, 1.0);
  const bonus = Math.round(deltaSMV * 10 * safeIcg);
  return Math.max(0, bonus);
}

/**
 * Returns the entire catalog of somatic decoupling protocols
 */
export function getSomaticProtocolsCatalog(): SomaticDecouplerProtocol[] {
  return [...SOMATIC_PROTOCOLS_CATALOG];
}

/**
 * Retrieves a protocol by its unique identifier
 */
export function getProtocolById(protocolId: string): SomaticDecouplerProtocol | undefined {
  return SOMATIC_PROTOCOLS_CATALOG.find(p => p.id === protocolId);
}

/**
 * Analyzes the visceral tension vector and selects the most targeted protocol
 * based on physiological zone dominance:
 * - Thoracic dominant -> Physiological Double-Sigh
 * - Enteric dominant -> Solar Plexus Enteric Reset
 * - Muscular dominant -> Cervico-Masseter Tremor Release
 * - High systemic tension -> Vagal Humming or Heart Coherence
 */
export function recommendOptimalProtocol(tension: VisceralTensionVector): SomaticDecouplerProtocol {
  const t = {
    thoracic: clamp(tension.thoracic, 0.0, 1.0),
    enteric: clamp(tension.enteric, 0.0, 1.0),
    muscular: clamp(tension.muscular, 0.0, 1.0),
  };

  // If all tensions are very elevated (e.g. >= 0.70), recommend 432Hz Vagal Humming for systemic recalibration
  if (t.thoracic >= 0.70 && t.enteric >= 0.70 && t.muscular >= 0.70) {
    return SOMATIC_PROTOCOLS_CATALOG.find(p => p.id === 'proto_vagal_humming_resonance')!;
  }

  // Find maximum tension component
  if (t.thoracic >= t.enteric && t.thoracic >= t.muscular) {
    return SOMATIC_PROTOCOLS_CATALOG.find(p => p.id === 'proto_thoracic_sigh')!;
  }

  if (t.enteric >= t.thoracic && t.enteric >= t.muscular) {
    return SOMATIC_PROTOCOLS_CATALOG.find(p => p.id === 'proto_enteric_grounding')!;
  }

  return SOMATIC_PROTOCOLS_CATALOG.find(p => p.id === 'proto_muscular_jaw_release')!;
}

/**
 * Evaluates an end-to-end Somatic Intervention Session
 */
export function evaluateSomaticIntervention(params: {
  habitId: string;
  preTension: VisceralTensionVector;
  preSMV: number;
  protocolId: string;
  postTension: VisceralTensionVector;
  postSMV: number;
  measuredVagalResonance?: number;
  reflectionNotes?: string;
  sessionId?: string;
  timestamp?: string;
}): SomaticInterventionSession {
  const protocol = getProtocolById(params.protocolId) ?? recommendOptimalProtocol(params.preTension);
  const preVRC = calculateVisceralResistanceCoefficient(params.preTension);
  const postVRC = calculateVisceralResistanceCoefficient(params.postTension);
  const deltaSMV = calculateSomaticValenceShift(params.preSMV, params.postSMV);

  // Vagal resonance default estimation based on protocol shift and tension drop
  const tensionDrop = Math.max(0, preVRC - postVRC);
  const estimatedVagal = clamp(
    (params.measuredVagalResonance ?? (protocol.vagalToneExpectedShift + (tensionDrop * 0.50))),
    0.0,
    1.0
  );

  const icg = calculateInteroceptiveCoherenceGauge(postVRC, estimatedVagal);
  const pranaBonus = calculateVagalResonancePranaBonus(deltaSMV, icg);

  // Decoupling success condition: ΔSMV >= +2.0 OR postVRC <= 0.35 OR (preVRC >= 0.65 and postVRC < 0.40)
  const decouplingSuccess = deltaSMV >= 2.0 || postVRC <= 0.35 || (preVRC >= 0.65 && postVRC < 0.40);

  return {
    sessionId: params.sessionId ?? `somatic_sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    habitId: params.habitId,
    timestamp: params.timestamp ?? new Date().toISOString(),
    preTension: {
      thoracic: clamp(params.preTension.thoracic),
      enteric: clamp(params.preTension.enteric),
      muscular: clamp(params.preTension.muscular),
    },
    preVRC,
    preSMV: clamp(params.preSMV, -5.0, 5.0),
    protocolUsed: protocol,
    postTension: {
      thoracic: clamp(params.postTension.thoracic),
      enteric: clamp(params.postTension.enteric),
      muscular: clamp(params.postTension.muscular),
    },
    postVRC,
    postSMV: clamp(params.postSMV, -5.0, 5.0),
    deltaSMV,
    decouplingSuccess,
    vagalResonanceScore: Number(estimatedVagal.toFixed(4)),
    icg,
    pranaBonus,
    reflectionNotes: params.reflectionNotes,
  };
}

/**
 * Aggregates multiple somatic decoupling sessions into a persistent SomaticMarkerProfile
 */
export function aggregateSomaticProfile(
  habitId: string,
  sessions: SomaticInterventionSession[]
): SomaticMarkerProfile {
  if (!sessions || sessions.length === 0) {
    const defaultTension: VisceralTensionVector = { thoracic: 0.30, enteric: 0.30, muscular: 0.30 };
    const defaultVrc = calculateVisceralResistanceCoefficient(defaultTension);
    return {
      habitId,
      totalDecouplingSessions: 0,
      successfulDecouplings: 0,
      successRate: 0.00,
      averagePreVRC: defaultVrc,
      averagePostVRC: defaultVrc,
      averageDeltaSMV: 0.00,
      predominantTensionZone: 'balanced',
      interoceptiveSensitivityIndex: 0.50,
      coherenceGaugeScore: 0.70,
      readinessStatus: getSomaticBlockadeStatus(defaultVrc),
      recommendedProtocolId: 'proto_thoracic_sigh',
    };
  }

  const habitSessions = sessions.filter(s => s.habitId === habitId);
  const targetSessions = habitSessions.length > 0 ? habitSessions : sessions;

  const total = targetSessions.length;
  const successful = targetSessions.filter(s => s.decouplingSuccess).length;
  const successRate = Number((successful / total).toFixed(4));

  const sumPreVRC = targetSessions.reduce((acc, s) => acc + s.preVRC, 0);
  const sumPostVRC = targetSessions.reduce((acc, s) => acc + s.postVRC, 0);
  const sumDeltaSMV = targetSessions.reduce((acc, s) => acc + s.deltaSMV, 0);
  const sumICG = targetSessions.reduce((acc, s) => acc + s.icg, 0);

  // Compute tension zone dominance
  let sumThoracic = 0;
  let sumEnteric = 0;
  let sumMuscular = 0;

  for (const s of targetSessions) {
    sumThoracic += s.preTension.thoracic;
    sumEnteric += s.preTension.enteric;
    sumMuscular += s.preTension.muscular;
  }

  let predominantZone: 'thoracic' | 'enteric' | 'muscular' | 'balanced' = 'balanced';
  const maxZoneVal = Math.max(sumThoracic, sumEnteric, sumMuscular);
  const diffMargin = total * 0.15; // 15% margin to call it balanced

  if (sumThoracic === maxZoneVal && sumThoracic - Math.max(sumEnteric, sumMuscular) >= diffMargin) {
    predominantZone = 'thoracic';
  } else if (sumEnteric === maxZoneVal && sumEnteric - Math.max(sumThoracic, sumMuscular) >= diffMargin) {
    predominantZone = 'enteric';
  } else if (sumMuscular === maxZoneVal && sumMuscular - Math.max(sumThoracic, sumEnteric) >= diffMargin) {
    predominantZone = 'muscular';
  }

  const avgPreVRC = Number((sumPreVRC / total).toFixed(4));
  const avgPostVRC = Number((sumPostVRC / total).toFixed(4));
  const avgDeltaSMV = Number((sumDeltaSMV / total).toFixed(2));
  const avgICG = Number((sumICG / total).toFixed(4));

  // Interoceptive Sensitivity: Correlates user's ability to shift valence with tension drop
  const sensitivity = clamp(0.40 + (successRate * 0.35) + (Math.max(0, avgDeltaSMV) / 5.0 * 0.25), 0.0, 1.0);

  // Recent session dictates readiness status
  const latestSession = targetSessions[targetSessions.length - 1];
  const readinessStatus = getSomaticBlockadeStatus(latestSession.postVRC);

  const recommendedProtocol = recommendOptimalProtocol({
    thoracic: sumThoracic / total,
    enteric: sumEnteric / total,
    muscular: sumMuscular / total,
  });

  return {
    habitId,
    totalDecouplingSessions: total,
    successfulDecouplings: successful,
    successRate,
    averagePreVRC: avgPreVRC,
    averagePostVRC: avgPostVRC,
    averageDeltaSMV: avgDeltaSMV,
    predominantTensionZone: predominantZone,
    interoceptiveSensitivityIndex: Number(sensitivity.toFixed(4)),
    coherenceGaugeScore: avgICG,
    readinessStatus,
    recommendedProtocolId: recommendedProtocol.id,
  };
}

/**
 * Simulates real-time cardiopulmonary biofeedback wave points for frontend animation
 */
export function simulateBiofeedbackWave(
  durationSeconds: number = 45,
  breathingCycleSeconds: number = 10
): Array<{ time: number; breathPhase: 'inhale' | 'exhale' | 'hold'; vagalTone: number; waveAmplitude: number }> {
  const points: Array<{ time: number; breathPhase: 'inhale' | 'exhale' | 'hold'; vagalTone: number; waveAmplitude: number }> = [];
  const totalSamples = Math.floor(durationSeconds * 2); // 2 samples per second

  for (let i = 0; i <= totalSamples; i++) {
    const t = i * 0.5;
    const cyclePosition = (t % breathingCycleSeconds) / breathingCycleSeconds; // 0.0 to 1.0

    let phase: 'inhale' | 'exhale' | 'hold' = 'inhale';
    let waveAmp = 0;

    if (cyclePosition < 0.40) {
      phase = 'inhale';
      waveAmp = Math.sin((cyclePosition / 0.40) * (Math.PI / 2));
    } else if (cyclePosition < 0.45) {
      phase = 'hold';
      waveAmp = 1.0;
    } else {
      phase = 'exhale';
      waveAmp = Math.cos(((cyclePosition - 0.45) / 0.55) * (Math.PI / 2));
    }

    // Vagal tone increases gradually over the duration
    const progressFactor = t / durationSeconds;
    const baseVagal = 0.35 + (progressFactor * 0.45);
    const instantaneousVagal = clamp(baseVagal + (phase === 'exhale' ? 0.15 * waveAmp : -0.05), 0.0, 1.0);

    points.push({
      time: t,
      breathPhase: phase,
      vagalTone: Number(instantaneousVagal.toFixed(3)),
      waveAmplitude: Number(waveAmp.toFixed(3)),
    });
  }

  return points;
}
