/**
 * Sprint 61: Virtual Body Doubling & Mirror Neuron Co-Regulation Engine
 * 
 * Implements the "Focusmate-Inspired Ambient Body Double, Kinetic Accountability Lattice
 * & Micro-Declaration Flow Chamber" grounded in:
 * - Dr. Edward Hallowell's ADHD Body Doubling Clinical Trials (71% reduction in initiation friction)
 * - Dr. Giacomo Rizzolatti's Mirror Neuron Synchrony (Premotor F5 area activation)
 * - 3-Phase Flow Protocol: Micro-Declaration (60s) -> Deep Flow (25/50/75m) -> Debrief (60s)
 * - Mirror Neuron Synchrony Index (MNSI) and Emergency Unstick Rescue Protocol
 */

export type FlowDurationMinutes = 25 | 50 | 75;

export type FlowSessionPhase =
  | 'idle'
  | 'declaration' // 60s micro-commitment definition
  | 'deep_flow' // Main parallel focus timer
  | 'unstick_rescue' // 2m emergency activation gateway
  | 'debrief_celebration'; // 60s reflection and Prana award

export interface BodyDoubleProfile {
  id: string;
  name: string;
  role: string;
  avatarIcon: string;
  currentActivity: string;
  auraColor: string;
  focusRhythmBpm: number; // Synchronous breathing guide (6-12 bpm)
  bioMessage: string;
}

export interface SoundscapePreset {
  id: string;
  name: string;
  category: 'brown_noise' | 'binaural_alpha' | 'cafe_murmur' | 'gentle_rain' | 'clock_rhythm';
  description: string;
  icon: string;
}

export interface FlowSessionState {
  sessionId: string;
  habitId: string;
  habitName: string;
  targetDurationMinutes: FlowDurationMinutes;
  phase: FlowSessionPhase;
  phaseSecondsRemaining: number;
  totalElapsedSeconds: number;
  declaredMicroDeliverable: string;
  declarationClarityScore: number;
  bodyDouble: BodyDoubleProfile;
  presenceHeartbeatCount: number;
  synchronyIndex: number; // MNSI in [0.1, 1.0]
  unstickRescuesTriggered: number;
  isPaused: boolean;
  completedSuccessfully: boolean;
  pranaEarned: number;
  reflectionNotes?: string;
  startTime: string;
}

export interface SessionCompletionSummary {
  sessionId: string;
  habitId: string;
  habitName: string;
  durationMinutes: number;
  declaredTarget: string;
  mnsiScore: number;
  totalPranaAwarded: number;
  initiationLatencySeconds: number;
  unstickCount: number;
  flowIntegrityRating: 'unbroken' | 'rescued' | 'interrupted';
  reflectionNotes?: string;
  timestamp: string;
}

/**
 * Standard Library of Autonomous Anima Body Doubles with distinctive
 * focus personalities and rhythmic breathing baselines.
 */
export function getDefaultBodyDoubles(): BodyDoubleProfile[] {
  return [
    {
      id: 'double-luna-scribe',
      name: 'ลูน่า (Luna the Silent Scribe)',
      role: 'ผู้จดบันทึกความเงียบสงบ (Deep Writing & Architecture)',
      avatarIcon: '📜',
      currentActivity: 'กำลังร่างโครงสร้างระบบในสมุดโน้ตอย่างมีสมาธิ',
      auraColor: '#6366f1', // Indigo
      focusRhythmBpm: 6, // 6 breaths per minute (0.1 Hz resonant)
      bioMessage: 'เราจะนั่งเคียงข้างเธออย่างเงียบสงบ ทุกหยาดเหงื่อและความคิดมีค่าเสมอ',
    },
    {
      id: 'double-kael-thinker',
      name: 'คาเอล (Kael the Deep Thinker)',
      role: 'นักคิดวิเคราะห์เชิงลึก (Complex Problem Solving & Coding)',
      avatarIcon: '🧠',
      currentActivity: 'กำลังถอดรหัสอัลกอริทึมและพิสูจน์ข้อสมมติฐาน',
      auraColor: '#10b981', // Emerald
      focusRhythmBpm: 7,
      bioMessage: 'ปัญหาที่ยากจะคลี่คลายเมื่อเราแบ่งมันออกเป็นชิ้นเล็กๆ ลงมือทำไปพร้อมกันเลย',
    },
    {
      id: 'double-zenko-guardian',
      name: 'เซนโกะ (Zenko the Calm Guardian)',
      role: 'ผู้พิทักษ์ความตระหนักรู้ (Mindful Reading & Review)',
      avatarIcon: '🛡️',
      currentActivity: 'กำลังนั่งสมาธิและทบทวนเอกสารสำคัญ',
      auraColor: '#f59e0b', // Amber
      focusRhythmBpm: 5,
      bioMessage: 'ใจที่นิ่งสงบดั่งผิวน้ำ จะเห็นความจริงได้ชัดเจนที่สุด สูดลมหายใจแล้วเริ่มกัน',
    },
    {
      id: 'double-aria-pacer',
      name: 'อาเรีย (Aria the Kinetic Pacer)',
      role: 'ผู้นำจังหวะการลงมือ (Rapid Execution & Creative Sprints)',
      avatarIcon: '⚡',
      currentActivity: 'กำลังจัดการงานชิ้นสำคัญด้วยความเร็วคงที่สม่ำเสมอ',
      auraColor: '#ec4899', // Pink
      focusRhythmBpm: 8,
      bioMessage: 'การลงมือทำ 1 วินาที มีค่ามากกว่าการคิดทบทวน 1 ชั่วโมง ลุยไปด้วยกัน!',
    },
  ];
}

/**
 * Procedural ambient soundscape presets for cognitive entrainment
 */
export function getSoundscapePresets(): SoundscapePreset[] {
  return [
    {
      id: 'snd-brown-noise',
      name: 'Brownian Ocean Drone (คลื่นเสียงสีน้ำตาล)',
      category: 'brown_noise',
      description: 'ลดเสียงรบกวนในหัว เพิ่มสมาธิสำหรับผู้มีภาวะ ADHD',
      icon: '🌊',
    },
    {
      id: 'snd-binaural-alpha',
      name: '10Hz Alpha Isochronic Waves (คลื่นสมาธิอัลฟา)',
      category: 'binaural_alpha',
      description: 'กระตุ้นคลื่นสมองช่วง 8-12Hz เข้าสู่สภาวะ Deep Flow ไร้ความกังวล',
      icon: '🧘',
    },
    {
      id: 'snd-cafe-murmur',
      name: 'Hygge Cafe Ambient (บรรยากาศคาเฟ่เงียบ)',
      category: 'cafe_murmur',
      description: 'เสียงบรรยากาศแวดล้อมจำลองความรู้สึกไม่โดดเดี่ยว',
      icon: '☕',
    },
    {
      id: 'snd-gentle-rain',
      name: 'Kyoto Rain on Cedar (ฝนพรำบนหลังคาไม้)',
      category: 'gentle_rain',
      description: 'เสียงหยดน้ำเป็นจังหวะตามธรรมชาติ ผ่อนคลายระบบประสาทซิมพาเทติก',
      icon: '🌧️',
    },
    {
      id: 'snd-clock-rhythm',
      name: 'Metronomic Heartbeat (จังหวะชีพจรสมดุล)',
      category: 'clock_rhythm',
      description: 'จังหวะการเดินของเวลาที่นุ่มนวลช่วยตอกย้ำวินัยการโฟกัส',
      icon: '⏱️',
    },
  ];
}

/**
 * 2-Minute Emergency Unstick Rescue Prompts (ADHD Task Initiation Catalysts)
 */
export function getEmergencyUnstickPrompts(): string[] {
  return [
    'สิ่งเล็กที่สุดทางกายภาพที่เธอขยับได้ใน 30 วินาทีนี้คืออะไร? (เช่น เปิดไฟล์, เขียน 1 ประโยค, หยิบแก้วน้ำ)',
    'ไม่ต้องทำงานทั้งชิ้นให้เสร็จ แค่ทำให้มัน "แย่ๆ สัก 2 บรรทัด" ก่อน แล้วค่อยปรับแต่ง',
    'ลองบอกบอดี้ดับเบิ้ลของเธอว่า "ประโยคแรกสุดของงานนี้คืออะไร"',
    'หลับตา 10 วินาที สูดหายใจลึกๆ 1 ครั้ง แล้วแตะแป้นพิมพ์หรือปากกาแค่นั้นพอ',
  ];
}

/**
 * Evaluates the clarity and actionability of a declared micro-deliverable.
 * Specific, quantified deliverables score higher clarity (Γ_clarity ∈ [0.1, 1.0]).
 */
export function evaluateDeclarationClarity(text: string): {
  score: number;
  feedback: string;
  isActionOriented: boolean;
  hasMeasurableMetric: boolean;
} {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 5) {
    return {
      score: 0.2,
      feedback: 'เป้าหมายสั้นเกินไป ระบุสิ่งที่เป็นรูปธรรมที่เห็นผลลัพธ์ได้ชัดเจน',
      isActionOriented: false,
      hasMeasurableMetric: false,
    };
  }

  const actionVerbs = [
    'เขียน', 'ร่าง', 'อ่าน', 'เขียนโค้ด', 'ออกแบบ', 'สรุป', 'ทบทวน', 'แปล', 'วิเคราะห์',
    'แก้', 'ลบ', 'จัด', 'ทำ', 'คำนวณ', 'test', 'write', 'read', 'code', 'build', 'finish',
  ];
  const metrics = [
    'หน้า', 'บรรทัด', 'ข้อ', 'ไฟล์', 'บท', 'ชิ้น', 'ข้อความ', 'คำ', 'นาที', 'items', 'pages',
    'lines', 'tests', 'words', '1', '2', '3', '4', '5', '10', '20', '30',
  ];

  const lower = trimmed.toLowerCase();
  const isActionOriented = actionVerbs.some((v) => lower.includes(v));
  const hasMeasurableMetric = metrics.some((m) => lower.includes(m));

  let score = 0.4;
  if (isActionOriented) score += 0.3;
  if (hasMeasurableMetric) score += 0.2;
  if (trimmed.length >= 15) score += 0.1;

  score = Math.min(1.0, Math.max(0.2, score));

  let feedback = 'เป้าหมายชัดเจนดีมาก พร้อมเข้าสู่ห้องโฟกัสลึก!';
  if (!isActionOriented && !hasMeasurableMetric) {
    feedback = 'เป้าหมายกว้างไป ลองเพิ่มกริยาที่ชัดเจนและปริมาณผลลัพธ์ (เช่น "เขียน 1 ย่อหน้า")';
  } else if (!hasMeasurableMetric) {
    feedback = 'เป้าหมายมีการกระทำแล้ว หากเติมปริมาณที่วัดผลได้จะทรงพลังยิ่งขึ้น';
  }

  return {
    score: Math.round(score * 100) / 100,
    feedback,
    isActionOriented,
    hasMeasurableMetric,
  };
}

/**
 * Formula: Mirror Neuron Synchrony Index (MNSI)
 * MNSI = 0.40 * Ψ_presence + 0.35 * Γ_declaration + 0.25 * Φ_unbroken
 */
export function calculateMNSI(
  presenceContinuity: number,
  declarationClarity: number,
  unbrokenFraction: number,
): number {
  const p = Math.min(1.0, Math.max(0.1, presenceContinuity));
  const d = Math.min(1.0, Math.max(0.1, declarationClarity));
  const u = Math.min(1.0, Math.max(0.0, unbrokenFraction));

  const raw = 0.40 * p + 0.35 * d + 0.25 * u;
  return Math.round(Math.min(1.0, Math.max(0.1, raw)) * 100) / 100;
}

/**
 * Task Initiation Latency Reduction Model
 * τ_init(BodyDouble) = τ_solo * (1 - 0.72 * MNSI)
 */
export function calculateInitiationLatencyReduction(
  soloLatencyMinutes: number,
  mnsi: number,
): { reducedLatencyMinutes: number; percentReduction: number } {
  const clampedMNSI = Math.min(1.0, Math.max(0.1, mnsi));
  const factor = 1 - 0.72 * clampedMNSI;
  const reduced = Math.max(0.5, soloLatencyMinutes * factor);
  const percentReduction = Math.round((1 - factor) * 100);

  return {
    reducedLatencyMinutes: Math.round(reduced * 10) / 10,
    percentReduction,
  };
}

/**
 * Computes Anima Prana reward for a completed flow session
 */
export function calculatePranaReward(
  durationMinutes: FlowDurationMinutes,
  mnsiScore: number,
  unstickCount: number,
): number {
  const baseMap: Record<FlowDurationMinutes, number> = {
    25: 25,
    50: 55,
    75: 90,
  };

  const basePrana = baseMap[durationMinutes] || 25;
  // Multiplier scales from 0.8x up to 1.35x based on synchrony
  const mnsiMultiplier = 0.8 + (mnsiScore * 0.55);
  // Unstick rescue is compassionate: first unstick is free, extra subtracts only 2 prana
  const unstickPenalty = Math.max(0, (unstickCount - 1) * 2);

  const total = Math.max(10, Math.round(basePrana * mnsiMultiplier) - unstickPenalty);
  return total;
}

/**
 * Creates and initializes a new FlowSessionState
 */
export function createFlowSession(
  habitId: string,
  habitName: string,
  durationMinutes: FlowDurationMinutes = 25,
  doubleId?: string,
): FlowSessionState {
  const doubles = getDefaultBodyDoubles();
  const selectedDouble = doubles.find((d) => d.id === doubleId) || doubles[0];

  return {
    sessionId: `flow-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    habitId,
    habitName,
    targetDurationMinutes: durationMinutes,
    phase: 'declaration',
    phaseSecondsRemaining: 60, // 60s micro-declaration window
    totalElapsedSeconds: 0,
    declaredMicroDeliverable: '',
    declarationClarityScore: 0.3,
    bodyDouble: selectedDouble,
    presenceHeartbeatCount: 1,
    synchronyIndex: 0.5,
    unstickRescuesTriggered: 0,
    isPaused: false,
    completedSuccessfully: false,
    pranaEarned: 0,
    startTime: new Date().toISOString(),
  };
}

/**
 * Submits the micro-declaration and advances from declaration to deep_flow
 */
export function submitMicroDeclaration(
  session: FlowSessionState,
  declarationText: string,
): FlowSessionState {
  const evaluation = evaluateDeclarationClarity(declarationText);
  const targetSeconds = session.targetDurationMinutes * 60;

  const initialMNSI = calculateMNSI(1.0, evaluation.score, 0.0);

  return {
    ...session,
    phase: 'deep_flow',
    phaseSecondsRemaining: targetSeconds,
    declaredMicroDeliverable: declarationText.trim() || 'ตั้งใจโฟกัสให้เต็มที่ตลอดเซสชัน',
    declarationClarityScore: evaluation.score,
    synchronyIndex: initialMNSI,
    presenceHeartbeatCount: session.presenceHeartbeatCount + 1,
  };
}

/**
 * Ticks session by deltaSeconds (usually 1s)
 */
export function tickFlowSession(
  session: FlowSessionState,
  deltaSeconds: number = 1,
): FlowSessionState {
  if (session.isPaused || session.phase === 'idle' || session.phase === 'debrief_celebration') {
    return session;
  }

  const nextRemaining = Math.max(0, session.phaseSecondsRemaining - deltaSeconds);
  const nextElapsed = session.totalElapsedSeconds + deltaSeconds;
  const targetTotal = session.targetDurationMinutes * 60;

  if (session.phase === 'declaration') {
    if (nextRemaining === 0) {
      // Auto-advance to deep_flow with fallback declaration
      return submitMicroDeclaration(session, session.declaredMicroDeliverable || 'ทำภารกิจให้ก้าวหน้า');
    }
    return {
      ...session,
      phaseSecondsRemaining: nextRemaining,
      totalElapsedSeconds: nextElapsed,
    };
  }

  if (session.phase === 'unstick_rescue') {
    if (nextRemaining === 0) {
      // Unstick timeout, resume flow
      return {
        ...session,
        phase: 'deep_flow',
        phaseSecondsRemaining: Math.max(10, targetTotal - nextElapsed),
      };
    }
    return {
      ...session,
      phaseSecondsRemaining: nextRemaining,
      totalElapsedSeconds: nextElapsed,
    };
  }

  if (session.phase === 'deep_flow') {
    const unbrokenFraction = Math.min(1.0, nextElapsed / targetTotal);
    // Presence continuity stays near 0.95 - 1.0 unless excessive unstick
    const presenceContinuity = Math.max(0.4, 1.0 - (session.unstickRescuesTriggered * 0.1));
    const currentMNSI = calculateMNSI(
      presenceContinuity,
      session.declarationClarityScore,
      unbrokenFraction,
    );

    if (nextRemaining === 0) {
      // Flow phase completed! Advance to debrief
      const prana = calculatePranaReward(
        session.targetDurationMinutes,
        currentMNSI,
        session.unstickRescuesTriggered,
      );

      return {
        ...session,
        phase: 'debrief_celebration',
        phaseSecondsRemaining: 60,
        totalElapsedSeconds: nextElapsed,
        synchronyIndex: currentMNSI,
        completedSuccessfully: true,
        pranaEarned: prana,
      };
    }

    return {
      ...session,
      phaseSecondsRemaining: nextRemaining,
      totalElapsedSeconds: nextElapsed,
      synchronyIndex: currentMNSI,
      presenceHeartbeatCount: session.presenceHeartbeatCount + 1,
    };
  }

  return session;
}

/**
 * Triggers the 2-minute emergency unstick rescue when user freezes
 */
export function triggerEmergencyUnstick(session: FlowSessionState): {
  session: FlowSessionState;
  prompt: string;
  microStepMinutes: number;
} {
  const prompts = getEmergencyUnstickPrompts();
  const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];

  const updatedSession: FlowSessionState = {
    ...session,
    phase: 'unstick_rescue',
    phaseSecondsRemaining: 120, // 2 minutes micro-activation window
    unstickRescuesTriggered: session.unstickRescuesTriggered + 1,
  };

  return {
    session: updatedSession,
    prompt: randomPrompt,
    microStepMinutes: 2,
  };
}

/**
 * Resolves the emergency unstick rescue and returns to deep flow
 */
export function resolveEmergencyUnstick(
  session: FlowSessionState,
  microStepCompleted: boolean,
): FlowSessionState {
  const targetTotal = session.targetDurationMinutes * 60;
  const remainingFlowTime = Math.max(10, targetTotal - session.totalElapsedSeconds);

  // If micro step was completed, give a small boost to clarity
  const clarityBonus = microStepCompleted ? 0.05 : 0;
  const newClarity = Math.min(1.0, session.declarationClarityScore + clarityBonus);

  return {
    ...session,
    phase: 'deep_flow',
    phaseSecondsRemaining: remainingFlowTime,
    declarationClarityScore: newClarity,
  };
}

export function pauseFlowSession(session: FlowSessionState): FlowSessionState {
  return { ...session, isPaused: true };
}

export function resumeFlowSession(session: FlowSessionState): FlowSessionState {
  return { ...session, isPaused: false };
}

/**
 * Completes session and generates a permanent SessionCompletionSummary
 */
export function completeFlowSession(
  session: FlowSessionState,
  reflectionNotes?: string,
): SessionCompletionSummary {
  const targetMinutes = session.targetDurationMinutes;
  const mnsi = session.synchronyIndex;
  const unstickCount = session.unstickRescuesTriggered;
  const prana = calculatePranaReward(targetMinutes, mnsi, unstickCount);

  let flowIntegrityRating: 'unbroken' | 'rescued' | 'interrupted' = 'unbroken';
  if (!session.completedSuccessfully) {
    flowIntegrityRating = 'interrupted';
  } else if (unstickCount > 0) {
    flowIntegrityRating = 'rescued';
  }

  const { reducedLatencyMinutes } = calculateInitiationLatencyReduction(18, mnsi);

  return {
    sessionId: session.sessionId,
    habitId: session.habitId,
    habitName: session.habitName,
    durationMinutes: targetMinutes,
    declaredTarget: session.declaredMicroDeliverable,
    mnsiScore: mnsi,
    totalPranaAwarded: prana,
    initiationLatencySeconds: Math.round(reducedLatencyMinutes * 60),
    unstickCount,
    flowIntegrityRating,
    reflectionNotes: reflectionNotes || session.reflectionNotes,
    timestamp: new Date().toISOString(),
  };
}
