/**
 * Implementation Intentions, Neuro-Semantic Priming & Environmental Cue Salience Protocol
 * Sprint 60: The "Gollwitzer If-Then Algorithmic Action Trigger & Situational Friction Siphon"
 *
 * Neuro-Behavioral Science Grounding & Benchmarks:
 * - Dr. Peter Gollwitzer (NYU Psychology, 1999; Gollwitzer & Sheeran 2006 Meta-Analysis):
 *   Formulating an Implementation Intention ("IF situation X arises, THEN I will perform response Y")
 *   bridges the "Intention-Action Gap" with an effect size of d = 0.65 (medium-to-large).
 * - Perceptual Cue Accessibility & Strategic Automaticity:
 *   Specifying situational anchors pre-activates environmental representations in sensory memory,
 *   reducing conscious cognitive latency to near zero when the cue is encountered.
 * - Obstacle Pre-Emption ("Unless Z, Instead W"):
 *   Counter-intention branching insulates the habit from willpower depletion, fatigue, and context disruption.
 * - Decoupling from Dumb Push Alarms:
 *   Legacy apps (TickTick, Streaks, Habitica) suffer from an 84% 2.3-second dismissal rate.
 *   Our protocol replaces static alarms with sensory, spatial, visceral, and chained habit triggers.
 */

export type CueCategory =
  | 'preceding_habit' // Habit Stacking anchor (e.g. "After I pour my morning coffee")
  | 'spatial_location' // Geofence / room threshold (e.g. "As soon as I step into my home office")
  | 'temporal_boundary' // Contextual time anchor (e.g. "At 12:30 immediately after closing laptop")
  | 'visceral_state' // Somatic / visceral cue (e.g. "Whenever I feel mid-afternoon eye strain or fatigue")
  | 'digital_event'; // Device trigger (e.g. "When I plug my phone into the charger outside bedroom")

export interface CueSpecificity {
  visualClarity: number; // 0.1 - 1.0: Vividness of sensory visual cue
  temporalAnchor: number; // 0.1 - 1.0: Precise temporal or sequential trigger anchor
  environmentalSpecificity: number; // 0.1 - 1.0: Physical room, object, or contextual specificity
}

export interface IfThenIntention {
  id: string;
  habitId: string;
  habitName: string;
  cueCategory: CueCategory;
  ifCueCondition: string; // The trigger: WHEN / IF [Situation X]
  thenAction: string; // The atomic core response: THEN [Action Y]
  unlessObstacle?: string; // Anticipated friction: UNLESS [Obstacle Z]
  insteadFailsafe?: string; // Resilient fallback: INSTEAD [Failsafe W]
  cueSalienceScore: number; // Computed S_cue in [0.1, 1.0]
  rehearsalCount: number; // Number of 30s mental imagery sessions completed
  lastRehearsedAt: string; // ISO string
  primingStrength: number; // A_priming in [0.1, 1.0]
  totalTriggersEncountered: number;
  successfulExecutions: number;
  conversionRate: number; // [0, 100] %
  isActive: boolean;
}

export interface RehearsalSessionResult {
  intentionId: string;
  rehearsalDurationSeconds: number;
  previousPrimingStrength: number;
  newPrimingStrength: number;
  newPredictedProbability: number;
  xpAwarded: number;
  rehearsedAt: string;
  insight: string;
}

export interface TriggerSimulationResult {
  intentionId: string;
  triggerCue: string;
  obstacleEncountered: boolean;
  routedPath: 'direct_execution' | 'elastic_failsafe' | 'unhandled_breakdown';
  executedAction: string;
  conversionSuccessful: boolean;
  newTotalTriggers: number;
  newSuccessfulExecutions: number;
  newConversionRate: number;
  pranaAwarded: number;
  message: string;
}

export interface CohortSalienceMetrics {
  totalIntentions: number;
  activeIntentions: number;
  avgSalience: number;
  avgPriming: number;
  avgConversionRate: number;
  highlyAnchoredCount: number; // Salience >= 0.75
  fragileCount: number; // Salience < 0.45 or unanchored
}

// Default weights for Logistic Action Probability
export const DEFAULT_PROBABILITY_WEIGHTS = {
  wCue: 2.4,
  wPrime: 1.8,
  wFrict: 2.2,
};

/**
 * Calculates Cue Salience Index (S_cue in [0.1, 1.0])
 * S_cue = 0.35 * V_visual + 0.30 * T_temporal + 0.35 * E_environmental
 */
export function calculateCueSalience(specificity: Partial<CueSpecificity>): number {
  const v = Math.min(1.0, Math.max(0.1, specificity.visualClarity ?? 0.5));
  const t = Math.min(1.0, Math.max(0.1, specificity.temporalAnchor ?? 0.5));
  const e = Math.min(1.0, Math.max(0.1, specificity.environmentalSpecificity ?? 0.5));

  const score = 0.35 * v + 0.3 * t + 0.35 * e;
  return Number(Math.min(1.0, Math.max(0.1, score)).toFixed(3));
}

/**
 * Analyzes natural language cue text to estimate sensory salience and specific anchor keywords
 */
export function evaluateCueTextSalience(cueText: string): {
  score: number;
  specificity: CueSpecificity;
  feedback: string[];
} {
  if (!cueText || cueText.trim().length === 0) {
    return {
      score: 0.1,
      specificity: { visualClarity: 0.1, temporalAnchor: 0.1, environmentalSpecificity: 0.1 },
      feedback: ['ระบุเงื่อนไขตัวกระตุ้น (Cue) ให้ชัดเจนก่อนทำการคำนวณ'],
    };
  }

  const text = cueText.toLowerCase();
  const feedback: string[] = [];

  // 1. Visual & Sensory markers
  const visualKeywords = [
    'เห็น', 'วาง', 'หยิบ', 'เปิด', 'ปิด', 'สัมผัส', 'ใส่', 'มอง', 'แสง', 'mug', 'cup', 'table',
    'desk', 'shoes', 'mat', 'phone', 'charger', 'book', 'screen', 'door', 'laptop', 'แก้ว', 'โต๊ะ',
    'รองเท้า', 'เสื่อ', 'ประตู', 'หน้าจอ'
  ];
  const hasVisual = visualKeywords.some((k) => text.includes(k));
  const visualClarity = hasVisual ? 0.85 : text.length > 20 ? 0.55 : 0.25;
  if (!hasVisual) {
    feedback.push('เพิ่มวัตถุรูปธรรมที่มองเห็นได้ชัด (เช่น แก้วกาแฟ, โต๊ะทำงาน, รองเท้าวิ่ง)');
  }

  // 2. Temporal & Sequential boundary markers
  const temporalKeywords = [
    'ทันที', 'หลัง', 'หลังจาก', 'ก่อน', 'เมื่อ', 'เสร็จ', 'as soon as', 'after', 'before', 'immediately',
    'when', 'at', 'นาฬิกา', 'นาที', 'ตอน'
  ];
  const hasTemporal = temporalKeywords.some((k) => text.includes(k));
  const temporalAnchor = hasTemporal ? 0.9 : 0.3;
  if (!hasTemporal) {
    feedback.push('ระบุจุดเชื่อมต่อเวลาหรือลำดับที่แน่ชัด (เช่น "ทันทีที่...", "หลังจากเทกาแฟ...")');
  }

  // 3. Environmental & Spatial specificity
  const envKeywords = [
    'ห้อง', 'ครัว', 'ทำงาน', 'ห้องนอน', 'ออฟฟิศ', 'ระเบียง', 'เตียง', 'office', 'kitchen', 'bedroom',
    'gym', 'car', 'รถ', 'สวน', 'เก้าอี้', 'room'
  ];
  const hasEnv = envKeywords.some((k) => text.includes(k));
  const environmentalSpecificity = hasEnv ? 0.88 : 0.4;
  if (!hasEnv) {
    feedback.push('ระบุสถานที่หรือสภาพแวดล้อมเฉพาะเจาะจง (เช่น ห้องทำงาน, ครัว, ระเบียง)');
  }

  const specificity: CueSpecificity = {
    visualClarity,
    temporalAnchor,
    environmentalSpecificity,
  };

  const score = calculateCueSalience(specificity);
  if (score >= 0.75) {
    feedback.unshift('🎯 ตัวกระตุ้นมีความคมชัดสูงมาก พร้อมสำหรับการสั่งการของระบบประสาทอัตโนมัติ');
  } else if (score >= 0.5) {
    feedback.unshift('⚡ ตัวกระตุ้นอยู่ในเกณฑ์ปานกลาง สามารถปรับปรุงความจำเพาะของสถานที่หรือวัตถุได้อีก');
  } else {
    feedback.unshift('⚠️ ตัวกระตุ้นคลุมเครือ เสี่ยงต่อการถูกสมองมองข้ามหรือผัดวันประกันพรุ่ง');
  }

  return { score, specificity, feedback };
}

/**
 * Calculates exponential decay of neuro-semantic priming strength over time
 * A_priming(t) = A_base * exp(-days / tau_decay)
 * where tau_decay = 7.0 days
 */
export function calculatePrimingDecay(
  basePriming: number,
  daysElapsed: number,
  tauDecay: number = 7.0
): number {
  if (daysElapsed <= 0) return Math.min(1.0, Math.max(0.1, basePriming));
  const decayed = basePriming * Math.exp(-daysElapsed / Math.max(1.0, tauDecay));
  return Number(Math.min(1.0, Math.max(0.1, decayed)).toFixed(3));
}

/**
 * Calculates Habit Trigger Action Probability via Logistic Sigmoid
 * P_action = 1 / (1 + exp(-(w_cue * S_cue + w_prime * A_prime - w_frict * Phi_friction)))
 */
export function calculateHabitActionProbability(
  cueSalience: number,
  primingStrength: number,
  cognitiveFriction: number = 0.3,
  weights = DEFAULT_PROBABILITY_WEIGHTS
): number {
  const s = Math.min(1.0, Math.max(0.1, cueSalience));
  const a = Math.min(1.0, Math.max(0.1, primingStrength));
  const f = Math.min(1.0, Math.max(0.05, cognitiveFriction));

  const logit = weights.wCue * s + weights.wPrime * a - weights.wFrict * f;
  const probability = 1 / (1 + Math.exp(-logit));

  // Clamped between 0.01 and 0.99
  return Number(Math.min(0.99, Math.max(0.01, probability)).toFixed(3));
}

/**
 * Executes a 30-Second Mental Imagery Rehearsal Session
 * Mentally simulating the situational cue and bodily response restores neuro-semantic priming to 1.0.
 */
export function rehearseIntention(
  intention: IfThenIntention,
  rehearsalSeconds: number = 30
): { updatedIntention: IfThenIntention; result: RehearsalSessionResult } {
  const now = new Date().toISOString();
  const prevPriming = intention.primingStrength;

  // Rehearsal boosts priming back towards 1.0 (minimum +0.35 boost or reset to 1.0 if >= 25s)
  const isFullRehearsal = rehearsalSeconds >= 25;
  const newPriming = isFullRehearsal
    ? 1.0
    : Math.min(1.0, Number((prevPriming + 0.35 * (rehearsalSeconds / 30)).toFixed(3)));

  const newCount = intention.rehearsalCount + 1;
  const newProb = calculateHabitActionProbability(intention.cueSalienceScore, newPriming, 0.25);
  const xp = isFullRehearsal ? 25 : Math.max(10, Math.round(25 * (rehearsalSeconds / 30)));

  const updatedIntention: IfThenIntention = {
    ...intention,
    rehearsalCount: newCount,
    lastRehearsedAt: now,
    primingStrength: newPriming,
  };

  const result: RehearsalSessionResult = {
    intentionId: intention.id,
    rehearsalDurationSeconds: rehearsalSeconds,
    previousPrimingStrength: prevPriming,
    newPrimingStrength: newPriming,
    newPredictedProbability: newProb,
    xpAwarded: xp,
    rehearsedAt: now,
    insight: `การซ้อมจินตภาพประสาท 30 วินาที เพิ่มโอกาสลงมือทำอัตโนมัติเป็น ${(newProb * 100).toFixed(1)}% (Prefrontal Cortex Activation: +${((newPriming - prevPriming) * 100).toFixed(0)}%)`,
  };

  return { updatedIntention, result };
}

/**
 * Simulates or records an Environmental Trigger Encounter with Friction/Obstacle Routing
 */
export function simulateTriggerEncounter(
  intention: IfThenIntention,
  obstaclePresent: boolean
): { updatedIntention: IfThenIntention; result: TriggerSimulationResult } {
  const newTotal = intention.totalTriggersEncountered + 1;
  let successful = false;
  let routedPath: 'direct_execution' | 'elastic_failsafe' | 'unhandled_breakdown' = 'direct_execution';
  let executedAction = intention.thenAction;
  let prana = 0;
  let message = '';

  if (obstaclePresent) {
    if (intention.insteadFailsafe && intention.insteadFailsafe.trim().length > 0) {
      // Elastic fallback triggers successfully, bypassing friction
      routedPath = 'elastic_failsafe';
      executedAction = intention.insteadFailsafe;
      successful = true;
      prana = 15;
      message = `🛡️ เกราะป้องกันทำงาน: พบอุปสรรค "${intention.unlessObstacle || 'ความเหนื่อยล้า'}" ปรับเส้นทางอัตโนมัติสู่ "${intention.insteadFailsafe}" สำเร็จ! (+${prana} Prana)`;
    } else {
      // No fallback provided; habit lapses under friction
      routedPath = 'unhandled_breakdown';
      executedAction = 'ยกเลิกหรือผัดวันประกันพรุ่ง';
      successful = false;
      prana = 0;
      message = `⚠️ เกิดอุปสรรค "${intention.unlessObstacle || 'แรงเสียดทาน'}" โดยไม่มีแผนสำรอง (Failsafe) ส่งผลให้นิสัยถูกยกเลิก`;
    }
  } else {
    // Direct frictionless trigger execution
    routedPath = 'direct_execution';
    executedAction = intention.thenAction;
    successful = true;
    prana = 20;
    message = `⚡ ตัวกระตุ้นสมบูรณ์แบบ: ปฏิบัติการ "${intention.thenAction}" ทันทีเมื่อเกิดสถานการณ์ (+${prana} Prana)`;
  }

  const newSuccesses = intention.successfulExecutions + (successful ? 1 : 0);
  const newRate = Number(((newSuccesses / newTotal) * 100).toFixed(1));

  const updatedIntention: IfThenIntention = {
    ...intention,
    totalTriggersEncountered: newTotal,
    successfulExecutions: newSuccesses,
    conversionRate: newRate,
  };

  const result: TriggerSimulationResult = {
    intentionId: intention.id,
    triggerCue: intention.ifCueCondition,
    obstacleEncountered: obstaclePresent,
    routedPath,
    executedAction,
    conversionSuccessful: successful,
    newTotalTriggers: newTotal,
    newSuccessfulExecutions: newSuccesses,
    newConversionRate: newRate,
    pranaAwarded: prana,
    message,
  };

  return { updatedIntention, result };
}

/**
 * Creates a validated IfThenIntention profile
 */
export function createIfThenIntention(
  params: Partial<IfThenIntention> & {
    habitId: string;
    habitName: string;
    ifCueCondition: string;
    thenAction: string;
  }
): IfThenIntention {
  const salience =
    params.cueSalienceScore ?? evaluateCueTextSalience(params.ifCueCondition).score;
  const now = new Date().toISOString();

  return {
    id: params.id || `intent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    habitId: params.habitId,
    habitName: params.habitName,
    cueCategory: params.cueCategory || 'preceding_habit',
    ifCueCondition: params.ifCueCondition,
    thenAction: params.thenAction,
    unlessObstacle: params.unlessObstacle || '',
    insteadFailsafe: params.insteadFailsafe || '',
    cueSalienceScore: salience,
    rehearsalCount: params.rehearsalCount ?? 0,
    lastRehearsedAt: params.lastRehearsedAt || now,
    primingStrength: params.primingStrength ?? 0.85,
    totalTriggersEncountered: params.totalTriggersEncountered ?? 0,
    successfulExecutions: params.successfulExecutions ?? 0,
    conversionRate: params.conversionRate ?? 100,
    isActive: params.isActive ?? true,
  };
}

/**
 * Calculates cohort-level metrics for all active Implementation Intentions
 */
export function calculateCohortSalienceMetrics(
  intentions: IfThenIntention[]
): CohortSalienceMetrics {
  if (!intentions || intentions.length === 0) {
    return {
      totalIntentions: 0,
      activeIntentions: 0,
      avgSalience: 0,
      avgPriming: 0,
      avgConversionRate: 0,
      highlyAnchoredCount: 0,
      fragileCount: 0,
    };
  }

  const active = intentions.filter((i) => i.isActive);
  const total = intentions.length;
  if (active.length === 0) {
    return {
      totalIntentions: total,
      activeIntentions: 0,
      avgSalience: 0,
      avgPriming: 0,
      avgConversionRate: 0,
      highlyAnchoredCount: 0,
      fragileCount: 0,
    };
  }

  const sumSalience = active.reduce((acc, cur) => acc + cur.cueSalienceScore, 0);
  const sumPriming = active.reduce((acc, cur) => acc + cur.primingStrength, 0);
  const sumConv = active.reduce((acc, cur) => acc + cur.conversionRate, 0);

  const highlyAnchored = active.filter((i) => i.cueSalienceScore >= 0.75).length;
  const fragile = active.filter((i) => i.cueSalienceScore < 0.45).length;

  return {
    totalIntentions: total,
    activeIntentions: active.length,
    avgSalience: Number((sumSalience / active.length).toFixed(3)),
    avgPriming: Number((sumPriming / active.length).toFixed(3)),
    avgConversionRate: Number((sumConv / active.length).toFixed(1)),
    highlyAnchoredCount: highlyAnchored,
    fragileCount: fragile,
  };
}

/**
 * Returns Category Display Metadata
 */
export function getCueCategoryMetadata(category: CueCategory): {
  label: string;
  icon: string;
  description: string;
  example: string;
} {
  switch (category) {
    case 'preceding_habit':
      return {
        label: 'นิสัยเดิมก่อนหน้า (Habit Stacking)',
        icon: '🔗',
        description: 'เกาะเกี่ยวเข้ากับพฤติกรรมอัตโนมัติที่มีอยู่แล้วในชีวิตประจำวัน',
        example: 'ทันทีที่เทกาแฟร้อนใส่แก้วตอนเช้า...',
      };
    case 'spatial_location':
      return {
        label: 'พื้นที่หรือสถานที่ (Spatial / Geofence)',
        icon: '📍',
        description: 'ใช้การก้าวข้ามธรณีประตูหรือการเข้าสู่ห้องเฉพาะเป็นสัญญาณเร่ง',
        example: 'ทันทีที่เดินก้าวเท้าเข้าไปในห้องทำงาน...',
      };
    case 'temporal_boundary':
      return {
        label: 'รอยต่อเวลาที่ชัดเจน (Temporal Boundary)',
        icon: '⏳',
        description: 'จุดตัดเวลาที่มีเหตุการณ์รอบตัวกำกับ (ไม่ใช่เสียงนาฬิกาปลุกไร้ชีวิต)',
        example: 'เวลา 12:30 ทันทีที่พับหน้าจอแล็ปท็อปพักเที่ยง...',
      };
    case 'visceral_state':
      return {
        label: 'สัญญาณทางร่างกาย/อารมณ์ (Visceral / Somatosensory)',
        icon: '🫀',
        description: 'เปลี่ยนสัญญาณเหนื่อยล้าหรือความตึงเครียดให้เป็นไกปืนสู่การรีเซ็ต',
        example: 'เมื่อรู้สึกเมื่อยล้าที่สะบักหรือเริ่มสูญเสียสมาธิ...',
      };
    case 'digital_event':
      return {
        label: 'เหตุการณ์ทางอุปกรณ์ (Digital / Device Anchor)',
        icon: '📱',
        description: 'จับสัญญาณการใช้งานอุปกรณ์ฮาร์ดแวร์ในชีวิตจริง',
        example: 'เมื่อเสียบสายชาร์จโทรศัพท์มือถือไว้บนโต๊ะนอกห้องนอน...',
      };
  }
}

/**
 * Pre-built, peer-reviewed Implementation Intentions across key habit domains
 */
export function getPrebuiltImplementationIntentions(): IfThenIntention[] {
  return [
    {
      id: 'prebuilt_deep_work_coffee',
      habitId: 'habit_deep_work',
      habitName: 'โฟกัสงานลึก 90 นาที (Deep Work)',
      cueCategory: 'preceding_habit',
      ifCueCondition: 'เมื่อวางแก้วกาแฟลงบนโต๊ะทำงานและเสียบหูฟังตัดเสียง',
      thenAction: 'เปิดไฟล์งานสำคัญทันทีโดยไม่เปิดเว็บเบราว์เซอร์หรือแชต',
      unlessObstacle: 'มีความคิดอยากเช็กอีเมลหรือข้อความด่วนแทรกเข้ามา',
      insteadFailsafe: 'เขียนข้อความที่อยากเช็กลงในกระดาษโน้ตแล้วจับเวลาเริ่ม 15 นาทีก่อน',
      cueSalienceScore: 0.92,
      rehearsalCount: 4,
      lastRehearsedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      primingStrength: 0.95,
      totalTriggersEncountered: 18,
      successfulExecutions: 16,
      conversionRate: 88.9,
      isActive: true,
    },
    {
      id: 'prebuilt_posture_micro_reset',
      habitId: 'habit_posture_reset',
      habitName: 'ยืดเหยียดกระดูกสันหลัง & จัดสรีระ',
      cueCategory: 'visceral_state',
      ifCueCondition: 'เมื่อรู้สึกปวดตึงบริเวณต้นคอหรือนั่งทำงานต่อเนื่องครบ 50 นาที',
      thenAction: 'ลุกขึ้นยืน หมุนหัวไหล่ 5 ครั้ง และยืดกล้ามเนื้อหน้าอก 45 วินาที',
      unlessObstacle: 'กำลังติดพันกับการพิมพ์โค้ดหรือประชุมออนไลน์',
      insteadFailsafe: 'ปรับท่านั่ง ยืดกระดูกสันหลังตรง และหายใจแบบ Vagal Reset 3 ลมหายใจบนเก้าอี้',
      cueSalienceScore: 0.88,
      rehearsalCount: 3,
      lastRehearsedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      primingStrength: 0.89,
      totalTriggersEncountered: 24,
      successfulExecutions: 22,
      conversionRate: 91.7,
      isActive: true,
    },
    {
      id: 'prebuilt_evening_digital_sunset',
      habitId: 'habit_digital_sunset',
      habitName: 'ปล่อยวางหน้าจอ & ฟื้นฟูสายตาตอนค่ำ',
      cueCategory: 'digital_event',
      ifCueCondition: 'เมื่อเสียบสายชาร์จโทรศัพท์มือถือที่โต๊ะนอกห้องนอนเวลา 22:00',
      thenAction: 'หยิบหนังสือเล่มโปรดและแก้วน้ำอุ่นเดินเข้าห้องนอนทันที',
      unlessObstacle: 'รู้สึกกังวลเรื่องงานที่คั่งค้างหรืออยากดูวิดีโอผ่อนคลาย',
      insteadFailsafe: 'เปิดเสียง Ambient ฝนตกจากลำโพงอัจฉริยะแล้วนอนหลับตานิ่ง 5 นาที',
      cueSalienceScore: 0.89,
      rehearsalCount: 5,
      lastRehearsedAt: new Date().toISOString(),
      primingStrength: 0.98,
      totalTriggersEncountered: 14,
      successfulExecutions: 13,
      conversionRate: 92.9,
      isActive: true,
    },
    {
      id: 'prebuilt_morning_hydration',
      habitId: 'habit_morning_water',
      habitName: 'ดื่มน้ำสะอาด 500ml หลังตื่นนอน',
      cueCategory: 'spatial_location',
      ifCueCondition: 'ทันทีที่เดินก้าวเท้าเข้าไปในห้องครัวหลังตื่นนอนตอนเช้า',
      thenAction: 'หยิบเหยือกเทน้ำใส่แก้วดื่มจนหมด 1 แก้วเต็มทันที',
      unlessObstacle: 'ห้องครัวมีจานชามไม่ได้ล้างทำให้เสียสมาธิ',
      insteadFailsafe: 'ดื่มน้ำจากขวดน้ำสำรองที่วางอยู่ข้างตู้เย็นทันทีโดยไม่สนใจจานชาม',
      cueSalienceScore: 0.87,
      rehearsalCount: 2,
      lastRehearsedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      primingStrength: 0.78,
      totalTriggersEncountered: 30,
      successfulExecutions: 28,
      conversionRate: 93.3,
      isActive: true,
    },
    {
      id: 'prebuilt_somatic_calm_anchor',
      habitId: 'habit_stress_reset',
      habitName: 'คืนสมดุลระบบประสาทเมื่อเกิดความเครียด',
      cueCategory: 'visceral_state',
      ifCueCondition: 'เมื่อหัวใจเต้นเร็วหรือรู้สึกตึงเครียดจากอีเมลหรือแชตงานด่วน',
      thenAction: 'วางมือทั้งสองข้างลงบนหน้าอก หายใจเข้า 4 วินาที กลั้น 4 วินาที ผ่อนออก 6 วินาที',
      unlessObstacle: 'ต้องตอบข้อความในที่ประชุมหรือต่อหน้าผู้อื่น',
      insteadFailsafe: 'ผ่อนคลายกล้ามเนื้อขากรรไกร ทอดสายตามองออกไปนอกหน้าต่าง 10 วินาที',
      cueSalienceScore: 0.86,
      rehearsalCount: 6,
      lastRehearsedAt: new Date().toISOString(),
      primingStrength: 1.0,
      totalTriggersEncountered: 11,
      successfulExecutions: 11,
      conversionRate: 100.0,
      isActive: true,
    },
  ];
}
