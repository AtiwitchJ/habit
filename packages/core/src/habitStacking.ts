/**
 * Synaptic Habit Stacking, Anchor Event Triggers & Behavioral Domino Engine
 * Sprint 35: Synaptic Myelination, Cue-Action-Cascade & Domino Momentum Protocol
 *
 * Reverse-Engineered Benchmarks:
 * - James Clear's Atomic Habits & BJ Fogg's Tiny Habits: "After [ANCHOR], I will [HABIT] within [WINDOW]".
 *   Translates Hebbian learning ("neurons that fire together wire together") into quantified synaptic coupling.
 * - Streaks: Isolated concentric rings deconstructed and re-engineered into Directed Acyclic Graphs (DAGs)
 *   of behavioral dominoes with cascading momentum bonuses.
 * - Fabulous: Rigid, fragile, linear "Morning/Evening Rituals" transformed into flexible, multi-modal
 *   anchor triggers (Habits, Situational Cues, Biometric Sensors) with dynamic 2-Minute Synaptic Bridges.
 * - TickTick: Static time-of-day folders upgraded to dynamic latency resonance windows with anti-guilt fallbacks.
 */

export type AnchorType = 'habit' | 'situational' | 'biometric_sensor';

export type AutomaticityStage =
  | 'unpaired'           // S < 0.20: High conscious friction; unconditioned pair
  | 'fragile_synapse'    // 0.20 <= S < 0.50: Formative association; vulnerable to disruptions
  | 'reinforced_pathway' // 0.50 <= S < 0.80: Smooth behavioral cue-action reflex
  | 'myelinated_reflex'; // S >= 0.80: Deeply automatic habit cascade; minimal prefrontal effort

export interface SynapticEdge {
  id: string;
  userId: string;
  anchorType: AnchorType;
  /** Habit ID (if anchorType === 'habit') or cue identifier (e.g., 'morning_coffee', 'arrive_desk') */
  anchorId: string;
  anchorLabel: string;
  anchorIcon?: string;
  targetHabitId: string;
  targetHabitTitle: string;
  targetHabitIcon?: string;
  /** Allowable window in minutes between anchor firing and target completion (e.g., 5 to 60 min) */
  latencyWindowMinutes: number;
  /** XP/Gold momentum multiplier if completed within latency window (e.g., 1.25 to 2.0) */
  momentumMultiplier: number;
  /** Hebbian synaptic coupling strength [0.0 - 1.0] */
  synapticStrength: number;
  /** Calculated automaticity category */
  automaticityStage: AutomaticityStage;
  totalTriggerCount: number;
  successfulResonanceCount: number;
  lastTriggeredAt?: number;
  lastResonatedAt?: number;
  active: boolean;
  createdAt: number;
}

export interface PrimedAnchor {
  edgeId: string;
  anchorType: AnchorType;
  anchorId: string;
  targetHabitId: string;
  triggeredAt: number;
  expiresAt: number;
}

export interface DominoCascadeResult {
  isResonant: boolean;
  edge: SynapticEdge;
  latencyMinutesElapsed: number;
  momentumMultiplierAwarded: number;
  bonusXp: number;
  bonusGold: number;
  bonusAnimaPrana: number;
  synapticStrengthDelta: number;
  newSynapticStrength: number;
  newStage: AutomaticityStage;
  subsequentPrimedEdges: SynapticEdge[];
  bridgeUsed: boolean;
  feedbackMessage: string;
}

export interface TwoMinuteBridge {
  edgeId: string;
  targetHabitId: string;
  targetHabitTitle: string;
  miniActionDescription: string;
  timeRemainingMinutes: number;
  synapticPreservationRate: number; // e.g. 0.80 (preserves 80% strength gain)
}

export interface SynapticStackMetrics {
  totalEdges: number;
  activeEdges: number;
  avgSynapticStrength: number;
  stageCounts: Record<AutomaticityStage, number>;
  myelinatedCount: number;
  totalResonanceCount: number;
  overallResonanceRate: number;
  cumulativeMomentumBonusXp: number;
}

/**
 * Calculates Automaticity Stage from rolling synaptic strength score.
 */
export function calculateAutomaticityStage(strength: number): AutomaticityStage {
  const s = Math.max(0, Math.min(1, strength));
  if (s < 0.2) return 'unpaired';
  if (s < 0.5) return 'fragile_synapse';
  if (s < 0.8) return 'reinforced_pathway';
  return 'myelinated_reflex';
}

/**
 * Factory for creating a new Synaptic Edge with defaults.
 */
export function createSynapticEdge(params: {
  id: string;
  userId: string;
  anchorType: AnchorType;
  anchorId: string;
  anchorLabel: string;
  anchorIcon?: string;
  targetHabitId: string;
  targetHabitTitle: string;
  targetHabitIcon?: string;
  latencyWindowMinutes?: number;
  momentumMultiplier?: number;
  initialStrength?: number;
}): SynapticEdge {
  const strength = params.initialStrength ?? 0.1;
  return {
    id: params.id,
    userId: params.userId,
    anchorType: params.anchorType,
    anchorId: params.anchorId,
    anchorLabel: params.anchorLabel,
    anchorIcon: params.anchorIcon ?? '🔗',
    targetHabitId: params.targetHabitId,
    targetHabitTitle: params.targetHabitTitle,
    targetHabitIcon: params.targetHabitIcon ?? '⚡',
    latencyWindowMinutes: Math.max(2, Math.min(180, params.latencyWindowMinutes ?? 20)),
    momentumMultiplier: Math.max(1.1, Math.min(3.0, params.momentumMultiplier ?? 1.5)),
    synapticStrength: strength,
    automaticityStage: calculateAutomaticityStage(strength),
    totalTriggerCount: 0,
    successfulResonanceCount: 0,
    active: true,
    createdAt: Date.now(),
  };
}

/**
 * Graph cycle validation: Ensures adding/updating an edge will not create a circular dependency loop.
 * For example: Habit A -> Habit B -> Habit C -> Habit A is prohibited.
 */
export function validateNoCircularStackEdge(
  existingEdges: SynapticEdge[],
  candidateEdge: { id?: string; anchorId: string; anchorType: AnchorType; targetHabitId: string }
): { valid: boolean; error?: string } {
  // Direct self-loop check
  if (candidateEdge.anchorType === 'habit' && candidateEdge.anchorId === candidateEdge.targetHabitId) {
    return { valid: false, error: 'Self-referencing cycle: A habit cannot anchor itself.' };
  }

  // Construct adjacency list for habit anchors
  const adj = new Map<string, string[]>();
  for (const edge of existingEdges) {
    if (!edge.active || edge.id === candidateEdge.id) continue;
    if (edge.anchorType === 'habit') {
      const targets = adj.get(edge.anchorId) ?? [];
      targets.push(edge.targetHabitId);
      adj.set(edge.anchorId, targets);
    }
  }

  // Add candidate edge if it's a habit anchor
  if (candidateEdge.anchorType === 'habit') {
    const targets = adj.get(candidateEdge.anchorId) ?? [];
    targets.push(candidateEdge.targetHabitId);
    adj.set(candidateEdge.anchorId, targets);
  }

  // Check for cycles starting from candidate target using DFS
  const visited = new Set<string>();
  const recStack = new Set<string>();

  function hasCycle(node: string): boolean {
    visited.add(node);
    recStack.add(node);

    const neighbors = adj.get(node) ?? [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        if (hasCycle(neighbor)) return true;
      } else if (recStack.has(neighbor)) {
        return true;
      }
    }

    recStack.delete(node);
    return false;
  }

  for (const node of adj.keys()) {
    if (!visited.has(node)) {
      if (hasCycle(node)) {
        return {
          valid: false,
          error: `Circular dependency detected in habit stack chain involving habit '${candidateEdge.targetHabitId}'.`,
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Prunes expired primed anchors from the active queue.
 */
export function pruneExpiredPrimedAnchors(primedList: PrimedAnchor[], currentTime: number): PrimedAnchor[] {
  return primedList.filter((item) => item.expiresAt > currentTime);
}

/**
 * Fires an anchor event (e.g. Morning Coffee brewed or Workout finished),
 * finding all downstream edges and adding them to the primed anchor queue.
 */
export function triggerAnchor(
  edges: SynapticEdge[],
  currentPrimed: PrimedAnchor[],
  anchorId: string,
  anchorType: AnchorType,
  triggeredAt: number = Date.now()
): {
  updatedEdges: SynapticEdge[];
  updatedPrimed: PrimedAnchor[];
  newlyPrimedEdges: SynapticEdge[];
} {
  const matchingEdges = edges.filter(
    (e) => e.active && e.anchorType === anchorType && e.anchorId === anchorId
  );

  if (matchingEdges.length === 0) {
    return {
      updatedEdges: edges,
      updatedPrimed: pruneExpiredPrimedAnchors(currentPrimed, triggeredAt),
      newlyPrimedEdges: [],
    };
  }

  const updatedEdges = edges.map((e) => {
    if (matchingEdges.some((m) => m.id === e.id)) {
      return {
        ...e,
        totalTriggerCount: e.totalTriggerCount + 1,
        lastTriggeredAt: triggeredAt,
      };
    }
    return e;
  });

  // Filter out any previous primed entries for the same target to avoid duplicates
  const filteredPrimed = currentPrimed.filter(
    (p) => !matchingEdges.some((m) => m.targetHabitId === p.targetHabitId) && p.expiresAt > triggeredAt
  );

  const newPrimed: PrimedAnchor[] = matchingEdges.map((e) => ({
    edgeId: e.id,
    anchorType: e.anchorType,
    anchorId: e.anchorId,
    targetHabitId: e.targetHabitId,
    triggeredAt,
    expiresAt: triggeredAt + e.latencyWindowMinutes * 60 * 1000,
  }));

  return {
    updatedEdges,
    updatedPrimed: [...filteredPrimed, ...newPrimed],
    newlyPrimedEdges: matchingEdges,
  };
}

/**
 * Evaluates whether a completed target habit matches an active primed anchor,
 * applying Hebbian reinforcement, calculating momentum multipliers, and cascading to subsequent habits.
 */
export function evaluateTargetCompletion(
  edges: SynapticEdge[],
  primedList: PrimedAnchor[],
  targetHabitId: string,
  checkinTimestamp: number = Date.now(),
  options: {
    baseXp?: number;
    baseGold?: number;
    isBridgeCompletion?: boolean;
  } = {}
): {
  updatedEdges: SynapticEdge[];
  updatedPrimed: PrimedAnchor[];
  result?: DominoCascadeResult;
} {
  const activePrimed = primedList.find(
    (p) => p.targetHabitId === targetHabitId && p.expiresAt >= checkinTimestamp
  );

  const edge = edges.find((e) => (activePrimed ? e.id === activePrimed.edgeId : e.targetHabitId === targetHabitId));

  if (!edge) {
    return {
      updatedEdges: edges,
      updatedPrimed: pruneExpiredPrimedAnchors(primedList, checkinTimestamp),
    };
  }

  const isResonant = Boolean(activePrimed && activePrimed.expiresAt >= checkinTimestamp);
  const latencyMinutesElapsed = activePrimed
    ? Math.max(0, Math.round((checkinTimestamp - activePrimed.triggeredAt) / (60 * 1000)))
    : 0;

  const baseXp = options.baseXp ?? 20;
  const baseGold = options.baseGold ?? 5;
  const isBridge = options.isBridgeCompletion ?? false;

  let multiplier = 1.0;
  let bonusXp = 0;
  let bonusGold = 0;
  let bonusAnimaPrana = 0;
  let strengthDelta = 0;

  if (isResonant) {
    multiplier = isBridge ? Math.max(1.15, edge.momentumMultiplier * 0.8) : edge.momentumMultiplier;
    bonusXp = Math.round(baseXp * (multiplier - 1.0));
    bonusGold = Math.round(baseGold * (multiplier - 1.0));
    bonusAnimaPrana = Math.round(15 * (isBridge ? 0.75 : 1.0));

    // Hebbian reinforcement: asymptotic growth towards 1.0
    // ΔS = rate * (1 - S)
    const learningRate = isBridge ? 0.08 : 0.14;
    strengthDelta = learningRate * (1.0 - edge.synapticStrength);
  } else {
    // Soft decay if completed outside anchor window or without trigger
    // ΔS = -decayRate * S
    const decayRate = 0.04;
    strengthDelta = -decayRate * edge.synapticStrength;
  }

  const newStrength = Math.max(0.0, Math.min(1.0, Number((edge.synapticStrength + strengthDelta).toFixed(4))));
  const newStage = calculateAutomaticityStage(newStrength);

  const updatedEdge: SynapticEdge = {
    ...edge,
    synapticStrength: newStrength,
    automaticityStage: newStage,
    successfulResonanceCount: isResonant
      ? edge.successfulResonanceCount + 1
      : edge.successfulResonanceCount,
    lastResonatedAt: isResonant ? checkinTimestamp : edge.lastResonatedAt,
  };

  // Remove the consumed primed anchor
  const remainingPrimed = primedList.filter(
    (p) => !(p.targetHabitId === targetHabitId && p.edgeId === edge.id) && p.expiresAt > checkinTimestamp
  );

  // Cascading dominoes: If the newly completed habit acts as an anchor for downstream habits,
  // trigger the next domino wave in the chain!
  const downstreamTriggers = triggerAnchor(
    edges.map((e) => (e.id === edge.id ? updatedEdge : e)),
    remainingPrimed,
    targetHabitId,
    'habit',
    checkinTimestamp
  );

  const cascadeResult: DominoCascadeResult = {
    isResonant,
    edge: updatedEdge,
    latencyMinutesElapsed,
    momentumMultiplierAwarded: multiplier,
    bonusXp,
    bonusGold,
    bonusAnimaPrana,
    synapticStrengthDelta: Number(strengthDelta.toFixed(4)),
    newSynapticStrength: newStrength,
    newStage,
    subsequentPrimedEdges: downstreamTriggers.newlyPrimedEdges,
    bridgeUsed: isBridge,
    feedbackMessage: isResonant
      ? isBridge
        ? `🌉 2-Minute Bridge Saved! Chained from [${edge.anchorLabel}] in ${latencyMinutesElapsed}m (+${bonusXp} XP)`
        : `⚡ Domino Resonance! Chained from [${edge.anchorLabel}] in ${latencyMinutesElapsed}m (${multiplier}x Momentum, +${bonusXp} XP)`
      : `Check-in recorded outside anchor resonance window.`,
  };

  return {
    updatedEdges: downstreamTriggers.updatedEdges,
    updatedPrimed: downstreamTriggers.updatedPrimed,
    result: cascadeResult,
  };
}

/**
 * Creates a 2-Minute Synaptic Bridge for a habit whose latency window is expiring,
 * providing an emergency micro-action (connecting to Elastic Habit Mini Tier) to preserve synaptic gains.
 */
export function generateTwoMinuteBridge(
  edge: SynapticEdge,
  targetHabitTitle: string,
  miniActionDescription?: string
): TwoMinuteBridge {
  return {
    edgeId: edge.id,
    targetHabitId: edge.targetHabitId,
    targetHabitTitle,
    miniActionDescription: miniActionDescription ?? `ทำ ${targetHabitTitle} แบบ Mini ในเวลา 2 นาทีเพื่อรักษาสายใยประสาท!`,
    timeRemainingMinutes: 2,
    synapticPreservationRate: 0.85,
  };
}

/**
 * Calculates aggregate health metrics across all synaptic habit stacks.
 */
export function computeSynapticStackMetrics(edges: SynapticEdge[]): SynapticStackMetrics {
  const activeEdges = edges.filter((e) => e.active);
  const total = activeEdges.length;

  const stageCounts: Record<AutomaticityStage, number> = {
    unpaired: 0,
    fragile_synapse: 0,
    reinforced_pathway: 0,
    myelinated_reflex: 0,
  };

  let totalStrength = 0;
  let totalTriggers = 0;
  let totalResonances = 0;

  for (const edge of activeEdges) {
    stageCounts[edge.automaticityStage] = (stageCounts[edge.automaticityStage] || 0) + 1;
    totalStrength += edge.synapticStrength;
    totalTriggers += edge.totalTriggerCount;
    totalResonances += edge.successfulResonanceCount;
  }

  const avgStrength = total > 0 ? Number((totalStrength / total).toFixed(4)) : 0;
  const overallRate = totalTriggers > 0 ? Number((totalResonances / totalTriggers).toFixed(4)) : 0;
  const bonusXpEstimate = totalResonances * 10; // rough baseline ~10 bonus XP per resonance

  return {
    totalEdges: edges.length,
    activeEdges: total,
    avgSynapticStrength: avgStrength,
    stageCounts,
    myelinatedCount: stageCounts.myelinated_reflex,
    totalResonanceCount: totalResonances,
    overallResonanceRate: overallRate,
    cumulativeMomentumBonusXp: bonusXpEstimate,
  };
}
