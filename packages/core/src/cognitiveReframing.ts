/**
 * Cognitive Reframing, Socratic Micro-Journaling & Affective Distortion Defusion Engine
 * Sprint 56: Socratic Habit Mirror, Emotional Agility & Thought Distortion Defusion Protocol
 *
 * Reverse-Engineered Benchmarks & Theoretical Grounding:
 * - Aaron Beck & David Burns (CBT): 5 Core Cognitive Distortions that hijack executive adherence.
 * - Dr. Susan David (Emotional Agility): Emotional defusion vs. emotional suppression or rumination.
 * - Dr. Judson Brewer (The Craving Mind): Replacing habit resistance loops with curious awareness.
 * - Noom Cognitive Psychology Curriculum: Moving from clinical text walls to 45-second micro-interventions.
 * - Fabulous Reflection Rituals: Streamlining long-form journaling into 1-tap structured Socratic questions.
 * - Stoic / CBT Thought Diary: Binding cognitive reframing directly to habit check-in blockers.
 */

export type CognitiveDistortion =
  | 'all_or_nothing'
  | 'catastrophizing'
  | 'emotional_reasoning'
  | 'should_statement'
  | 'discounting_positive';

export interface SocraticPromptTemplate {
  distortion: CognitiveDistortion;
  distortionLabel: string;
  description: string;
  icon: string;
  identifyingQuestion: string;
  socraticReframingPrompts: string[];
  evidenceCheckQuestion: string;
  defaultMicroAction: string;
  wisdomXpBase: number;
  weight: number;
}

export interface CognitiveReflectionLog {
  id: string;
  habitId: string;
  habitName: string;
  distortion: CognitiveDistortion;
  automaticThought: string;
  reframedThought: string;
  chosenMicroAction: string;
  wisdomXpAwarded: number;
  completedAt: string;
  resistanceScoreBefore: number;
  selfEfficacyBoost: number;
}

export interface InterventionRecommendation {
  shouldIntervene: boolean;
  resistanceScore: number;
  reason: string;
  recommendedDistortion: CognitiveDistortion;
  suggestedPrompt: string;
}

export interface ReflectionAggregateStats {
  totalReflections: number;
  totalWisdomXp: number;
  topDistortion: CognitiveDistortion | null;
  distortionBreakdown: Record<CognitiveDistortion, number>;
  averageSelfEfficacyBoost: number;
}

/**
 * Curated Socratic Templates for the 5 Primary Cognitive Distortions
 */
export const SOCRATIC_TEMPLATES: Record<CognitiveDistortion, SocraticPromptTemplate> = {
  all_or_nothing: {
    distortion: 'all_or_nothing',
    distortionLabel: 'All-or-Nothing Trap (ความคิดแบบขาว-ดำ)',
    description: 'มองว่าถ้าทำไม่ครบ 100% หรือมีเวลาไม่พอ ทำไปก็ไม่มีประโยชน์ ไร้ค่า',
    icon: '⚖️',
    identifyingQuestion: 'คุณกำลังรู้สึกว่าถ้าทำไม่สมบูรณ์แบบ ก็ไม่อยากทำเลยใช่ไหม?',
    socraticReframingPrompts: [
      'ความสม่ำเสมอของตัวตน (Identity) สำคัญกว่าปริมาณในวันเดียว แม้ทำแค่ 2 นาทีก็ชนะแล้ว',
      'การทำ 1% ดีกว่า 0% มหาศาล — 0.01 ยังคงทำให้สมองจำวงจรนิสัยได้',
      'ลดระดับจากขั้นเต็มสู่ Minimum Viable Action เพื่อรักษาโมเมนตัม',
    ],
    evidenceCheckQuestion: 'มีหลักฐานอะไรที่ยืนยันว่าการลงมือทำเพียงเล็กน้อยนั้นไร้ค่า?',
    defaultMicroAction: 'ทำเพียง 2 นาทีหรือทำเวอร์ชันเล็กที่สุด (Micro-dose) แล้วอนุญาตให้หยุดได้ทันที',
    wisdomXpBase: 40,
    weight: 1.3,
  },
  catastrophizing: {
    distortion: 'catastrophizing',
    distortionLabel: 'Catastrophizing (คาดการณ์แง่ร้ายเกินจริง)',
    description: 'จินตนาการว่าการเริ่มต้นทำนิสัยนี้จะทรมาน เหนื่อยเจ็บปวด หรือยากเกินจะรับไหว',
    icon: '🌪️',
    identifyingQuestion: 'คุณกำลังกลัวความเหนื่อยล้าหรือความยากลำบากที่ยังไม่เกิดขึ้นจริงอยู่หรือไม่?',
    socraticReframingPrompts: [
      'ความทุกข์ที่คาดเดาไว้มักรุนแรงกว่าความเป็นจริงเมื่อเริ่มลงมือทำเสมอ (Affective Forecasting Error)',
      'สมองแค่ส่งสัญญาณต้านทานชั่วคราว เมื่อเริ่มทำ 60 วินาทีแรก แรงต้านจะลดลงทันที',
      'เราไม่ได้ต้องทำทั้งหมดในคราวเดียว แค่เริ่มก้าวแรกเท่านั้น',
    ],
    evidenceCheckQuestion: 'ในอดีต เวลาที่คุณเริ่มทำจริง มันแย่และทรมานเหมือนที่กังวลไว้ล่วงหน้าหรือไม่?',
    defaultMicroAction: 'ตั้งนาฬิกาจับเวลา 3 นาที โฟกัสเฉพาะก้าวแรกโดยไม่คิดถึงผลลัพธ์สุดท้าย',
    wisdomXpBase: 45,
    weight: 1.4,
  },
  emotional_reasoning: {
    distortion: 'emotional_reasoning',
    distortionLabel: 'Emotional Reasoning (เอาอารมณ์ชั่วคราวตัดสินความจริง)',
    description: 'รู้สึกขี้เกียจหรือไม่พร้อม จึงสรุปว่าตัวเองไม่เหมาะหรือไม่มีวินัย',
    icon: '🌊',
    identifyingQuestion: 'คุณกำลังใช้อารมณ์เหนื่อย/ไม่อยากทำ มาเป็นข้อพิสูจน์ว่าคุณทำไม่ได้ใช่ไหม?',
    socraticReframingPrompts: [
      'อารมณ์คือสภาพอากาศ แต่วินัยคือการกางร่ม — ไม่จำเป็นต้องรู้สึกอยากทำก่อนจึงจะลงมือทำได้',
      'ความรู้สึกไม่อยากทำเป็นเรื่องปกติของสิ่งมีชีวิต ไม่ได้แปลว่าเราขาดวินัย',
      'Action นำไปสู่ Motivation เสมอ การขยับร่างกายก่อนจะจุดประกายอารมณ์ตามมา',
    ],
    evidenceCheckQuestion: 'ความรู้สึกไม่อยากทำตอนนี้ สะท้อนขีดความสามารถที่แท้จริงของคุณจริงหรือ?',
    defaultMicroAction: 'ขยับร่างกายเบาๆ 30 วินาที หรือดื่มน้ำ 1 แก้วเพื่อเปลี่ยนสถานะประสาทสัมผัส',
    wisdomXpBase: 35,
    weight: 1.2,
  },
  should_statement: {
    distortion: 'should_statement',
    distortionLabel: 'Rigid Should / Must (กับดักคำว่า "ต้อง/ควรจะ")',
    description: 'กดดันตัวเองด้วยกฎเกณฑ์ที่เข้มงวดเกินไป ("ฉันต้องไม่เหนื่อย", "ฉันต้องเป๊ะตลอด")',
    icon: '⛓️',
    identifyingQuestion: 'คุณกำลังโบยตีตัวเองด้วยคำว่า "ต้องทำให้ได้" จนเกิดความเครียดและต่อต้านใช่ไหม?',
    socraticReframingPrompts: [
      'เปลี่ยนจาก "ฉันต้องทำ" เป็น "ฉันเลือกที่จะดูแลตัวเองด้วยการทำสิ่งนี้"',
      'ความยืดหยุ่นไม่ใช่ความล้มเหลว ต้นไผ่ที่ลู่ลมยืนหยัดได้นานกว่าต้นไม้ที่แข็งกระด้าง',
      'อนุญาตให้ตัวเองเป็นมนุษย์ที่มีวันที่พลังงานต่ำได้',
    ],
    evidenceCheckQuestion: 'การกดดันตัวเองด้วยคำว่า "ต้อง" ช่วยให้ทำได้ง่ายขึ้น หรือทำให้ต่อต้านมากขึ้น?',
    defaultMicroAction: 'ปลดปล่อยความสมบูรณ์แบบ เลือกทำในเวอร์ชันที่ผ่อนคลายและใจดีกับตัวเองที่สุด',
    wisdomXpBase: 38,
    weight: 1.25,
  },
  discounting_positive: {
    distortion: 'discounting_positive',
    distortionLabel: 'Discounting the Positive (ด้อยค่าความสำเร็จที่ผ่านมา)',
    description: 'มองข้ามความพยายามหรือชัยชนะเล็กๆ ในอดีต คิดว่า "ใครๆ ก็ทำได้ แค่นี้ไม่นับ"',
    icon: '📉',
    identifyingQuestion: 'คุณกำลังบอกตัวเองว่าความพยายามที่ผ่านมาไม่มีความหมายอยู่ใช่ไหม?',
    socraticReframingPrompts: [
      'ชัยชนะเล็กๆ (Micro-wins) รวมกันคือฐานรากของความสำเร็จที่ยิ่งใหญ่',
      'การมาปรากฏตัวในวันที่ไม่อยากมา คือเครื่องพิสูจน์ความแข็งแกร่งที่แท้จริง',
      'สมองต้องการความรู้สึกสำเร็จ (Dopamine of Completion) เพื่อสร้างความจำระยะยาว',
    ],
    evidenceCheckQuestion: 'ถ้าเพื่อนสนิททำได้เท่าที่คุณทำ คุณจะมองว่าเขาไร้ค่าหรือไม่?',
    defaultMicroAction: 'จดบันทึก 1 ชัยชนะเล็กๆ ของวันนี้ และกล่าวขอบคุณตัวเองที่ยังคงพยายาม',
    wisdomXpBase: 36,
    weight: 1.15,
  },
};

/**
 * Computes the Habit Resistance Index: R_cog in [0, 1.0]
 * R_cog(H) = clamp(0.35 * (N_defer / 3) + 0.40 * (I_strain / 10) + 0.25 * (1 - Score_ans), 0, 1.0)
 */
export function computeHabitResistanceIndex(
  deferCount: number = 0,
  executiveDifficulty: number = 5,
  autonomicRecoveryScore?: number
): number {
  const normDefer = Math.min(Math.max(deferCount, 0) / 3, 1.0);
  const normDifficulty = Math.min(Math.max(executiveDifficulty, 1) / 10, 1.0);

  // Normalize autonomic recovery score (accepts 0-1 or 0-100)
  let normRecovery = 0.5; // Neutral default
  if (autonomicRecoveryScore !== undefined) {
    normRecovery = autonomicRecoveryScore > 1 ? autonomicRecoveryScore / 100 : autonomicRecoveryScore;
    normRecovery = Math.min(Math.max(normRecovery, 0), 1.0);
  }

  const raw = 0.35 * normDefer + 0.40 * normDifficulty + 0.25 * (1.0 - normRecovery);
  return Number(Math.min(Math.max(raw, 0), 1.0).toFixed(3));
}

/**
 * Calculates Wisdom XP based on cognitive distortion severity, base XP, and depth of reframing
 */
export function calculateWisdomXp(
  distortion: CognitiveDistortion,
  customThoughtLength: number = 0
): number {
  const template = SOCRATIC_TEMPLATES[distortion];
  const base = template.wisdomXpBase;
  const weight = template.weight;

  // Depth bonus: length of custom reframing up to +15 XP
  const depthBonus = Math.min(Math.floor(customThoughtLength / 15), 15);
  return Math.round(base * weight + depthBonus);
}

/**
 * Computes Self-Efficacy Boost: Delta SE = omega_distortion * (1.0 + 0.5 * Depth_reframe)
 */
export function computeSelfEfficacyBoost(
  distortion: CognitiveDistortion,
  reframedThoughtLength: number = 0
): number {
  const template = SOCRATIC_TEMPLATES[distortion];
  const depthScore = Math.min(reframedThoughtLength / 60, 1.0);
  const boost = template.weight * (1.0 + 0.5 * depthScore);
  return Number(boost.toFixed(2));
}

/**
 * Retrieves template details for a given distortion
 */
export function getSocraticTemplate(distortion: CognitiveDistortion): SocraticPromptTemplate {
  return SOCRATIC_TEMPLATES[distortion];
}

/**
 * Returns all socratic templates in display order
 */
export function getAllSocraticTemplates(): SocraticPromptTemplate[] {
  return Object.values(SOCRATIC_TEMPLATES);
}

/**
 * Returns curated quick-reframe suggestions for instant 1-tap restructuring
 */
export function getCuratedQuickReframes(distortion: CognitiveDistortion): string[] {
  return SOCRATIC_TEMPLATES[distortion].socraticReframingPrompts;
}

/**
 * Detects whether an active habit warrants a Socratic Cognitive Reframing intervention
 */
export function detectRecommendedIntervention(
  habit: {
    id: string;
    name: string;
    deferCount?: number;
    difficulty?: number;
    lastSkippedReason?: string;
  },
  autonomicRecovery?: number
): InterventionRecommendation {
  const deferCount = habit.deferCount ?? 0;
  const difficulty = habit.difficulty ?? 5;
  const resistance = computeHabitResistanceIndex(deferCount, difficulty, autonomicRecovery);

  let recommendedDistortion: CognitiveDistortion = 'all_or_nothing';
  let reason = 'ระดับความต้านทานต่ำ อยู่ในเกณฑ์ปกติ';
  let shouldIntervene = false;

  if (resistance >= 0.55 || deferCount >= 2) {
    shouldIntervene = true;
    if (deferCount >= 2) {
      recommendedDistortion = 'all_or_nothing';
      reason = `เลื่อนทำนิสัยนี้แล้ว ${deferCount} ครั้ง เกิดภาวะต่อต้านเชิงอารมณ์`;
    } else if (difficulty >= 8) {
      recommendedDistortion = 'catastrophizing';
      reason = `ระดับความยาก ${difficulty}/10 กระตุ้นความกังวลความเหนื่อยล้าล่วงหน้า`;
    } else if (autonomicRecovery !== undefined && (autonomicRecovery < 40 || (autonomicRecovery <= 1 && autonomicRecovery < 0.4))) {
      recommendedDistortion = 'should_statement';
      reason = 'พลังงานสรีรวิทยาต่ำ แต่จิตใจยังคงกดดันด้วยกฎความสมบูรณ์แบบ';
    } else {
      recommendedDistortion = 'emotional_reasoning';
      reason = 'อารมณ์เหนื่อยล้าชั่วคราวครอบงำการตัดสินใจลงมือทำ';
    }
  }

  const template = SOCRATIC_TEMPLATES[recommendedDistortion];
  return {
    shouldIntervene,
    resistanceScore: resistance,
    reason,
    recommendedDistortion,
    suggestedPrompt: template.identifyingQuestion,
  };
}

/**
 * Factory to create and validate a completed Cognitive Reflection Log
 */
export function createCognitiveReflection(params: {
  id?: string;
  habitId: string;
  habitName: string;
  distortion: CognitiveDistortion;
  automaticThought: string;
  reframedThought: string;
  chosenMicroAction: string;
  deferCount?: number;
  difficulty?: number;
  autonomicRecovery?: number;
}): CognitiveReflectionLog {
  const resistanceBefore = computeHabitResistanceIndex(
    params.deferCount ?? 0,
    params.difficulty ?? 5,
    params.autonomicRecovery
  );

  const customLength = (params.automaticThought.length + params.reframedThought.length);
  const wisdomXp = calculateWisdomXp(params.distortion, customLength);
  const efficacyBoost = computeSelfEfficacyBoost(params.distortion, params.reframedThought.length);

  return {
    id: params.id ?? `refl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    habitId: params.habitId,
    habitName: params.habitName,
    distortion: params.distortion,
    automaticThought: params.automaticThought.trim(),
    reframedThought: params.reframedThought.trim(),
    chosenMicroAction: params.chosenMicroAction.trim(),
    wisdomXpAwarded: wisdomXp,
    completedAt: new Date().toISOString(),
    resistanceScoreBefore: resistanceBefore,
    selfEfficacyBoost: efficacyBoost,
  };
}

/**
 * Aggregates statistics across multiple reflection logs
 */
export function aggregateReflectionStats(
  logs: CognitiveReflectionLog[]
): ReflectionAggregateStats {
  if (!logs || logs.length === 0) {
    return {
      totalReflections: 0,
      totalWisdomXp: 0,
      topDistortion: null,
      distortionBreakdown: {
        all_or_nothing: 0,
        catastrophizing: 0,
        emotional_reasoning: 0,
        should_statement: 0,
        discounting_positive: 0,
      },
      averageSelfEfficacyBoost: 0,
    };
  }

  let totalWisdomXp = 0;
  let totalBoost = 0;
  const breakdown: Record<CognitiveDistortion, number> = {
    all_or_nothing: 0,
    catastrophizing: 0,
    emotional_reasoning: 0,
    should_statement: 0,
    discounting_positive: 0,
  };

  for (const log of logs) {
    totalWisdomXp += log.wisdomXpAwarded;
    totalBoost += log.selfEfficacyBoost;
    if (breakdown[log.distortion] !== undefined) {
      breakdown[log.distortion]++;
    }
  }

  let topDistortion: CognitiveDistortion | null = null;
  let maxCount = -1;
  for (const [key, count] of Object.entries(breakdown)) {
    if (count > maxCount) {
      maxCount = count;
      topDistortion = key as CognitiveDistortion;
    }
  }

  return {
    totalReflections: logs.length,
    totalWisdomXp,
    topDistortion,
    distortionBreakdown: breakdown,
    averageSelfEfficacyBoost: Number((totalBoost / logs.length).toFixed(2)),
  };
}
