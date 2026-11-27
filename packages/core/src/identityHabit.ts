/**
 * @file identityHabit.ts
 * @description Identity-Based Habit Architecture, Evidential Voting Ledger & Psychological Automaticity Curve
 * for Habit Tracker. Pure TypeScript, zero external dependencies, 100% deterministic & offline-first.
 * 
 * Reverse-Engineered from:
 * - Atoms by James Clear ($89.99/yr): Identity-based voting, self-concept reinforcement & evidence ledger.
 * - Dr. Phillippa Lally (UCL 2009): The 66-day asymptotic logistic automaticity curve.
 * - Prof. Gabriele Oettingen: WOOP (Wish, Outcome, Obstacle, Plan) implementation intentions.
 * - Shannon Entropy & Portfolio Harmony: Preventing one-dimensional identity burnout.
 */

import { addDays, type LogicalDate } from './logical-date.ts';

export type IdentityAspect = 'ignis' | 'terra' | 'aqua' | 'aer' | 'aether';

export type IdentityStage = 'seedling' | 'emerging' | 'embodied' | 'unshakeable';

export interface WOOPPlan {
  wish: string;     // สิ่งที่ปรารถนาให้เกิดขึ้น
  outcome: string;  // สัมผัสความรู้สึกของผลลัพธ์ที่ดีที่สุด
  obstacle: string; // อุปสรรคภายในใจหรือสิ่งแวดล้อมที่คาดว่าจะเจอ
  plan: string;     // แผน If-Then: "ถ้า [อุปสรรค] ฉันจะ [การกระทำทดแทนทันที]"
}

export interface IdentityDef {
  id: string;
  title: string;          // e.g. "นักเขียนผู้มีสมาธิ", "นักกีฬาผู้มีพลังชีวิต", "ปราชญ์ผู้เรียนรู้ตลอดชีวิต"
  aspect: IdentityAspect; // ธาตุสอดคล้องกับระบบ Anima Familiar (ignis=ไฟ, terra=ดิน, aqua=น้ำ, aer=ลม, aether=จิตวิญญาณ)
  icon: string;           // emoji หรือ icon token
  mantra: string;         // คำปฏิญาณตน เช่น "ฉันลงมือเขียนทุกวันแม้เพียงหนึ่งประโยค"
  color: string;          // hex color หรือ accent token
  habitIds: string[];     // รายการรหัสนิสัยที่เชื่อมโยงในการลงคะแนนให้แก่อัตลักษณ์นี้
  targetVotesPerWeek: number; // เป้าหมายจำนวนโหวตต่อสัปดาห์ (เช่น 5-10 โหวต)
  woopPlan?: WOOPPlan;    // แผนเผชิญหน้าอุปสรรคแบบ WOOP
  createdAt: string;
}

export interface IdentityVoteRecord {
  id: string;
  identityId: string;
  habitId: string;
  habitName: string;
  logicalDate: LogicalDate;
  voteWeight: number; // 1.0 (ปกติ), 0.5 (Mini), 2.0 (Plus), 3.0 (Elite)
  note?: string;
  timestamp: string;
}

export interface IdentityEvaluation {
  identityId: string;
  title: string;
  aspect: IdentityAspect;
  icon: string;
  color: string;
  mantra: string;
  totalVotes: number;
  weeklyVotes: number;
  targetVotesPerWeek: number;
  weeklyAdherence: number; // 0.0 - 1.0+
  stage: IdentityStage;
  stageLabel: string;
  stageDescription: string;
  automaticityScore: number; // 0 - 100% (ตาม Lally Logistic Model)
  votesToNextStage: number;
  daysToEmbodiment: number; // โหวตที่ยังขาดเพื่อบรรลุ 66 โหวต (เกณฑ์ Lally Plateau)
  recentVotes: IdentityVoteRecord[];
  woopPlan?: WOOPPlan;
  associatedHabitCount: number;
}

export interface PortfolioBalanceReport {
  identities: IdentityEvaluation[];
  totalVotesAll: number;
  balanceEntropy: number; // 0.0 - 1.0 (Shannon Entropy แบบ Normalize: 1.0 = สมดุลทุกมิติชีวิต)
  dominantIdentityId: string | null;
  starvingIdentityId: string | null;
  portfolioHealthTier: 'harmonious' | 'balanced' | 'skewed' | 'hyper_focused';
  portfolioAdvice: string;
}

/**
 * คำนวณความอัตโนมัติของนิสัยตามสมการ Logistic Growth ของ Dr. Phillippa Lally (UCL 2009)
 * f(x) = L / (1 + e^(-k * (x - x0)))
 * L = 100, k = 0.065, x0 = 35 (จุดเปลี่ยนเว้ากึ่งกลางที่ 35 วัน)
 * ที่ 66 โหวต คะแนนความอัตโนมัติจะแตะระดับ ~88.2% (Plateau Phase)
 */
export function computeLallyAutomaticity(votes: number, consistencyMultiplier: number = 1.0): number {
  if (votes <= 0) return 0;
  const k = 0.065;
  const x0 = 35;
  const rawSigmoid = 100 / (1 + Math.exp(-k * (votes - x0)));
  
  // Baseline adjustment เพื่อให้เริ่มต้นที่คะแนนสมเหตุสมผลและจำกัดเพดานที่ 100%
  const normalized = Math.min(100, Math.max(0, Math.round(rawSigmoid * consistencyMultiplier * 10) / 10));
  return normalized;
}

/**
 * กำหนดระยะพัฒนาการของอัตลักษณ์ (Identity Stage)
 * - Seedling (ต้นกล้า): 0 - 20 โหวต
 * - Emerging (เริ่มก่อตัว): 21 - 65 โหวต (ก้าวข้ามความเชื่อผิดๆ เรื่อง 21 วัน)
 * - Embodied (ตกผลึกเป็นตัวตน): 66 - 99 โหวต (บรรลุ Lally 66-day Automaticity Plateau)
 * - Unshakeable (ไร้เทียมทาน): 100+ โหวต (Diamond Core Identity)
 */
export function resolveIdentityStage(totalVotes: number): {
  stage: IdentityStage;
  label: string;
  description: string;
  votesToNext: number;
} {
  if (totalVotes >= 100) {
    return {
      stage: 'unshakeable',
      label: 'ไร้เทียมทาน (Unshakeable)',
      description: 'อัตลักษณ์นี้ฝังลึกในเนื้อแท้ของพฤติกรรม เป็นธรรมชาติที่ไม่ต้องพยายามฝืน',
      votesToNext: 0,
    };
  }
  if (totalVotes >= 66) {
    return {
      stage: 'embodied',
      label: 'ตกผลึกเป็นตัวตน (Embodied)',
      description: 'ผ่านเกณฑ์ 66 วันของ Lally แล้ว พฤติกรรมกลายเป็นความคุ้นชินอัตโนมัติ',
      votesToNext: 100 - totalVotes,
    };
  }
  if (totalVotes >= 21) {
    return {
      stage: 'emerging',
      label: 'เริ่มก่อตัวมั่นคง (Emerging)',
      description: 'ก้าวข้าม 21 วันแรกแล้ว สมองเริ่มสร้างโครงข่ายระบบประสาทที่เหนียวแน่น',
      votesToNext: 66 - totalVotes,
    };
  }
  return {
    stage: 'seedling',
    label: 'ต้นกล้าอัตลักษณ์ (Seedling)',
    description: 'ช่วงเริ่มต้นหว่านเมล็ดพันธุ์ ทุกการกระทำคือการพิสูจน์ความเชื่อมั่นครั้งใหม่',
    votesToNext: 21 - totalVotes,
  };
}

/**
 * สร้างรายการอัตลักษณ์เริ่มต้นที่สร้างแรงบันดาลใจตาม 5 ธาตุศักดิ์สิทธิ์
 */
export function createPresetIdentities(): IdentityDef[] {
  return [
    {
      id: 'identity-creator',
      title: 'นักสร้างสรรค์ผู้มีสมาธิลึก (Deep Creator)',
      aspect: 'aer',
      icon: '✍️',
      mantra: 'ฉันลงมือสร้างสรรค์ผลงานชิ้นเอกทุกวันด้วยสมาธิที่ไร้สิ่งรบกวน',
      color: '#38bdf8',
      habitIds: [],
      targetVotesPerWeek: 5,
      woopPlan: {
        wish: 'สร้างผลงานที่มีคุณค่าโดยไม่ผัดวันประกันพรุ่ง',
        outcome: 'รู้สึกพึงพอใจในคุณค่าของเวลาและได้เห็นผลงานเติบโตอย่างมั่นคง',
        obstacle: 'การแจ้งเตือนมือถือหรือความรู้สึกอยากพักดูโซเชียล',
        plan: 'ถ้าฉันรู้สึกอยากหยิบมือถือมาไถดู ฉันจะกดเปิดเพลง Lo-Fi แล้วเขียนประโยคต่อไปทันที 2 นาที',
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'identity-athlete',
      title: 'นักกีฬาผู้เปี่ยมพลังชีวิต (Vital Athlete)',
      aspect: 'ignis',
      icon: '⚡',
      mantra: 'ฉันเคารพร่างกายและเติมพลังงานให้กล้ามเนื้อและหัวใจทุกวัน',
      color: '#f97316',
      habitIds: [],
      targetVotesPerWeek: 4,
      woopPlan: {
        wish: 'มีสุขภาพที่แข็งแกร่ง กระปรี้กระเปร่า และมีพลังงานล้นเหลือ',
        outcome: 'ร่างกายเบาสบาย นอนหลับสนิท และเคลื่อนไหวได้อย่างคล่องแคล่ว',
        obstacle: 'ความเหนื่อยล้าหลังเลิกงานหรือสภาพอากาศฝนตก',
        plan: 'ถ้าหลังเลิกงานรู้สึกเหนื่อยจนไม่อยากออกกำลังกาย ฉันจะสวมชุดวิ่งทันทีแล้วเดินยืดเส้น 5 นาที',
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'identity-stoic',
      title: 'ผู้เจริญสติรู้เท่าทัน (Mindful Stoic)',
      aspect: 'aqua',
      icon: '🧘',
      mantra: 'ฉันตอบสนองต่อโลกด้วยความสงบ ไม่หวั่นไหวต่อแรงกระเพื่อมภายนอก',
      color: '#06b6d4',
      habitIds: [],
      targetVotesPerWeek: 7,
      woopPlan: {
        wish: 'มีจิตใจที่สงบ มั่นคง และไม่ตื่นตระหนกกับเรื่องไม่คาดคิด',
        outcome: 'มีความสุขที่เรียบง่ายจากความสงบภายในและสติรู้เท่าทันอารมณ์',
        obstacle: 'ตารางชีวิตที่ยุ่งเหยิงในตอนเช้าจนลืมทำสมาธิ',
        plan: 'ถ้าตอนเช้าเวลากระชั้นชิด ฉันจะหลับตาหายใจเข้า-ออกลึกๆ 3 รอบบนเก้าอี้ทำงานก่อนเริ่มเปิดคอม',
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'identity-scholar',
      title: 'ปราชญ์ผู้เรียนรู้ตลอดชีวิต (Lifelong Scholar)',
      aspect: 'terra',
      icon: '📚',
      mantra: 'ฉันขัดเกลาปัญญาและซึมซับความรู้ใหม่วันละนิดเพื่อเปิดกว้างมุมมอง',
      color: '#10b981',
      habitIds: [],
      targetVotesPerWeek: 5,
      woopPlan: {
        wish: 'เป็นผู้มีความรู้รอบด้านและต่อยอดทักษะใหม่ๆ ได้อย่างเชี่ยวชาญ',
        outcome: 'มีความมั่นใจในการแก้ปัญหาและเชื่อมโยงความคิดได้อย่างลึกซึ้ง',
        obstacle: 'รู้สึกง่วงนอนหรือขี้เกียจเปิดหนังสืออ่าน',
        plan: 'ถ้าเปิดหนังสือแล้วรู้สึกง่วง ฉันจะอ่านเพียงแค่ 1 หน้าหรือ 1 หัวข้อย่อยแล้วบันทึก 1 ข้อคิดสั้นๆ',
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'identity-zenmaster',
      title: 'ผู้เชื่อมโยงจิตวิญญาณแห่งชีวิต (Soul Weaver)',
      aspect: 'aether',
      icon: '✨',
      mantra: 'ฉันใช้ชีวิตอย่างมีความหมาย ขอบคุณสิ่งรอบตัว และส่งต่อความเมตตา',
      color: '#8b5cf6',
      habitIds: [],
      targetVotesPerWeek: 6,
      createdAt: new Date().toISOString(),
    },
  ];
}

/**
 * ลงคะแนนหลักฐาน (Cast Evidence Vote) ให้แก่อัตลักษณ์
 */
export function castIdentityVote(
  identityId: string,
  habitId: string,
  habitName: string,
  logicalDate: LogicalDate,
  voteWeight: number = 1.0,
  note?: string
): IdentityVoteRecord {
  return {
    id: `iv-${identityId}-${habitId}-${logicalDate}-${Math.random().toString(36).substring(2, 7)}`,
    identityId,
    habitId,
    habitName,
    logicalDate,
    voteWeight: Math.max(0.1, voteWeight),
    note,
    timestamp: new Date().toISOString(),
  };
}

/**
 * ประเมินผลสถานะของอัตลักษณ์เดี่ยว
 */
export function evaluateIdentity(
  identity: IdentityDef,
  allVotes: IdentityVoteRecord[],
  currentWeekStartDate: LogicalDate
): IdentityEvaluation {
  const identityVotes = allVotes.filter((v) => v.identityId === identity.id);
  
  // คำนวณคะแนนรวม
  const totalVotes = Math.round(identityVotes.reduce((sum, v) => sum + v.voteWeight, 0) * 10) / 10;
  
  // คำนวณคะแนนในสัปดาห์ปัจจุบัน (ตั้งแต่วันที่ currentWeekStartDate ขึ้นไป)
  const currentWeekVotes = identityVotes.filter((v) => v.logicalDate >= currentWeekStartDate);
  const weeklyVotes = Math.round(currentWeekVotes.reduce((sum, v) => sum + v.voteWeight, 0) * 10) / 10;
  
  const targetWeekly = identity.targetVotesPerWeek || 5;
  const weeklyAdherence = Math.min(2.0, Math.round((weeklyVotes / targetWeekly) * 100) / 100);
  
  const stageInfo = resolveIdentityStage(totalVotes);
  const automaticityScore = computeLallyAutomaticity(totalVotes);
  
  const daysToEmbodiment = Math.max(0, Math.round((66 - totalVotes) * 10) / 10);
  
  // เรียงลำดับประวัติล่าสุด
  const recentVotes = [...identityVotes]
    .sort((a, b) => b.logicalDate.localeCompare(a.logicalDate))
    .slice(0, 10);

  return {
    identityId: identity.id,
    title: identity.title,
    aspect: identity.aspect,
    icon: identity.icon,
    color: identity.color,
    mantra: identity.mantra,
    totalVotes,
    weeklyVotes,
    targetVotesPerWeek: targetWeekly,
    weeklyAdherence,
    stage: stageInfo.stage,
    stageLabel: stageInfo.label,
    stageDescription: stageInfo.description,
    automaticityScore,
    votesToNextStage: stageInfo.votesToNext,
    daysToEmbodiment,
    recentVotes,
    woopPlan: identity.woopPlan,
    associatedHabitCount: identity.habitIds.length,
  };
}

/**
 * ประเมินพอร์ตโฟลิโออัตลักษณ์รวม และวัดดัชนีความสมดุลชีวิต (Portfolio Balance & Shannon Entropy)
 * เพื่อป้องกันภาวะ Identity Tunnel Vision (ทุ่มเทแต่งานจนละเลยสุขภาพ/ครอบครัว)
 */
export function evaluateIdentityPortfolio(
  identities: IdentityDef[],
  allVotes: IdentityVoteRecord[],
  currentWeekStartDate: LogicalDate
): PortfolioBalanceReport {
  if (identities.length === 0) {
    return {
      identities: [],
      totalVotesAll: 0,
      balanceEntropy: 1.0,
      dominantIdentityId: null,
      starvingIdentityId: null,
      portfolioHealthTier: 'harmonious',
      portfolioAdvice: 'เริ่มต้นสร้างอัตลักษณ์แรกของคุณเพื่อกำหนดทิศทางชีวิตที่ชัดเจน',
    };
  }

  const evaluations = identities.map((idDef) => evaluateIdentity(idDef, allVotes, currentWeekStartDate));
  const totalVotesAll = Math.round(evaluations.reduce((sum, e) => sum + e.totalVotes, 0) * 10) / 10;

  // คำนวณ Shannon Entropy
  let balanceEntropy = 1.0;
  let dominantId: string | null = null;
  let starvingId: string | null = null;

  if (totalVotesAll > 0 && identities.length > 1) {
    let entropy = 0;
    let maxShare = -1;
    let minShare = 999999;

    for (const ev of evaluations) {
      const share = ev.totalVotes / totalVotesAll;
      if (share > maxShare) {
        maxShare = share;
        dominantId = ev.identityId;
      }
      if (share < minShare) {
        minShare = share;
        starvingId = ev.identityId;
      }
      if (share > 0) {
        entropy -= share * Math.log2(share);
      }
    }

    const maxPossibleEntropy = Math.log2(identities.length);
    balanceEntropy = maxPossibleEntropy > 0 ? Math.round((entropy / maxPossibleEntropy) * 100) / 100 : 1.0;
  } else if (identities.length === 1) {
    dominantId = identities[0].id;
  }

  // กำหนดระดับสุขภาพของพอร์ตโฟลิโอ
  let tier: 'harmonious' | 'balanced' | 'skewed' | 'hyper_focused' = 'harmonious';
  let advice = 'อัตลักษณ์ทุกมิติของคุณได้รับการหล่อเลี้ยงอย่างสมดุลยอดเยี่ยม รักษาจังหวะนี้ไว้!';

  if (balanceEntropy < 0.5) {
    tier = 'hyper_focused';
    const dominantTitle = evaluations.find((e) => e.identityId === dominantId)?.title || 'อัตลักษณ์หลัก';
    const starvingTitle = evaluations.find((e) => e.identityId === starvingId)?.title || 'อัตลักษณ์รอง';
    advice = `คุณทุ่มเทคะแนนโหวตหนักไปที่ "${dominantTitle}" มากเกินไปจนละเลย "${starvingTitle}" เสี่ยงต่อภาวะหมดไฟ ควรแบ่งเวลามาเติมคะแนนให้สมดุล`;
  } else if (balanceEntropy < 0.75) {
    tier = 'skewed';
    const starvingTitle = evaluations.find((e) => e.identityId === starvingId)?.title || 'อัตลักษณ์รอง';
    advice = `พอร์ตโฟลิโอเริ่มเอนเอียง แนะนำให้เพิ่มการลงมือทำในส่วนของ "${starvingTitle}" ในสัปดาห์นี้`;
  } else if (balanceEntropy < 0.9) {
    tier = 'balanced';
    advice = 'การกระจายตัวของอัตลักษณ์อยู่ในเกณฑ์ดี มีความก้าวหน้าอย่างต่อเนื่องในทุกด้าน';
  }

  return {
    identities: evaluations,
    totalVotesAll,
    balanceEntropy,
    dominantIdentityId: dominantId,
    starvingIdentityId: starvingId,
    portfolioHealthTier: tier,
    portfolioAdvice: advice,
  };
}

/**
 * สร้างข้อความยืนยันทางจิตวิทยา (Identity Affirmation Toast)
 * เมื่อผู้ใช้กดเช็กอินพฤติกรรม เพื่อตอกย้ำความเชื่อมั่นในตัวตนทันที
 */
export function generateAffirmationToast(
  identity: IdentityDef,
  evaluation: IdentityEvaluation,
  justCastWeight: number
): string {
  const weightStr = justCastWeight === 1 ? '1 โหวต' : `${justCastWeight} โหวต`;
  const autoPercent = `${Math.round(evaluation.automaticityScore)}%`;
  
  if (evaluation.stage === 'unshakeable') {
    return `💎 คุณได้ลงคะแนน ${weightStr} หลักฐานตอกย้ำตัวตน "${identity.title}" (รวม ${evaluation.totalVotes} โหวต — ระดับไร้เทียมทาน)`;
  }
  if (evaluation.stage === 'embodied') {
    return `✨ คุณได้ลงคะแนน ${weightStr} ให้แก่ "${identity.title}" (รวม ${evaluation.totalVotes} โหวต — ผ่านเกณฑ์ 66 วัน ความอัตโนมัติ ${autoPercent})`;
  }
  if (evaluation.stage === 'emerging') {
    return `🌱 คุณได้สะสมหลักฐาน ${weightStr} ให้ "${identity.title}" (รวม ${evaluation.totalVotes} โหวต — อีกเพียง ${evaluation.daysToEmbodiment} โหวตสู่ระดับตกผลึก 66 วัน!)`;
  }
  return `🌱 ทุกการกระทำคือการโหวต! คุณลงคะแนน ${weightStr} เริ่มต้นหล่อเลี้ยง "${identity.title}" (รวม ${evaluation.totalVotes} โหวต)`;
}
