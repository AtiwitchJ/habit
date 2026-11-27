/**
 * @file packages/core/src/behavioralBarometer.ts
 * @description Sprint 44: Behavioral Barometer, Root-Cause Failure Attribution & Cognitive Reframing Engine
 *
 * Grounded in:
 * 1. "Way of Life" Barometer Model: Replacing toxic binary pass/fail with 4-state diagnostic tracking:
 *    Success (Green), Restful Grace / Skip (Blue), Friction Slip (Red), and Partial Effort (Amber).
 * 2. Dr. G. Alan Marlatt (Relapse Prevention & Abstinence Violation Effect - AVE):
 *    Preventing shame-spirals by decoupling lapses from internal moral defect ("I have no willpower")
 *    and anchoring them to external, diagnosable friction bottlenecks.
 * 3. Dr. Aaron Beck & David Burns (Cognitive Behavioral Therapy - CBT):
 *    Instant cognitive reframing of self-blame into tactical environmental adaptation and micro-remedies.
 * 4. Dr. Wendy Wood (Good Habits, Bad Habits) & Cass Sunstein / Richard Thaler (Nudge / Friction Sculpting):
 *    Habits thrive or perish based on choice architecture and situational friction hotspots.
 */

export type BarometerStatus = 'success' | 'rest_skip' | 'friction_slip' | 'partial_step';

export type RootCauseBottleneck =
  | 'energy_depletion'      // หมดพลังกาย / อดนอน / สมองล้า
  | 'time_compression'      // เวลาบีบคั้น / มีงานด่วนแทรก
  | 'environment_friction'  // สภาพแวดล้อมติดขัด / อุปกรณ์ไม่พร้อม / สถานที่ไม่เอื้อ
  | 'cognitive_overload'    // สับสน / ไม่รู้จะเริ่มตรงไหน / งานท่วมหัว
  | 'emotional_resistance'  // ผัดวันประกันพรุ่ง / ความกังวล / ขี้เกียจ / เบื่อหน่าย
  | 'social_sabotage';      // นัดสังสรรค์ / คนรอบข้างขัดจังหวะ / แรงกดดันทางสังคม

export type RestExcuseCategory =
  | 'intentional_rest_day'  // วันพักตามโปรแกรม (Rest Day / Muscle Recovery)
  | 'illness_or_injury'     // ป่วย / ไม่สบาย / บาดเจ็บ
  | 'travel_or_transit'     // เดินทาง / ติดภารกิจนอกสถานที่
  | 'mental_health_sanctuary' // พักฟื้นสภาพจิตใจ / วันผ่อนคลาย
  | 'holiday_or_celebration'; // วันหยุดเทศกาล / โอกาสพิเศษ

export interface BottleneckDefinition {
  type: RootCauseBottleneck;
  title: string;
  shortDesc: string;
  icon: string;
  cbtReframe: string;
  suggestedAction: string;
  frictionColor: string;
}

export interface RestExcuseDefinition {
  category: RestExcuseCategory;
  title: string;
  icon: string;
  description: string;
  protectsStreak: boolean;
}

export interface BarometerEntry {
  id: string;
  habitId: string;
  date: string; // ISO Date YYYY-MM-DD
  status: BarometerStatus;
  rootCause?: RootCauseBottleneck;
  excuseCategory?: RestExcuseCategory;
  userReflection?: string;
  cognitiveReframe?: string;
  nextActionAdjustment?: string;
  perceivedEffort?: number; // 1 (effortless) to 5 (exhausting)
  loggedAt: string; // ISO Timestamp
}

export interface BarometerMetrics {
  totalLoggedDays: number;
  successCount: number;
  restSkipCount: number;
  frictionSlipCount: number;
  partialCount: number;
  successRate: number; // 0.0 - 1.0 (excluding rest days from denominator or evaluating active days)
  effectiveConsistencyRate: number; // (success + rest_skip + partial*0.5) / total
  dominantBottleneck: RootCauseBottleneck | null;
  bottleneckBreakdown: Record<RootCauseBottleneck, { count: number; percentage: number }>;
  restBreakdown: Record<RestExcuseCategory, { count: number; percentage: number }>;
  frictionVulnerabilityScore: number; // 0 (invulnerable) to 100 (high hazard)
  restIntegrityScore: number; // 0 - 100% (healthy pacing vs burnout)
  suggestedIntervention: string;
  interventionCategory: 'environmental' | 'cognitive' | 'pacing' | 'social';
}

/**
 * Universal Taxonomy of Behavioral Bottlenecks with CBT Reframings
 */
export const BOTTLENECK_CATALOG: Record<RootCauseBottleneck, BottleneckDefinition> = {
  energy_depletion: {
    type: 'energy_depletion',
    title: 'หมดพลังงาน / ร่างกายอ่อนล้า (Energy Depletion)',
    shortDesc: 'แบตเตอรี่พลังใจและพลังกายหมดเกลี้ยง อดนอน หรือทำงานหนักจนล้า',
    icon: '🔋',
    cbtReframe: 'ร่างกายไม่ใช่เครื่องจักรและพลังใจเป็นทรัพยากรที่มีขีดจำกัด การพักผ่อนคือส่วนหนึ่งของการสร้างนิสัย ไม่ใช่ความอ่อนแอ',
    suggestedAction: 'คืนนี้จัดเวลานอนให้เร็วขึ้น 30 นาที และลดขนาดนิสัยวันพรุ่งนี้ลงเหลือแบบไมโคร (1 นาที)',
    frictionColor: '#f97316',
  },
  time_compression: {
    type: 'time_compression',
    title: 'เวลาบีบคั้น / คิวแทรก (Time Compression)',
    shortDesc: 'ตารางชีวิตแน่นขนัด มีภารกิจด่วนเข้ามาแทรกแซงช่วงเวลาปกติ',
    icon: '⏳',
    cbtReframe: 'แม้ในวันที่เวลาแทบไม่มี กฎ "Never Miss Twice" บอกว่าทำเพียง 2 นาทีเพื่อรักษาวงจรประสาท (Synaptic Circuit) ย่อมดีกว่าศูนย์เสมอ',
    suggestedAction: 'ปักหมุดเวลาสำรอง (Safety Buffer Window) ในตาราง หรือทำทันทีหลังตื่นนอนก่อนเปิดเช็กอีเมล',
    frictionColor: '#eab308',
  },
  environment_friction: {
    type: 'environment_friction',
    title: 'สิ่งแวดล้อมมีแรงเสียดทาน (Environment Friction)',
    shortDesc: 'อุปกรณ์ไม่พร้อม สถานที่ไม่อำนวย หรือมีสิ่งรบกวนขวางกั้น',
    icon: '🚧',
    cbtReframe: 'แรงเสียดทานภายนอกเพียง 20 วินาทีสามารถล้มความตั้งใจได้ การแก้ปัญหาคือการออกแบบสิ่งแวดล้อม (Choice Architecture) ไม่ใช่เพิ่มพลังใจ',
    suggestedAction: 'จัดเตรียมอุปกรณ์ เสื้อผ้า หรือเปิดเอกสารค้างไว้ตั้งแต่คืนนี้ ให้พร้อมหยิบจับใน 3 วินาทีแรก',
    frictionColor: '#ef4444',
  },
  cognitive_overload: {
    type: 'cognitive_overload',
    title: 'สมองล้า / ข้อมูลท่วมท้น (Cognitive Overload)',
    shortDesc: 'สับสน ไม่รู้จะเริ่มต้นจุดไหน มีเรื่องต้องคิดและตัดสินใจมากเกินไป',
    icon: '🧠',
    cbtReframe: 'สมองส่วนหน้า (Prefrontal Cortex) ทำงานล้นจนสั่งการไม่ไหว ไม่ใช่คุณไม่มีระเบียบวินัย จงตัดขั้นตอนที่ต้องตัดสินใจออกให้หมด',
    suggestedAction: 'เขียนเช็กลิสต์ขั้นตอนแรกสุด (First Physical Step) เช่น แค่สวมรองเท้า หรือแค่เปิดหน้ากระดาษว่าง',
    frictionColor: '#8b5cf6',
  },
  emotional_resistance: {
    type: 'emotional_resistance',
    title: 'แรงต้านทางอารมณ์ / กลัวไม่สมบูรณ์แบบ (Emotional Resistance)',
    shortDesc: 'ผัดวันประกันพรุ่ง รู้สึกเบื่อหน่าย หรือกลัวผลงานออกมาไม่ดีพอ',
    icon: '🛡️',
    cbtReframe: 'ความอยากผัดวันเกิดจากการพยายามหลีกเลี่ยงอารมณ์ลบชั่วคราว การทำแบบไม่สมบูรณ์แบบ (Imperfect Action) ชนะความสมบูรณ์แบบในจินตนาการเสมอ',
    suggestedAction: 'อนุญาตให้ตัวเองทำแบบห่วยๆ แค่ 3 นาที หากครบ 3 นาทีแล้วยังทรมานให้หยุดได้ทันที',
    frictionColor: '#ec4899',
  },
  social_sabotage: {
    type: 'social_sabotage',
    title: 'แรงกดดันสังคม / ปัจจัยรอบข้าง (Social Disruption)',
    shortDesc: 'โดนเพื่อนชวนไปสังสรรค์ สมาชิกในบ้านขัดจังหวะ หรือมีสังคมรอบตัวที่ไม่เอื้อ',
    icon: '👥',
    cbtReframe: 'ความสัมพันธ์ทางสังคมมีค่า แต่การเคารพขอบเขตและเป้าหมายของตนเองคือการสร้างความเคารพในตัวเองที่ยั่งยืนที่สุด',
    suggestedAction: 'เตรียมสคริปต์ปฏิเสธแบบสุภาพไว้ล่วงหน้า ("ช่วงนี้กำลังมีภารกิจ ขอตัว 15 นาทีเดี๋ยวตามไป") หรือชวนเพื่อนมาร่วมชาเลนจ์ด้วยกัน',
    frictionColor: '#06b6d4',
  },
};

/**
 * Legitimate Rest and Grace Categories
 */
export const REST_EXCUSE_CATALOG: Record<RestExcuseCategory, RestExcuseDefinition> = {
  intentional_rest_day: {
    category: 'intentional_rest_day',
    title: 'วันพักตามตาราง (Scheduled Rest Day)',
    icon: '🧘',
    description: 'วันฟื้นฟูกล้ามเนื้อและสมองตามโปรแกรม ช่วยป้องกันการบาดเจ็บและหมดไฟ',
    protectsStreak: true,
  },
  illness_or_injury: {
    category: 'illness_or_injury',
    title: 'ป่วย / ไม่สบาย / บาดเจ็บ (Sickness or Injury)',
    icon: '🩺',
    description: 'พักฟื้นร่างกายให้กลับมาแข็งแรงเต็มร้อยโดยไม่มีความรู้สึกผิด',
    protectsStreak: true,
  },
  travel_or_transit: {
    category: 'travel_or_transit',
    title: 'เดินทาง / ภารกิจเร่งด่วน (Travel & Transit)',
    icon: '✈️',
    description: 'อยู่นอกพื้นที่หรือกำลังเดินทางข้ามเขตเวลา ได้รับสิทธิ์รักษาสถิติ',
    protectsStreak: true,
  },
  mental_health_sanctuary: {
    category: 'mental_health_sanctuary',
    title: 'ฟื้นฟูสภาวะจิตใจ (Mental Sanctuary)',
    icon: '🌱',
    description: 'วันหยุดพักผ่อนเพื่อลดระดับคอร์ติซอลและคืนความสมดุลภายใน',
    protectsStreak: true,
  },
  holiday_or_celebration: {
    category: 'holiday_or_celebration',
    title: 'วันหยุดพิเศษ / เทศกาล (Celebration & Holiday)',
    icon: '🎉',
    description: 'ใช้เวลาคุณภาพกับครอบครัวและคนที่รักในโอกาสสำคัญ',
    protectsStreak: true,
  },
};

/**
 * Creates a validated Barometer log entry with automatic CBT reframing if a slip occurred.
 */
export function createBarometerEntry(params: {
  id?: string;
  habitId: string;
  date: string;
  status: BarometerStatus;
  rootCause?: RootCauseBottleneck;
  excuseCategory?: RestExcuseCategory;
  userReflection?: string;
  nextActionAdjustment?: string;
  perceivedEffort?: number;
  now?: string;
}): BarometerEntry {
  const {
    id = `baro_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    habitId,
    date,
    status,
    rootCause,
    excuseCategory,
    userReflection,
    nextActionAdjustment,
    perceivedEffort = 3,
    now = new Date().toISOString(),
  } = params;

  if (!habitId) throw new Error('habitId is required');
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('date must be valid YYYY-MM-DD');

  let cognitiveReframe: string | undefined;
  if (status === 'friction_slip' && rootCause) {
    const definition = BOTTLENECK_CATALOG[rootCause];
    if (definition) {
      cognitiveReframe = definition.cbtReframe;
    }
  }

  return {
    id,
    habitId,
    date,
    status,
    rootCause: status === 'friction_slip' ? rootCause : undefined,
    excuseCategory: status === 'rest_skip' ? excuseCategory : undefined,
    userReflection: userReflection?.trim() || undefined,
    cognitiveReframe,
    nextActionAdjustment: nextActionAdjustment?.trim() || undefined,
    perceivedEffort: Math.max(1, Math.min(5, Math.round(perceivedEffort))),
    loggedAt: now,
  };
}

/**
 * Calculates behavioral barometer metrics, bottleneck Pareto analysis, and targeted interventions.
 */
export function calculateBarometerMetrics(entries: BarometerEntry[], windowDays: number = 30): BarometerMetrics {
  const initialBottleneckBreakdown: Record<RootCauseBottleneck, { count: number; percentage: number }> = {
    energy_depletion: { count: 0, percentage: 0 },
    time_compression: { count: 0, percentage: 0 },
    environment_friction: { count: 0, percentage: 0 },
    cognitive_overload: { count: 0, percentage: 0 },
    emotional_resistance: { count: 0, percentage: 0 },
    social_sabotage: { count: 0, percentage: 0 },
  };

  const initialRestBreakdown: Record<RestExcuseCategory, { count: number; percentage: number }> = {
    intentional_rest_day: { count: 0, percentage: 0 },
    illness_or_injury: { count: 0, percentage: 0 },
    travel_or_transit: { count: 0, percentage: 0 },
    mental_health_sanctuary: { count: 0, percentage: 0 },
    holiday_or_celebration: { count: 0, percentage: 0 },
  };

  if (!entries || entries.length === 0) {
    return {
      totalLoggedDays: 0,
      successCount: 0,
      restSkipCount: 0,
      frictionSlipCount: 0,
      partialCount: 0,
      successRate: 0,
      effectiveConsistencyRate: 0,
      dominantBottleneck: null,
      bottleneckBreakdown: initialBottleneckBreakdown,
      restBreakdown: initialRestBreakdown,
      frictionVulnerabilityScore: 0,
      restIntegrityScore: 100,
      suggestedIntervention: 'เริ่มต้นบันทึกสถานะบารอมิเตอร์รายวันเพื่อสะท้อนแรงเสียดทานและโอกาสในการปรับปรุง',
      interventionCategory: 'cognitive',
    };
  }

  // Filter entries within window if applicable, otherwise take recent entries
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const recentEntries = sorted.slice(0, windowDays);

  let successCount = 0;
  let restSkipCount = 0;
  let frictionSlipCount = 0;
  let partialCount = 0;

  for (const entry of recentEntries) {
    switch (entry.status) {
      case 'success':
        successCount++;
        break;
      case 'rest_skip':
        restSkipCount++;
        if (entry.excuseCategory && initialRestBreakdown[entry.excuseCategory]) {
          initialRestBreakdown[entry.excuseCategory].count++;
        }
        break;
      case 'friction_slip':
        frictionSlipCount++;
        if (entry.rootCause && initialBottleneckBreakdown[entry.rootCause]) {
          initialBottleneckBreakdown[entry.rootCause].count++;
        }
        break;
      case 'partial_step':
        partialCount++;
        break;
    }
  }

  const total = recentEntries.length;
  // Calculate breakdown percentages
  if (frictionSlipCount > 0) {
    for (const key of Object.keys(initialBottleneckBreakdown) as RootCauseBottleneck[]) {
      const count = initialBottleneckBreakdown[key].count;
      initialBottleneckBreakdown[key].percentage = Math.round((count / frictionSlipCount) * 100);
    }
  }

  if (restSkipCount > 0) {
    for (const key of Object.keys(initialRestBreakdown) as RestExcuseCategory[]) {
      const count = initialRestBreakdown[key].count;
      initialRestBreakdown[key].percentage = Math.round((count / restSkipCount) * 100);
    }
  }

  // Find dominant bottleneck
  let maxCount = 0;
  let dominantBottleneck: RootCauseBottleneck | null = null;
  for (const key of Object.keys(initialBottleneckBreakdown) as RootCauseBottleneck[]) {
    if (initialBottleneckBreakdown[key].count > maxCount) {
      maxCount = initialBottleneckBreakdown[key].count;
      dominantBottleneck = key;
    }
  }

  // Active days: total minus rest days
  const activeDays = Math.max(1, total - restSkipCount);
  const successRate = Math.min(1, Math.max(0, successCount / activeDays));
  const effectiveConsistencyRate = Math.min(
    1,
    Math.max(0, (successCount + restSkipCount + partialCount * 0.5) / total)
  );

  // Friction Vulnerability Score (FVS): 0 - 100.
  // Higher frictionSlipCount relative to total logged days yields higher hazard.
  const slipRatio = frictionSlipCount / total;
  const fvs = Math.min(100, Math.round(slipRatio * 100));

  // Rest Integrity Score: 0 - 100.
  // Having 10-30% rest days is optimal for biological restoration. 0% indicates burnout risk, >50% indicates disengagement.
  const restRatio = restSkipCount / total;
  let restIntegrity = 100;
  if (restRatio === 0 && total >= 14) {
    restIntegrity = 65; // Warning: 14+ straight days without rest
  } else if (restRatio > 0.5) {
    restIntegrity = Math.max(20, Math.round((1 - restRatio) * 100));
  } else {
    restIntegrity = 95;
  }

  // Intervention formulation
  const { intervention, category } = generateTailoredIntervention(dominantBottleneck, {
    fvs,
    successRate,
    frictionSlipCount,
    total,
  });

  return {
    totalLoggedDays: total,
    successCount,
    restSkipCount,
    frictionSlipCount,
    partialCount,
    successRate: Math.round(successRate * 100) / 100,
    effectiveConsistencyRate: Math.round(effectiveConsistencyRate * 100) / 100,
    dominantBottleneck,
    bottleneckBreakdown: initialBottleneckBreakdown,
    restBreakdown: initialRestBreakdown,
    frictionVulnerabilityScore: fvs,
    restIntegrityScore: restIntegrity,
    suggestedIntervention: intervention,
    interventionCategory: category,
  };
}

/**
 * Generates tailored CBT & Behavioral Science interventions based on the user's primary friction bottleneck.
 */
export function generateTailoredIntervention(
  bottleneck: RootCauseBottleneck | null,
  context: { fvs: number; successRate: number; frictionSlipCount: number; total: number }
): { intervention: string; category: 'environmental' | 'cognitive' | 'pacing' | 'social' } {
  if (!bottleneck || context.frictionSlipCount === 0) {
    if (context.successRate >= 0.85) {
      return {
        intervention: 'โมเมนตัมกำลังยอดเยี่ยม! ให้รักษาวงจรความสม่ำเสมอนี้ต่อไป พร้อมหมั่นตรวจสอบว่ามีจุดใดเริ่มรู้สึกเหนื่อยล้าหรือไม่',
        category: 'pacing',
      };
    }
    return {
      intervention: 'มุ่งเน้นการบันทึกสถานะบารอมิเตอร์หลังทำนิสัยทุกครั้งเพื่อตรวจจับอุปสรรคก่อนที่นิสัยจะหลุด',
      category: 'cognitive',
    };
  }

  switch (bottleneck) {
    case 'energy_depletion':
      return {
        intervention: 'อุปสรรคหลักคือพลังงานหมด: แนะนำให้ปรับเวลาทำนิสัยมาเป็นช่วงเช้าที่มีพลังใจสูงสุด (Willpower Prime) หรือตั้งเป้าหมายแบบ Elastic Mini (เช่น 1 นาที) ในวันที่เหนื่อยล้า',
        category: 'pacing',
      };
    case 'time_compression':
      return {
        intervention: 'อุปสรรคหลักคือเวลาบีบคั้น: แนะนำให้ผูกนิสัยเข้ากับ Anchor Habit เดิม (Habit Stacking) เช่น ทำทันทีหลังกาแฟแก้วแรก และจำกัดระยะเวลาไม่เกิน 5 นาที',
        category: 'environmental',
      };
    case 'environment_friction':
      return {
        intervention: 'อุปสรรคหลักคือสิ่งแวดล้อมมีแรงต้าน: ใช้กฎ 20 วินาที โดยจัดวางสิ่งของและสภาพแวดล้อมให้พร้อมใช้ทันทีตั้งแต่คืนนี้ และนำสิ่งรบกวนไปซ่อนไว้ให้เข้าถึงยากที่สุด',
        category: 'environmental',
      };
    case 'cognitive_overload':
      return {
        intervention: 'อุปสรรคหลักคือสมองล้า: ย่อยขั้นตอนให้เหลือเพียงก้าวแรกทางกายภาพเพียงก้าวเดียว (Single Physical Trigger) โดยไม่ต้องคิดวางแผนซับซ้อน',
        category: 'cognitive',
      };
    case 'emotional_resistance':
      return {
        intervention: 'อุปสรรคหลักคือความกลัวหรือไม่พร้อม: นำหลัก WOOP และการลดทอนความสมบูรณ์แบบมาใช้ "ทำแบบไม่เพอร์เฟกต์ 2 นาที ดีกว่ารอวันที่พร้อม"',
        category: 'cognitive',
      };
    case 'social_sabotage':
      return {
        intervention: 'อุปสรรคหลักคือแรงกดดันรอบข้าง: สื่อสารขอบเขตเวลาส่วนตัวล่วงหน้า หรือเปลี่ยนเป็นนัดทำกิจกรรมร่วมกันเพื่อเปลี่ยนแรงต้านเป็นแรงสนับสนุน',
        category: 'social',
      };
  }
}

/**
 * Returns a quick motivational CBT reframe when a user logs a slip.
 */
export function getCognitiveReframePrompt(bottleneck: RootCauseBottleneck): string {
  const item = BOTTLENECK_CATALOG[bottleneck];
  return item ? item.cbtReframe : 'ทุกการสะดุดคือข้อมูล ไม่ใช่ความล้มเหลวส่วนบุคคล';
}

/**
 * Prebuilt sample barometer logs for seeding or testing.
 */
export function getSampleBarometerHistory(habitId: string = 'habit-vitality-1'): BarometerEntry[] {
  return [
    createBarometerEntry({
      habitId,
      date: '2026-11-20',
      status: 'success',
      perceivedEffort: 2,
    }),
    createBarometerEntry({
      habitId,
      date: '2026-11-21',
      status: 'success',
      perceivedEffort: 3,
    }),
    createBarometerEntry({
      habitId,
      date: '2026-11-22',
      status: 'rest_skip',
      excuseCategory: 'intentional_rest_day',
      userReflection: 'วันอาทิตย์ พักฟื้นกล้ามเนื้อตามโปรแกรม',
    }),
    createBarometerEntry({
      habitId,
      date: '2026-11-23',
      status: 'success',
      perceivedEffort: 3,
    }),
    createBarometerEntry({
      habitId,
      date: '2026-11-24',
      status: 'friction_slip',
      rootCause: 'time_compression',
      userReflection: 'ประชุมด่วนข้ามดึก ไม่ได้เตรียมชุดออกกำลังกาย',
      nextActionAdjustment: 'จัดเตรียมชุดวิ่งไว้ข้างเตียงตั้งแต่ตอนค่ำ',
      perceivedEffort: 5,
    }),
    createBarometerEntry({
      habitId,
      date: '2026-11-25',
      status: 'partial_step',
      userReflection: 'ทำท่าวิดพื้นสั้นๆ 5 ครั้งตอนพักเบรก',
      perceivedEffort: 2,
    }),
    createBarometerEntry({
      habitId,
      date: '2026-11-26',
      status: 'success',
      perceivedEffort: 3,
    }),
    createBarometerEntry({
      habitId,
      date: '2026-11-27',
      status: 'friction_slip',
      rootCause: 'energy_depletion',
      userReflection: 'นอนไม่หลับตื่นสาย สมองตื้อ',
      nextActionAdjustment: 'งดกาแฟหลังบ่ายสองเพื่อให้นอนหลับลึก',
      perceivedEffort: 4,
    }),
  ];
}
