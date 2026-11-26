// Contextual Multi-Armed Bandit Dynamic Nudge & Receptivity Optimizer (Sprint 24)
// Pure TypeScript domain logic: LinUCB exploration/exploitation, dynamic send-time optimization (DSTO),
// anti-habituation fatigue index, strategic silence gating, and multi-framed psychological interventions.

export type NudgeArm =
  | 'strategic_silence'
  | 'loss_aversion'
  | 'identity_affirmation'
  | 'micro_dare'
  | 'playful_humor'
  | 'woop_if_then';

export interface LinUcbArmState {
  arm: NudgeArm;
  /** A matrix: d x d (initialized to lambda * Identity) */
  A: number[][];
  /** b vector: d elements */
  b: number[];
  pullCount: number;
  rewardSum: number;
}

export interface BanditModelState {
  dimension: number;
  alpha: number; // Exploration parameter
  lambda: number; // L2 ridge regularization
  arms: Record<NudgeArm, LinUcbArmState>;
}

export interface FatigueLedger {
  currentFatigue: number; // 0.0 to 1.0
  lastInteractionTimeMs: number;
  consecutiveIgnored: number;
  decayHalfLifeHours: number;
  fatigueThreshold: number; // Above this, triggers strategic silence
}

export interface SendTimeDistribution {
  /** 24 discrete hourly buckets (0-23) counting check-in frequency */
  hourlyBuckets: number[];
  totalCheckins: number;
  preferredLeadMinutes: number; // Lead time before typical hour (default: 25m)
}

export interface NudgeDecision {
  selectedArm: NudgeArm;
  predictedReward: number;
  confidenceBound: number;
  ucbScore: number;
  isStrategicSilence: boolean;
  copy: {
    title: string;
    body: string;
  };
  scheduledHour: number;
  scheduledMinute: number;
  rationale: string;
}

export type FeedbackAction =
  | 'converted_fast' // Completed habit <= 30 min from nudge (+1.0)
  | 'converted_late' // Completed habit <= 2 hr from nudge (+0.4)
  | 'dismissed' // Swiped or dismissed notification (-0.2)
  | 'unsubscribed_or_muted'; // Turned off notifications (-2.0)

export interface FeedbackEvent {
  nudgeId: string;
  arm: NudgeArm;
  contextVector: number[];
  action: FeedbackAction;
  latencyMinutes?: number;
}

export interface WoopInterventionPlan {
  wish: string;
  outcome: string;
  obstacle: string;
  ifThenPlan: string;
}

// ---------------------------------------------------------------------------
// Linear Algebra & Matrix Solvers (Pure TS, No external dependencies)
// ---------------------------------------------------------------------------

export function createIdentityMatrix(dim: number, scale = 1.0): number[][] {
  const m: number[][] = [];
  for (let i = 0; i < dim; i++) {
    const row = new Array(dim).fill(0);
    row[i] = scale;
    m.push(row);
  }
  return m;
}

export function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

export function matrixVectorMultiply(mat: number[][], vec: number[]): number[] {
  return mat.map((row) => dotProduct(row, vec));
}

/**
 * Solve A * x = y using Gaussian elimination with partial pivoting.
 */
export function solveLinearSystem(A: number[][], y: number[]): number[] {
  const n = y.length;
  // Deep clone augmented matrix
  const M: number[][] = A.map((row, i) => [...row, y[i]]);

  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    let maxVal = Math.abs(M[i][i]);
    for (let r = i + 1; r < n; r++) {
      const val = Math.abs(M[r][i]);
      if (val > maxVal) {
        maxVal = val;
        maxRow = r;
      }
    }

    if (maxVal < 1e-12) {
      // Near singular: fallback to regularized pseudo-identity
      return y.slice();
    }

    // Swap pivot row
    if (maxRow !== i) {
      const temp = M[i];
      M[i] = M[maxRow];
      M[maxRow] = temp;
    }

    // Normalize pivot row
    const pivot = M[i][i];
    for (let c = i; c <= n; c++) {
      M[i][c] /= pivot;
    }

    // Eliminate other rows
    for (let r = 0; r < n; r++) {
      if (r !== i) {
        const factor = M[r][i];
        for (let c = i; c <= n; c++) {
          M[r][c] -= factor * M[i][c];
        }
      }
    }
  }

  return M.map((row) => row[n]);
}

// ---------------------------------------------------------------------------
// Context Vector & State Initialization
// ---------------------------------------------------------------------------

export const DEFAULT_BANDIT_DIMENSION = 7;

/**
 * Context Vector Features (d=7):
 * [0] Bias constant (1.0)
 * [1] Normalized streak length (min(streak/30, 1.0))
 * [2] Normalized procrastination drift (hours past modal hour, [-1, 1])
 * [3] Weekend flag (1.0 if Sat/Sun, 0.0 otherwise)
 * [4] Current notification fatigue level (0.0 to 1.0)
 * [5] Recent 7-day conversion rate (0.0 to 1.0)
 * [6] Habit friction score (0.2 to 1.0)
 */
export function extractNudgeContext(params: {
  streak: number;
  currentHour: number;
  typicalHour: number;
  isWeekend: boolean;
  fatigue: number;
  recentCtr: number;
  friction: number;
}): number[] {
  const driftHours = params.currentHour - params.typicalHour;
  const normalizedDrift = Math.max(-1.0, Math.min(1.0, driftHours / 12.0));

  return [
    1.0, // x0: Bias
    Math.min(1.0, Math.max(0.0, params.streak / 30.0)), // x1: Streak length
    normalizedDrift, // x2: Procrastination drift
    params.isWeekend ? 1.0 : 0.0, // x3: Weekend
    Math.max(0.0, Math.min(1.0, params.fatigue)), // x4: Fatigue
    Math.max(0.0, Math.min(1.0, params.recentCtr)), // x5: Recent conversion
    Math.max(0.1, Math.min(1.0, params.friction)), // x6: Habit friction
  ];
}

export function initializeBanditModel(
  dimension = DEFAULT_BANDIT_DIMENSION,
  alpha = 0.35,
  lambda = 1.0
): BanditModelState {
  const armNames: NudgeArm[] = [
    'strategic_silence',
    'loss_aversion',
    'identity_affirmation',
    'micro_dare',
    'playful_humor',
    'woop_if_then',
  ];

  const arms: Record<NudgeArm, LinUcbArmState> = {} as any;

  for (const arm of armNames) {
    arms[arm] = {
      arm,
      A: createIdentityMatrix(dimension, lambda),
      b: new Array(dimension).fill(0),
      pullCount: 0,
      rewardSum: 0,
    };
  }

  return {
    dimension,
    alpha,
    lambda,
    arms,
  };
}

export function initializeFatigueLedger(
  threshold = 0.75,
  decayHalfLifeHours = 24
): FatigueLedger {
  return {
    currentFatigue: 0.1,
    lastInteractionTimeMs: Date.now(),
    consecutiveIgnored: 0,
    decayHalfLifeHours,
    fatigueThreshold: threshold,
  };
}

export function initializeSendTimeDistribution(preferredLeadMinutes = 25): SendTimeDistribution {
  return {
    hourlyBuckets: new Array(24).fill(0),
    totalCheckins: 0,
    preferredLeadMinutes,
  };
}

// ---------------------------------------------------------------------------
// Fatigue & Anti-Habituation Ledger Dynamics
// ---------------------------------------------------------------------------

export function calculateDecayedFatigue(ledger: FatigueLedger, nowMs: number): number {
  const elapsedMs = Math.max(0, nowMs - ledger.lastInteractionTimeMs);
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const decayConstant = Math.LN2 / ledger.decayHalfLifeHours;
  const decayed = ledger.currentFatigue * Math.exp(-decayConstant * elapsedHours);
  return Math.max(0.0, Math.min(1.0, decayed));
}

export function updateFatigueLedger(
  ledger: FatigueLedger,
  action: 'sent_and_ignored' | 'converted' | 'decay_sync',
  nowMs: number
): FatigueLedger {
  const baseFatigue = calculateDecayedFatigue(ledger, nowMs);

  let newFatigue = baseFatigue;
  let consecutiveIgnored = ledger.consecutiveIgnored;

  if (action === 'sent_and_ignored') {
    consecutiveIgnored += 1;
    // Exponentially compounding irritation for consecutive ignored notifications
    const penalty = 0.25 + 0.1 * Math.min(3, consecutiveIgnored);
    newFatigue = Math.min(1.0, baseFatigue + penalty);
  } else if (action === 'converted') {
    consecutiveIgnored = 0;
    // Positive engagement restores dopamine tolerance
    newFatigue = Math.max(0.0, baseFatigue - 0.2);
  }

  return {
    ...ledger,
    currentFatigue: Number(newFatigue.toFixed(4)),
    lastInteractionTimeMs: nowMs,
    consecutiveIgnored,
  };
}

// ---------------------------------------------------------------------------
// Dynamic Send-Time Optimization (DSTO)
// ---------------------------------------------------------------------------

export function recordCheckinTimestamp(
  distribution: SendTimeDistribution,
  hourOfDay: number
): SendTimeDistribution {
  const clampedHour = Math.max(0, Math.min(23, Math.floor(hourOfDay)));
  const buckets = [...distribution.hourlyBuckets];
  buckets[clampedHour] += 1;

  return {
    ...distribution,
    hourlyBuckets: buckets,
    totalCheckins: distribution.totalCheckins + 1,
  };
}

export function computeOptimalSendTime(
  distribution: SendTimeDistribution,
  fallbackHour = 9
): { optimalHour: number; optimalMinute: number; confidenceScore: number } {
  if (distribution.totalCheckins < 3) {
    // Insufficient historical telemetry: fallback to sensible default morning routine
    const lead = distribution.preferredLeadMinutes;
    let min = 60 - lead;
    let hr = fallbackHour - 1;
    if (min >= 60) {
      min -= 60;
      hr += 1;
    }
    return {
      optimalHour: hr < 0 ? 23 : hr,
      optimalMinute: min,
      confidenceScore: 0.1,
    };
  }

  // Find modal hour with kernel smoothing [0.25, 0.5, 0.25]
  let bestHour = fallbackHour;
  let maxSmoothedWeight = -1;

  for (let h = 0; h < 24; h++) {
    const prev = distribution.hourlyBuckets[(h + 23) % 24];
    const curr = distribution.hourlyBuckets[h];
    const next = distribution.hourlyBuckets[(h + 1) % 24];
    const smoothed = 0.25 * prev + 0.5 * curr + 0.25 * next;

    if (smoothed > maxSmoothedWeight) {
      maxSmoothedWeight = smoothed;
      bestHour = h;
    }
  }

  const confidence = Math.min(1.0, distribution.totalCheckins / 14.0);

  // Offset by lead minutes
  let minute = 60 - distribution.preferredLeadMinutes;
  let hour = bestHour - 1;
  if (minute >= 60) {
    minute -= 60;
    hour += 1;
  }
  if (hour < 0) hour = 23;

  return {
    optimalHour: hour,
    optimalMinute: minute,
    confidenceScore: Number(confidence.toFixed(2)),
  };
}

// ---------------------------------------------------------------------------
// Contextual Bandit Arm Selection & Updating (LinUCB)
// ---------------------------------------------------------------------------

export function selectNudgeArm(
  model: BanditModelState,
  context: number[],
  fatigueLedger: FatigueLedger,
  nowMs: number,
  sendDistribution: SendTimeDistribution,
  habitTitle: string,
  streak: number,
  woopPlan?: WoopInterventionPlan
): NudgeDecision {
  const currentFatigue = calculateDecayedFatigue(fatigueLedger, nowMs);
  const timing = computeOptimalSendTime(sendDistribution);

  // 1. Strategic Silence Circuit Breaker (Hard Gate)
  if (currentFatigue >= fatigueLedger.fatigueThreshold) {
    return {
      selectedArm: 'strategic_silence',
      predictedReward: 0,
      confidenceBound: 0,
      ucbScore: 0,
      isStrategicSilence: true,
      copy: {
        title: '',
        body: '',
      },
      scheduledHour: timing.optimalHour,
      scheduledMinute: timing.optimalMinute,
      rationale: `Strategic Silence active (Fatigue: ${(currentFatigue * 100).toFixed(1)}% >= Threshold ${(fatigueLedger.fatigueThreshold * 100).toFixed(1)}%). Notification suppressed to prevent habituation.`,
    };
  }

  // 2. LinUCB Upper Confidence Bound Evaluation across all active arms
  const activeArms: NudgeArm[] = [
    'loss_aversion',
    'identity_affirmation',
    'micro_dare',
    'playful_humor',
  ];

  if (woopPlan && woopPlan.ifThenPlan.trim().length > 0) {
    activeArms.push('woop_if_then');
  }

  let bestArm: NudgeArm = 'identity_affirmation';
  let bestScore = -Infinity;
  let bestPred = 0;
  let bestBound = 0;

  for (const armName of activeArms) {
    const armState = model.arms[armName];

    // Compute theta_hat = A^(-1) * b via Gaussian elimination
    const thetaHat = solveLinearSystem(armState.A, armState.b);

    // Compute v = A^(-1) * x via Gaussian elimination
    const v = solveLinearSystem(armState.A, context);

    // Predicted expected reward: theta_hat^T * x
    const predReward = dotProduct(thetaHat, context);

    // Uncertainty bonus: alpha * sqrt(x^T * A^(-1) * x)
    const variance = Math.max(0, dotProduct(context, v));
    const bound = model.alpha * Math.sqrt(variance);

    const ucbScore = predReward + bound;

    if (ucbScore > bestScore) {
      bestScore = ucbScore;
      bestArm = armName;
      bestPred = predReward;
      bestBound = bound;
    }
  }

  const copy = generateNudgeCopy(bestArm, habitTitle, streak, woopPlan);

  return {
    selectedArm: bestArm,
    predictedReward: Number(bestPred.toFixed(4)),
    confidenceBound: Number(bestBound.toFixed(4)),
    ucbScore: Number(bestScore.toFixed(4)),
    isStrategicSilence: false,
    copy,
    scheduledHour: timing.optimalHour,
    scheduledMinute: timing.optimalMinute,
    rationale: `Selected [${bestArm}] with UCB score ${bestScore.toFixed(3)} (Pred: ${bestPred.toFixed(3)}, Bound: ${bestBound.toFixed(3)}).`,
  };
}

export function updateBanditArm(
  model: BanditModelState,
  arm: NudgeArm,
  context: number[],
  reward: number
): BanditModelState {
  if (arm === 'strategic_silence') {
    return model;
  }

  const armState = model.arms[arm];
  const d = model.dimension;

  // Clone A and b
  const newA = armState.A.map((row) => [...row]);
  const newB = [...armState.b];

  // Update A: A = A + x * x^T
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) {
      newA[i][j] += context[i] * context[j];
    }
  }

  // Update b: b = b + reward * x
  for (let i = 0; i < d; i++) {
    newB[i] += reward * context[i];
  }

  const updatedArms = {
    ...model.arms,
    [arm]: {
      ...armState,
      A: newA,
      b: newB,
      pullCount: armState.pullCount + 1,
      rewardSum: armState.rewardSum + reward,
    },
  };

  return {
    ...model,
    arms: updatedArms,
  };
}

export function calculateNudgeReward(event: FeedbackEvent): number {
  switch (event.action) {
    case 'converted_fast':
      // Checked in quickly: prime reinforcement
      return 1.0;
    case 'converted_late':
      // Checked in eventually: moderate reinforcement
      return 0.4;
    case 'dismissed':
      // Ignored or swiped away: negative feedback
      return -0.25;
    case 'unsubscribed_or_muted':
      // Critical failure: extreme penalty
      return -2.0;
    default:
      return 0.0;
  }
}

// ---------------------------------------------------------------------------
// Psychological Copy Framing Generator
// ---------------------------------------------------------------------------

export function generateNudgeCopy(
  arm: NudgeArm,
  habitTitle: string,
  streak: number,
  woopPlan?: WoopInterventionPlan
): { title: string; body: string } {
  switch (arm) {
    case 'loss_aversion':
      if (streak > 2) {
        return {
          title: `🔥 ปกป้องสถิติ ${streak} วันของคุณ`,
          body: `อย่าปล่อยให้ความพยายามที่สะสมมาของ "${habitTitle}" หายไป เช็กอินวันนี้เพื่อรักษาโมเมนตัม!`,
        };
      }
      return {
        title: `⚡ สร้างสถิติใหม่วันนี้`,
        body: `อย่าปล่อยให้วันแรกของ "${habitTitle}" หลุดมือ เริ่มต้นสตรีคใหม่ตอนนี้เลย`,
      };

    case 'identity_affirmation':
      return {
        title: `🌱 ยืนยันตัวตนที่คุณเลือก`,
        body: `ทุกครั้งที่คุณทำ "${habitTitle}" คือการโหวตให้กับตัวตนคนใหม่ที่คุณกำลังเป็น`,
      };

    case 'micro_dare':
      return {
        title: `🎯 ชาเลนจ์ 2 นาที`,
        body: `ยุ่งแค่ไหนก็ทำได้ แค่เริ่มก้าวแรกของ "${habitTitle}" เพียง 2 นาที พิสูจน์ให้ตัวเองเห็น!`,
      };

    case 'playful_humor':
      return {
        title: `👀 "${habitTitle}" ยังรออยู่นะ`,
        body: `อย่าเพิ่งแกล้งลืมกัน! แวะมาแตะสำเร็จสักนิด แล้วไปพักผ่อนให้สบายใจ`,
      };

    case 'woop_if_then':
      if (woopPlan && woopPlan.ifThenPlan) {
        return {
          title: `🧠 แผนสำรองพร้อมใช้`,
          body: `ถ้ารู้สึก "${woopPlan.obstacle}" ให้ทำตามแผน: "${woopPlan.ifThenPlan}"`,
        };
      }
      return {
        title: `🚀 ปลดล็อกอุปสรรค`,
        body: `ก้าวข้ามแรงต้านเล็กๆ แล้วลงมือทำ "${habitTitle}" ให้สำเร็จวันนี้`,
      };

    case 'strategic_silence':
    default:
      return {
        title: '',
        body: '',
      };
  }
}
