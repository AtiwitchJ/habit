// packages/core/src/selfDetermination.ts
/**
 * Self-Determination Theory (SDT) Organismic Integration & Autonomous Volition Engine
 *
 * Grounded in:
 * - Edward L. Deci & Richard M. Ryan (2000, 2017) Self-Determination Theory (SDT)
 * - Organismic Integration Theory (OIT): The Self-Regulation Continuum
 * - Basic Psychological Needs Theory (BPNT): Autonomy, Competence, Relatedness
 * - Non-Coercive Autonomous Scaffolding & Introjected Guilt Neutralization
 */

export type MotivationRegulationType =
  | 'amotivation'   // Weight: -3 (Lack of intentionality, helplessness)
  | 'external'      // Weight: -2 (Salience of extrinsic rewards or punishments)
  | 'introjected'   // Weight: -1 (Ego-involvement, guilt, shame, pride, 'shoulds')
  | 'identified'    // Weight: +1 (Conscious valuing of activity, personal endorsement)
  | 'integrated'    // Weight: +2 (Congruence with deeply held values and identity)
  | 'intrinsic';    // Weight: +3 (Inherent interest, enjoyable flow, curiosity)

export const REGULATION_WEIGHTS: Record<MotivationRegulationType, number> = {
  amotivation: -3,
  external: -2,
  introjected: -1,
  identified: 1,
  integrated: 2,
  intrinsic: 3,
};

export type AutonomyTier =
  | 'coerced'     // RAI < -0.33 (Driven by external pressure or severe guilt)
  | 'ambivalent'  // -0.33 <= RAI < 0.20 (Driven by introjected duty or fragile pride)
  | 'autonomous'  // 0.20 <= RAI < 0.70 (Driven by conscious personal value)
  | 'integrated'; // RAI >= 0.70 (Deeply unified with identity & intrinsic flow)

export interface MotivationScoreMap {
  amotivation: number; // 0.0 - 1.0
  external: number;    // 0.0 - 1.0
  introjected: number; // 0.0 - 1.0
  identified: number;  // 0.0 - 1.0
  integrated: number;  // 0.0 - 1.0
  intrinsic: number;   // 0.0 - 1.0
}

export interface RelativeAutonomyResult {
  rawRAI: number;              // -6.0 to +6.0 (when scores sum to 1 or are in [0,1])
  normalizedRAI: number;        // -1.0 to +1.0
  tier: AutonomyTier;
  dominantRegulation: MotivationRegulationType;
  isAutonomous: boolean;        // normalizedRAI >= 0.20
  volitionalResilienceIndex: number; // 0.0 - 1.0 (resistance to burnout/abandonment)
}

export interface BasicNeedsSatisfaction {
  autonomy: number;    // 0.0 - 1.0 (Freedom of choice, authentic agency)
  competence: number;  // 0.0 - 1.0 (Sense of efficacy, mastery, growth)
  relatedness: number; // 0.0 - 1.0 (Belonging, connection, prosocial resonance)
}

export interface BasicNeedsEvaluation {
  satisfactionScore: number;  // Geometric mean (0.0 - 1.0)
  arithmeticAverage: number;  // Arithmetic mean (0.0 - 1.0)
  lowestNeed: 'autonomy' | 'competence' | 'relatedness';
  highestNeed: 'autonomy' | 'competence' | 'relatedness';
  thrivingDeficit: number;    // Difference between max and min need
  isThriving: boolean;        // satisfactionScore >= 0.70 and min >= 0.50
}

export type GuiltExpressionType =
  | 'toxic_should'   // Coercive obligation ("I should", "I ought to", "ฉันควรจะ", "ต้องทำ")
  | 'failure_shame'  // Identity degradation ("I am lazy", "I failed", "ฉันล้มเหลว", "ขี้เกียจ")
  | 'streak_fear'    // Extrinsic loss aversion ("Streak ruined", "กลัวสถิติขาด", "เสียดายสถิติ")
  | 'none';

export interface GuiltDetectionResult {
  detected: boolean;
  type: GuiltExpressionType;
  severity: number;           // 0.0 - 1.0
  matchedClues: string[];
  suggestedAction: 'neutralize' | 'reframe' | 'celebrate_choice';
}

export interface GuiltNeutralizerResult {
  originalThought: string;
  detectedType: GuiltExpressionType;
  autonomousReframe: string;
  underlyingValue: string;
  vitalityPranaBonus: number; // +15 to +40 Prana
}

export interface InternalizationLadderState {
  currentStage: number; // 1 to 5
  stageName: string;
  description: string;
  recommendedPrompt: string;
  unlockedAt?: string;
}

export interface AutonomySupportivePromptPair {
  coerciveVersion: string;
  autonomySupportiveVersion: string;
  rationale: string;
}

/**
 * Calculates the Relative Autonomy Index (RAI) across the Self-Regulation Continuum.
 * Formula: RAI = sum(Weight_i * Score_i)
 * Max positive = +3 + 2 + 1 = +6 (if autonomous maxed and controlled zero)
 * Min negative = -3 - 2 - 1 = -6
 */
export function calculateRelativeAutonomyIndex(scores: Partial<MotivationScoreMap>): RelativeAutonomyResult {
  const safeScores: MotivationScoreMap = {
    amotivation: clamp(scores.amotivation ?? 0, 0, 1),
    external: clamp(scores.external ?? 0, 0, 1),
    introjected: clamp(scores.introjected ?? 0, 0, 1),
    identified: clamp(scores.identified ?? 0, 0, 1),
    integrated: clamp(scores.integrated ?? 0, 0, 1),
    intrinsic: clamp(scores.intrinsic ?? 0, 0, 1),
  };

  let rawRAI = 0;
  let maxScore = -1;
  let dominant: MotivationRegulationType = 'identified';

  for (const reg of Object.keys(REGULATION_WEIGHTS) as MotivationRegulationType[]) {
    const score = safeScores[reg];
    rawRAI += REGULATION_WEIGHTS[reg] * score;
    if (score > maxScore) {
      maxScore = score;
      dominant = reg;
    }
  }

  // Round rawRAI to 3 decimals
  rawRAI = Math.round(rawRAI * 1000) / 1000;
  const normalizedRAI = Math.max(-1.0, Math.min(1.0, Math.round((rawRAI / 6.0) * 1000) / 1000));

  let tier: AutonomyTier;
  if (normalizedRAI < -0.33) {
    tier = 'coerced';
  } else if (normalizedRAI < 0.20) {
    tier = 'ambivalent';
  } else if (normalizedRAI < 0.70) {
    tier = 'autonomous';
  } else {
    tier = 'integrated';
  }

  // Volitional Resilience Index: how immune user is to burnout/drop-off
  // Strongly correlated with identified + integrated + intrinsic vs amotivation + introjected
  const positiveVolition = (safeScores.identified * 0.25) + (safeScores.integrated * 0.35) + (safeScores.intrinsic * 0.40);
  const negativeVulnerability = (safeScores.amotivation * 0.50) + (safeScores.introjected * 0.30) + (safeScores.external * 0.20);
  const volitionalResilienceIndex = Math.max(0, Math.min(1, Math.round((positiveVolition - (negativeVulnerability * 0.5) + 0.3) * 1000) / 1000));

  return {
    rawRAI,
    normalizedRAI,
    tier,
    dominantRegulation: dominant,
    isAutonomous: normalizedRAI >= 0.20,
    volitionalResilienceIndex,
  };
}

/**
 * Evaluates the Basic Psychological Needs Satisfaction Triad (BPNT).
 * Utilizes Geometric Mean to ensure a deficit in any single need heavily pulls down thriving.
 */
export function evaluateBasicNeedsSatisfaction(needs: BasicNeedsSatisfaction): BasicNeedsEvaluation {
  const aut = clamp(needs.autonomy, 0, 1);
  const comp = clamp(needs.competence, 0, 1);
  const rel = clamp(needs.relatedness, 0, 1);

  const arithmeticAverage = Math.round(((aut + comp + rel) / 3) * 1000) / 1000;
  // Geometric mean
  const geometricProduct = aut * comp * rel;
  const satisfactionScore = Math.round(Math.cbrt(geometricProduct) * 1000) / 1000;

  const entries: Array<['autonomy' | 'competence' | 'relatedness', number]> = [
    ['autonomy', aut],
    ['competence', comp],
    ['relatedness', rel],
  ];

  entries.sort((a, b) => a[1] - b[1]);
  const lowestNeed = entries[0][0];
  const highestNeed = entries[2][0];
  const thrivingDeficit = Math.round((entries[2][1] - entries[0][1]) * 1000) / 1000;

  const isThriving = satisfactionScore >= 0.70 && entries[0][1] >= 0.50;

  return {
    satisfactionScore,
    arithmeticAverage,
    lowestNeed,
    highestNeed,
    thrivingDeficit,
    isThriving,
  };
}

/**
 * Detects introjected guilt, coercive self-talk, or streak-induced anxiety.
 */
export function detectIntrojectedGuilt(statement: string, recentMissedDays: number = 0): GuiltDetectionResult {
  const lower = statement.toLowerCase();
  const matchedClues: string[] = [];

  const shouldClues = ['should', 'ought', 'must', 'have to', 'ควรจะ', 'ต้องทำ', 'ต้อง', 'จำเป็นต้อง', 'บังคับตัวเอง'];
  const shameClues = ['lazy', 'failure', 'failed', 'useless', 'disappointed in myself', 'guilt', 'guilty', 'ขี้เกียจ', 'ล้มเหลว', 'แย่มาก', 'ทำไม่ได้เรื่อง', 'เกลียดตัวเอง', 'รู้สึกผิด'];
  const streakClues = ['streak', 'ruined', 'lost my streak', 'broken streak', 'เสียดายสถิติ', 'สถิติขาด', 'กลัวสถิติหลุด', 'พังหมด'];

  let type: GuiltExpressionType = 'none';

  for (const clue of shameClues) {
    if (lower.includes(clue)) {
      matchedClues.push(clue);
      type = 'failure_shame';
    }
  }

  if (type === 'none') {
    for (const clue of streakClues) {
      if (lower.includes(clue)) {
        matchedClues.push(clue);
        type = 'streak_fear';
      }
    }
  }

  if (type === 'none') {
    for (const clue of shouldClues) {
      if (lower.includes(clue)) {
        matchedClues.push(clue);
        type = 'toxic_should';
      }
    }
  }

  const detected = type !== 'none' || recentMissedDays >= 2;
  let severity = matchedClues.length * 0.35 + (recentMissedDays > 0 ? 0.2 : 0);
  if (type === 'failure_shame') severity += 0.25;
  severity = Math.max(0, Math.min(1.0, Math.round(severity * 100) / 100));

  let suggestedAction: 'neutralize' | 'reframe' | 'celebrate_choice' = 'reframe';
  if (severity >= 0.7) {
    suggestedAction = 'neutralize';
  } else if (severity === 0) {
    suggestedAction = 'celebrate_choice';
  }

  return {
    detected,
    type,
    severity,
    matchedClues,
    suggestedAction,
  };
}

/**
 * Neutralizes introjected guilt by replacing coercive demand with autonomous agency and core value alignment.
 */
export function neutralizeIntrojectedGuilt(
  originalThought: string,
  userCoreValue?: string
): GuiltNeutralizerResult {
  const detection = detectIntrojectedGuilt(originalThought);
  const value = userCoreValue && userCoreValue.trim().length > 0 ? userCoreValue.trim() : 'การดูแลสุขภาพและความสงบทางใจ';

  let reframe = '';
  let vitalityBonus = 25;

  switch (detection.type) {
    case 'toxic_should':
      reframe = `เปลี่ยนจาก 'ต้องทำ' เป็น: 'ฉันมีอิสระที่จะเลือกทำ เพราะนิสัยนี้รับใช้คุณค่า ${value} ที่ฉันให้ความสำคัญ'`;
      vitalityBonus = 25;
      break;
    case 'failure_shame':
      reframe = `แยกตัวตนออกจากพฤติกรรม: 'การพักผ่อนหรือสะดุดชั่วคราวไม่ได้ลดทอนคุณค่าในตัวฉัน ฉันเลือกกลับมาดูแลตัวเองต่ออย่างอ่อนโยน'`;
      vitalityBonus = 35;
      break;
    case 'streak_fear':
      reframe = `ปลดปล่อยตัวเลขสู่ตัวตน: 'สถิติเป็นเพียงเงาตามหลัง สิ่งสำคัญคือความผูกพันที่แท้จริงระหว่างฉันกับ ${value}'`;
      vitalityBonus = 30;
      break;
    default:
      reframe = `ฉันเป็นผู้นำชีวิตของตัวเอง และเลือกทุ่มเทพลังงานให้กับสิ่งที่มีความหมายอย่างแท้จริง`;
      vitalityBonus = 20;
      break;
  }

  return {
    originalThought,
    detectedType: detection.type,
    autonomousReframe: reframe,
    underlyingValue: value,
    vitalityPranaBonus: vitalityBonus,
  };
}

/**
 * Returns the 5 stages of the Internalization Ladder.
 */
export function getInternalizationLadder(): InternalizationLadderState[] {
  return [
    {
      currentStage: 1,
      stageName: 'External Anchor (สมอภายนอก)',
      description: 'เริ่มต้นด้วยสิ่งเร้าภายนอก รางวัล หรือสิ่งแวดล้อมที่กระตุ้นให้ลงมือทำ',
      recommendedPrompt: 'สร้างสภาพแวดล้อมที่เอื้ออำนวยเพื่อลดแรงต้านในครั้งแรกๆ',
    },
    {
      currentStage: 2,
      stageName: 'Introjection Decoupling (ปลดปล่อยความรู้สึกผิด)',
      description: 'ละทิ้งการกดดันตัวเองด้วยคำว่า "ต้อง" หรือ "ควรจะ" และไม่ผูกคุณค่าตัวเองไว้กับความสำเร็จของวันเดียว',
      recommendedPrompt: 'สังเกตเสียงวิจารณ์ตัวเอง แล้วเปลี่ยนเป็นความเมตตาต่อตนเอง',
    },
    {
      currentStage: 3,
      stageName: 'Identified Endorsement (การยอมรับด้วยคุณค่า)',
      description: 'มองเห็นคุณประโยชน์ที่แท้จริงของนิสัยที่มีต่อเป้าหมายชีวิตและสุขภาพระยะยาว',
      recommendedPrompt: 'ตอบคำถามให้ชัดเจนว่า: นิสัยนี้ช่วยให้ฉันเป็นคนแบบไหน?',
    },
    {
      currentStage: 4,
      stageName: 'Integrated Identity Fusion (การหลอมรวมเป็นอัตลักษณ์)',
      description: 'นิสัยสอดประสานเข้ากับค่านิยม อุดมคติ และวิถีชีวิตโดยไร้ความขัดแย้งภายใน',
      recommendedPrompt: 'นิสัยนี้ไม่ใช่สิ่งที่ฉัน "ต้องพยายามทำ" แต่คือ "สิ่งที่ฉันเป็น"',
    },
    {
      currentStage: 5,
      stageName: 'Autotelic Joy & Inherent Flow (ความปีติจากเนื้อแท้)',
      description: 'พบความสุข ความดื่มด่ำ และความสงบในขณะที่กำลังทำพฤติกรรมนั้นๆ โดยไม่ต้องรอรางวัลหลังทำเสร็จ',
      recommendedPrompt: 'สัมผัสความรู้สึกของประสาทสัมผัสในปัจจุบันขณะที่ทำนิสัย',
    },
  ];
}

/**
 * Generates an autonomy-supportive prompt in contrast to coercive habit reminders.
 */
export function generateAutonomySupportivePrompt(
  habitName: string,
  regulationType: MotivationRegulationType = 'identified'
): AutonomySupportivePromptPair {
  switch (regulationType) {
    case 'external':
    case 'introjected':
      return {
        coerciveVersion: `อย่าลืมทำ ${habitName} นะ! เดี๋ยวสถิติขาดแล้วจะเสียดาย รีบทำก่อนหมดวัน!`,
        autonomySupportiveVersion: `เมื่อคุณรู้สึกพร้อม พื้นที่สำหรับ ${habitName} พร้อมต้อนรับคุณเสมอ หรือเลือกพักผ่อนอย่างมีความหมายหากร่างกายต้องการ`,
        rationale: 'การให้ทางเลือก (Choice Provision) และลดความรู้สึกผิดช่วยรักษาระดับ Autonomy ทำให้เกิดความต่อเนื่องระยะยาว',
      };
    case 'identified':
    case 'integrated':
      return {
        coerciveVersion: `คุณต้องทำ ${habitName} ตามแผนเพื่อบรรลุเป้าหมายที่ตั้งไว้`,
        autonomySupportiveVersion: `วันนี้เปิดโอกาสให้คุณได้เชื่อมโยงกับคุณค่าของ ${habitName} อีกครั้ง เชิญชวนร่วมสร้างช่วงเวลาดีๆ ให้กับตัวคุณเอง`,
        rationale: 'เชื่อมโยงกับคุณค่าที่แท้จริงของผู้ใช้แทนที่จะใช้แรงกดดันจากภายนอก',
      };
    case 'intrinsic':
      return {
        coerciveVersion: `ถึงเวลาบันทึก ${habitName} เพื่อรับคะแนน XP`,
        autonomySupportiveVersion: `เพลิดเพลินกับช่วงเวลาและบรรยากาศแห่งความลื่นไหลขณะทำ ${habitName} ในแบบฉบับของคุณ`,
        rationale: 'เสริมสร้าง Autotelic Experience และ Internal Joy',
      };
    default:
      return {
        coerciveVersion: `คุณไม่ได้ทำ ${habitName} มาหลายวันแล้ว`,
        autonomySupportiveVersion: `ยินดีต้อนรับกลับมาเสมอ ทุกวันคือการเริ่มต้นใหม่ที่คุณเลือกได้เอง`,
        rationale: 'ขจัดอุปสรรคทางอารมณ์และต้อนรับอย่างเปิดกว้าง',
      };
  }
}

/**
 * Helper clamp function
 */
function clamp(val: number, min: number, max: number): number {
  if (isNaN(val)) return min;
  return Math.max(min, Math.min(max, val));
}
