/**
 * Sprint 65: Acceptance & Commitment Therapy (ACT) Hexaflex Habit Engine
 *
 * Grounded in Dr. Steven C. Hayes' Relational Frame Theory (RFT) & ACT Hexaflex Model:
 * 1. Cognitive Defusion (Stepping back from sticky verbal rules and automatic thoughts)
 * 2. Experiential Acceptance (Making room for uncomfortable somatic states without escaping)
 * 3. Present-Moment Contact (Grounding awareness in the physical sensory here & now)
 * 4. Self-as-Context (The observing container / sky holding the transient emotional weather)
 * 5. Intrinsic Core Values (The chosen life compass guiding meaningful direction)
 * 6. Committed Action (Executing values-congruent behavior in the presence of internal friction)
 *
 * Implements:
 * - Discomfort-Willingness Dial (\Psi_willingness in [0.05, 1.00])
 * - Values Congruency Index (VCI in [0.10, 1.00]) via multi-dimensional Cosine Similarity
 * - Committed Action Probability Vector (P(Action) in [0.01, 0.99])
 * - 30-Second Defusion Airlock Protocol Engine & Exercises
 * - Hexaflex 6-Pillar Spider Radar State Assessment
 */

export type HexaflexPillar =
  | 'cognitive_defusion'
  | 'experiential_acceptance'
  | 'present_moment_contact'
  | 'self_as_context'
  | 'core_values'
  | 'committed_action';

export type ValueDomain =
  | 'vitality_health'
  | 'mastery_growth'
  | 'authentic_connection'
  | 'courage_integrity'
  | 'inner_tranquility';

export type DefusionMetaphorType =
  | 'leaves_on_stream'
  | 'passengers_on_bus'
  | 'radio_doom_gloom'
  | 'name_the_story';

export interface DefusionAirlockExercise {
  id: string;
  nameTh: string;
  metaphorType: DefusionMetaphorType;
  durationSeconds: number; // 20 - 45s
  icon: string;
  taglineTh: string;
  scriptTh: string[];
  groundingAudioCue?: string;
  pranaReward: number;
}

export interface ValuesCommitment {
  id: string;
  habitId: string;
  habitName?: string;
  valueDomain: ValueDomain;
  underlyingWhyStatement: string;
  vciScore: number; // 0.10 - 1.00
  createdAt: string;
  updatedAt: string;
}

export interface DefusionAirlockLog {
  id: string;
  habitId: string;
  stickyThoughtContent: string;
  defusionTechnique: DefusionMetaphorType | string;
  willingnessPre: number; // 0 - 10
  willingnessPost: number; // 0 - 10
  avoidanceIntensity: number; // 1 - 5
  committedActionTaken: boolean;
  pranaEarned: number;
  timestamp: string;
}

export interface HexaflexPillarScore {
  pillar: HexaflexPillar;
  score: number; // 0.0 - 1.0
  nameTh: string;
  descriptionTh: string;
  status: 'emerging' | 'developing' | 'resilient' | 'mastered';
}

export interface HexaflexRadarData {
  pillars: HexaflexPillarScore[];
  overallFlexibilityIndex: number; // 0.0 - 1.0
  flexibilityTierTh: string;
  primaryGrowthEdge: HexaflexPillar;
  primaryStrength: HexaflexPillar;
}

export interface HexaflexProfile {
  willingnessScore: number; // 0.05 - 1.00
  valuesCongruencyIndex: number; // 0.10 - 1.00
  dominantAvoidancePatternTh: string;
  activeValueDomain: ValueDomain;
  actionProbability: number; // 0.01 - 0.99
  recommendationTh: string;
}

// ============================================================================
// Mathematical Functions & ACT Algorithms
// ============================================================================

/**
 * Standard Sigmoid Activation Function
 */
export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/**
 * Calculates the Discomfort-Willingness Dial Score (\Psi_willingness \in [0.05, 1.00]).
 * Quantifies the user's voluntary capacity to welcome and make space for unpleasant somatic feelings
 * (anxiety, fatigue, boredom, resistance) without acting on the escape urge.
 *
 * Formula:
 * \Psi_willingness = \sigma\left( \frac{W_dial - \alpha \cdot E_avoidance + \beta \cdot D_defusion}{\tau} \right)
 *
 * @param dial 0 to 10 user chosen willingness setting
 * @param avoidanceIntensity 1 to 5 subjective intensity of avoidance urge (default: 3)
 * @param defusionScore 1 to 5 metacognitive defusion clarity (default: 3)
 * @param alpha Avoidance penalty weight (default: 0.8)
 * @param beta Defusion leverage weight (default: 0.6)
 * @param tau Thermal smoothing constant (default: 2.0)
 */
export function calculateWillingness(
  dial: number,
  avoidanceIntensity: number = 3,
  defusionScore: number = 3,
  alpha: number = 0.8,
  beta: number = 0.6,
  tau: number = 2.0
): number {
  const clampedDial = Math.max(0, Math.min(10, dial));
  const clampedAvoidance = Math.max(1, Math.min(5, avoidanceIntensity));
  const clampedDefusion = Math.max(1, Math.min(5, defusionScore));

  // Normalized shift centered at dial = 5
  const rawZ = (clampedDial - 5 - alpha * (clampedAvoidance - 3) + beta * (clampedDefusion - 3)) / tau;
  const rawScore = sigmoid(rawZ);

  // Clamp strictly between 0.05 and 1.00
  return Math.max(0.05, Math.min(1.0, Math.round(rawScore * 1000) / 1000));
}

/**
 * Computes Cosine Similarity between two n-dimensional vectors
 */
export function calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) return 0.5;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0.5;

  const sim = dotProduct / denominator;
  // Normalized to [0, 1]
  return Math.max(0, Math.min(1, (sim + 1) / 2));
}

/**
 * Standard 5-dimensional canonical value vectors
 * Dimensions: [Vitality, Mastery, Connection, Integrity, Tranquility]
 */
export function getValueDomainVector(domain: ValueDomain): number[] {
  switch (domain) {
    case 'vitality_health':
      return [1.0, 0.2, 0.2, 0.3, 0.5];
    case 'mastery_growth':
      return [0.3, 1.0, 0.2, 0.6, 0.2];
    case 'authentic_connection':
      return [0.2, 0.2, 1.0, 0.5, 0.4];
    case 'courage_integrity':
      return [0.3, 0.5, 0.4, 1.0, 0.3];
    case 'inner_tranquility':
      return [0.5, 0.2, 0.3, 0.3, 1.0];
    default:
      return [0.5, 0.5, 0.5, 0.5, 0.5];
  }
}

/**
 * Standard category to value feature vector heuristic
 */
export function getHabitCategoryVector(categoryOrName: string): number[] {
  const lower = categoryOrName.toLowerCase();
  if (lower.includes('health') || lower.includes('ออกกำลัง') || lower.includes('นอน') || lower.includes('ฟิตเนส') || lower.includes('กิน')) {
    return [0.95, 0.3, 0.2, 0.3, 0.4];
  }
  if (lower.includes('learn') || lower.includes('อ่าน') || lower.includes('โค้ด') || lower.includes('study') || lower.includes('งาน')) {
    return [0.2, 0.95, 0.2, 0.5, 0.3];
  }
  if (lower.includes('social') || lower.includes('เพื่อน') || lower.includes('ครอบครัว') || lower.includes('แฟน') || lower.includes('คุย')) {
    return [0.2, 0.2, 0.95, 0.4, 0.4];
  }
  if (lower.includes('meditat') || lower.includes('สมาธิ') || lower.includes('สงบ') || lower.includes('peace') || lower.includes('เดินเล่น')) {
    return [0.4, 0.2, 0.3, 0.3, 0.95];
  }
  if (lower.includes('เงิน') || lower.includes('ซื่อสัตย์') || lower.includes('ระเบียบ') || lower.includes('duty')) {
    return [0.3, 0.4, 0.3, 0.95, 0.3];
  }
  // Default balanced vector
  return [0.5, 0.5, 0.5, 0.5, 0.5];
}

/**
 * Calculates Values Congruency Index (VCI \in [0.10, 1.00]).
 * Measures the alignment between daily habit behavior and deep intrinsic life values.
 */
export function calculateValuesCongruencyIndex(
  habitVector: number[],
  valuesVector: number[]
): number {
  const rawSimilarity = calculateCosineSimilarity(habitVector, valuesVector);
  // Transform and scale gracefully to [0.10, 1.00]
  const vci = 0.1 + 0.9 * rawSimilarity;
  return Math.max(0.1, Math.min(1.0, Math.round(vci * 1000) / 1000));
}

/**
 * Computes Committed Action Probability (P(Action) \in [0.01, 0.99]).
 *
 * Formula:
 * P(Action) = \sigma\left( \kappa \cdot \left[ VCI \cdot \Psi_willingness - \frac{FI}{5.0} \right] \right)
 *
 * @param vci Values Congruency Index [0.10, 1.00]
 * @param willingness Willingness Score [0.05, 1.00]
 * @param frictionIndex Environmental Friction Index [1.0, 5.0] (default: 2.5)
 * @param kappa Logistic slope sensitivity (default: 4.0)
 */
export function calculateCommittedActionProbability(
  vci: number,
  willingness: number,
  frictionIndex: number = 2.5,
  kappa: number = 4.0
): number {
  const clampedVci = Math.max(0.1, Math.min(1.0, vci));
  const clampedWillingness = Math.max(0.05, Math.min(1.0, willingness));
  const clampedFriction = Math.max(1.0, Math.min(5.0, frictionIndex));

  // Friction penalty in [0.2, 1.0]
  const frictionPenalty = clampedFriction / 5.0;

  // Values & Willingness synergy
  const netDrive = clampedVci * clampedWillingness - (frictionPenalty - 0.5);
  const prob = sigmoid(kappa * netDrive);

  return Math.max(0.01, Math.min(0.99, Math.round(prob * 1000) / 1000));
}

// ============================================================================
// Cognitive Defusion Airlock Engine & Exercises
// ============================================================================

/**
 * 3-Stage Cognitive Defusion Text Transformer:
 * Stage 0: Direct Cognitive Fusion ("I am too tired to exercise")
 * Stage 1: Metacognitive Distance ("I notice that I am having the thought that I am too tired to exercise")
 * Stage 2: Self-As-Context Sky Perspective ("My brain is offering the temporary verbal weather: 'I am too tired', while I hold space for what matters.")
 */
export function defusionTextReframing(stickyThought: string): {
  original: string;
  defusedStage1: string;
  defusedStage2: string;
  valuesInquiryTh: string;
} {
  const trimmed = stickyThought.trim() || 'ฉันเหนื่อยเกินไปและไม่มีอารมณ์ทำ';

  return {
    original: trimmed,
    defusedStage1: `ฉันกำลังสังเกตเห็นว่า ฉันมีความคิดว่า "${trimmed}"`,
    defusedStage2: `สมองของฉันกำลังส่งสัญญาณคำพูดว่า "${trimmed}" เหมือนเมฆที่ลอยผ่านท้องฟ้า แต่ตัวฉันคือผืนฟ้าที่กว้างใหญ่พอจะโอบรับมันได้`,
    valuesInquiryTh: 'ถ้าฉันยอมให้อารมณ์นี้อยู่ตรงนี้ได้ สิ่งที่มีคุณค่าที่สุดที่ฉันอยากทำในอีก 2 นาทีข้างหน้าคืออะไร?'
  };
}

/**
 * Prebuilt 30-Second Cognitive Defusion Airlock Exercises
 */
export function getPrebuiltDefusionAirlockExercises(): DefusionAirlockExercise[] {
  return [
    {
      id: 'leaves_on_stream',
      nameTh: 'ใบไม้ลอยบนสายธาร (Leaves on a Stream)',
      metaphorType: 'leaves_on_stream',
      durationSeconds: 30,
      icon: '🍃',
      taglineTh: 'มองความคิดลอยผ่านไปตามกระแสน้ำ โดยไม่ต้องกระโดดลงไปขวางหรือว่ายตาม',
      scriptTh: [
        'จินตนาการว่าคุณกำลังนั่งอยู่ริมลำธารอันเงียบสงบในป่าใหญ่ น้ำใสไหลรินอย่างช้าๆ',
        'เมื่อความคิดหรือความอึดอัดผุดขึ้นมา ให้หยิบความคิดนั้นวางลงบนใบไม้ใบหนึ่งอย่างเบามือ',
        'เฝ้ามองใบไม้นั้นค่อยๆ ลอยไปตามกระแสน้ำ... ไม่ต้องพยายามผลักไส และไม่ต้องเร่งให้มันไปเร็วขึ้น',
        'หากมีความคิดใหม่เกิดขึ้นมาอีก เพียงวางมันลงบนใบไม้อีกใบ แล้วปล่อยให้สายธารพามันไปตามธรรมชาติ'
      ],
      pranaReward: 20
    },
    {
      id: 'passengers_on_bus',
      nameTh: 'ผู้โดยสารขี้โวยวายบนรถบัส (Passengers on a Bus)',
      metaphorType: 'passengers_on_bus',
      durationSeconds: 35,
      icon: '🚌',
      taglineTh: 'คุณคือคนขับรถบัสที่มุ่งหน้าสู่เป้าหมาย ความคิดลบคือผู้โดยสารที่ตะโกนอยู่ข้างหลัง',
      scriptTh: [
        'คุณกำลังขับรถบัสคันหนึ่งมุ่งหน้าไปยังเมืองแห่งคุณค่าของคุณ',
        'ความคิดว่า "ขี้เกียจ", "ทำไม่ได้", "ไว้พรุ่งนี้เถอะ" เปรียบเหมือนผู้โดยสารหน้าตาน่ากลัวที่เดินมาตะโกนใส่คุณ',
        'พวกเขามีสิทธิ์ตะโกนและส่งเสียงดังได้ แต่พวกเขา "ไม่มีสิทธิ์จับพวงมาลัย"',
        'สูดลมหายใจลึกๆ ยิ้มรับเสียงตะโกนนั้น แล้วหันกลับมาจับพวงมาลัย ขับเคลื่อนรถบัสก้าวไปข้างหน้าอีก 1 เมตร'
      ],
      pranaReward: 25
    },
    {
      id: 'radio_doom_gloom',
      nameTh: 'สถานีวิทยุความกังวล 24 ชั่วโมง (Radio Doom & Gloom)',
      metaphorType: 'radio_doom_gloom',
      durationSeconds: 25,
      icon: '📻',
      taglineTh: 'สมองเปิดรายการเตือนภัยเป็นพื้นหลัง คุณไม่จำเป็นต้องปิด แค่ทำสิ่งที่สำคัญต่อไป',
      scriptTh: [
        'รับรู้ว่าสมองของมนุษย์ถูกวิวัฒนาการมาให้เป็นสถานีวิทยุ "Radio Doom & Gloom" ที่คอยพยากรณ์ความเหนื่อยยากตลอด 24 ชั่วโมง',
        'ขอบคุณสมองของคุณในใจ: "ขอบคุณนะที่คอยพยายามปกป้องฉันจากความเหนื่อย"',
        'ปล่อยให้วิทยุนั้นเปิดคลอเบาๆ ในห้อง ไม่ต้องเถียงกับผู้ดำเนินรายการ',
        'แล้วค่อยๆ หยิบอุปกรณ์เริ่มลงมือทำก้าวแรกอย่างสงบ'
      ],
      pranaReward: 18
    },
    {
      id: 'name_the_story',
      nameTh: 'ตั้งชื่อให้เรื่องเล่าในหัว (Naming the Story)',
      metaphorType: 'name_the_story',
      durationSeconds: 20,
      icon: '📖',
      taglineTh: 'รู้ทันละครเรื่องเดิมที่สมองนำกลับมาฉายซ้ำ',
      scriptTh: [
        'สังเกตความคิดต้านทานที่กำลังเกิดขึ้นในขณะนี้',
        'ลองตั้งชื่อบทละครสั้นๆ ให้มัน เช่น "อ๋อ นี่คือซีรีส์เรื่อง \'ฉันยังไม่พร้อม\' ซีซั่น 5 อีกแล้วสินะ"',
        'เมื่อเราตั้งชื่อให้มันได้ เราจะไม่ได้เป็นตัวละครที่กำลังจมอยู่ในเรื่องเล่า แต่กลายเป็นผู้ชมที่นั่งดูอยู่อย่างมีสติ',
        'ทักทายเรื่องเล่านั้น แล้วเลือกก้าวเท้าเข้าสู่การลงมือทำจริง'
      ],
      pranaReward: 15
    }
  ];
}

export function getDefusionExerciseById(id: string): DefusionAirlockExercise | undefined {
  return getPrebuiltDefusionAirlockExercises().find((ex) => ex.id === id);
}

// ============================================================================
// Hexaflex 6-Pillar Radar Assessment
// ============================================================================

/**
 * Assesses the user's 6 Hexaflex pillars dynamically based on logs, commitments, and check-in history.
 */
export function assessHexaflexPillars(
  logs: DefusionAirlockLog[],
  commitments: ValuesCommitment[],
  recentCheckinsCount: number = 5
): HexaflexRadarData {
  // 1. Cognitive Defusion score: ratio of defusion exercises completed and improvement in willingness
  const defusionCount = logs.length;
  let defusionImprovementSum = 0;
  for (const log of logs) {
    defusionImprovementSum += Math.max(0, log.willingnessPost - log.willingnessPre);
  }
  const avgImprovement = defusionCount > 0 ? defusionImprovementSum / defusionCount : 1.5;
  const defusionScore = Math.min(1.0, Math.max(0.2, (defusionCount * 0.15) + (avgImprovement / 10) * 0.5));

  // 2. Experiential Acceptance score: average post-willingness rating
  let willingnessSum = 0;
  for (const log of logs) {
    willingnessSum += log.willingnessPost;
  }
  const avgWillingness = defusionCount > 0 ? willingnessSum / defusionCount : 5.0;
  const acceptanceScore = Math.min(1.0, Math.max(0.15, avgWillingness / 10));

  // 3. Present Moment Contact: based on consistency of recent logs within last 7 days
  const presentScore = Math.min(1.0, Math.max(0.25, 0.4 + (recentCheckinsCount / 10) * 0.5));

  // 4. Self as Context: defusion diversity across different metaphor types
  const uniqueTechniques = new Set(logs.map((l) => l.defusionTechnique)).size;
  const selfContextScore = Math.min(1.0, Math.max(0.2, 0.3 + (uniqueTechniques / 4) * 0.6));

  // 5. Core Values: based on values commitments configured and average VCI
  const commitCount = commitments.length;
  let vciSum = 0;
  for (const c of commitments) {
    vciSum += c.vciScore;
  }
  const avgVci = commitCount > 0 ? vciSum / commitCount : 0.45;
  const valuesScore = Math.min(1.0, Math.max(0.2, (Math.min(commitCount, 5) / 5) * 0.4 + avgVci * 0.6));

  // 6. Committed Action: percentage of defusion logs that translated into taken action
  let actionsTakenCount = 0;
  for (const log of logs) {
    if (log.committedActionTaken) actionsTakenCount++;
  }
  const actionRate = defusionCount > 0 ? actionsTakenCount / defusionCount : 0.5;
  const committedActionScore = Math.min(1.0, Math.max(0.2, actionRate * 0.8 + (recentCheckinsCount > 0 ? 0.2 : 0)));

  const pillars: HexaflexPillarScore[] = [
    {
      pillar: 'cognitive_defusion',
      score: Math.round(defusionScore * 100) / 100,
      nameTh: 'การถอยห่างจากความคิด (Defusion)',
      descriptionTh: 'ความสามารถในการมองความคิดเป็นเพียงเหตุการณ์ทางภาษาชั่วคราว ไม่ใช่ความจริงสัมบูรณ์',
      status: getPillarStatus(defusionScore)
    },
    {
      pillar: 'experiential_acceptance',
      score: Math.round(acceptanceScore * 100) / 100,
      nameTh: 'การยอมรับและโอบกอดอารมณ์ (Acceptance)',
      descriptionTh: 'การเปิดพื้นที่ให้ความอึดอัด ความเหนื่อย และความวิตกกังวลอยู่ได้โดยไม่พยายามหลบหนี',
      status: getPillarStatus(acceptanceScore)
    },
    {
      pillar: 'present_moment_contact',
      score: Math.round(presentScore * 100) / 100,
      nameTh: 'การหยั่งรากอยู่กับปัจจุบัน (Present Moment)',
      descriptionTh: 'การเชื่อมโยงความรู้สึกกับร่างกายและประสาทสัมผัสในที่นี้และเดี๋ยวนี้อย่างยืดหยุ่น',
      status: getPillarStatus(presentScore)
    },
    {
      pillar: 'self_as_context',
      score: Math.round(selfContextScore * 100) / 100,
      nameTh: 'ตัวตนผู้สังเกตการณ์ดุจผืนฟ้า (Self-as-Context)',
      descriptionTh: 'การรับรู้ตนเองเป็นภาชนะหรือผืนฟ้าที่โอบอุ้มสภาพอากาศทางอารมณ์อันแปรปรวน',
      status: getPillarStatus(selfContextScore)
    },
    {
      pillar: 'core_values',
      score: Math.round(valuesScore * 100) / 100,
      nameTh: 'เข็มทิศคุณค่าภายใน (Core Values)',
      descriptionTh: 'ความชัดเจนในหลักการและคุณค่าที่ต้องการใช้เป็นแนวทางในการดำเนินชีวิต',
      status: getPillarStatus(valuesScore)
    },
    {
      pillar: 'committed_action',
      score: Math.round(committedActionScore * 100) / 100,
      nameTh: 'การลงมือทำตามคุณค่าอย่างมุ่งมั่น (Committed Action)',
      descriptionTh: 'การก้าวเดินไปข้างหน้าในทิศทางของคุณค่าแม้จะมีอุปสรรคและความคิดขวางกั้น',
      status: getPillarStatus(committedActionScore)
    }
  ];

  const totalScore = pillars.reduce((sum, p) => sum + p.score, 0);
  const overallFlexibilityIndex = Math.round((totalScore / 6) * 100) / 100;

  // Sort to find primary strength and growth edge
  const sortedPillars = [...pillars].sort((a, b) => b.score - a.score);
  const primaryStrength = sortedPillars[0].pillar;
  const primaryGrowthEdge = sortedPillars[sortedPillars.length - 1].pillar;

  let flexibilityTierTh = 'กำลังบ่มเพาะความยืดหยุ่น (Developing)';
  if (overallFlexibilityIndex >= 0.8) {
    flexibilityTierTh = 'ความยืดหยุ่นทางจิตวิทยาขั้นสูง (Psychologically Resilient)';
  } else if (overallFlexibilityIndex >= 0.6) {
    flexibilityTierTh = 'สร้างภูมิคุ้มกันใจมั่นคง (Grounded Flexibility)';
  } else if (overallFlexibilityIndex < 0.4) {
    flexibilityTierTh = 'เริ่มต้นสร้างเกราะใจ (Emerging Flexibility)';
  }

  return {
    pillars,
    overallFlexibilityIndex,
    flexibilityTierTh,
    primaryGrowthEdge,
    primaryStrength
  };
}

function getPillarStatus(score: number): 'emerging' | 'developing' | 'resilient' | 'mastered' {
  if (score >= 0.85) return 'mastered';
  if (score >= 0.65) return 'resilient';
  if (score >= 0.45) return 'developing';
  return 'emerging';
}

/**
 * Generates an aggregated Hexaflex profile for a specific habit context.
 */
export function generateHexaflexProfile(
  willingnessDial: number,
  avoidanceIntensity: number,
  defusionScore: number,
  habitId: string,
  commitments: ValuesCommitment[],
  frictionIndex: number = 2.5
): HexaflexProfile {
  const willingnessScore = calculateWillingness(willingnessDial, avoidanceIntensity, defusionScore);

  const matchedCommitment = commitments.find((c) => c.habitId === habitId);
  const activeValueDomain = matchedCommitment ? matchedCommitment.valueDomain : 'vitality_health';
  const valuesCongruencyIndex = matchedCommitment ? matchedCommitment.vciScore : 0.75;

  const actionProbability = calculateCommittedActionProbability(
    valuesCongruencyIndex,
    willingnessScore,
    frictionIndex
  );

  let dominantAvoidancePatternTh = 'ความเหนื่อยล้าทางสรีระและแรงต้านการเริ่มต้น';
  if (avoidanceIntensity >= 4) {
    dominantAvoidancePatternTh = 'ความรู้สึกติดกับดักทางความคิดและกลัวความไม่สมบูรณ์แบบ';
  } else if (willingnessDial <= 3) {
    dominantAvoidancePatternTh = 'การพยายามกดข่มอารมณ์ความอึดอัดจนนำไปสู่การผลัดวันประกันพรุ่ง';
  }

  let recommendationTh = 'เปิดรับความอึดอัดนี้อีกนิด หายใจเข้าลึกๆ แล้วลงมือทำเพียง 2 นาทีแรกตามคุณค่า';
  if (actionProbability >= 0.8) {
    recommendationTh = 'สภาวะจิตใจพร้อมเต็มที่ ก้าวเข้าสู่การกระทำตามคุณค่าได้ทันที';
  } else if (actionProbability < 0.4) {
    recommendationTh = 'แนะนำให้เข้าสู่ห้องปรับความดันความคิด (30s Defusion Airlock) ก่อนเพื่อปลดพันธนาการ';
  }

  return {
    willingnessScore,
    valuesCongruencyIndex,
    dominantAvoidancePatternTh,
    activeValueDomain,
    actionProbability,
    recommendationTh
  };
}

// ============================================================================
// UI Metadata & Helper Descriptions
// ============================================================================

export function getValueDomainMetadata(domain: ValueDomain): {
  titleTh: string;
  color: string;
  icon: string;
  descriptionTh: string;
} {
  switch (domain) {
    case 'vitality_health':
      return {
        titleTh: 'พลังชีวิต & สุขภาวะ (Vitality & Health)',
        color: '#10b981',
        icon: '🌱',
        descriptionTh: 'การเคารพร่างกาย การฟื้นฟูพลังงาน ความแข็งแกร่ง และการมีอายุยืนยาวอย่างมีคุณภาพ'
      };
    case 'mastery_growth':
      return {
        titleTh: 'ความเชี่ยวชาญ & การเรียนรู้ (Mastery & Growth)',
        color: '#3b82f6',
        icon: '📚',
        descriptionTh: 'การขัดเกลาทักษะ การขยายขอบเขตสติปัญญา ความประณีตในงาน และความมุ่งมั่นเติบโต'
      };
    case 'authentic_connection':
      return {
        titleTh: 'ความผูกพันแท้จริง (Authentic Connection)',
        color: '#ec4899',
        icon: '🤝',
        descriptionTh: 'ความรัก ความเมตตา ความเข้าอกเข้าใจ และการมีปฏิสัมพันธ์ที่ลึกซึ้งจริงใจกับผู้อื่น'
      };
    case 'courage_integrity':
      return {
        titleTh: 'ความกล้าหาญ & สัจจะ (Courage & Integrity)',
        color: '#f59e0b',
        icon: '🛡️',
        descriptionTh: 'การยึดมั่นในความถูกต้อง ความซื่อสัตย์ และความกล้าที่จะทำสิ่งที่ควรทำแม้จะยากลำบาก'
      };
    case 'inner_tranquility':
      return {
        titleTh: 'ความสงบภายใน & สติ (Inner Tranquility)',
        color: '#8b5cf6',
        icon: '🪷',
        descriptionTh: 'สันติภาพในจิตใจ การรู้เท่าทันอารมณ์ การไม่ถูกครอบงำด้วยสิ่งเร้าภายนอก'
      };
  }
}

export function formatHexaflexPillarName(pillar: HexaflexPillar): {
  nameTh: string;
  descriptionTh: string;
} {
  switch (pillar) {
    case 'cognitive_defusion':
      return {
        nameTh: 'การถอยห่างจากความคิด (Defusion)',
        descriptionTh: 'มองความคิดเป็นแค่ภาษาและเสียง ไม่ใช่คำสั่งที่ต้องเชื่อฟัง'
      };
    case 'experiential_acceptance':
      return {
        nameTh: 'การยอมรับอย่างเปิดกว้าง (Acceptance)',
        descriptionTh: 'ยินดีที่จะเผชิญหน้ากับความรู้สึกไม่สบายเพื่อแลกกับการทำสิ่งที่สำคัญ'
      };
    case 'present_moment_contact':
      return {
        nameTh: 'อยู่กับปัจจุบันขณะ (Present Moment)',
        descriptionTh: 'จิตจดจ่ออยู่กับสิ่งที่เกิดขึ้นรอบตัวและในร่างกาย ณ วินาทีนี้'
      };
    case 'self_as_context':
      return {
        nameTh: 'ตัวตนผู้สังเกตการณ์ (Self-as-Context)',
        descriptionTh: 'คุณคือท้องฟ้า ความคิดและความรู้สึกคือเมฆฝนที่พัดผ่านไป'
      };
    case 'core_values':
      return {
        nameTh: 'คุณค่าหลักในชีวิต (Core Values)',
        descriptionTh: 'สิ่งที่มีความหมายอย่างแท้จริงและเป็นทิศทางนำทางชีวิต'
      };
    case 'committed_action':
      return {
        nameTh: 'การกระทำที่มุ่งมั่น (Committed Action)',
        descriptionTh: 'ก้าวไปข้างหน้าอย่างหนักแน่นเพื่อคุณค่า แม้จะรู้สึกอึดอัดก็ตาม'
      };
  }
}
