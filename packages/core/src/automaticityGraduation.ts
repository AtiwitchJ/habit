/**
 * Sprint 42: Asymptotic Habit Automaticity Assessment & Cognitive Bandwidth Graduation Protocol
 *
 * Grounded in:
 * 1. Dr. Phillippa Lally et al. (University College London, 2010)
 *    "How are habits formed: Modelling habit formation in the real world", European Journal of Social Psychology.
 *    Proved habit automaticity follows an asymptotic curve (y = a - b * e^(-c * t)), plateauing at an asymptote.
 * 2. Dr. Benjamin Gardner et al. (2012)
 *    Self-Report Behavioral Automaticity Index (SRBAI) — clinically validated 4-item subscale.
 * 3. George Miller (1956) & John Sweller (Cognitive Load Theory)
 *    Working memory has a strict capacity (7 ± 2 items, 4 ± 1 formative goals).
 *    Graduating formed habits to autonomic execution frees prefrontal bandwidth for new aspirations.
 */

export type AutomaticityStage = 'initiation' | 'consolidation' | 'internalization' | 'graduated';

export type HabitComplexity = 'micro' | 'moderate' | 'complex';

export type SpotCheckResponse = 'seamless' | 'occasional_friction' | 'relapsing';

export type MaintenanceHealth = 'pristine' | 'slipping' | 'needs_tuneup';

/**
 * Validated 4-item SRBAI questionnaire (Gardner et al., 2012).
 * Each response is a 1-7 Likert rating:
 * 1 = Strongly Disagree, 4 = Neutral, 7 = Strongly Agree.
 */
export interface SRBAIResponses {
  /** "Behavior is something I do automatically" */
  automatic: number;
  /** "Behavior is something I do without having to consciously remember" */
  withoutConsciousMemory: number;
  /** "Behavior is something I do without thinking" */
  withoutThinking: number;
  /** "Behavior is something I start doing before I realize I'm doing it" */
  beforeRealizing: number;
}

export interface SRBAIEvaluation extends SRBAIResponses {
  id: string;
  habitId: string;
  evaluatedAt: string; // ISO date
  compositeScore: number; // 0 - 100%
  consistencyRating: number; // 0.0 - 1.0 context stability
  notes?: string;
}

export interface AutomaticityTrajectory {
  habitId: string;
  habitName: string;
  complexity: HabitComplexity;
  stage: AutomaticityStage;
  currentAutomaticityScore: number; // 0 - 100%
  peakAutomaticityScore: number; // 0 - 100%
  daysTracked: number;
  consecutiveStreak: number;
  estimatedDaysToAsymptote: number;
  daysRemainingToGraduation: number;
  cognitiveSlotCost: number; // 0.0 - 1.0 slot load
  evaluations: SRBAIEvaluation[];
  isEligibleForGraduation: boolean;
  graduatedAt: string | null;
  glyphName: string | null;
  passivePranaBonus: number; // Daily passive Prana generated when graduated
  spotCheckIntervalDays: number; // Default: 14 days
  lastSpotCheckedAt: string | null;
  nextSpotCheckDueAt: string | null;
  maintenanceHealth: MaintenanceHealth;
  totalSpotChecksPassed: number;
}

export interface CognitiveBandwidthBudget {
  totalCapacity: number; // Default 5.0 slots (Miller's law limit)
  usedSlots: number;
  availableSlots: number;
  activeFormativeCount: number;
  graduatedAutopilotCount: number;
  utilizationPct: number;
  isOverloaded: boolean;
  alertLevel: 'optimal' | 'moderate' | 'overloaded';
  recommendationTh: string;
  recommendationEn: string;
}

export interface GraduationPerks {
  glyphName: string;
  glyphIcon: string;
  passivePranaPerDay: number;
  willpowerSavedLabelTh: string;
  willpowerSavedLabelEn: string;
  descriptionTh: string;
  descriptionEn: string;
}

export interface SpotCheckEvaluationResult {
  updatedTrajectory: AutomaticityTrajectory;
  health: MaintenanceHealth;
  pranaAwarded: number;
  messageTh: string;
  messageEn: string;
  requiresTuneUpSprint: boolean;
}

/**
 * Standard cognitive load cost by stage.
 * Once graduated, habits shift from Prefrontal goal-directed execution
 * to Basal Ganglia autonomic execution, dropping working memory cost to 0.0!
 */
export const STAGE_COGNITIVE_COSTS: Record<AutomaticityStage, number> = {
  initiation: 1.0, // High conscious effort & willpower drain
  consolidation: 0.6, // Emerging routine, occasional friction
  internalization: 0.3, // Fluid, rare conscious friction
  graduated: 0.0, // Fully autonomic / second nature
};

/**
 * Baseline days to asymptote based on Lally et al. (2010).
 * Simple cue-triggered micro-habits plateau quickly (~21-30 days).
 * Complex high-friction habits require deeper myelination (~66-84+ days).
 */
export const COMPLEXITY_ASYMPTOTE_BASELINE_DAYS: Record<HabitComplexity, number> = {
  micro: 28, // e.g., Drink water upon waking, take vitamin
  moderate: 66, // e.g., 20-min reading, 10-min meditation, journaling
  complex: 84, // e.g., 45-min gym workout, coding project, deliberate practice
};

/**
 * Calculates the composite SRBAI score (0 - 100%) from 4 Likert items (1 - 7).
 * Min raw sum = 4 (0%), Max raw sum = 28 (100%).
 */
export function calculateSRBAIScore(responses: SRBAIResponses): number {
  const clamp = (val: number) => Math.min(7, Math.max(1, Math.round(val)));
  const sum =
    clamp(responses.automatic) +
    clamp(responses.withoutConsciousMemory) +
    clamp(responses.withoutThinking) +
    clamp(responses.beforeRealizing);

  // Normalized: (sum - 4) / 24 * 100
  const normalized = ((sum - 4) / 24) * 100;
  return Number(normalized.toFixed(1));
}

/**
 * Infers the developmental stage based on automaticity score and consistency.
 */
export function determineAutomaticityStage(
  score: number,
  isAlreadyGraduated: boolean
): AutomaticityStage {
  if (isAlreadyGraduated) return 'graduated';
  if (score >= 80) return 'internalization';
  if (score >= 45) return 'consolidation';
  return 'initiation';
}

/**
 * Evaluates asymptotic automaticity trajectory using Lally's curve:
 * A(t) = A_max * (1 - e^(-c * t)) adjusted by SRBAI evaluations and streak consistency.
 */
export function computeAutomaticityTrajectory(
  habitId: string,
  habitName: string,
  complexity: HabitComplexity,
  daysTracked: number,
  consecutiveStreak: number,
  evaluations: SRBAIEvaluation[],
  isAlreadyGraduated: boolean = false,
  graduatedAt: string | null = null,
  glyphName: string | null = null,
  lastSpotCheckedAt: string | null = null,
  maintenanceHealth: MaintenanceHealth = 'pristine',
  totalSpotChecksPassed: number = 0
): AutomaticityTrajectory {
  const baselineDays = COMPLEXITY_ASYMPTOTE_BASELINE_DAYS[complexity];

  // Mathematical rate constant c based on complexity
  const c = 3.5 / baselineDays;

  // Theoretical automaticity from exponential asymptotic saturation (0 - 100%)
  const theoreticalScore = Math.min(95, 100 * (1 - Math.exp(-c * daysTracked)));

  // If user has provided empirical SRBAI evaluations, combine them (60% empirical, 40% behavioral streak)
  let currentScore: number;
  if (evaluations.length > 0) {
    const latestEval = evaluations[evaluations.length - 1];
    // Blend empirical SRBAI with behavioral frequency
    currentScore = Number((latestEval.compositeScore * 0.65 + theoreticalScore * 0.35).toFixed(1));
  } else {
    // If no explicit survey taken yet, derive conservative estimate from streak and days tracked
    const streakBonus = Math.min(15, consecutiveStreak * 0.5);
    currentScore = Number(Math.min(90, theoreticalScore * 0.85 + streakBonus).toFixed(1));
  }

  // If graduated, pin at or near mastery
  if (isAlreadyGraduated) {
    currentScore = Math.max(85, currentScore);
  }

  const stage = determineAutomaticityStage(currentScore, isAlreadyGraduated);
  const cognitiveSlotCost = STAGE_COGNITIVE_COSTS[stage];

  // Calculate days remaining to graduation
  const daysRemaining = isAlreadyGraduated
    ? 0
    : Math.max(0, baselineDays - Math.min(baselineDays, Math.max(daysTracked, consecutiveStreak)));

  // Check eligibility for graduation:
  // Must have currentScore >= 80, consecutiveStreak >= 21 (or daysTracked >= baselineDays * 0.75)
  const isEligible =
    !isAlreadyGraduated &&
    currentScore >= 78 &&
    (consecutiveStreak >= 21 || daysTracked >= Math.round(baselineDays * 0.75));

  // Determine next spot check date if graduated
  let nextSpotCheckDueAt: string | null = null;
  if (isAlreadyGraduated) {
    const lastCheckDate = lastSpotCheckedAt ? new Date(lastSpotCheckedAt) : new Date();
    const nextDate = new Date(lastCheckDate.getTime() + 14 * 86400000);
    nextSpotCheckDueAt = nextDate.toISOString().slice(0, 10);
  }

  return {
    habitId,
    habitName,
    complexity,
    stage,
    currentAutomaticityScore: currentScore,
    peakAutomaticityScore: Math.max(currentScore, evaluations.reduce((max, e) => Math.max(max, e.compositeScore), currentScore)),
    daysTracked,
    consecutiveStreak,
    estimatedDaysToAsymptote: baselineDays,
    daysRemainingToGraduation: daysRemaining,
    cognitiveSlotCost,
    evaluations,
    isEligibleForGraduation: isEligible,
    graduatedAt,
    glyphName,
    passivePranaBonus: isAlreadyGraduated ? 15 : 0,
    spotCheckIntervalDays: 14,
    lastSpotCheckedAt,
    nextSpotCheckDueAt,
    maintenanceHealth,
    totalSpotChecksPassed,
  };
}

/**
 * Calculates global cognitive bandwidth capacity across all user habits.
 * Follows Miller's working memory law (max 5.0 simultaneous formative efforts).
 */
export function calculateCognitiveBandwidth(
  trajectories: AutomaticityTrajectory[],
  totalCapacity: number = 5.0
): CognitiveBandwidthBudget {
  let usedSlots = 0;
  let activeFormativeCount = 0;
  let graduatedAutopilotCount = 0;

  for (const t of trajectories) {
    if (t.stage === 'graduated') {
      graduatedAutopilotCount++;
    } else {
      activeFormativeCount++;
      usedSlots += t.cognitiveSlotCost;
    }
  }

  usedSlots = Number(usedSlots.toFixed(2));
  const availableSlots = Number(Math.max(0, totalCapacity - usedSlots).toFixed(2));
  const utilizationPct = Math.min(150, Math.round((usedSlots / totalCapacity) * 100));
  const isOverloaded = usedSlots > totalCapacity;

  let alertLevel: CognitiveBandwidthBudget['alertLevel'] = 'optimal';
  if (isOverloaded) {
    alertLevel = 'overloaded';
  } else if (utilizationPct >= 75) {
    alertLevel = 'moderate';
  }

  let recommendationTh = 'พื้นที่ความจำใช้งานและพลังใจอยู่ในเกณฑ์ยอดเยี่ยม พร้อมโฟกัสเป้าหมายใหม่';
  let recommendationEn = 'Executive bandwidth is optimal. Ready to take on new intentional habits.';

  if (alertLevel === 'overloaded') {
    recommendationTh = `คุณกำลังโฟกัสการสร้างนิสัยพร้อมกันมากเกินไป (${usedSlots}/${totalCapacity} สล็อต) แนะนำให้พักหรือจบนิสัยที่ทำได้คล่องก่อน`;
    recommendationEn = `Working memory overloaded (${usedSlots}/${totalCapacity} slots). Consider pausing or graduating established habits.`;
  } else if (alertLevel === 'moderate') {
    recommendationTh = `พลังใจเริ่มหนาแน่น (${usedSlots}/${totalCapacity} สล็อต) แนะนำให้รอนิสัยปัจจุบันก้าวหน้าก่อนเพิ่มนิสัยใหม่`;
    recommendationEn = `Bandwidth approaching capacity (${usedSlots}/${totalCapacity} slots). Wait for current habits to consolidate.`;
  }

  return {
    totalCapacity,
    usedSlots,
    availableSlots,
    activeFormativeCount,
    graduatedAutopilotCount,
    utilizationPct,
    isOverloaded,
    alertLevel,
    recommendationTh,
    recommendationEn,
  };
}

/**
 * Generates honorary perks upon habit graduation into the "Autopilot Hall of Mastery".
 */
export function generateGraduationPerks(habitName: string, complexity: HabitComplexity): GraduationPerks {
  const glyphMap: Record<HabitComplexity, { name: string; icon: string; prana: number }> = {
    micro: { name: 'Glyph of Autonomic Spark', icon: '⚡', prana: 10 },
    moderate: { name: 'Glyph of Enduring Rhythm', icon: '🔮', prana: 15 },
    complex: { name: 'Glyph of Basal Mastery', icon: '🏛️', prana: 25 },
  };

  const choice = glyphMap[complexity];

  return {
    glyphName: choice.name,
    glyphIcon: choice.icon,
    passivePranaPerDay: choice.prana,
    willpowerSavedLabelTh: 'ประหยัดพลังใจ 100% (เข้าสู่ระบบอัตโนมัติ)',
    willpowerSavedLabelEn: '100% Prefrontal Willpower Conserved (Autonomic Flow)',
    descriptionTh: `นิสัย "${habitName}" ถูกย้ายเข้าสู่คลังความชำนาญอัตโนมัติ ไม่ต้องคอยเช็กทุกวันในหน้าหลัก และมอบ Prana สถิตต่อเนื่องวันละ +${choice.prana}`,
    descriptionEn: `Habit "${habitName}" has graduated to autonomic mastery. Removed from daily clutter and confers +${choice.prana} passive daily Prana.`,
  };
}

/**
 * Graduates an eligible habit into the Autopilot Vault.
 */
export function graduateHabit(
  trajectory: AutomaticityTrajectory,
  timestampISO: string = new Date().toISOString()
): AutomaticityTrajectory {
  const perks = generateGraduationPerks(trajectory.habitName, trajectory.complexity);

  const nextCheck = new Date(new Date(timestampISO).getTime() + 14 * 86400000)
    .toISOString()
    .slice(0, 10);

  return {
    ...trajectory,
    stage: 'graduated',
    isEligibleForGraduation: false,
    graduatedAt: timestampISO,
    glyphName: perks.glyphName,
    passivePranaBonus: perks.passivePranaPerDay,
    cognitiveSlotCost: 0.0,
    maintenanceHealth: 'pristine',
    lastSpotCheckedAt: timestampISO.slice(0, 10),
    nextSpotCheckDueAt: nextCheck,
    currentAutomaticityScore: Math.max(88, trajectory.currentAutomaticityScore),
  };
}

/**
 * Evaluates a periodic spot-check pulse for a graduated habit.
 * - 'seamless': Habit runs automatically without slip (+20 Prana, health pristine)
 * - 'occasional_friction': Minor slips due to environment change (health slipping, gentle suggestion)
 * - 'relapsing': Severe relapse or drop-off (health needs_tuneup, offers 7-day tuneup sprint)
 */
export function evaluateSpotCheckPulse(
  trajectory: AutomaticityTrajectory,
  response: SpotCheckResponse,
  timestampISO: string = new Date().toISOString()
): SpotCheckEvaluationResult {
  const todayStr = timestampISO.slice(0, 10);
  const nextCheck14d = new Date(new Date(timestampISO).getTime() + 14 * 86400000)
    .toISOString()
    .slice(0, 10);

  if (response === 'seamless') {
    const updated: AutomaticityTrajectory = {
      ...trajectory,
      lastSpotCheckedAt: todayStr,
      nextSpotCheckDueAt: nextCheck14d,
      maintenanceHealth: 'pristine',
      totalSpotChecksPassed: trajectory.totalSpotChecksPassed + 1,
      currentAutomaticityScore: Math.min(100, trajectory.currentAutomaticityScore + 1.5),
    };
    return {
      updatedTrajectory: updated,
      health: 'pristine',
      pranaAwarded: 25,
      messageTh: 'สุดยอดมาก! นิสัยยังคงทำงานอย่างเป็นธรรมชาติโดยไม่ต้องใช้พลังใจ มอบรางวัล +25 Prana',
      messageEn: 'Exceptional! Habit remains seamlessly autonomic. Awarded +25 Prana.',
      requiresTuneUpSprint: false,
    };
  }

  if (response === 'occasional_friction') {
    const nextCheck7d = new Date(new Date(timestampISO).getTime() + 7 * 86400000)
      .toISOString()
      .slice(0, 10);
    const updated: AutomaticityTrajectory = {
      ...trajectory,
      lastSpotCheckedAt: todayStr,
      nextSpotCheckDueAt: nextCheck7d,
      maintenanceHealth: 'slipping',
      currentAutomaticityScore: Math.max(75, trajectory.currentAutomaticityScore - 4.0),
    };
    return {
      updatedTrajectory: updated,
      health: 'slipping',
      pranaAwarded: 10,
      messageTh: 'ตรวจพบบริบทเปลี่ยนแปลงเล็กน้อย ระบบตั้งเตือนตรวจความพร้อมอีกครั้งใน 7 วัน',
      messageEn: 'Minor contextual friction detected. Follow-up check scheduled in 7 days.',
      requiresTuneUpSprint: false,
    };
  }

  // response === 'relapsing'
  const nextCheck3d = new Date(new Date(timestampISO).getTime() + 3 * 86400000)
    .toISOString()
    .slice(0, 10);
  const updated: AutomaticityTrajectory = {
    ...trajectory,
    lastSpotCheckedAt: todayStr,
    nextSpotCheckDueAt: nextCheck3d,
    maintenanceHealth: 'needs_tuneup',
    currentAutomaticityScore: Math.max(65, trajectory.currentAutomaticityScore - 10.0),
  };
  return {
    updatedTrajectory: updated,
    health: 'needs_tuneup',
    pranaAwarded: 5,
    messageTh: 'ไม่เป็นไรเลย! เปิดใช้งาน "7-Day Refresher Sprint" ชั่วคราวเพื่อฟื้นฟูวงจรประสาทโดยไม่เสียประวัติเดิม',
    messageEn: 'No worries at all! Activated a gentle 7-Day Refresher Sprint to restore neural pathways with zero penalty.',
    requiresTuneUpSprint: true,
  };
}

/**
 * Pre-built templates for automaticity tracking and benchmarking.
 */
export function getPrebuiltAutomaticityPresets(): Array<{
  habitName: string;
  complexity: HabitComplexity;
  categoryTh: string;
  typicalDaysToAsymptote: number;
  triggerDescription: string;
}> {
  return [
    {
      habitName: 'ดื่มน้ำ 1 แก้วหลังตื่นนอน',
      complexity: 'micro',
      categoryTh: 'สุขภาพและสุขอนามัย',
      typicalDaysToAsymptote: 28,
      triggerDescription: 'ผูกกับสิ่งเร้าเดิม: ก้าวลงจากเตียงแล้วเดินตรงไปที่ครัว',
    },
    {
      habitName: 'นั่งสมาธิและกำหนดลมหายใจ 10 นาที',
      complexity: 'moderate',
      categoryTh: 'จิตวิทยาและสติ',
      typicalDaysToAsymptote: 66,
      triggerDescription: 'ผูกกับเวลาชงกาแฟเช้าหรือก่อนเริ่มเปิดคอมพิวเตอร์ทำงาน',
    },
    {
      habitName: 'ออกกำลังกายแบบเวทเทรนนิ่ง 45 นาที',
      complexity: 'complex',
      categoryTh: 'สมรรถภาพทางกาย',
      typicalDaysToAsymptote: 84,
      triggerDescription: 'เปลี่ยนชุดออกกำลังกายทันทีที่เลิกงาน พร้อมขวดน้ำและเพลย์ลิสต์',
    },
    {
      habitName: 'อ่านหนังสือพัฒนาตนเอง 15 หน้า',
      complexity: 'moderate',
      categoryTh: 'การเรียนรู้และการพัฒนา',
      typicalDaysToAsymptote: 66,
      triggerDescription: 'วางหนังสือไว้บนหมอนหนุน อ่านก่อนนอนแทนการไถหน้าจอ',
    },
  ];
}
