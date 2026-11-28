/**
 * Somato-Behavioral Regulation, Polyvagal Vagus Nerve Activation & Somatosensory Micro-Reset Engine
 * Sprint 58: The "Autonomic State Shifter & 45-Second Vagal Reset Chamber"
 *
 * Neurophysiological Grounding & Reverse Engineering Benchmarks:
 * - Dr. Stephen Porges (Polyvagal Theory, 2011) & Deb Dana (2018):
 *   80% of vagal nerve fibers are afferent (bottom-up), conveying visceral signals to the brainstem.
 *   Autonomic dysregulation (Sympathetic fight/flight or Dorsal freeze) shunts blood flow away from the
 *   Prefrontal Cortex (PFC), rendering top-down cognitive willpower futile.
 * - Dr. Andrew Huberman (Stanford Neurobiology, 2023):
 *   The Cyclic Physiological Sigh (two rapid nasal inhales followed by extended oral sigh) rapidly
 *   engages the vagal brake within 30-45 seconds, defusing visceral friction by over 50%.
 * - Othership & Breathwrk:
 *   Reverse-engineered visual pacing dynamics, upgraded from standalone meditation audio to
 *   a real-time 3-state polyvagal diagnostic and instant pre-habit frictionless launcher.
 * - Calm & Fabulous:
 *   Overcoming static 15-minute generic breathing by delivering surgical 45-second micro-resets
 *   tied directly to habit resistance, subjective friction defusion, and Anima Prana transmutation.
 */

export type AutonomicState = 'sympathetic' | 'dorsal_vagal' | 'ventral_vagal';

export type SomaticProtocolType =
  | 'physiological_sigh' // Double nasal inhale, extended oral sigh (Sympathetic Down-Regulation)
  | 'bilateral_orienting' // Bilateral somatosensory tapping + visual panorama (Dorsal Up-Regulation)
  | 'heart_coherence'; // 5.5s inhale / 5.5s exhale resonant pacing at 0.1 Hz (Ventral Resonance)

export interface SomatoDiagnostic {
  state: AutonomicState;
  stateLabel: string;
  thaiLabel: string;
  bodilySigns: string[];
  recommendedProtocol: SomaticProtocolType;
  primaryAction: string;
  neurochemicalEffect: string;
  accentColor: string;
}

export interface PacingPhase {
  name: string;
  durationSeconds: number;
  instruction: string;
  visualCue: 'expand' | 'top_up' | 'contract' | 'tap_left' | 'tap_right' | 'hold';
}

export interface ProtocolConfig {
  protocol: SomaticProtocolType;
  title: string;
  subtitle: string;
  targetState: AutonomicState;
  neuroGoal: string;
  cycleSeconds: number;
  targetCycles: number;
  totalDurationSeconds: number;
  bonusXP: number;
  phases: PacingPhase[];
  thaiGuide: string;
}

export interface SomatoResetSession {
  id: string;
  habitId: string;
  habitName: string;
  stateBefore: AutonomicState;
  protocolUsed: SomaticProtocolType;
  durationSeconds: number;
  coherenceScore: number; // 0.1 to 1.0
  frictionBefore: number; // 1 to 10
  frictionAfter: number; // 1 to 10
  xpAwarded: number;
  completedAt: string;
}

export interface VagalToneAssessment {
  vagalToneIndex: number; // V_tone in [0, 1.0]
  pfcReengagementProb: number; // P_PFC in percentage [0, 100%]
  frictionReductionPercent: number; // e.g. 42%
  dominantAutonomicState: AutonomicState;
  weeklyResetsCount: number;
  totalSomatoXp: number;
  vagalHealthTier: 'optimal' | 'moderate' | 'compromised' | 'dysregulated';
}

/**
 * Diagnostic mapping for the 3 Polyvagal Autonomic States
 */
export function diagnoseAutonomicState(state: AutonomicState): SomatoDiagnostic {
  switch (state) {
    case 'sympathetic':
      return {
        state: 'sympathetic',
        stateLabel: 'Sympathetic Hyper-Arousal (Fight / Flight / Agitation)',
        thaiLabel: 'กระวนกระวาย ใจสั่น ฟุ้งซ่าน (Hyper-Arousal)',
        bodilySigns: [
          'หัวใจเต้นเร็ว หรือรู้สึกแน่นหน้าอก',
          'หายใจตื้น สั้น บริเวณคอและหน้าอกส่วนบน',
          'กรามกัดแน่น ไหล่ยกเกร็ง',
          'กระสับกระส่าย รู้สึกเร่งรีบแต่เริ่มทำงานไม่ได้',
        ],
        recommendedProtocol: 'physiological_sigh',
        primaryAction: 'Cyclic Physiological Sigh (ลดความตื่นเต้นกระตุ้น Vagal Brake ทันที)',
        neurochemicalEffect: 'ลด Cortisol & Epinephrine, กระตุ้น Parasympathetic Cardio-Deceleration ใน 30-45 วิ',
        accentColor: '#f87171', // Red / Rose
      };
    case 'dorsal_vagal':
      return {
        state: 'dorsal_vagal',
        stateLabel: 'Dorsal Vagal Hypo-Arousal (Freeze / Numbness / Executive Paralysis)',
        thaiLabel: 'เฉื่อยชา ตัวหนัก อัมพาตทางสมอง (Hypo-Arousal / Freeze)',
        bodilySigns: [
          'แขนขาหนักอึ้ง ไม่อยากขยับตัว',
          'สมองตื้อ เบลอ ไม่รับรู้อารมณ์ (Brain Fog & Numbness)',
          'ถอนหายใจยาวแบบไร้พลัง รู้สึกสิ้นหวังต่อเป้าหมาย',
          'จ้องหน้าจอนิ่งๆ ผลัดวันประกันพรุ่งโดยไร้แรงต้านที่ชัดเจน',
        ],
        recommendedProtocol: 'bilateral_orienting',
        primaryAction: 'Bilateral Somatosensory Tap & Panoramic Orienting (ปลุกระบบประสาทกลับสู่สมดุล)',
        neurochemicalEffect: 'กระตุ้น Ventral Vagal Nucleus Ambiguus, ฟื้นฟู Dopaminergic Arousal',
        accentColor: '#60a5fa', // Blue
      };
    case 'ventral_vagal':
    default:
      return {
        state: 'ventral_vagal',
        stateLabel: 'Ventral Vagal Social Safety & Flow Resonance',
        thaiLabel: 'ปลอดภัย มั่นคง พร้อมโฟกัสและเชื่อมต่อ (Ventral Flow)',
        bodilySigns: [
          'กล้ามเนื้อใบหน้าและดวงตาผ่อนคลาย สบาย',
          'การหายใจลึก ช้า และต่อเนื่องลงสู่กระบังลม',
          'ความรู้สึกปลอดภัย นิ่งสงบ มั่นใจ',
          'พร้อมเปิดรับความท้าทายของนิสัยใหม่',
        ],
        recommendedProtocol: 'heart_coherence',
        primaryAction: 'Heart-Brain Coherence Pacer (5.5 วินาที เข้า-ออก 0.1 Hz Resonance)',
        neurochemicalEffect: 'เพิ่ม Alpha Brainwave Synchronization, บูสต์ DHEA & Heart Rate Variability (HRV)',
        accentColor: '#34d399', // Emerald / Green
      };
  }
}

/**
 * Detailed pacing configuration for each surgical somatic protocol
 */
export function getProtocolConfig(protocol: SomaticProtocolType): ProtocolConfig {
  switch (protocol) {
    case 'physiological_sigh':
      return {
        protocol: 'physiological_sigh',
        title: 'Cyclic Physiological Sigh',
        subtitle: '2 Deep Inhales + 1 Long Extended Exhale',
        targetState: 'sympathetic',
        neuroGoal: 'กระตุ้น Vagus Nerve Brake ชะลออัตราการเต้นของหัวใจ และลดแรงต้านอัตโนมัติภายใน 45 วินาที',
        cycleSeconds: 9,
        targetCycles: 5,
        totalDurationSeconds: 45,
        bonusXP: 15,
        thaiGuide: 'สูดลมหายใจเข้าทางจมูกให้ลึก -> สูดเพิ่มอีกอึกสั้นๆ ให้ถุงลมปอดขยายสุด -> ผ่อนลมหายใจออกทางปากยาวๆ ช้าๆ',
        phases: [
          {
            name: 'สูดเข้าทางจมูก (Inhale 1)',
            durationSeconds: 2.5,
            instruction: 'สูดลมหายใจเข้าทางจมูกลึกๆ กระบังลมขยาย',
            visualCue: 'expand',
          },
          {
            name: 'สูดต่อเติมให้เต็ม (Top-Up Inhale)',
            durationSeconds: 1.0,
            instruction: 'สูดเพิ่มอีกกึกสั้นๆ ขยายถุงลมปอดให้ตึงเต็มที่',
            visualCue: 'top_up',
          },
          {
            name: 'ผ่อนออกทางปากยาวๆ (Extended Sigh)',
            durationSeconds: 5.5,
            instruction: 'เป่าลมหายใจออกทางปากช้าๆ ปล่อยความตึงเครียดออกหมด',
            visualCue: 'contract',
          },
        ],
      };
    case 'bilateral_orienting':
      return {
        protocol: 'bilateral_orienting',
        title: 'Bilateral Somato-Orienting Reset',
        subtitle: 'Alternating Taps + Panoramic Visual Grounding',
        targetState: 'dorsal_vagal',
        neuroGoal: 'หลุดจากสภาวะ Freeze ปลุกระบบประสาทสัมผัสซ้าย-ขวา คืนการตระหนักรู้สู่ร่างกาย',
        cycleSeconds: 6,
        targetCycles: 8,
        totalDurationSeconds: 48,
        bonusXP: 20,
        thaiGuide: 'เคาะมือเบาๆ สลับซ้าย-ขวาบนหน้าตัก พร้อมกวาดสายตามองรอบห้องอย่างช้าๆ รับรู้พื้นที่จริง',
        phases: [
          {
            name: 'เคาะสัมผัสซ้าย (Tap Left Knee)',
            durationSeconds: 1.5,
            instruction: 'เคาะมือซ้ายบนหน้าตัก รับรู้จุดสัมผัสทางกาย',
            visualCue: 'tap_left',
          },
          {
            name: 'เคาะสัมผัสขวา (Tap Right Knee)',
            durationSeconds: 1.5,
            instruction: 'เคาะมือขวาบนหน้าตัก สลับสัญญาณประสาทสองซีก',
            visualCue: 'tap_right',
          },
          {
            name: 'กวาดสายตามองรอบตัว (Panoramic Vision)',
            durationSeconds: 3.0,
            instruction: 'มองกว้างๆ 180 องศา สังเกตแสงและสี คืนความรู้สึกปลอดภัย',
            visualCue: 'hold',
          },
        ],
      };
    case 'heart_coherence':
    default:
      return {
        protocol: 'heart_coherence',
        title: 'Heart-Brain Coherence Pacer',
        subtitle: '0.1 Hz Resonant Breathing (5.5s Inhale / 5.5s Exhale)',
        targetState: 'ventral_vagal',
        neuroGoal: 'สร้างคลื่นความถี่ร่วมระหว่างหัวใจและสมอง ยกระดับความพร้อมและ Flow State ขั้นสูงสุด',
        cycleSeconds: 11,
        targetCycles: 4,
        totalDurationSeconds: 44,
        bonusXP: 25,
        thaiGuide: 'หายใจเข้าลึกอย่างนุ่มนวล 5.5 วินาที -> หายใจออกผ่อนคลายสม่ำเสมอ 5.5 วินาที ไร้รอยต่อ',
        phases: [
          {
            name: 'หายใจเข้านุ่มนวล (Smooth Inhale)',
            durationSeconds: 5.5,
            instruction: 'สูดลมหายใจเข้าช้าๆ นึกถึงความรู้สึกอบอุ่นที่กลางหน้าอก',
            visualCue: 'expand',
          },
          {
            name: 'หายใจออกสม่ำเสมอ (Smooth Exhale)',
            durationSeconds: 5.5,
            instruction: 'ปล่อยลมหายใจออกช้าๆ ร่างกายเบาสบายเข้าสู่ Flow',
            visualCue: 'contract',
          },
        ],
      };
  }
}

/**
 * 1. Dynamic Vagal Tone Index ($V_{\text{tone}} \in [0, 1.0]$)
 * Formula:
 * V_tone = clamp(0.40 * R_coherence + 0.35 * (1.0 - Friction_norm) + 0.25 * (N_resets / 5), 0, 1.0)
 */
export function calculateVagalToneIndex(params: {
  coherenceScore: number;
  somaticFriction: number; // 1 to 10 or 0 to 1
  weeklyResetCount: number;
}): number {
  const rCoherence = Math.max(0.1, Math.min(1.0, params.coherenceScore));

  // Normalize somatic friction to [0, 1.0] (1-10 scale where 1=min and 10=max, or 0.0-1.0)
  let frictionNorm = 0;
  if (params.somaticFriction >= 1.0) {
    frictionNorm = Math.max(0, Math.min(1.0, (params.somaticFriction - 1.0) / 9.0));
  } else {
    frictionNorm = Math.max(0, Math.min(1.0, params.somaticFriction));
  }

  const resetCountCap = Math.min(5, Math.max(0, params.weeklyResetCount));
  const resetTerm = resetCountCap / 5.0;

  const rawTone = 0.4 * rCoherence + 0.35 * (1.0 - frictionNorm) + 0.25 * resetTerm;
  const clamped = Math.max(0, Math.min(1.0, rawTone));
  return Math.round(clamped * 1000) / 1000;
}

/**
 * 2. Prefrontal Cortex Restoration Probability ($P_{\text{PFC}}$)
 * Formula: P_PFC = 1 / (1 + e^(-6.0 * (V_tone - 0.45)))
 * Returns percentage [0, 100%]
 */
export function calculatePFCReengagementProb(vagalToneIndex: number): number {
  const v = Math.max(0, Math.min(1.0, vagalToneIndex));
  const beta = 6.0;
  const theta = 0.45;
  const exponent = -beta * (v - theta);
  const prob = 1.0 / (1.0 + Math.exp(exponent));
  return Math.round(prob * 1000) / 10; // e.g. 85.8 (%)
}

/**
 * 3. Subjective Friction Defusion ($C_{\text{eff}}$)
 * Formula: C_eff = Math.max(1, Math.round(C_baseline * (1.0 - 0.55 * V_tone)))
 */
export function calculateFrictionDefusion(
  baselineFriction: number,
  vagalToneIndex: number
): {
  effectiveFriction: number;
  reductionPercent: number;
  frictionDelta: number;
} {
  const v = Math.max(0, Math.min(1.0, vagalToneIndex));
  const base = Math.max(1, Math.min(10, baselineFriction));
  const reductionFactor = 0.55 * v;
  const effectiveFriction = Math.max(1, Math.round(base * (1.0 - reductionFactor)));
  const reductionPercent = Math.round(reductionFactor * 100);
  const frictionDelta = Math.max(0, base - effectiveFriction);

  return {
    effectiveFriction,
    reductionPercent,
    frictionDelta,
  };
}

/**
 * 4. Somato-Resonance XP ($\text{XP}_{\text{soma}}$)
 * Formula: Math.round(baseXP * (1.0 + 0.60 * V_tone) + bonusProtocol)
 */
export function calculateSomatoXP(
  baseXP: number,
  vagalToneIndex: number,
  protocol: SomaticProtocolType
): number {
  const v = Math.max(0, Math.min(1.0, vagalToneIndex));
  const config = getProtocolConfig(protocol);
  const calculated = Math.round(baseXP * (1.0 + 0.6 * v) + config.bonusXP);
  return Math.max(config.bonusXP, calculated);
}

/**
 * Create a validated SomatoResetSession object
 */
export function createSomatoResetSession(params: {
  habitId: string;
  habitName: string;
  stateBefore: AutonomicState;
  protocolUsed: SomaticProtocolType;
  durationSeconds: number;
  coherenceScore: number;
  frictionBefore: number;
  frictionAfter: number;
  completedAt?: string;
  baseXP?: number;
}): SomatoResetSession {
  const vTone = calculateVagalToneIndex({
    coherenceScore: params.coherenceScore,
    somaticFriction: params.frictionAfter,
    weeklyResetCount: 1,
  });

  const xpAwarded = calculateSomatoXP(params.baseXP ?? 30, vTone, params.protocolUsed);

  return {
    id: `somato_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    habitId: params.habitId,
    habitName: params.habitName,
    stateBefore: params.stateBefore,
    protocolUsed: params.protocolUsed,
    durationSeconds: Math.max(15, params.durationSeconds),
    coherenceScore: Math.max(0.1, Math.min(1.0, params.coherenceScore)),
    frictionBefore: Math.max(1, Math.min(10, params.frictionBefore)),
    frictionAfter: Math.max(1, Math.min(10, params.frictionAfter)),
    xpAwarded,
    completedAt: params.completedAt || new Date().toISOString(),
  };
}

/**
 * Assess cumulative Vagal Tone & Autonomic History from past sessions
 */
export function assessVagalToneHistory(
  sessions: SomatoResetSession[],
  currentFriction: number = 4
): VagalToneAssessment {
  if (!sessions || sessions.length === 0) {
    const defaultTone = calculateVagalToneIndex({
      coherenceScore: 0.5,
      somaticFriction: currentFriction,
      weeklyResetCount: 0,
    });
    return {
      vagalToneIndex: defaultTone,
      pfcReengagementProb: calculatePFCReengagementProb(defaultTone),
      frictionReductionPercent: Math.round(0.55 * defaultTone * 100),
      dominantAutonomicState: 'ventral_vagal',
      weeklyResetsCount: 0,
      totalSomatoXp: 0,
      vagalHealthTier: 'moderate',
    };
  }

  // Count resets in last 7 days
  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const recentSessions = sessions.filter((s) => {
    const t = new Date(s.completedAt).getTime();
    return now - t <= sevenDaysMs;
  });

  const weeklyResetsCount = recentSessions.length;
  const avgCoherence =
    sessions.reduce((acc, s) => acc + s.coherenceScore, 0) / sessions.length;
  const avgFrictionAfter =
    sessions.reduce((acc, s) => acc + s.frictionAfter, 0) / sessions.length;
  const totalSomatoXp = sessions.reduce((acc, s) => acc + s.xpAwarded, 0);

  // Dominant state determination
  const stateCounts: Record<AutonomicState, number> = {
    sympathetic: 0,
    dorsal_vagal: 0,
    ventral_vagal: 0,
  };
  for (const s of sessions) {
    stateCounts[s.stateBefore] = (stateCounts[s.stateBefore] || 0) + 1;
  }
  let dominantState: AutonomicState = 'ventral_vagal';
  let maxCount = -1;
  for (const [st, cnt] of Object.entries(stateCounts)) {
    if (cnt > maxCount) {
      maxCount = cnt;
      dominantState = st as AutonomicState;
    }
  }

  const vagalToneIndex = calculateVagalToneIndex({
    coherenceScore: avgCoherence,
    somaticFriction: avgFrictionAfter,
    weeklyResetCount: weeklyResetsCount,
  });

  const pfcReengagementProb = calculatePFCReengagementProb(vagalToneIndex);
  const frictionReductionPercent = Math.round(0.55 * vagalToneIndex * 100);

  let vagalHealthTier: 'optimal' | 'moderate' | 'compromised' | 'dysregulated' = 'moderate';
  if (vagalToneIndex >= 0.75) {
    vagalHealthTier = 'optimal';
  } else if (vagalToneIndex >= 0.5) {
    vagalHealthTier = 'moderate';
  } else if (vagalToneIndex >= 0.3) {
    vagalHealthTier = 'compromised';
  } else {
    vagalHealthTier = 'dysregulated';
  }

  return {
    vagalToneIndex,
    pfcReengagementProb,
    frictionReductionPercent,
    dominantAutonomicState: dominantState,
    weeklyResetsCount,
    totalSomatoXp,
    vagalHealthTier,
  };
}

/**
 * Pre-populated default presets for common habit roadblocks
 */
export function getPrebuiltSomatoPresets(): Array<{
  id: string;
  title: string;
  habitType: string;
  state: AutonomicState;
  frictionLevel: number;
  description: string;
}> {
  return [
    {
      id: 'preset_deep_work_anxiety',
      title: 'ความกังวลและสมาธิแตกซ่านก่อนเริ่มงานลึก (Deep Work Anxiety)',
      habitType: 'การเขียนโค้ด / อ่านเปเปอร์ / ทำงานโฟกัส',
      state: 'sympathetic',
      frictionLevel: 8,
      description: 'รู้สึกหัวใจเต้นเร็ว อยู่ไม่สุข หันไปเปิดโซเชียลแทนที่จะเริ่มเขียนบรรทัดแรก',
    },
    {
      id: 'preset_workout_dorsal_freeze',
      title: 'อาการเฉื่อยชาตัวหนักก่อนออกกำลังกาย (Workout Executive Paralysis)',
      habitType: 'การไปยิม / วิ่งตอนเช้า / ยืดเหยียด',
      state: 'dorsal_vagal',
      frictionLevel: 9,
      description: 'นอนติดเตียง ร่างกายหนักอึ้ง ไม่อยากเปลี่ยนชุด แม้จะรู้ว่าออกกำลังกายแล้วดี',
    },
    {
      id: 'preset_evening_mindfulness_resonance',
      title: 'การเข้าสู่สมาธิและการผ่อนคลายยามค่ำ (Evening Wind-Down)',
      habitType: 'การนั่งสมาธิ / จดบันทึก / ปิดหน้าจอก่อนนอน',
      state: 'ventral_vagal',
      frictionLevel: 4,
      description: 'ปรับคลื่นสมองให้สงบนิ่งเพื่อพร้อมสำหรับการนอนหลับลึกและการฟื้นฟูร่างกาย',
    },
  ];
}
