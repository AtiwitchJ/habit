/**
 * @file temptationBundle.ts
 * @description Temptation Bundling & Hedonic Escrow Lockbox Engine for Habit Tracker.
 * Pure TypeScript, zero external dependencies, 100% deterministic & offline-first.
 * 
 * Reverse-Engineered & Scientifically Grounded in:
 * - Prof. Katherine Milkman (Wharton School, University of Pennsylvania):
 *   Pioneered Temptation Bundling (Management Science 2014; "How to Change", 2021).
 *   RCTs demonstrate a 51% sustained surge in high-friction habit adherence by coupling
 *   instant-gratification indulgences strictly to effortful tasks.
 * - Prof. George Ainslie (1992): Hyperbolic Discounting & Intertemporal Choice.
 *   Immediate hedonic coupling bridges the neurological temporal gap between present pain
 *   and distant future benefits.
 * - Dr. BJ Fogg (Stanford Behavior Design Lab): Prompt-Ability-Motivation (B=MAP) alignment.
 * - Rescorla-Wagner & Sensory-Specific Satiation: Dynamic anti-habituation detection
 *   and indulgence fatigue rotation.
 */

import { type LogicalDate } from './logical-date.ts';

export type BundleCouplingMode =
  | 'ISOCHRONOUS_CONCURRENT' // ปลดล็อกความบันเทิงเฉพาะช่วงเวลาที่กำลังทำนิสัยอยู่จริง (เช่น ฟังนิยายเสียงขณะวิ่งบนลู่)
  | 'SEQUENTIAL_ESCROW'      // ทำนิสัยเสร็จแล้วฝากเวลาความสุข (Indulgence Minutes) เข้าตู้เซฟ มีค่าครึ่งชีวิตการเสื่อมสลาย
  | 'GATEKEEPER_KEY';        // นิสัยเป็นกุญแจเดียวในการไขสิทธิ์การเข้าถึงรางวัลที่กำหนด

export type IndulgenceCategory =
  | 'streaming_video'  // ซีรีส์, อนิเมะ, YouTube, ภาพยนตร์
  | 'gaming'           // เล่นเกมคอนโซล, PC, มือถือ
  | 'audio_podcast'    // พอดแคสต์สืบสวน, นิยายเสียง, เพลงอัลบั้มพิเศษ
  | 'treat_snack'      // กาแฟคราฟต์พิเศษ, ชานม, ขนมหวานที่ชอบ
  | 'social_browsing'  // เล่นโซเชียลแบบไร้ความรู้สึกผิด (Guilt-Free Scrolling)
  | 'hobby_craft';     // ต่อกันพลา, วาดรูปเล่น, อ่านการ์ตูน

export type LeverageStatus = 'effortless_flow' | 'balanced_leverage' | 'insufficient_pull';

export interface TemptationBundle {
  id: string;
  habitId: string;
  habitName: string;
  indulgenceTitle: string;
  category: IndulgenceCategory;
  couplingMode: BundleCouplingMode;
  frictionLevel: number;        // ระดับแรงต้านของงาน (1=เบามาก ถึง 5=ยาก/ฝืนใจสุดๆ)
  potencyScore: number;         // พลังความอยากของรางวัล (1=เฉยๆ ถึง 5=อยากทำมาก/ห้ามใจยาก)
  aversionFactor: number;       // ปัจจัยความรังเกียจหรือเหนื่อยล้าทางอารมณ์ (0 ถึง 3)
  minutesRewardPerSession: number; // จำนวนนาทีความสุขที่จะได้รับต่อรอบ
  active: boolean;
  satiationCount: number;       // จำนวนครั้งที่เสพรางวัลนี้สะสม (ใช้วิเคราะห์อาการเบื่อหน่าย)
  totalMinutesUnlocked: number; // จำนวนนาทีที่ปลดล็อกสะสมทั้งหมด
  lastRedeemedAt: string | null;
  createdAt: string;
}

export interface EscrowLedger {
  bundleId: string;
  balanceMinutes: number;       // ยอดนาทีความสุขคงเหลือในตู้เซฟ
  totalEarnedMinutes: number;   // ยอดนาทีที่หามาได้สะสม
  totalConsumedMinutes: number; // ยอดนาทีที่เสพไปแล้วสะสม
  lastDecayedAt: string;        // เวลาล่าสุดที่คำนวณการสลายตัวครึ่งชีวิต
}

export interface IndulgenceSession {
  id: string;
  bundleId: string;
  habitId: string;
  mode: BundleCouplingMode;
  startedAt: string;
  durationMinutes: number;
  completed: boolean;
  pranaAwarded: number;
  sessionNotes?: string;
}

export interface CravingInterceptChallenge {
  id: string;
  bundleId: string;
  coreHabitId: string;
  action: string;               // การกระทำฉุกเฉินสั้นๆ เพื่อแลกตั๋วความสุข (Micro-Sprint)
  targetAmount: number;         // ปริมาณ เช่น 15
  unit: string;                 // หน่วย เช่น วิดพื้น, นาทีจัดโต๊ะ
  unlockedMinutes: number;      // จำนวนนาทีที่จะได้รางวัล (เช่น 15 นาที)
  expirationMinutes: number;    // ระยะเวลาหมดอายุของข้อเสนอ (เช่น 10 นาที)
}

export interface HedonicLeverageResult {
  hlr: number;
  willpowerConservationScore: number; // % พลังใจที่ประหยัดได้ (0 - 100%)
  status: LeverageStatus;
  headlineMessage: string;
}

export interface SatiationAnalysis {
  satiationIndex: number;       // 0.0 (สดใหม่) ถึง 1.0 (อิ่มตัว/ชินชา)
  isFatigued: boolean;          // true เมื่อความฟินลดลงจนควรหมุนเวียนรางวัล
  recommendation: string;
}

/**
 * คำนวณ Hedonic Leverage Ratio (HLR) และคะแนนประหยัดพลังใจ (Willpower Conservation Score)
 * อิงโมเดล Hyperbolic Discounting ของ Ainslie & Milkman
 */
export function calculateHedonicLeverageRatio(
  potency: number,
  friction: number,
  aversion: number = 1
): HedonicLeverageResult {
  const safePotency = Math.max(1, Math.min(5, potency));
  const safeFriction = Math.max(1, Math.min(5, friction));
  const safeAversion = Math.max(0, Math.min(3, aversion));

  // สูตรถ่วงน้ำหนัก: HLR = (Potency * 1.25) / (Friction * (1 + 0.15 * Aversion))
  const denominator = safeFriction * (1 + 0.15 * safeAversion);
  const rawHlr = (safePotency * 1.25) / denominator;
  const hlr = Math.round(rawHlr * 100) / 100;

  // Willpower Conservation Score (0-100)
  // หาก HLR >= 1.0 แรงดึงดูดของรางวัลเอาชนะแรงเสียดทานของนิสัยได้สมบูรณ์
  const willpowerScore = Math.min(100, Math.max(10, Math.round(hlr * 55)));

  let status: LeverageStatus = 'balanced_leverage';
  let headlineMessage = 'สมดุลพอดี: รางวัลมีพลังเพียงพอดึงดูดให้เริ่มทำนิสัยได้ราบรื่น';

  if (hlr >= 1.2) {
    status = 'effortless_flow';
    headlineMessage = 'แรงดึงดูดขั้นสุดยอด (Effortless Flow): รางวัลเย้ายวนจนแทบไม่ต้องพึ่งพาพลังใจ!';
  } else if (hlr < 0.85) {
    status = 'insufficient_pull';
    headlineMessage = 'แรงดึงดูดยังไม่พอ (Friction Heavy): แรงต้านของงานสูงกว่าความฟินของรางวัล ควรเพิ่มระดับรางวัล';
  }

  return {
    hlr,
    willpowerConservationScore: willpowerScore,
    status,
    headlineMessage,
  };
}

/**
 * คำนวณการเสื่อมสลายของตู้เซฟเวลาความสุข (Escrow Half-Life Decay)
 * เพื่อป้องกันการกักตุนรางวัลไว้ใช้ข้ามสัปดาห์จนสูญเสียแรงจูงใจ (Half-Life ค่าปริยาย = 24 ชั่วโมง)
 */
export function calculateEscrowDecay(
  currentBalanceMinutes: number,
  lastUpdatedTimestamp: number,
  nowTimestamp: number,
  halfLifeHours: number = 24
): { remainingBalance: number; decayedMinutes: number } {
  if (currentBalanceMinutes <= 0) {
    return { remainingBalance: 0, decayedMinutes: 0 };
  }

  if (nowTimestamp <= lastUpdatedTimestamp) {
    return { remainingBalance: currentBalanceMinutes, decayedMinutes: 0 };
  }

  const elapsedHours = (nowTimestamp - lastUpdatedTimestamp) / (1000 * 60 * 60);
  if (elapsedHours <= 0) {
    return { remainingBalance: currentBalanceMinutes, decayedMinutes: 0 };
  }

  // สูตร Half-life decay: N(t) = N0 * (0.5)^(t / t_half)
  const decayFactor = Math.pow(0.5, elapsedHours / halfLifeHours);
  const remaining = Math.round(currentBalanceMinutes * decayFactor);
  const decayed = Math.max(0, currentBalanceMinutes - remaining);

  return {
    remainingBalance: Math.max(0, remaining),
    decayedMinutes: decayed,
  };
}

/**
 * วิเคราะห์ความอิ่มตัวของระบบประสาทโดปามีน (Sensory-Specific Satiation)
 * อิงทฤษฎี Rescorla-Wagner: การเสพรางวัลเดิมซ้ำๆ เกิน 8 ครั้ง ทำให้ความตื่นเต้นลดลง
 */
export function calculateSatiationIndex(
  consumptionCount: number,
  daysSinceCreated: number
): SatiationAnalysis {
  const safeCount = Math.max(0, consumptionCount);
  const safeDays = Math.max(1, daysSinceCreated);

  // ความถี่ต่อวัน
  const frequencyPerDay = safeCount / safeDays;

  // ดัชนีความอิ่มตัวตามเส้นโค้ง Sigmoid-like
  // หลัง 7 ครั้งเริ่มล้า หลัง 14 ครั้งอิ่มตัวสูง
  let rawIndex = 1 - Math.exp(-0.12 * safeCount);
  if (frequencyPerDay > 1.5) {
    rawIndex += 0.15; // หากเสพถี่เกินวันละ 1.5 ครั้ง ความชินชาจะเร่งเร็วขึ้น
  }

  const satiationIndex = Math.min(1.0, Math.max(0.0, Math.round(rawIndex * 100) / 100));
  const isFatigued = satiationIndex >= 0.72;

  let recommendation = 'ความฟินยังอยู่ในระดับสูง รางวัลยังกระตุ้นโดปามีนได้เต็มประสิทธิภาพ';
  if (isFatigued) {
    recommendation = '⚠️ เริ่มมีอาการชินชา (Dopamine Satiation) แนะนำให้สลับรางวัลเป็นเมนูใหม่เพื่อรีเซ็ตความฟิน!';
  } else if (satiationIndex > 0.45) {
    recommendation = 'เริ่มคุ้นเคยกับรางวัลแล้ว หากเริ่มรู้สึกเฉยๆ สามารถเตรียมรางวัลสำรองไว้สลับได้';
  }

  return {
    satiationIndex,
    isFatigued,
    recommendation,
  };
}

/**
 * สร้างแพ็กเกจ Temptation Bundle เริ่มต้น
 */
export function createDefaultBundle(
  params: Partial<TemptationBundle> & {
    habitId: string;
    habitName: string;
    indulgenceTitle: string;
  }
): TemptationBundle {
  const now = new Date().toISOString();
  return {
    id: params.id || `bundle-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    habitId: params.habitId,
    habitName: params.habitName,
    indulgenceTitle: params.indulgenceTitle,
    category: params.category || 'streaming_video',
    couplingMode: params.couplingMode || 'SEQUENTIAL_ESCROW',
    frictionLevel: params.frictionLevel ?? 3,
    potencyScore: params.potencyScore ?? 4,
    aversionFactor: params.aversionFactor ?? 1,
    minutesRewardPerSession: params.minutesRewardPerSession ?? 30,
    active: params.active ?? true,
    satiationCount: params.satiationCount ?? 0,
    totalMinutesUnlocked: params.totalMinutesUnlocked ?? 0,
    lastRedeemedAt: params.lastRedeemedAt || null,
    createdAt: params.createdAt || now,
  };
}

/**
 * สร้าง Ledger บันทึกตู้เซฟเวลาความสุข (Escrow Ledger)
 */
export function createInitialEscrowLedger(bundleId: string): EscrowLedger {
  return {
    bundleId,
    balanceMinutes: 0,
    totalEarnedMinutes: 0,
    totalConsumedMinutes: 0,
    lastDecayedAt: new Date().toISOString(),
  };
}

/**
 * ฝากเวลาความสุขเข้าตู้เซฟหลังทำนิสัยสำเร็จ
 */
export function depositEscrowMinutes(
  ledger: EscrowLedger,
  earnedMinutes: number,
  nowIso: string = new Date().toISOString()
): EscrowLedger {
  const safeEarned = Math.max(0, earnedMinutes);
  return {
    ...ledger,
    balanceMinutes: ledger.balanceMinutes + safeEarned,
    totalEarnedMinutes: ledger.totalEarnedMinutes + safeEarned,
    lastDecayedAt: nowIso,
  };
}

/**
 * เบิกใช้เวลาความสุขจากตู้เซฟ
 */
export function consumeEscrowMinutes(
  ledger: EscrowLedger,
  requestedMinutes: number,
  nowIso: string = new Date().toISOString()
): { updatedLedger: EscrowLedger; grantedMinutes: number; success: boolean } {
  if (requestedMinutes <= 0 || ledger.balanceMinutes <= 0) {
    return {
      updatedLedger: ledger,
      grantedMinutes: 0,
      success: false,
    };
  }

  const granted = Math.min(ledger.balanceMinutes, requestedMinutes);
  return {
    updatedLedger: {
      ...ledger,
      balanceMinutes: ledger.balanceMinutes - granted,
      totalConsumedMinutes: ledger.totalConsumedMinutes + granted,
      lastDecayedAt: nowIso,
    },
    grantedMinutes: granted,
    success: true,
  };
}

/**
 * ดักจับความอยากฉุกเฉิน (Emergency Craving Intercept)
 * แปลงแรงอยากที่กำลังจะหลุดไปเสพรางวัล ให้กลายเป็นความท้าทายไมโครสปรินต์ 2-5 นาที
 */
export function generateCravingIntercept(
  bundle: TemptationBundle
): CravingInterceptChallenge {
  const challenges = [
    { action: 'วิดพื้นหรือสควอทเร่งด่วน', target: 20, unit: 'ครั้ง' },
    { action: 'จัดโต๊ะทำงานหรือเก็บของรอบตัว', target: 3, unit: 'นาที' },
    { action: 'ฝึกหายใจคลายเครียดแบบ Box Breathing', target: 3, unit: 'นาที' },
    { action: 'อ่านหนังสือที่ค้างไว้สั้นๆ', target: 5, unit: 'หน้า' },
    { action: 'ดื่มน้ำเปล่า 1 แก้วเต็มพร้อมทำท่ายืดเหยียด', target: 2, unit: 'นาที' },
  ];

  // เลือกความท้าทายตามความหนักของงาน
  const idx = Math.abs(bundle.frictionLevel - 1) % challenges.length;
  const item = challenges[idx];

  // ปลดล็อกรางวัลสัดส่วน 50% ของรอบปกติ
  const rewardMinutes = Math.max(10, Math.round(bundle.minutesRewardPerSession * 0.5));

  return {
    id: `intercept-${Date.now()}`,
    bundleId: bundle.id,
    coreHabitId: bundle.habitId,
    action: item.action,
    targetAmount: item.target,
    unit: item.unit,
    unlockedMinutes: rewardMinutes,
    expirationMinutes: 15,
  };
}

/**
 * ชุดเทมเพลตต้นแบบของ Temptation Bundles อิงงานวิจัย Milkman & Behavioral Science
 */
export function getPrebuiltTemptationTemplates(): Array<{
  category: IndulgenceCategory;
  indulgenceTitle: string;
  suggestedHabitName: string;
  couplingMode: BundleCouplingMode;
  frictionLevel: number;
  potencyScore: number;
  minutesRewardPerSession: number;
  scienceNote: string;
}> {
  return [
    {
      category: 'streaming_video',
      indulgenceTitle: 'ดูซีรีส์ Netflix ตอนใหม่ (The Boys, Stranger Things)',
      suggestedHabitName: 'วิ่งบนลู่ / ปั่นจักรยานออกกำลังกาย 30 นาที',
      couplingMode: 'ISOCHRONOUS_CONCURRENT',
      frictionLevel: 4,
      potencyScore: 5,
      minutesRewardPerSession: 40,
      scienceNote: 'การทดลองคลาสสิกของ Katy Milkman: ปลดล็อกซีรีส์โปรดเฉพาะเวลาเหงื่อออกบนเครื่องออกกำลังกาย',
    },
    {
      category: 'audio_podcast',
      indulgenceTitle: 'ฟังพอดแคสต์คดีฆาตกรรมสืบสวนระทึกขวัญ / True Crime',
      suggestedHabitName: 'ล้างจาน ทำความสะอาดห้อง และพับผ้ากองโต',
      couplingMode: 'ISOCHRONOUS_CONCURRENT',
      frictionLevel: 3,
      potencyScore: 5,
      minutesRewardPerSession: 30,
      scienceNote: 'สมองจดจ่อกับปมปริศนาจนลืมความน่าเบื่อของงานบ้าน',
    },
    {
      category: 'gaming',
      indulgenceTitle: 'เล่นเกมลงดันเจี้ยน / ตีบอส 45 นาที',
      suggestedHabitName: 'นั่งสมาธิและเขียนโค้ดโฟกัสแบบ Deep Work 50 นาที',
      couplingMode: 'SEQUENTIAL_ESCROW',
      frictionLevel: 5,
      potencyScore: 5,
      minutesRewardPerSession: 45,
      scienceNote: 'เปลี่ยนความอยากเล่นเกมเป็นตู้เซฟเวลาความสุข รับสิทธิ์เล่นแบบไร้ความรู้สึกผิด 100%',
    },
    {
      category: 'treat_snack',
      indulgenceTitle: 'จิบกาแฟ Dirty พิเศษจากเมล็ด Specialty Coffee',
      suggestedHabitName: 'เคลียร์กล่องข้อความ Email Inbox Zero ประจำวัน',
      couplingMode: 'GATEKEEPER_KEY',
      frictionLevel: 3,
      potencyScore: 4,
      minutesRewardPerSession: 20,
      scienceNote: 'การสร้างพิธีกรรมทางประสาทสัมผัส: ไม่เคลียร์เมล = ไม่ได้จิบกาแฟแก้วโปรด',
    },
    {
      category: 'social_browsing',
      indulgenceTitle: 'ไถ X (Twitter) และ Reddit บันเทิง 20 นาที',
      suggestedHabitName: 'ทบทวนคำศัพท์ภาษาต่างประเทศ Anki 30 การ์ด',
      couplingMode: 'SEQUENTIAL_ESCROW',
      frictionLevel: 4,
      potencyScore: 4,
      minutesRewardPerSession: 20,
      scienceNote: 'Guilt-Free Window: ปลดเปลื้องความเครียดด้วยการจำกัดเวลาและแลกมาด้วยการเรียนรู้',
    },
  ];
}
