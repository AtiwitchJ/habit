/**
 * @file packages/core/src/frictionInversion.ts
 * @description Contextual Friction Inversion, Sludge Eradication & Choice Architecture Saliency Engine
 *
 * Behavioral Economics & Human Factors Foundations:
 * 1. B.J. Fogg Behavior Model (Stanford Behavior Design Lab):
 *    - Behavior happens when Motivation, Ability, and Prompt converge above the Action Line (B = MAP).
 *    - When motivation wanes (evening fatigue, stress), behavior only triggers if Ability approaches
 *      zero friction (Friction Index <= 1.2).
 * 2. Nobel Laureate Richard Thaler & Cass Sunstein (Nudge Theory & Sludge Audits):
 *    - Sludge is cognitive, physical, or bureaucratic friction that impedes constructive action.
 *    - Friction Inversion strategically strips sludge from positive habits while introducing
 *      deliberate micro-sludge (15-30s delay gates) to impulsive distractions.
 * 3. James Clear (Atomic Habits - 3rd & 4th Laws):
 *    - 3rd Law: Make it Easy (The 2-Minute Rule / 20-Second Micro-Gate).
 *    - Inverted 3rd Law: Make it Hard (Increase friction for destructive vices).
 * 4. Impulse Half-Life Decay Dynamics:
 *    - Acute digital distraction urges decay exponentially: C(t) = C0 * e^(-lambda * t)
 *    - Inserting a 15-30 second cognitive airlock defuses over 75% of impulsive actions.
 */

export type FrictionSeverityTier =
  | 'frictionless_flow' // FI < 1.5: Microscopic resistance, effortless initiation
  | 'moderate_drag' // FI 1.5 - 2.8: Noticeable friction, requires moderate willpower
  | 'high_resistance' // FI 2.8 - 4.0: Heavy activation barrier, prone to procrastination
  | 'severe_sludge'; // FI >= 4.0: Massive friction, almost certain failure without restructuring

export type SludgeBarrierType =
  | 'time_lock_delay' // 15-45s contemplative breathing countdown
  | 'friction_passphrase' // Mindful intentionality passphrase typing
  | 'choice_architecture_redirect' // Instant bridge to an affirmative positive habit launchpad
  | 'greyscale_desaturation'; // Visual saliency reduction

export interface FrictionAuditInput {
  habitId: string;
  habitName: string;
  stepsCount: number; // 1 to 10 discrete physical setup steps
  cognitiveAmbiguity: 1 | 2 | 3 | 4 | 5; // 1: crystal clear, 5: highly vague/undecided
  digitalClutterScore: 1 | 2 | 3 | 4 | 5; // 1: clean/focused, 5: chaotic notifications
  physicalProximityScore: 1 | 2 | 3 | 4 | 5; // 1: within arm's reach, 5: tucked away/far
  currentMotivationLevel?: number; // 1 to 10 (defaults to 5)
}

export interface FrictionAuditRecord {
  id: string;
  habitId: string;
  habitName: string;
  frictionIndex: number; // 0.10 to 5.00
  tier: FrictionSeverityTier;
  stepsCount: number;
  cognitiveAmbiguity: 1 | 2 | 3 | 4 | 5;
  digitalClutterScore: 1 | 2 | 3 | 4 | 5;
  physicalProximityScore: 1 | 2 | 3 | 4 | 5;
  actionProbability: number; // 0.00 to 1.00 (Fogg MAP probability)
  projectedActionProbabilityWithLaunchpad: number; // with 20s gate applied
  frictionReductionPercentage: number; // e.g. 64% reduction
  suggestedEntryGate: string;
  suggestedEntryGateTh: string;
  evaluatedAt: string;
}

export interface HabitLaunchpadConfig {
  id: string;
  habitId: string;
  habitName: string;
  launchpadTitle: string;
  launchpadTitleTh: string;
  subTwentySecondGate: string; // The microscopic entry step taking <= 20 seconds
  subTwentySecondGateTh: string;
  preStagedCues: string[]; // List of physical/digital cues to stage beforehand
  preStagedCuesTh: string[];
  originalFrictionIndex: number;
  optimizedFrictionIndex: number;
  isActive: boolean;
  launchesCount: number;
  lastLaunchedAt?: string;
}

export interface SludgeBarrierConfig {
  id: string;
  targetViceOrDistraction: string; // e.g. "Instagram Reels", "Doomscrolling", "Late Night Sugar"
  targetViceOrDistractionTh: string;
  barrierType: SludgeBarrierType;
  delayDurationSeconds: number; // 15, 30, 45
  mindfulPassphrase?: string;
  mindfulPassphraseTh?: string;
  redirectLaunchpadId?: string; // Redirected positive habit launchpad ID
  redirectHabitName?: string;
  isActive: boolean;
  interceptionsCount: number;
  impulsesDefusedCount: number;
  lastInterceptedAt?: string;
}

export interface EnvironmentalCuePrimingItem {
  id: string;
  habitId?: string;
  cueDescription: string;
  cueDescriptionTh: string;
  locationContext: 'desk' | 'bedroom' | 'kitchen' | 'phone_homescreen' | 'bag';
  isStaged: boolean;
  stagedAt?: string;
}

export interface FrictionInversionOverview {
  totalAudits: number;
  averageFrictionIndex: number;
  frictionlessHabitsCount: number;
  sludgeHabitsCount: number;
  activeLaunchpadsCount: number;
  activeSludgeBarriersCount: number;
  totalLaunchesExecuted: number;
  totalImpulsesDefused: number;
  overallEnvironmentalReadinessScore: number; // 0 - 100%
  pranaAwardedTotal: number;
}

// ============================================================================
// Core Mathematical Calculations
// ============================================================================

/**
 * Calculates Environmental Friction Index (FI)
 * Formula: FI = 0.35 * S_steps + 0.25 * C_cog + 0.20 * D_dig + 0.20 * P_prox
 * Clamped strictly to [0.10, 5.00]
 */
export function calculateFrictionIndex(input: FrictionAuditInput): number {
  const stepsNormalized = Math.max(1, Math.min(10, input.stepsCount));
  const cogScore = Math.max(1, Math.min(5, input.cognitiveAmbiguity));
  const digScore = Math.max(1, Math.min(5, input.digitalClutterScore));
  const proxScore = Math.max(1, Math.min(5, input.physicalProximityScore));

  // Normalized steps (1-10 scaled to 1-5 range for balanced weighting)
  const stepsScaled = 1.0 + (stepsNormalized - 1) * (4.0 / 9.0);

  const rawFI =
    0.35 * stepsScaled +
    0.25 * cogScore +
    0.20 * digScore +
    0.20 * proxScore;

  const clamped = Math.max(0.1, Math.min(5.0, rawFI));
  return Math.round(clamped * 100) / 100;
}

/**
 * Derives the friction severity tier based on calculated FI
 */
export function getFrictionTier(frictionIndex: number): FrictionSeverityTier {
  if (frictionIndex < 1.5) return 'frictionless_flow';
  if (frictionIndex < 2.8) return 'moderate_drag';
  if (frictionIndex < 4.0) return 'high_resistance';
  return 'severe_sludge';
}

/**
 * Calculates Action Probability using the B.J. Fogg MAP (Motivation-Ability-Prompt) Model
 * P_action = 1 / (1 + exp(-k * (M * (1 / FI) - theta)))
 *
 * Parameters:
 * - motivation: 1 to 10 (user willpower/drive)
 * - frictionIndex: 0.1 to 5.0 (ability inverse)
 * - theta: activation barrier threshold (default 1.75)
 * - k: steepness constant (default 1.25)
 */
export function calculateFoggActionProbability(
  motivation: number,
  frictionIndex: number,
  theta: number = 1.75,
  k: number = 1.25
): number {
  const mClamped = Math.max(1, Math.min(10, motivation));
  const fiClamped = Math.max(0.1, Math.min(5.0, frictionIndex));

  // Ability is the reciprocal of friction index (scaled)
  const abilityFactor = 3.0 / fiClamped;
  const netActivationForce = (mClamped * 0.4) * abilityFactor;

  const logit = -k * (netActivationForce - theta);
  const probability = 1 / (1 + Math.exp(logit));

  return Math.round(Math.max(0.01, Math.min(0.99, probability)) * 100) / 100;
}

/**
 * Calculates Sludge Impulse Decay Ratio after a given delay in seconds
 * Impulse(t) = exp(-lambda * t)
 * For lambda = 0.05, 15s yields ~0.47 (53% drop), 30s yields ~0.22 (78% drop), 45s yields ~0.10 (90% drop)
 */
export function calculateSludgeImpulseDecay(delaySeconds: number, lambda: number = 0.05): {
  decayRatio: number;
  defusalProbability: number;
} {
  const t = Math.max(0, delaySeconds);
  const decayRatio = Math.exp(-lambda * t);
  const defusalProbability = 1 - decayRatio;

  return {
    decayRatio: Math.round(decayRatio * 100) / 100,
    defusalProbability: Math.round(defusalProbability * 100) / 100,
  };
}

/**
 * Evaluates a complete friction audit for a habit and generates actionable recommendations
 */
export function evaluateFrictionAudit(input: FrictionAuditInput): FrictionAuditRecord {
  const fi = calculateFrictionIndex(input);
  const tier = getFrictionTier(fi);
  const motivation = input.currentMotivationLevel ?? 5;

  const currentProbability = calculateFoggActionProbability(motivation, fi);

  // Projected FI with a 20-second launchpad (steps=1, ambiguity=1, clutter=1, proximity=1 => FI ~ 1.0)
  const projectedFI = 1.05;
  const projectedProbability = calculateFoggActionProbability(motivation, projectedFI);

  const reduction = Math.max(0, Math.min(95, Math.round(((fi - projectedFI) / fi) * 100)));

  // Generate contextual entry gate suggestions based on habit name
  const { gateEn, gateTh } = deriveContextualEntryGate(input.habitName);

  return {
    id: `fa_${input.habitId}_${Date.now()}`,
    habitId: input.habitId,
    habitName: input.habitName,
    frictionIndex: fi,
    tier,
    stepsCount: input.stepsCount,
    cognitiveAmbiguity: input.cognitiveAmbiguity,
    digitalClutterScore: input.digitalClutterScore,
    physicalProximityScore: input.physicalProximityScore,
    actionProbability: currentProbability,
    projectedActionProbabilityWithLaunchpad: projectedProbability,
    frictionReductionPercentage: reduction,
    suggestedEntryGate: gateEn,
    suggestedEntryGateTh: gateTh,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * Helper to derive context-aware 20-second micro-gates
 */
function deriveContextualEntryGate(habitName: string): { gateEn: string; gateTh: string } {
  const lower = habitName.toLowerCase();
  if (lower.includes('read') || lower.includes('อ่าน')) {
    return {
      gateEn: 'Open the book to the bookmarked page and read exactly the first sentence.',
      gateTh: 'เปิดหนังสือหน้าที่คั่นไว้ แล้วอ่านเจาะจงเพียง 1 ประโยคแรก',
    };
  }
  if (lower.includes('code') || lower.includes('เขียนโค้ด') || lower.includes('work') || lower.includes('งาน')) {
    return {
      gateEn: 'Launch code editor and run a single test command or type one function declaration.',
      gateTh: 'เปิดโปรแกรมแก้ไขโค้ด แล้วรันคำสั่งทดสอบแรกทันที 1 คำสั่ง',
    };
  }
  if (lower.includes('exercise') || lower.includes('workout') || lower.includes('ออกกำลัง') || lower.includes('วิ่ง')) {
    return {
      gateEn: 'Slip into running shoes already staged beside bed and step across the room threshold.',
      gateTh: 'สวมรองเท้าวิ่งที่วางเตรียมไว้ข้างเตียงแล้วก้าวพ้นประตูห้องทันที',
    };
  }
  if (lower.includes('meditat') || lower.includes('สมาธิ') || lower.includes('breathe') || lower.includes('หายใจ')) {
    return {
      gateEn: 'Sit on cushion, close eyes, and take 3 deliberate physiological sighs.',
      gateTh: 'นั่งลงบนเบาะ หลับตา และสูดลมหายใจสรีรวิทยาเข้า 2 จังหวะยาว 3 รอบ',
    };
  }
  if (lower.includes('water') || lower.includes('น้ำ') || lower.includes('drink')) {
    return {
      gateEn: 'Take a single refreshing sip from the pre-filled water flask on your desk.',
      gateTh: 'ยกกระบอกน้ำที่เติมไว้บนโต๊ะแล้วจิบเต็มคำ 1 อึก',
    };
  }
  return {
    gateEn: 'Perform the singular physical micro-action taking less than 20 seconds to establish momentum.',
    gateTh: 'ทำขั้นตอนทางกายภาพจุดเริ่มแรกสุดที่ใช้เวลาน้อยกว่า 20 วินาทีเพื่อจุดระเบิดโมเมนตัม',
  };
}

// ============================================================================
// Pre-built Habit Launchpads & Sludge Barrier Catalogs
// ============================================================================

export function getPrebuiltLaunchpadTemplates(): HabitLaunchpadConfig[] {
  return [
    {
      id: 'lp_reading_deep',
      habitId: 'template_reading',
      habitName: 'Daily Deep Reading',
      launchpadTitle: 'Sub-20s Book Gateway',
      launchpadTitleTh: 'แท่นปล่อยตัวการอ่านหนังสือ 20 วินาที',
      subTwentySecondGate: 'Pick up book from nightstand, open bookmark, read first sentence.',
      subTwentySecondGateTh: 'หยิบหนังสือที่วางเปิดคั่นไว้บนโต๊ะหัวเตียง อ่าน 1 ประโยคแรกทันที',
      preStagedCues: [
        'Keep book open on nightstand with bookmark placed',
        'Turn phone face down in another room',
        'Set reading lamp to warm low glare',
      ],
      preStagedCuesTh: [
        'วางหนังสือเปิดคั่นหน้าไว้บนโต๊ะหัวเตียงพร้อมอ่าน',
        'คว่ำหน้าจอโทรศัพท์และวางไว้นอกห้องนอน',
        'ปรับไฟโคมไฟอ่านหนังสือให้อยู่ในมุมสว่างสบายตา',
      ],
      originalFrictionIndex: 3.45,
      optimizedFrictionIndex: 1.10,
      isActive: true,
      launchesCount: 0,
    },
    {
      id: 'lp_coding_flow',
      habitId: 'template_coding',
      habitName: 'Deep Work & Focused Coding',
      launchpadTitle: 'Zero-Friction Terminal Ignition',
      launchpadTitleTh: 'แท่นปล่อยตัวเขียนโค้ดและรันเทสต์ฉับพลัน',
      subTwentySecondGate: 'Open IDE directly to the target file and run one unit test.',
      subTwentySecondGateTh: 'เปิดโปรแกรมโค้ดไปยังไฟล์งานทันที แล้วสั่งรันเทสต์ 1 คำสั่ง',
      preStagedCues: [
        'Leave code branch and IDE window pinned on front workspace',
        'Place mechanical keyboard and mouse unobstructed',
        'Full-screen single window mode without Slack notifications',
      ],
      preStagedCuesTh: [
        'เปิดหน้าต่าง IDE ค้างไว้ในหน้าจอทำงานหลักก่อนเลิกงาน',
        'จัดโต๊ะทำงานให้คีย์บอร์ดและเมาส์พร้อมวางมือทันที',
        'ปิดการแจ้งเตือนแอปแชทและเปิดโหมดโฟกัสเต็มจอ',
      ],
      originalFrictionIndex: 3.80,
      optimizedFrictionIndex: 1.15,
      isActive: true,
      launchesCount: 0,
    },
    {
      id: 'lp_morning_exercise',
      habitId: 'template_exercise',
      habitName: 'Morning Movement & Calisthenics',
      launchpadTitle: 'Threshold Step Launchpad',
      launchpadTitleTh: 'แท่นปล่อยตัวออกกำลังกายก้าวพ้นขอบประตู',
      subTwentySecondGate: 'Step into pre-laid shoes and complete 5 bodyweight squats.',
      subTwentySecondGateTh: 'สวมรองเท้าวิ่งที่วางไว้หน้าเตียงแล้วทำบอดี้เวทสควอท 5 ครั้งทันที',
      preStagedCues: [
        'Workout shorts and shirt laid out over chair',
        'Running shoes pointing outward beside bedroom doorway',
        'Water bottle pre-filled on kitchen counter',
      ],
      preStagedCuesTh: [
        'วางชุดออกกำลังกายพาดไว้บนเก้าอี้ข้างเตียง',
        'วางรองเท้าวิ่งหันปลายชี้ออกหน้าประตูห้องนอน',
        'เติมน้ำใส่กระบอกวางรอไว้บนเคาน์เตอร์ครัว',
      ],
      originalFrictionIndex: 4.10,
      optimizedFrictionIndex: 1.20,
      isActive: true,
      launchesCount: 0,
    },
    {
      id: 'lp_parasympathetic_breath',
      habitId: 'template_meditation',
      habitName: 'Mindful Somatic Grounding',
      launchpadTitle: 'Immediate Horizon Reset',
      launchpadTitleTh: 'แท่นปล่อยตัวสมาธิและปรับคลื่นประสาท',
      subTwentySecondGate: 'Rest spine against cushion, close eyelids, inhale twice.',
      subTwentySecondGateTh: 'เอนตัวพิงเบาะ หลับตา สูดลมหายใจลึก 2 จังหวะเข้าปอดทันที',
      preStagedCues: [
        'Meditation cushion always positioned in corner',
        'Headphones set with ambient nature sound queued',
      ],
      preStagedCuesTh: [
        'วางเบาะนั่งสมาธิไว้ประจำที่มุมสงบของห้อง',
        'วางหูฟังพร้อมเปิดเสียงธรรมชาติคลื่นความถี่ต่ำเตรียมไว้',
      ],
      originalFrictionIndex: 2.70,
      optimizedFrictionIndex: 1.05,
      isActive: true,
      launchesCount: 0,
    },
  ];
}

export function getPrebuiltSludgeBarrierTemplates(): SludgeBarrierConfig[] {
  return [
    {
      id: 'sb_social_media_loop',
      targetViceOrDistraction: 'Infinite Scroll / Social Media Binge',
      targetViceOrDistractionTh: 'การไถฟีดโซเชียลมีเดียแบบไร้สติ (Doomscrolling)',
      barrierType: 'time_lock_delay',
      delayDurationSeconds: 20,
      mindfulPassphrase: 'Am I consuming this intentionally or fleeing discomfort?',
      mindfulPassphraseTh: 'ฉันกำลังเลือกสิ่งนี้อย่างมีสติ หรือเพียงแค่หนีความอึดอัดชั่วคราว?',
      redirectLaunchpadId: 'lp_reading_deep',
      redirectHabitName: 'Daily Deep Reading',
      isActive: true,
      interceptionsCount: 0,
      impulsesDefusedCount: 0,
    },
    {
      id: 'sb_procrastination_browsing',
      targetViceOrDistraction: 'Aimless Tab Hopping & Video Streaming',
      targetViceOrDistractionTh: 'การเปิดเว็บดูวิดีโอเรื่อยเปื่อยเพื่อหนีงานยาก',
      barrierType: 'choice_architecture_redirect',
      delayDurationSeconds: 15,
      mindfulPassphrase: 'Momentum begins with 20 seconds of focused action.',
      mindfulPassphraseTh: 'โมเมนตัมที่แท้จริงสร้างได้ใน 20 วินาทีแรกของการลงมือทำ',
      redirectLaunchpadId: 'lp_coding_flow',
      redirectHabitName: 'Deep Work & Focused Coding',
      isActive: true,
      interceptionsCount: 0,
      impulsesDefusedCount: 0,
    },
    {
      id: 'sb_impulsive_sugar',
      targetViceOrDistraction: 'Late Night High-Sugar Grazing',
      targetViceOrDistractionTh: 'การกินขนมหวานยามดึกแก้เครียด',
      barrierType: 'friction_passphrase',
      delayDurationSeconds: 30,
      mindfulPassphrase: 'My autonomic baseline needs rest, not blood sugar volatility.',
      mindfulPassphraseTh: 'สมองของฉันต้องการการพักผ่อน ไม่ใช่ระดับน้ำตาลที่พุ่งพรวด',
      redirectLaunchpadId: 'lp_parasympathetic_breath',
      redirectHabitName: 'Mindful Somatic Grounding',
      isActive: true,
      interceptionsCount: 0,
      impulsesDefusedCount: 0,
    },
  ];
}

export function getPrebuiltEnvironmentalCues(): EnvironmentalCuePrimingItem[] {
  return [
    {
      id: 'cue_water_flask',
      cueDescription: 'Pre-fill insulated 1L water flask and position right of keyboard.',
      cueDescriptionTh: 'เติมน้ำใส่กระบอกเก็บความเย็น 1 ลิตร วางไว้ทางขวามือของโต๊ะทำงาน',
      locationContext: 'desk',
      isStaged: true,
    },
    {
      id: 'cue_book_bookmark',
      cueDescription: 'Keep target book spine-up on bedside table opened to next chapter.',
      cueDescriptionTh: 'วางหนังสือที่จะอ่านหงายหน้าเปิดคั่นไว้บนโต๊ะหัวเตียง',
      locationContext: 'bedroom',
      isStaged: true,
    },
    {
      id: 'cue_phone_charger_distant',
      cueDescription: 'Position phone charger 3 meters away from bed across the room.',
      cueDescriptionTh: 'ย้ายสายชาร์จโทรศัพท์ไปไว้ห่างจากเตียงนอน 3 เมตร',
      locationContext: 'bedroom',
      isStaged: false,
    },
    {
      id: 'cue_gym_shoes_entry',
      cueDescription: 'Place workout shoes and fresh socks right in front of closet door.',
      cueDescriptionTh: 'วางรองเท้ากีฬาและถุงเท้าไว้ที่หน้าตู้เสื้อผ้าในจุดที่เห็นชัดเจน',
      locationContext: 'bedroom',
      isStaged: false,
    },
    {
      id: 'cue_minimal_homescreen',
      cueDescription: 'Remove social icons from phone homescreen; leave only Habit Launchpad widget.',
      cueDescriptionTh: 'ลบไอคอนโซเชียลมีเดียออกจากหน้าจอหลัก ให้เหลือเฉพาะวิดเจ็ตแท่นปล่อยตัวนิสัย',
      locationContext: 'phone_homescreen',
      isStaged: true,
    },
  ];
}

// ============================================================================
// State Operations & Overview
// ============================================================================

export function calculateEnvironmentalReadinessScore(cues: EnvironmentalCuePrimingItem[]): number {
  if (cues.length === 0) return 100;
  const stagedCount = cues.filter((c) => c.isStaged).length;
  return Math.round((stagedCount / cues.length) * 100);
}

export function computeFrictionOverview(
  audits: FrictionAuditRecord[],
  launchpads: HabitLaunchpadConfig[],
  sludgeBarriers: SludgeBarrierConfig[],
  cues: EnvironmentalCuePrimingItem[]
): FrictionInversionOverview {
  const totalAudits = audits.length;
  const avgFI = totalAudits > 0
    ? Math.round((audits.reduce((acc, a) => acc + a.frictionIndex, 0) / totalAudits) * 100) / 100
    : 1.5;

  const frictionlessCount = audits.filter((a) => a.tier === 'frictionless_flow').length;
  const sludgeCount = audits.filter((a) => a.tier === 'high_resistance' || a.tier === 'severe_sludge').length;

  const activeLPs = launchpads.filter((l) => l.isActive).length;
  const activeSBs = sludgeBarriers.filter((s) => s.isActive).length;

  const totalLaunches = launchpads.reduce((acc, l) => acc + l.launchesCount, 0);
  const totalDefused = sludgeBarriers.reduce((acc, s) => acc + s.impulsesDefusedCount, 0);

  const readiness = calculateEnvironmentalReadinessScore(cues);
  const pranaTotal = totalLaunches * 15 + totalDefused * 25;

  return {
    totalAudits,
    averageFrictionIndex: avgFI,
    frictionlessHabitsCount: frictionlessCount,
    sludgeHabitsCount: sludgeCount,
    activeLaunchpadsCount: activeLPs,
    activeSludgeBarriersCount: activeSBs,
    totalLaunchesExecuted: totalLaunches,
    totalImpulsesDefused: totalDefused,
    overallEnvironmentalReadinessScore: readiness,
    pranaAwardedTotal: pranaTotal,
  };
}

/**
 * Executes a Habit Launchpad ignition event
 */
export function executeLaunchpadIgnition(
  launchpad: HabitLaunchpadConfig
): { updatedLaunchpad: HabitLaunchpadConfig; pranaAwarded: number } {
  const updated: HabitLaunchpadConfig = {
    ...launchpad,
    launchesCount: launchpad.launchesCount + 1,
    lastLaunchedAt: new Date().toISOString(),
  };
  return {
    updatedLaunchpad: updated,
    pranaAwarded: 15,
  };
}

/**
 * Records a successful Sludge Barrier interception and impulse defusal
 */
export function recordSludgeInterception(
  barrier: SludgeBarrierConfig,
  wasImpulseDefused: boolean
): { updatedBarrier: SludgeBarrierConfig; pranaAwarded: number } {
  const updated: SludgeBarrierConfig = {
    ...barrier,
    interceptionsCount: barrier.interceptionsCount + 1,
    impulsesDefusedCount: wasImpulseDefused
      ? barrier.impulsesDefusedCount + 1
      : barrier.impulsesDefusedCount,
    lastInterceptedAt: new Date().toISOString(),
  };
  return {
    updatedBarrier: updated,
    pranaAwarded: wasImpulseDefused ? 25 : 5,
  };
}
