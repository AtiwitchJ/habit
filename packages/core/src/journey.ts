/**
 * packages/core/src/journey.ts
 * Pure TypeScript domain logic for Staged Behavioral Journeys,
 * Psychographic Onboarding, and Progressive Milestone Gating.
 *
 * Grounded in:
 * - Duke University Center for Advanced Hindsight (Dan Ariely) / Fabulous Benchmarks
 * - Noom CBT Psychographic Intake & Friction Diagnosis
 * - James Clear's Atomic Habits Identity Voting & Belief Shift Matrix
 * - Sweller's Cognitive Load Theory & Fogg's Tiny Habits Scaling
 */

export type PsychographicArchetype =
  | 'exhausted_perfectionist' // High ambition, low energy, vulnerable to Abstinence Violation Effect (AVE)
  | 'scattered_seeker'        // High distractibility, needs rigid linear sequence & high salience cues
  | 'cautious_starter'         // Low self-efficacy, requires ultra-tiny micro-habits under 2 minutes
  | 'burnout_rebuilding'       // High stress, circadian mismatch, needs restorative boundary habits
  | 'discipline_optimizer';    // High baseline consistency, seeks elite compounding & flow calibration

export type Chronotype = 'lion_morning' | 'bear_steady' | 'wolf_evening' | 'dolphin_variable';

export type PrimaryGoal = 'energy' | 'focus' | 'calm' | 'consistency' | 'fitness';

export type PastFailureReason = 'overambitious' | 'forgot' | 'low_energy' | 'discouraged' | 'bored';

export interface DiagnosticAnswers {
  primaryGoal: PrimaryGoal;
  chronotype: Chronotype;
  energyDipTime: 'mid_morning' | 'after_lunch' | 'evening' | 'irregular';
  pastFailureReason: PastFailureReason;
  dailyCommitmentMinutes: 2 | 5 | 10 | 20;
  identityStatement: string; // e.g. "A calm, energized person who honors their promises"
}

export interface PsychographicProfile {
  archetype: PsychographicArchetype;
  recommendedJourneyId: string;
  initialHabitId: string;
  confidenceScore: number; // 0.0 to 1.0
  reasoning: string[];
  prescribedHabitConstraintMax: number; // 1 for Chapter 1
  identityStatement?: string;
}

export interface JourneyNode {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  habitTemplateId: string;
  microStepDescription: string;
  minStreakToUnlockNext: number; // e.g., 3 consecutive days
  targetValue: number;
  unit?: string;
  identityTraits: string[];
  epistolaryLetter: {
    sender: 'Your Future Self' | 'Behavioral Guide';
    title: string;
    markdownBody: string;
    audioAmbience?: string;
  };
  dailyBiteLesson: {
    readTimeSeconds: number;
    title: string;
    content: string;
    reflectionPrompt: string;
  };
}

export interface JourneyChapter {
  id: string;
  title: string;
  description: string;
  nodes: JourneyNode[];
  completionRewardBadgeId: string;
  pranaBonusOnCompletion: number;
}

export interface UserJourneyProgress {
  userId: string;
  journeyId: string;
  currentChapterId: string;
  currentNodeId: string;
  unlockedNodeIds: string[];
  masteredNodeIds: string[];
  identityVotes: Record<string, number>; // Trait -> Vote count
  startedAt: string; // ISO8601
  lastCheckinAt?: string;
  vowSignatureDataUri?: string; // Stored canvas vector of vow
}

/**
 * Evaluates diagnostic answers and calculates the user's behavioral archetype,
 * matching them to an optimal evidence-based starting journey.
 */
export function classifyPsychographicProfile(answers: DiagnosticAnswers): PsychographicProfile {
  const reasoning: string[] = [];

  // 1. Check for Exhausted Perfectionist (High ambition, burned out by overcommitting)
  if (
    answers.pastFailureReason === 'overambitious' &&
    (answers.dailyCommitmentMinutes <= 5 || answers.primaryGoal === 'calm' || answers.primaryGoal === 'energy')
  ) {
    reasoning.push('User previously suffered from False Hope Syndrome and all-or-nothing cognitive traps.');
    reasoning.push('Recommended strategy: Strict 1-habit floor (under 2 minutes) with progressive habit stacking.');
    return {
      archetype: 'exhausted_perfectionist',
      recommendedJourneyId: 'journey_morning_momentum',
      initialHabitId: 'seed_water_morning',
      confidenceScore: 0.94,
      reasoning,
      prescribedHabitConstraintMax: 1,
      identityStatement: answers.identityStatement,
    };
  }

  // 2. Check for Burnout Rebuilding (Circadian friction & evening chronotype)
  if (
    answers.chronotype === 'wolf_evening' ||
    answers.energyDipTime === 'mid_morning' ||
    (answers.primaryGoal === 'energy' && answers.pastFailureReason === 'low_energy')
  ) {
    reasoning.push('Circadian mismatch detected: standard early-morning routines trigger severe prefrontal friction.');
    reasoning.push('Recommended strategy: Evening screen sunset, melatonin priming, and delayed cognitive ramp.');
    return {
      archetype: 'burnout_rebuilding',
      recommendedJourneyId: 'journey_circadian_reset',
      initialHabitId: 'seed_evening_screen_sunset',
      confidenceScore: 0.89,
      reasoning,
      prescribedHabitConstraintMax: 1,
      identityStatement: answers.identityStatement,
    };
  }

  // 3. Check for Scattered Seeker (High distractibility / cue deficiency)
  if (answers.pastFailureReason === 'forgot' || answers.pastFailureReason === 'bored' || answers.primaryGoal === 'focus') {
    reasoning.push('Context cue deficiency: habits lack salience, physical anchors, and immediate dopaminergic feedback.');
    reasoning.push('Recommended strategy: High-salience visual anchoring and micro-rewards with deep focus sprints.');
    return {
      archetype: 'scattered_seeker',
      recommendedJourneyId: 'journey_deep_focus',
      initialHabitId: 'seed_desk_clear_anchor',
      confidenceScore: 0.88,
      reasoning,
      prescribedHabitConstraintMax: 1,
      identityStatement: answers.identityStatement,
    };
  }

  // 4. Check for Discipline Optimizer (High time commitment, consistency goal)
  if (answers.dailyCommitmentMinutes >= 15 && answers.primaryGoal === 'consistency') {
    reasoning.push('High baseline self-efficacy: user seeks systemic optimization and deliberate practice.');
    reasoning.push('Recommended strategy: Flow state calibration and multi-tier habit periodization.');
    return {
      archetype: 'discipline_optimizer',
      recommendedJourneyId: 'journey_morning_momentum',
      initialHabitId: 'seed_water_morning',
      confidenceScore: 0.92,
      reasoning,
      prescribedHabitConstraintMax: 2,
      identityStatement: answers.identityStatement,
    };
  }

  // 5. Default: Cautious Starter (Gentle baseline progression)
  reasoning.push('Baseline habit formation path emphasizing confidence building and friction reduction.');
  reasoning.push('Recommended strategy: 1 un-failable micro-habit for 3 consecutive days.');
  return {
    archetype: 'cautious_starter',
    recommendedJourneyId: 'journey_morning_momentum',
    initialHabitId: 'seed_water_morning',
    confidenceScore: 0.85,
    reasoning,
    prescribedHabitConstraintMax: 1,
    identityStatement: answers.identityStatement,
  };
}

/**
 * Evaluates whether the next node in the journey is unlocked.
 * Non-negotiable Duke/Fabulous gate: Streak >= minStreak AND 7-day adherence >= 70%.
 */
export function canUnlockNextNode(
  currentNode: JourneyNode,
  currentStreak: number,
  completionRateLast7Days: number
): boolean {
  return currentStreak >= currentNode.minStreakToUnlockNext && completionRateLast7Days >= 0.70;
}

/**
 * Calculates identity evidence accumulation (Atomic Habits Identity Voting Matrix).
 * Each completion casts a vote for the specified identity traits.
 */
export function castIdentityVote(
  currentVotes: Record<string, number>,
  identityTraits: string[]
): Record<string, number> {
  const updated = { ...currentVotes };
  for (const trait of identityTraits) {
    const key = trait.trim().toLowerCase();
    if (key) {
      updated[key] = (updated[key] || 0) + 1;
    }
  }
  return updated;
}

/**
 * Computes Sweller's Cognitive Load Score based on active habits count and average automaticity.
 * When load exceeds 100, cognitive burnout risk is critical.
 */
export function calculateSwellerCognitiveLoad(activeHabitsCount: number, averageAutomaticity: number): {
  loadScore: number;
  isOverloaded: boolean;
  recommendation: string;
} {
  const safeAutomaticity = Math.max(0.05, Math.min(1.0, averageAutomaticity));
  // Inexperienced habits (low automaticity) impose massive intrinsic cognitive strain
  const intrinsicStrain = (activeHabitsCount * 18) / safeAutomaticity;
  const decisionParalysis = activeHabitsCount > 3 ? Math.pow(activeHabitsCount - 3, 1.8) * 4 : 0;
  const totalLoad = Math.round(intrinsicStrain + decisionParalysis);

  const isOverloaded = totalLoad > 100;
  let recommendation = 'Cognitive load is well within working memory capacity.';
  if (isOverloaded) {
    recommendation = 'Cognitive overload detected. Enforce the 1-Habit Staging Rule to prevent Day-7 Chasm drop-off.';
  } else if (totalLoad > 75) {
    recommendation = 'Approaching cognitive ceiling. Hold current routine steady before unlocking new nodes.';
  }

  return {
    loadScore: totalLoad,
    isOverloaded,
    recommendation,
  };
}

/**
 * Creates initial progress state for a new user entering a journey.
 */
export function createInitialJourneyProgress(
  userId: string,
  journeyId: string,
  initialChapter: JourneyChapter,
  vowSignatureDataUri?: string
): UserJourneyProgress {
  const firstNode = initialChapter.nodes[0];
  const initialNodeId = firstNode ? firstNode.id : 'node_start';

  return {
    userId,
    journeyId,
    currentChapterId: initialChapter.id,
    currentNodeId: initialNodeId,
    unlockedNodeIds: [initialNodeId],
    masteredNodeIds: [],
    identityVotes: {},
    startedAt: new Date().toISOString(),
    vowSignatureDataUri,
  };
}

/**
 * Evaluates progress and advances journey state when nodes meet unlock criteria.
 */
export function evaluateAndAdvanceJourney(
  progress: UserJourneyProgress,
  chapter: JourneyChapter,
  currentStreaksByNode: Record<string, number>,
  completionRatesByNode: Record<string, number>
): {
  updatedProgress: UserJourneyProgress;
  newlyUnlockedNodes: string[];
  newlyMasteredNodes: string[];
  chapterCompleted: boolean;
} {
  const newlyUnlockedNodes: string[] = [];
  const newlyMasteredNodes: string[] = [];
  const unlocked = new Set<string>(progress.unlockedNodeIds);
  const mastered = new Set<string>(progress.masteredNodeIds);

  for (let i = 0; i < chapter.nodes.length; i++) {
    const node = chapter.nodes[i];
    const streak = currentStreaksByNode[node.id] || 0;
    const rate = completionRatesByNode[node.id] !== undefined ? completionRatesByNode[node.id] : (streak >= node.minStreakToUnlockNext ? 1.0 : 0);

    // If node has achieved unlock criteria, mark as mastered if not already
    if (canUnlockNextNode(node, streak, rate)) {
      if (!mastered.has(node.id)) {
        mastered.add(node.id);
        newlyMasteredNodes.push(node.id);
      }

      // Unlock the next node if one exists
      if (i + 1 < chapter.nodes.length) {
        const nextNode = chapter.nodes[i + 1];
        if (!unlocked.has(nextNode.id)) {
          unlocked.add(nextNode.id);
          newlyUnlockedNodes.push(nextNode.id);
        }
      }
    }
  }

  // Check if all nodes in this chapter are mastered
  const allMastered = chapter.nodes.every((n) => mastered.has(n.id));
  const latestUnlockedNode = [...chapter.nodes]
    .reverse()
    .find((n) => unlocked.has(n.id))?.id || progress.currentNodeId;

  return {
    updatedProgress: {
      ...progress,
      currentNodeId: latestUnlockedNode,
      unlockedNodeIds: Array.from(unlocked),
      masteredNodeIds: Array.from(mastered),
    },
    newlyUnlockedNodes,
    newlyMasteredNodes,
    chapterCompleted: allMastered,
  };
}

/**
 * 30-Day Morning Momentum Curriculum:
 * Battle-tested 3-stage journey based on Duke Behavioral Economics.
 */
export const MORNING_MOMENTUM_JOURNEY: JourneyChapter[] = [
  {
    id: 'chap_1_awakening',
    title: 'บทที่ 1: จุดประกายพลังชีวิต (The Spark of Vitality)',
    description: 'ทลายความอัมพาตในการตัดสินใจ ด้วย 1 ไมโครแฮบิตที่ไม่มีวันล้มเหลว',
    completionRewardBadgeId: 'badge_first_spark',
    pranaBonusOnCompletion: 50,
    nodes: [
      {
        id: 'node_1_water',
        order: 1,
        title: 'ปลุกกายด้วยน้ำดื่ม 1 แก้ว',
        subtitle: 'โหวตเสียงแรกให้แก่การเคารพและฟื้นฟูร่างกาย',
        habitTemplateId: 'seed_water_morning',
        microStepDescription: 'ดื่มน้ำสะอาด 1 แก้วใหญ่ (250ml) ทันทีที่ลุกจากที่นอน',
        minStreakToUnlockNext: 3,
        targetValue: 250,
        unit: 'ml',
        identityTraits: ['vitality', 'self_respect', 'disciplined'],
        epistolaryLetter: {
          sender: 'Your Future Self',
          title: 'จดหมายจากคุณในอีก 30 วันข้างหน้า',
          markdownBody: `ถึงเพื่อนร่วมทางคนสำคัญ,

ตอนนี้คุณอาจกำลังสงสัยและตั้งคำถามในใจ: "แค่น้ำดื่มแก้วเดียวจะเปลี่ยนชีวิตฉันได้อย่างไร?"

นี่คือความลับทางพฤติกรรมศาสตร์ที่คนส่วนใหญ่ลืมไป: คุณไม่ได้กำลังสร้างนิสัยดื่มน้ำ... แต่คุณกำลัง "ทำลายวงจรอุบาทว์ของการผิดสัญญากับตัวเอง"

การเริ่มต้นด้วยการกระทำที่เล็กและเรียบง่ายจนสมองไม่มีข้ออ้างที่จะปฏิเสธ คือการลงคะแนนเสียงแรกให้กับตัวตนใหม่ของคุณ

ดื่มน้ำแก้วนี้ในเช้าวันพรุ่งนี้ สูดหายใจลึกๆ แล้วฉลองให้กับชัยชนะก้าวแรก ฉันจะรอคุณอยู่ที่ปลายทาง 30 วันข้างหน้า`,
          audioAmbience: 'binaural_dawn_waves',
        },
        dailyBiteLesson: {
          readTimeSeconds: 45,
          title: 'ทำไมก้าวเล็กๆ ถึงเปลี่ยนโครงสร้างสมองได้จริง',
          content: 'ดร. BJ Fogg แห่งมหาวิทยาลัยสแตนฟอร์ด ค้นพบว่าความคุ้นชินของนิสัย (Automaticity) ไม่ได้ขึ้นอยู่กับความยากง่าย แต่ขึ้นอยู่กับความรู้สึกสำเร็จทันที (Immediate Dopaminergic Win) ชัยชนะเล็กๆ จะหลั่งโดปามีน ลดแรงต้านของสมองส่วนหน้าสำหรับกิจกรรมทั้งวันที่เหลือ',
          reflectionPrompt: 'สังเกตความรู้สึกสดชื่นขณะที่หยดน้ำสัมผัสลำคอของคุณในเช้าแรก',
        },
      },
      {
        id: 'node_2_sunlight',
        order: 2,
        title: 'ตั้งเข็มนาฬิกาชีวภาพด้วยแสงแดดยามเช้า',
        subtitle: 'ใช้อนุภาคโฟตอนธรรมชาติรีเซ็ตคอร์ติซอลและความตื่นตัว',
        habitTemplateId: 'seed_morning_sunlight',
        microStepDescription: 'ก้าวออกไปรับแสงแดดอ่อนๆ ริมหน้าต่างหรือระเบียง 2 นาที ภายใน 30 นาทีแรกหลังตื่น',
        minStreakToUnlockNext: 3,
        targetValue: 2,
        unit: 'นาที',
        identityTraits: ['circadian_mastery', 'vitality', 'grounded'],
        epistolaryLetter: {
          sender: 'Behavioral Guide',
          title: 'ปลดล็อกศักยภาพนาฬิกาแม่บท (The Master SCN Clock)',
          markdownBody: `ยินดีด้วยที่คุณผ่านด่านแรกและดื่มน้ำต่อเนื่องครบ 3 วันสำเร็จ!

ตอนนี้เราจะต่อก้อนอิฐก้อนที่สอง: "แสงแดดยามเช้า" เมื่อโฟตอนตกกระทบเซลล์รับแสงในจอตา สัญญาณไฟฟ้าจะวิ่งตรงไปยับยั้งเมลาโทนินใน Suprachiasmatic Nucleus ทันที

ผลลัพธ์คือคุณจะกระปรี้กระเปร่าทันทีโดยไม่ต้องพึ่งคาเฟอีนล้นเกิน และร่างกายจะหลับง่ายขึ้นอย่างเป็นธรรมชาติในอีก 16 ชั่วโมงข้างหน้า`,
        },
        dailyBiteLesson: {
          readTimeSeconds: 60,
          title: 'พลังแห่งการรีเซ็ตจังหวะ Circadian',
          content: 'งานวิจัยจาก Stanford Neuroscience ระบุว่าการรับแสงธรรมชาติ 2-5 นาทีในตอนเช้า ช่วยกระตุ้นโฟกัสในการทำงานช่วงกลางวันได้สูงขึ้นถึง 34% และลดอาการนอนไม่หลับในเวลากลางคืนได้อย่างมีนัยสำคัญ',
          reflectionPrompt: 'มองขึ้นไปที่ท้องฟ้าเช้าวันพรุ่งนี้ ปล่อยให้แสงสว่างปลุกจิตวิญญาณของคุณ',
        },
      },
      {
        id: 'node_3_breakfast_nourish',
        order: 3,
        title: 'เติมพลังงานสมองอย่างมั่นคง',
        subtitle: 'ปกป้องสมองส่วนหน้า (PFC) จากอาการน้ำตาลตกยามบ่าย',
        habitTemplateId: 'seed_nourishing_breakfast',
        microStepDescription: 'รับประทานมื้อเช้าที่มีโปรตีนอย่างน้อย 15-20g และหลีกเลี่ยงน้ำตาลแปรรูป',
        minStreakToUnlockNext: 4,
        targetValue: 20,
        unit: 'กรัมโปรตีน',
        identityTraits: ['mindful_nutrition', 'resilience', 'disciplined'],
        epistolaryLetter: {
          sender: 'Your Future Self',
          title: 'ความมั่นคงที่แท้จริง อยู่เหนือความสับสนวุ่นวาย',
          markdownBody: `มองย้อนกลับไปสิ: คุณมีน้ำและแสงแดดยามเช้าคอยโอบอุ้มวันของคุณแล้ว

คุณไม่ได้ใช้แรงใจอย่างบ้าคลั่ง แต่คุณใช้ "ความอดทนเชิงกลยุทธ์ทีละสเต็ป"

ตอนนี้ส่งกรดอะมิโนที่จำเป็นให้สมองสร้างโดปามีนและเซโรโทนิน เติมพลังให้ร่างกายอันมีค่ายิ่งนี้`,
        },
        dailyBiteLesson: {
          readTimeSeconds: 50,
          title: 'หลีกเลี่ยงรถไฟเหาะของระดับน้ำตาล',
          content: 'มื้อเช้าที่มีคาร์โบไฮเดรตเชิงเดี่ยวสูงจะทำให้อินซูลินพุ่งสูงและดิ่งลงอย่างรวดเร็วตอน 11:00 น. ส่งผลให้สมองล้าและตัดสินใจพลาด โปรตีนและไขมันดีจะช่วยให้พลังงานสมองนิ่งสงบตลอดทั้งวัน',
          reflectionPrompt: 'คุณจะเลือกอาหารชนิดใดเพื่อมอบเป็นของขวัญให้พลังงานแก่ตัวเอง?',
        },
      },
    ],
  },
];

/**
 * Circadian Reset Curriculum for Evening Chronotypes (Night Owls).
 */
export const CIRCADIAN_RESET_JOURNEY: JourneyChapter[] = [
  {
    id: 'chap_circadian_1',
    title: 'บทที่ 1: ประตูสู่การพักผ่อน (The Twilight Gateway)',
    description: 'ลดความล้าสะสมและคืนความสงบให้ค่ำคืนของคุณ',
    completionRewardBadgeId: 'badge_twilight_sage',
    pranaBonusOnCompletion: 50,
    nodes: [
      {
        id: 'node_circ_1_screen_sunset',
        order: 1,
        title: 'พระอาทิตย์ตกของหน้าจอ (Screen Sunset)',
        subtitle: 'หรี่แสงสีฟ้า 30 นาทีก่อนนอน เพื่อปลดปล่อยเมลาโทนินธรรมชาติ',
        habitTemplateId: 'seed_evening_screen_sunset',
        microStepDescription: 'เปิดโหมด Night Shift / ลดแสงจอ และไม่จับมือถือก่อนนอน 15 นาที',
        minStreakToUnlockNext: 3,
        targetValue: 15,
        unit: 'นาที',
        identityTraits: ['circadian_mastery', 'peaceful_sleeper', 'self_compassion'],
        epistolaryLetter: {
          sender: 'Your Future Self',
          title: 'พักวางภาระของโลกไว้ภายนอก',
          markdownBody: `เพื่อนรัก,

คุณไม่ต้องพิสูจน์ตัวเองกับใครในความมืดมิดของค่ำคืนนี้ แสงสีฟ้าจากหน้าจอกำลังหลอกสมองว่ายังเป็นเวลาเที่ยงวัน

ปิดหน้าจอลง คืนความเงียบสงบให้ดวงตาของคุณ แล้วปล่อยให้ร่างกายได้เยียวยาตัวเอง`,
        },
        dailyBiteLesson: {
          readTimeSeconds: 40,
          title: 'เมลาโทนินกับความลึกของการหลับ (Deep Sleep Architecture)',
          content: 'แสงสีฟ้า 460nm ยับยั้งการหลั่งเมลาโทนินได้ถึง 85% การพักสายตาก่อนนอนเพียง 15 นาทีช่วยเพิ่มอัตราการหลับลึก (Stage 3 & 4 NREM) ได้มากกว่า 20%',
          reflectionPrompt: 'สัมผัสความอบอุ่นของหมอนและความเงียบที่เข้ามาแทนที่เสียงแจ้งเตือน',
        },
      },
    ],
  },
];

/**
 * Deep Focus Curriculum for High Distractibility & Scattered Seekers.
 */
export const DEEP_FOCUS_JOURNEY: JourneyChapter[] = [
  {
    id: 'chap_focus_1',
    title: 'บทที่ 1: แท่นบูชาแห่งสมาธิ (The Sanctuary of Focus)',
    description: 'จัดระเบียบพื้นที่ภายนอกเพื่อสร้างความปลอดโปร่งภายในจิตใจ',
    completionRewardBadgeId: 'badge_focus_architect',
    pranaBonusOnCompletion: 50,
    nodes: [
      {
        id: 'node_focus_1_desk_clear',
        order: 1,
        title: 'เคลียร์โต๊ะทำงาน 1 มุม (Desk Anchor)',
        subtitle: 'ลด Visual Friction เพื่อปลดปล่อยหน่วยความจำสมอง',
        habitTemplateId: 'seed_desk_clear_anchor',
        microStepDescription: 'เก็บของที่ไม่เกี่ยวข้องออกจากโต๊ะทำงาน 60 วินาทีก่อนเริ่มงาน',
        minStreakToUnlockNext: 3,
        targetValue: 1,
        unit: 'รอบ',
        identityTraits: ['focused_creator', 'minimalist', 'clarity'],
        epistolaryLetter: {
          sender: 'Behavioral Guide',
          title: 'พื้นที่สะอาด จิตใจสงบ',
          markdownBody: `เมื่อสายตาเห็นสิ่งของเกะกะ สมองจะถูกแย่งความสนใจไปประมวลผลตลอดเวลาโดยไม่รู้ตัว

การเคลียร์พื้นที่ 1 ผืน คือการประกาศกับตัวเองว่า: "ณ เวลานี้ ฉันกำลังทำงานนี้เพียงอย่างเดียว"`,
        },
        dailyBiteLesson: {
          readTimeSeconds: 45,
          title: 'Visual Clutter กับ Cognitive Bandwidth',
          content: 'งานวิจัยจาก Princeton Neuroscience Institute ระบุว่าวัตถุหลายชิ้นในลานสายตาจะแข่งขันกันเพื่อดึงดูดความสนใจในสมองส่วนการมองเห็น การจัดโต๊ะให้โล่งช่วยลดความวอกแวกและเพิ่มสมาธิได้ทันที',
          reflectionPrompt: 'มองพื้นที่ทำงานที่สะอาดแล้วสูดหายใจเข้าลึกๆ ก่อนเริ่มลงมือทำ',
        },
      },
    ],
  },
];

/**
 * Registry of prebuilt journeys.
 */
export function getPrebuiltJourneys(): Record<string, JourneyChapter[]> {
  return {
    journey_morning_momentum: MORNING_MOMENTUM_JOURNEY,
    journey_circadian_reset: CIRCADIAN_RESET_JOURNEY,
    journey_deep_focus: DEEP_FOCUS_JOURNEY,
  };
}
