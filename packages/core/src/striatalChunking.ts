/**
 * Striatal Task-Bracketing & Basal Ganglia Motor Chunking Engine
 * Sprint 68: The "Ann Graybiel MIT Neuro-Chunking Protocol, Boundary-Anchoring Latch & Sub-Routine Automaticity Crystal"
 * 
 * Grounded in:
 * - Dr. Ann Graybiel (MIT McGovern Institute for Brain Research): Striatal Task-Bracketing & Neuro-Chunking.
 * - Basal Ganglia Neuro-Circuitry: Shift from distributed prefrontal deliberation to high-amplitude bookended firing
 *   (Start-Bracket Inflow Anchor & End-Bracket Reward Latch) with quiet striatal autopilot during sequence execution.
 * - Chunk Automaticity Index (CAI \in [0.00, 1.00]): Quantifies latency variance, consistency, and intra-step hesitations.
 * - Micro-Friction Bottleneck Diagnostics: Pinpoints high-latency inter-step drag and offers automated decomposition.
 * - Hands-Free Acoustic / Haptic Transition Runner: Zero-touch sequencing protecting fluid motor flow.
 */

export type SensoryCueModality = 'tactile' | 'auditory' | 'visual' | 'olfactory_gustatory' | 'temporal';

export interface StartBracketAnchor {
  sensoryCueTh: string; // e.g. "สัมผัสน้ำเย็นล้างหน้า / สวมรองเท้าวิ่ง / สัมผัสแก้วน้ำแรก"
  sensoryCueEn: string;
  cueModality: SensoryCueModality;
  onsetFrictionScore: number; // 1 - 10 (1 = minimal friction, 10 = high deliberation friction)
  prepAnchorNotesTh?: string; // Pre-staged cues e.g. "วางแก้วน้ำไว้ข้างเตียงตั้งแต่ก่อนนอน"
}

export interface MicroActionStep {
  stepId: string;
  titleTh: string;
  titleEn: string;
  expectedDurationSeconds: number;
  actualDurationSeconds?: number;
  isBottleneck: boolean;
  frictionPointNotesTh?: string;
  materialsRequiredTh?: string;
  transitionCueTh?: string; // e.g. "วางแก้วน้ำลงทันที แล้วก้าวเท้าไปที่โต๊ะทำงาน"
}

export interface EndBracketLatch {
  consolidationRewardTh: string; // e.g. "จิบชาเขียวอุ่น / บันทึกตราประทับพร้อมเสียงกระดิ่งเซน / ยืดแขนหายใจลึก"
  consolidationRewardEn: string;
  dopamineLatchStrength: number; // 1 - 10 (Sensory closure strength)
  pranaConsolidationYield: number; // 25 - 50 Prana
  celebrationSoundCue: 'chime' | 'singing_bowl' | 'zen_gong' | 'temple_bell' | 'woodblock';
  closingMantraTh?: string;
}

export type CrystallizationStatus =
  | 'fragmented_deliberate' // CAI < 0.50 (High cognitive strain, Prefrontal Cortex heavily active throughout)
  | 'assembling_sequence'  // 0.50 <= CAI < 0.85 (Habit chain assembling, occasional transition drag)
  | 'crystallized_chunk';  // CAI >= 0.85 (Ann Graybiel pure task-bracketing, quiet striatal autopilot)

export type ChunkCategory =
  | 'morning_ignition'
  | 'focus_deepwork'
  | 'evening_winddown'
  | 'athletic_kinetic'
  | 'mindful_centering'
  | 'custom';

export interface StriatalHabitChunk {
  id: string;
  chunkNameTh: string;
  chunkNameEn: string;
  descriptionTh: string;
  category: ChunkCategory;
  startBracketAnchor: StartBracketAnchor;
  microActions: MicroActionStep[];
  endBracketLatch: EndBracketLatch;
  chunkAutomaticityIndex: number; // CAI \in [0.00, 1.00]
  consecutiveCompletions: number;
  totalCompletions: number;
  crystallizationStatus: CrystallizationStatus;
  averageExecutionDurationSeconds: number;
  latencyCoefficientOfVariation: number; // CV_latency
  historicalHesitationRate: number; // Hesitations per session
  createdAt: string;
  updatedAt: string;
}

export type SessionPhase =
  | 'idle'
  | 'start_anchor_priming'
  | 'running_step'
  | 'inter_step_transition'
  | 'end_latch_consolidation'
  | 'completed'
  | 'paused';

export interface ChunkExecutionSessionState {
  sessionId: string;
  chunkId: string;
  phase: SessionPhase;
  currentStepIndex: number;
  stepStartedAt: number; // Timestamp ms
  stepElapsedSeconds: number;
  sessionStartedAt: number; // Timestamp ms
  totalSessionElapsedSeconds: number;
  recordedStepDurations: Record<string, number>; // stepId -> actual seconds
  transitionLatencies: number[]; // seconds elapsed between step completion and next start
  hesitationsCount: number; // Latencies > 45s
  isHandsFreeAutoAdvance: boolean;
  audioCueVolume: number; // 0.0 - 1.0
  pausedAt?: number;
}

export interface BottleneckDiagnosticResult {
  stepId: string;
  stepTitleTh: string;
  expectedDuration: number;
  actualDuration: number;
  delayPercentage: number;
  severity: 'normal' | 'mild_drag' | 'critical_bottleneck';
  refactoringSuggestionTh: string;
}

export interface ChunkSessionSummary {
  sessionId: string;
  chunkId: string;
  totalDurationSeconds: number;
  targetDurationSeconds: number;
  efficiencyRatio: number; // actual / target
  hesitationsDetected: number;
  newCAI: number;
  caiDelta: number;
  crystallizationTier: CrystallizationStatus;
  pranaAwarded: number;
  bottlenecks: BottleneckDiagnosticResult[];
  timestamp: string;
}

/**
 * 1. Calculate Chunk Automaticity Index (CAI \in [0.00, 1.00])
 * Models the Ann Graybiel MIT Task-Bracketing consolidation curve:
 * - Consistency in inter-step latency (Low CV = high striatal compression)
 * - Streak/repetition history (Up to 21 consecutive completions for full striatal groove)
 * - Absence of intra-sequence hesitations/pauses
 */
export function calculateChunkAutomaticityIndex(params: {
  cvLatency: number;
  consecutiveCompletions: number;
  hesitations: number;
  stepCount: number;
}): number {
  const { cvLatency, consecutiveCompletions, hesitations, stepCount } = params;

  // Term 1: Latency Consistency (Low CV -> High Automaticity)
  const clampedCv = Math.max(0, cvLatency);
  const termLatency = Math.max(0, 1.0 - clampedCv / 2.0) * 0.40;

  // Term 2: Repetition Consolidation (Up to 21 runs for full motor imprint)
  const safeCompletions = Math.max(0, consecutiveCompletions);
  const termRepetition = Math.min(1.0, safeCompletions / 21.0) * 0.35;

  // Term 3: Fluid Continuity (Absence of hesitation pauses)
  const safeStepCount = Math.max(1, stepCount);
  const hesitationRatio = Math.min(1.0, Math.max(0, hesitations) / safeStepCount);
  const termFluidity = (1.0 - hesitationRatio) * 0.25;

  const rawCai = termLatency + termRepetition + termFluidity;
  const clampedCai = Math.max(0.0, Math.min(1.0, rawCai));

  return Math.round(clampedCai * 10000) / 10000;
}

/**
 * 2. Determine Crystallization Status from CAI
 */
export function determineCrystallizationStatus(cai: number): CrystallizationStatus {
  if (cai >= 0.85) return 'crystallized_chunk';
  if (cai >= 0.50) return 'assembling_sequence';
  return 'fragmented_deliberate';
}

/**
 * 3. Calculate Boundary Bracketing Strength (\mathcal{B}_{bracket} \in [0.00, 1.00])
 * Evaluates the salience of the Start Anchor and End Latch relative to onset friction.
 */
export function calculateBoundaryBracketingStrength(
  startAnchor: StartBracketAnchor,
  endLatch: EndBracketLatch
): number {
  const anchorSalience = Math.max(1, Math.min(10, 11 - startAnchor.onsetFrictionScore));
  const latchReward = Math.max(1, Math.min(10, endLatch.dopamineLatchStrength));
  const frictionPenalty = Math.max(0.1, 1.0 - (startAnchor.onsetFrictionScore - 1) * 0.08);

  const rawStrength = ((anchorSalience + latchReward) / 20.0) * frictionPenalty;
  return Math.max(0.0, Math.min(1.0, Math.round(rawStrength * 1000) / 1000));
}

/**
 * 4. Helper: Calculate Coefficient of Variation (CV = sigma / mu)
 */
export function calculateCoefficientOfVariation(values: number[]): number {
  if (!values || values.length <= 1) return 0.0;

  const valid = values.filter((v) => Number.isFinite(v) && v >= 0);
  if (valid.length <= 1) return 0.0;

  const mean = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  if (mean === 0) return 0.0;

  const variance =
    valid.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (valid.length - 1);
  const stdDev = Math.sqrt(variance);

  return Math.round((stdDev / mean) * 1000) / 1000;
}

/**
 * 5. Diagnose Micro-Friction Bottlenecks in Step Execution
 */
export function diagnoseStepBottlenecks(
  steps: MicroActionStep[],
  recordedDurations: Record<string, number>,
  hesitationsByStep: Record<string, number> = {}
): BottleneckDiagnosticResult[] {
  return steps.map((step) => {
    const actual = recordedDurations[step.stepId] ?? step.expectedDurationSeconds;
    const expected = Math.max(1, step.expectedDurationSeconds);
    const delayRatio = (actual - expected) / expected;
    const delayPercentage = Math.round(delayRatio * 100);
    const hesitations = hesitationsByStep[step.stepId] ?? 0;

    let severity: 'normal' | 'mild_drag' | 'critical_bottleneck' = 'normal';
    let suggestion = 'จังหวะการเคลื่อนไหวราบรื่น สอดคล้องกับเส้นประสาท Striatum ตามเกณฑ์';

    if (delayPercentage > 100 || hesitations >= 2 || actual >= expected * 2) {
      severity = 'critical_bottleneck';
      suggestion = `จุดคอขวดวิกฤต: ขั้นตอน '${step.titleTh}' กินเวลานานกว่าที่คาด ${delayPercentage}% แนะนำให้แยกออกเป็น 2 ข้อย่อย หรือจัดเตรียมอุปกรณ์ (${step.materialsRequiredTh ?? 'อุปกรณ์'}) ไว้ล่วงหน้าตั้งแต่เมื่อคืน`;
    } else if (delayPercentage > 40 || hesitations === 1) {
      severity = 'mild_drag';
      suggestion = `ความฝืดชั่วขณะ: พบความล่าช้า ${delayPercentage}% แนะนำให้ตั้งจุดเชื่อมประสาท (Transition Cue: '${step.transitionCueTh ?? 'เริ่มทันที'}') เพื่อไม่ให้ Prefrontal Cortex เข้ามาแทรก`;
    }

    return {
      stepId: step.stepId,
      stepTitleTh: step.titleTh,
      expectedDuration: expected,
      actualDuration: actual,
      delayPercentage,
      severity,
      refactoringSuggestionTh: suggestion,
    };
  });
}

/**
 * 6. Create Default / New Habit Chunk
 */
export function createDefaultStriatalChunk(
  params: Partial<StriatalHabitChunk> & { chunkNameTh: string; id: string }
): StriatalHabitChunk {
  const microActions: MicroActionStep[] = params.microActions ?? [
    {
      stepId: 'step_1',
      titleTh: 'ก้าวแรกของการกระทำ',
      titleEn: 'Initial Action Step',
      expectedDurationSeconds: 120,
      isBottleneck: false,
      transitionCueTh: 'เริ่มทันทีเมื่อสัมผัสจุดสตาร์ต',
    },
  ];

  const startAnchor: StartBracketAnchor = params.startBracketAnchor ?? {
    sensoryCueTh: 'สัมผัสจุดเริ่มต้นและหายใจลึก 1 ครั้ง',
    sensoryCueEn: 'Initial sensory touch cue',
    cueModality: 'tactile',
    onsetFrictionScore: 3,
    prepAnchorNotesTh: 'เตรียมพื้นที่ให้พร้อมก่อนเริ่ม',
  };

  const endLatch: EndBracketLatch = params.endBracketLatch ?? {
    consolidationRewardTh: 'จดบันทึกความสำเร็จและรับรู้ความสงบนิ่ง',
    consolidationRewardEn: 'Consolidation closure reward',
    dopamineLatchStrength: 8,
    pranaConsolidationYield: 30,
    celebrationSoundCue: 'singing_bowl',
    closingMantraTh: 'กิจวัตรเสร็จสมบูรณ์ วงจรประสาท Striatal ได้รับการผนึกแน่น',
  };

  const initialCai = calculateChunkAutomaticityIndex({
    cvLatency: 0.6,
    consecutiveCompletions: params.consecutiveCompletions ?? 0,
    hesitations: 0,
    stepCount: microActions.length,
  });

  return {
    id: params.id,
    chunkNameTh: params.chunkNameTh,
    chunkNameEn: params.chunkNameEn ?? params.chunkNameTh,
    descriptionTh: params.descriptionTh ?? 'ชุดพฤติกรรมอัตโนมัติแบบรวมศูนย์ประสาท',
    category: params.category ?? 'custom',
    startBracketAnchor: startAnchor,
    microActions,
    endBracketLatch: endLatch,
    chunkAutomaticityIndex: initialCai,
    consecutiveCompletions: params.consecutiveCompletions ?? 0,
    totalCompletions: params.totalCompletions ?? 0,
    crystallizationStatus: determineCrystallizationStatus(initialCai),
    averageExecutionDurationSeconds: microActions.reduce(
      (sum, s) => sum + s.expectedDurationSeconds,
      0
    ),
    latencyCoefficientOfVariation: 0.5,
    historicalHesitationRate: 0.0,
    createdAt: params.createdAt ?? new Date().toISOString(),
    updatedAt: params.updatedAt ?? new Date().toISOString(),
  };
}

/**
 * 7. Start Interactive / Hands-Free Execution Session
 */
export function startChunkExecutionSession(
  chunk: StriatalHabitChunk,
  options: { handsFreeAutoAdvance?: boolean; audioCueVolume?: number; nowMs?: number } = {}
): ChunkExecutionSessionState {
  const now = options.nowMs ?? Date.now();
  return {
    sessionId: `session_${chunk.id}_${now}`,
    chunkId: chunk.id,
    phase: 'start_anchor_priming',
    currentStepIndex: 0,
    stepStartedAt: now,
    stepElapsedSeconds: 0,
    sessionStartedAt: now,
    totalSessionElapsedSeconds: 0,
    recordedStepDurations: {},
    transitionLatencies: [],
    hesitationsCount: 0,
    isHandsFreeAutoAdvance: options.handsFreeAutoAdvance ?? true,
    audioCueVolume: options.audioCueVolume ?? 0.8,
  };
}

/**
 * 8. Advance Step in Active Session
 */
export function advanceChunkSessionStep(
  session: ChunkExecutionSessionState,
  chunk: StriatalHabitChunk,
  nowMs: number = Date.now()
): {
  nextSession: ChunkExecutionSessionState;
  transitionLatency: number;
  isCompleted: boolean;
} {
  if (session.phase === 'completed') {
    return { nextSession: session, transitionLatency: 0, isCompleted: true };
  }

  // If in priming, transition directly to first step
  if (session.phase === 'start_anchor_priming') {
    return {
      nextSession: {
        ...session,
        phase: 'running_step',
        currentStepIndex: 0,
        stepStartedAt: nowMs,
        stepElapsedSeconds: 0,
      },
      transitionLatency: 0,
      isCompleted: false,
    };
  }

  // We are currently in running_step
  const currentStep = chunk.microActions[session.currentStepIndex];
  const stepDuration = Math.max(
    1,
    Math.round((nowMs - session.stepStartedAt) / 1000)
  );

  const updatedRecordedDurations = {
    ...session.recordedStepDurations,
    [currentStep.stepId]: stepDuration,
  };

  const nextIndex = session.currentStepIndex + 1;
  const isFinishedAllSteps = nextIndex >= chunk.microActions.length;

  if (isFinishedAllSteps) {
    // Transition to end bracket latch
    return {
      nextSession: {
        ...session,
        phase: 'end_latch_consolidation',
        currentStepIndex: nextIndex - 1,
        stepElapsedSeconds: stepDuration,
        recordedStepDurations: updatedRecordedDurations,
        totalSessionElapsedSeconds: Math.round(
          (nowMs - session.sessionStartedAt) / 1000
        ),
      },
      transitionLatency: 0,
      isCompleted: false,
    };
  }

  // Inter-step transition: Calculate latency
  const transitionLatency = Math.max(
    0,
    Math.round((nowMs - (session.stepStartedAt + stepDuration * 1000)) / 1000)
  );
  const isHesitation = stepDuration > currentStep.expectedDurationSeconds * 2.0 || transitionLatency > 45;

  return {
    nextSession: {
      ...session,
      phase: 'running_step',
      currentStepIndex: nextIndex,
      stepStartedAt: nowMs,
      stepElapsedSeconds: 0,
      recordedStepDurations: updatedRecordedDurations,
      transitionLatencies: [...session.transitionLatencies, transitionLatency],
      hesitationsCount: session.hesitationsCount + (isHesitation ? 1 : 0),
      totalSessionElapsedSeconds: Math.round(
        (nowMs - session.sessionStartedAt) / 1000
      ),
    },
    transitionLatency,
    isCompleted: false,
  };
}

/**
 * 9. Pause Active Session
 */
export function pauseChunkSession(
  session: ChunkExecutionSessionState,
  nowMs: number = Date.now()
): ChunkExecutionSessionState {
  if (session.phase === 'paused' || session.phase === 'completed') return session;

  const currentStepElapsed = Math.max(
    0,
    Math.round((nowMs - session.stepStartedAt) / 1000)
  );

  return {
    ...session,
    phase: 'paused',
    stepElapsedSeconds: session.stepElapsedSeconds + currentStepElapsed,
    pausedAt: nowMs,
  };
}

/**
 * 10. Resume Paused Session
 */
export function resumeChunkSession(
  session: ChunkExecutionSessionState,
  nowMs: number = Date.now()
): ChunkExecutionSessionState {
  if (session.phase !== 'paused') return session;

  return {
    ...session,
    phase: 'running_step',
    stepStartedAt: nowMs,
    pausedAt: undefined,
  };
}

/**
 * 11. Complete Session and Compute Automaticity Updates
 */
export function completeChunkSession(
  session: ChunkExecutionSessionState,
  chunk: StriatalHabitChunk,
  nowMs: number = Date.now()
): { updatedChunk: StriatalHabitChunk; summary: ChunkSessionSummary } {
  const totalDuration =
    session.totalSessionElapsedSeconds > 0
      ? session.totalSessionElapsedSeconds
      : Math.max(1, Math.round((nowMs - session.sessionStartedAt) / 1000));

  const targetDuration = chunk.microActions.reduce(
    (sum, s) => sum + s.expectedDurationSeconds,
    0
  );
  const efficiencyRatio = Math.round((totalDuration / targetDuration) * 100) / 100;

  // Compute Latency CV across recorded step transitions
  const stepDurationsArray = Object.values(session.recordedStepDurations);
  const newCv = calculateCoefficientOfVariation(stepDurationsArray);

  const nextConsecutive = chunk.consecutiveCompletions + 1;
  const newCai = calculateChunkAutomaticityIndex({
    cvLatency: newCv,
    consecutiveCompletions: nextConsecutive,
    hesitations: session.hesitationsCount,
    stepCount: chunk.microActions.length,
  });

  const caiDelta = Math.round((newCai - chunk.chunkAutomaticityIndex) * 10000) / 10000;
  const newTier = determineCrystallizationStatus(newCai);

  // Diagnose bottlenecks
  const bottlenecks = diagnoseStepBottlenecks(
    chunk.microActions,
    session.recordedStepDurations
  );

  // Update microAction isBottleneck flags
  const updatedMicroActions = chunk.microActions.map((s) => {
    const diag = bottlenecks.find((b) => b.stepId === s.stepId);
    return {
      ...s,
      actualDurationSeconds: session.recordedStepDurations[s.stepId],
      isBottleneck: diag?.severity === 'critical_bottleneck',
      frictionPointNotesTh: diag?.refactoringSuggestionTh,
    };
  });

  const totalCompletions = chunk.totalCompletions + 1;
  const rollingAvgDuration = Math.round(
    (chunk.averageExecutionDurationSeconds * chunk.totalCompletions + totalDuration) /
      totalCompletions
  );

  const pranaYield = chunk.endBracketLatch.pranaConsolidationYield ?? 35;
  const bonusPrana = newTier === 'crystallized_chunk' ? 15 : 0;
  const totalPranaAwarded = pranaYield + bonusPrana;

  const updatedChunk: StriatalHabitChunk = {
    ...chunk,
    microActions: updatedMicroActions,
    chunkAutomaticityIndex: newCai,
    consecutiveCompletions: nextConsecutive,
    totalCompletions,
    crystallizationStatus: newTier,
    averageExecutionDurationSeconds: rollingAvgDuration,
    latencyCoefficientOfVariation: newCv,
    historicalHesitationRate: Math.round(
      ((chunk.historicalHesitationRate * chunk.totalCompletions + session.hesitationsCount) /
        totalCompletions) *
        100
    ) / 100,
    updatedAt: new Date(nowMs).toISOString(),
  };

  const summary: ChunkSessionSummary = {
    sessionId: session.sessionId,
    chunkId: chunk.id,
    totalDurationSeconds: totalDuration,
    targetDurationSeconds: targetDuration,
    efficiencyRatio,
    hesitationsDetected: session.hesitationsCount,
    newCAI: newCai,
    caiDelta,
    crystallizationTier: newTier,
    pranaAwarded: totalPranaAwarded,
    bottlenecks,
    timestamp: new Date(nowMs).toISOString(),
  };

  return { updatedChunk, summary };
}

/**
 * 12. Prebuilt Standard Neuro-Chunk Library
 */
export function getPrebuiltStriatalChunks(): StriatalHabitChunk[] {
  return [
    {
      id: 'chunk_morning_neuro_ignition',
      chunkNameTh: 'วงจรจุดระเบิดระบบประสาทต้อนรับอรุณ (Morning Neuro-Ignition)',
      chunkNameEn: 'Morning Neuro-Cognitive Ignition Chunk',
      descriptionTh:
        'รูทีน 3 ขั้นตอนต่อเนื่อง กระตุ้นคอร์ติซอลธรรมชาติและ Circadian Clock ด้วยแสงแดด น้ำเกลือแร่ และคลื่นสรีรวิทยา',
      category: 'morning_ignition',
      startBracketAnchor: {
        sensoryCueTh: 'สัมผัสแก้วน้ำดื่มอึกแรกข้างเตียงทันทีที่เท้าแตะพื้น',
        sensoryCueEn: 'First contact with hydration glass upon feet touching floor',
        cueModality: 'tactile',
        onsetFrictionScore: 2,
        prepAnchorNotesTh: 'วางแก้วน้ำพร้อมเกลือชมพูปลายช้อนชาไว้บนโต๊ะข้างเตียงตั้งแต่ก่อนนอน',
      },
      microActions: [
        {
          stepId: 'mni_1',
          titleTh: 'ดื่มน้ำ 500ml เติมความชุ่มชื้นเซลล์สมอง',
          titleEn: '500ml Cellular Rehydration',
          expectedDurationSeconds: 90,
          isBottleneck: false,
          transitionCueTh: 'วางแก้วน้ำลง แล้วเดินตรงไปที่หน้าต่างหรือระเบียง',
        },
        {
          stepId: 'mni_2',
          titleTh: 'เปิดรับแสงแดดยามเช้าเข้าม่านตา (Photic Zeitgeber)',
          titleEn: 'Photic Retinal Sunlight Ingestion',
          expectedDurationSeconds: 300,
          isBottleneck: false,
          transitionCueTh: 'กะพริบตารับแสง สูดหายใจลึก แล้วก้าวสู่จุดยืดเหยียด',
        },
        {
          stepId: 'mni_3',
          titleTh: 'ยืดเหยียดกระตุ้นระบบประสาทส่วนกลาง 5 ท่า',
          titleEn: 'Autonomic Kinetic Spine Mobilization',
          expectedDurationSeconds: 180,
          isBottleneck: false,
          transitionCueTh: 'ผ่อนคลายกล้ามเนื้อ พร้อมรับรางวัลปิดผนึกวงจร',
        },
      ],
      endBracketLatch: {
        consolidationRewardTh: 'จิบกาแฟสดกลิ่นหอมกรุ่น หรือชาอุ่น พร้อมกดรับ Prana แห่งอรุณ',
        consolidationRewardEn: 'Warm aromatic brew sip and Prana consolidation latch',
        dopamineLatchStrength: 9,
        pranaConsolidationYield: 45,
        celebrationSoundCue: 'singing_bowl',
        closingMantraTh: 'เซลล์ประสาทสมองตื่นรู้เต็มร้อย พลังงานไหลเวียนพร้อมรับวันใหม่',
      },
      chunkAutomaticityIndex: 0.72,
      consecutiveCompletions: 14,
      totalCompletions: 28,
      crystallizationStatus: 'assembling_sequence',
      averageExecutionDurationSeconds: 560,
      latencyCoefficientOfVariation: 0.28,
      historicalHesitationRate: 0.2,
      createdAt: '2026-11-29T00:00:00.000Z',
      updatedAt: '2026-11-29T12:00:00.000Z',
    },
    {
      id: 'chunk_deepwork_launchpad',
      chunkNameTh: 'แท่นส่งยานสมาธิขั้นลึก (Deep Work Launchpad & Friction Zeroing)',
      chunkNameEn: 'Deep Work Pre-Flight Ignition Launchpad',
      descriptionTh:
        'ตัดการตัดสินใจของสมองส่วนหน้า (Prefrontal Cortex) ให้เหลือศูนย์ ก่อนเข้าสู่ Deep Work 50 นาที',
      category: 'focus_deepwork',
      startBracketAnchor: {
        sensoryCueTh: 'กดสวิตช์โคมไฟตั้งโต๊ะแสงสีอำพัน (Warm Focus Light)',
        sensoryCueEn: 'Clicking amber focus desk lamp switch',
        cueModality: 'visual',
        onsetFrictionScore: 2,
        prepAnchorNotesTh: 'เคลียร์สิ่งของบนโต๊ะเหลือเฉพาะสมุดโน้ตและแล็ปท็อปไว้ตั้งแต่เย็นวาน',
      },
      microActions: [
        {
          stepId: 'dwl_1',
          titleTh: 'เปิดโหมด Do Not Disturb ทุกอุปกรณ์ & คว่ำหน้าจอโทรศัพท์',
          titleEn: 'Digital Quarantine & Perimeter Lockdown',
          expectedDurationSeconds: 60,
          isBottleneck: false,
          transitionCueTh: 'วางมือถือลงในลิ้นชัก แล้วสวมหูฟังตัดเสียงรบกวน',
        },
        {
          stepId: 'dwl_2',
          titleTh: 'เปิดคลื่นเสียง Brown Noise / Binaural Beats 40Hz',
          titleEn: 'Acoustic Gamma Entrainment Trigger',
          expectedDurationSeconds: 45,
          isBottleneck: false,
          transitionCueTh: 'คลิกเพลย์ลิสต์ทันที แล้วเปิดไฟล์เป้าหมายเดียว',
        },
        {
          stepId: 'dwl_3',
          titleTh: 'จดบันทึกภารกิจเดี่ยวสูงสุด (Single High-Value Anchor)',
          titleEn: 'Single Micro-Mission Inscription',
          expectedDurationSeconds: 90,
          isBottleneck: false,
          transitionCueTh: 'จรดปากกาเสร็จ พิมพ์ตัวแรกในทันทีโดยไม่ต้องคิด',
        },
      ],
      endBracketLatch: {
        consolidationRewardTh: 'ลั่นกระดิ่งเริ่มจับเวลา Deep Work พร้อมรับบัฟสมาธิขั้นสูง',
        consolidationRewardEn: 'Timer ignition strike and focus resonance latch',
        dopamineLatchStrength: 9,
        pranaConsolidationYield: 40,
        celebrationSoundCue: 'zen_gong',
        closingMantraTh: 'สนามสมาธิถูกกักกันสมบูรณ์ สมองเข้าสู่สภาวะ Hyper-Focus',
      },
      chunkAutomaticityIndex: 0.88,
      consecutiveCompletions: 22,
      totalCompletions: 45,
      crystallizationStatus: 'crystallized_chunk',
      averageExecutionDurationSeconds: 195,
      latencyCoefficientOfVariation: 0.15,
      historicalHesitationRate: 0.05,
      createdAt: '2026-11-29T00:00:00.000Z',
      updatedAt: '2026-11-29T12:00:00.000Z',
    },
    {
      id: 'chunk_evening_melatonin_latch',
      chunkNameTh: 'วงจรชัตดาวน์ประสาทเตรียมหลับลึก (Evening Melatonin Wind-Down)',
      chunkNameEn: 'Evening Melatonin Consolidation Chunk',
      descriptionTh:
        'ปิดสวิตช์ความเครียดสะสม ถ่ายโอนงานค้างลงสมุด และปล่อยให้เมลาโทนินหลั่งตามธรรมชาติ',
      category: 'evening_winddown',
      startBracketAnchor: {
        sensoryCueTh: 'หรี่ไฟห้องนอนเป็นแสงสลัวโทนส้ม 2200K (Circadian Sunset Trigger)',
        sensoryCueEn: 'Dimming bedroom lighting to 2200K sunset hue',
        cueModality: 'visual',
        onsetFrictionScore: 3,
        prepAnchorNotesTh: 'ตั้งเวลาสมาร์ทสวิตช์ไฟให้เปลี่ยนสีอัตโนมัติตอน 21:30 น.',
      },
      microActions: [
        {
          stepId: 'eml_1',
          titleTh: 'Brain Dump ถ่ายโอนเรื่องกังวลและสิ่งค้างคาลงสมุดกระดาษ',
          titleEn: 'Cognitive Offloading & Paper Brain Dump',
          expectedDurationSeconds: 180,
          isBottleneck: false,
          transitionCueTh: 'ปิดสมุดบันทึก วางปากกา แล้วนำโทรศัพท์ไปเสียบชาร์จนอกห้อง',
        },
        {
          stepId: 'eml_2',
          titleTh: 'เนรเทศสมาร์ทโฟนไปแท่นชาร์จห่างเตียงนอน',
          titleEn: 'Smartphone Bedroom Excommunication',
          expectedDurationSeconds: 60,
          isBottleneck: false,
          transitionCueTh: 'ปิดประตูห้องนอน แล้วเดินไปล้างหน้าน้ำอุ่น',
        },
        {
          stepId: 'eml_3',
          titleTh: 'ล้างหน้าแปรงฟันและหยดน้ำมันหอมระเหยลาเวนเดอร์',
          titleEn: 'Warm Hydro-Aromatherapy Vagal Soothing',
          expectedDurationSeconds: 240,
          isBottleneck: false,
          transitionCueTh: 'เช็ดหน้าเสร็จ ก้าวขึ้นเตียงและปิดไฟอ่านหนังสือ',
        },
      ],
      endBracketLatch: {
        consolidationRewardTh: 'ทิ้งตัวลงบนหมอนนุ่ม สูดกลิ่นลาเวนเดอร์ และปล่อยวางทุกภาระ',
        consolidationRewardEn: 'Sinking into soft pillow, deep vagal sigh and sleep surrender',
        dopamineLatchStrength: 8,
        pranaConsolidationYield: 35,
        celebrationSoundCue: 'temple_bell',
        closingMantraTh: 'วันเวลาผ่านไปอย่างงดงาม สมองได้รับการชำระล้าง สู่ห้วงนิทรารมย์',
      },
      chunkAutomaticityIndex: 0.65,
      consecutiveCompletions: 9,
      totalCompletions: 19,
      crystallizationStatus: 'assembling_sequence',
      averageExecutionDurationSeconds: 480,
      latencyCoefficientOfVariation: 0.35,
      historicalHesitationRate: 0.4,
      createdAt: '2026-11-29T00:00:00.000Z',
      updatedAt: '2026-11-29T12:00:00.000Z',
    },
    {
      id: 'chunk_kinetic_warmup_priming',
      chunkNameTh: 'วงจรกระตุ้นกล้ามเนื้อและระบบข้อต่อ (Kinetic Athletic Warm-Up)',
      chunkNameEn: 'Kinetic Athletic Motor Priming Chunk',
      descriptionTh:
        'ชุดการเคลื่อนไหวเตรียมพร้อมสรีรวิทยา ป้องกันการบาดเจ็บและยกระดับอัตราการเต้นหัวใจเข้าสู่ Zone 2',
      category: 'athletic_kinetic',
      startBracketAnchor: {
        sensoryCueTh: 'สัมผัสการผูกเชือกรองเท้ากีฬาแน่นกระชับพอดีเท้า',
        sensoryCueEn: 'Lacing athletic training shoes firmly',
        cueModality: 'tactile',
        onsetFrictionScore: 2,
        prepAnchorNotesTh: 'วางชุดออกกำลังกายและรองเท้าไว้ข้างประตูตั้งแต่เช้า',
      },
      microActions: [
        {
          stepId: 'kaw_1',
          titleTh: 'จิบเกลือแร่ Electrolyte 200ml เตรียมระบบออสโมซิส',
          titleEn: 'Electrolyte Pre-Hydration Sip',
          expectedDurationSeconds: 60,
          isBottleneck: false,
          transitionCueTh: 'วางแก้วน้ำลง ก้าวเท้าเข้าสู่พื้นที่ยืดเหยียด',
        },
        {
          stepId: 'kaw_2',
          titleTh: 'Dynamic Hip & Ankle Opener หมุนข้อสะโพกและข้อเท้า',
          titleEn: 'Dynamic Hip Mobility & Joint Lubrication',
          expectedDurationSeconds: 150,
          isBottleneck: false,
          transitionCueTh: 'ลุกขึ้นยืนตรง สลับขาจ็อกกิ้งเบาๆ อยู่กับที่',
        },
        {
          stepId: 'kaw_3',
          titleTh: 'High Knees & Arm Circles 3 เซ็ต กระตุ้นหัวใจ',
          titleEn: 'Cardiovascular Activation Pulses',
          expectedDurationSeconds: 120,
          isBottleneck: false,
          transitionCueTh: 'สูดหายใจลึก ก้าวเท้าออกวิ่งหรือเริ่มยกเวทเซ็ตแรก',
        },
      ],
      endBracketLatch: {
        consolidationRewardTh: 'แตะกำปั้นกับเป้าหมาย พร้อมเสียงกระดิ่งเริ่มเซ็ตหลัก',
        consolidationRewardEn: 'Fist bump and chime strike into core athletic session',
        dopamineLatchStrength: 9,
        pranaConsolidationYield: 35,
        celebrationSoundCue: 'woodblock',
        closingMantraTh: 'กล้ามเนื้อและข้อต่อตื่นตัวสูงสุด พร้อมปลดปล่อยพลังงานเต็มพิกัด',
      },
      chunkAutomaticityIndex: 0.82,
      consecutiveCompletions: 18,
      totalCompletions: 34,
      crystallizationStatus: 'assembling_sequence',
      averageExecutionDurationSeconds: 330,
      latencyCoefficientOfVariation: 0.20,
      historicalHesitationRate: 0.1,
      createdAt: '2026-11-29T00:00:00.000Z',
      updatedAt: '2026-11-29T12:00:00.000Z',
    },
  ];
}
