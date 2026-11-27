/**
 * Algorithmic Habit Stacking & Contextual Trigger Mesh
 * Sprint 54: Atomic Habits Implementation Intention Graphs & Synaptic Domino Engine
 *
 * Reverse-Engineered Benchmarks:
 * - James Clear (Atomic Habits): "After [Anchor Habit], I will [Target Habit]".
 *   Transforms flat linear check-off lists into Directed Acyclic Graphs (DAGs)
 *   of behavioral dominoes where each victory transfers neurochemical momentum.
 * - Dr. BJ Fogg (Tiny Habits & Behavior Model B=MAP):
 *   Anchor-Behavior-Celebration (ABC) chaining. Employs Kahn's Algorithm
 *   topological sorting to detect circular dependencies and compute the optimal
 *   critical path of least cognitive resistance.
 * - Apple Shortcuts, IFTTT & Contextual Sensory Meshes:
 *   Contextual triggers (NFC, Wi-Fi SSID, device charging, solar/circadian slots, geo-arrival)
 *   prime the exact habit node when situational friction is at its absolute minimum.
 * - Graceful Reroute Bypass Protocol:
 *   Unlike traditional fragile chains that break upon a single missed habit,
 *   bypassing an intermediate node maintains 70% synaptic momentum and reroutes
 *   momentum directly to downstream children without user shame or defeat.
 */

export type ContextTriggerType =
  | 'geo_arrival'
  | 'wifi_ssid'
  | 'device_charging'
  | 'circadian_slot'
  | 'nfc_tag'
  | 'time_window';

export type NodeCompletionStatus = 'pending' | 'completed' | 'skipped';

export interface HabitDagNode {
  id: string;
  habitId: string;
  habitTitle: string;
  energyCost: number; // 1 (effortless) to 10 (high executive demand)
  estimatedMinutes: number;
  isAnchor: boolean;
  completionStatus: NodeCompletionStatus;
  completedAt?: number;
  icon?: string;
  metadata?: Record<string, unknown>;
}

export interface HabitDagEdge {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  delayMinutes: number; // Ideal latency gap between habits (e.g. 0 to 15 min)
  synapticWeight: number; // 0.0 to 1.0 (Hebbian coupling strength)
  transitionPrompt: string; // e.g. "Take a sip of water, then unroll yoga mat"
}

export interface ContextTrigger {
  id: string;
  nodeId: string;
  triggerType: ContextTriggerType;
  triggerValue: string; // e.g., 'home_wifi', 'desk_nfc', 'charging_true', 'morning_07_00'
  label: string;
  isEnabled: boolean;
  lastTriggeredAt?: number;
}

export interface HabitDagChain {
  id: string;
  userId: string;
  title: string;
  description?: string;
  rootAnchorNodeId: string;
  nodes: HabitDagNode[];
  edges: HabitDagEdge[];
  triggers: ContextTrigger[];
  isActive: boolean;
  totalCascadesCompleted: number;
  createdAt: number;
  updatedAt: number;
}

export interface CycleDetectionResult {
  hasCycle: boolean;
  cycleNodes: string[];
  topologicalOrder: string[];
}

export interface DominoMomentumCalculation {
  successProbability: number;
  momentumTransferred: number;
  cognitiveResistanceReductionPct: number;
}

export interface DominoCascadeEvaluation {
  completedNode: HabitDagNode;
  downstreamNodes: HabitDagNode[];
  isFullChainComplete: boolean;
  synapticSurgeActive: boolean;
  bonusXpAwarded: number;
  pranaAwarded: number;
  summaryMessage: string;
  updatedChain: HabitDagChain;
}

export interface GracefulBypassResult {
  skippedNode: HabitDagNode;
  updatedChain: HabitDagChain;
  reroutedEdges: HabitDagEdge[];
  attenuatedMomentum: number;
  bypassMessage: string;
}

export interface HabitDagMetrics {
  totalNodes: number;
  totalEdges: number;
  completedCount: number;
  skippedCount: number;
  pendingCount: number;
  completionRatePct: number;
  isAcyclic: boolean;
  criticalPathMinutes: number;
  totalEnergyCost: number;
  avgSynapticWeight: number;
  hasActiveSurge: boolean;
}

/**
 * Detects circular dependencies and computes topological ordering using Kahn's Algorithm.
 * Returns hasCycle = true and offending node IDs if a cyclic loop is detected.
 */
export function detectCyclesInDag(
  nodes: HabitDagNode[],
  edges: HabitDagEdge[]
): CycleDetectionResult {
  if (nodes.length === 0) {
    return { hasCycle: false, cycleNodes: [], topologicalOrder: [] };
  }

  const inDegree: Record<string, number> = {};
  const adjacency: Record<string, string[]> = {};

  for (const node of nodes) {
    inDegree[node.id] = 0;
    adjacency[node.id] = [];
  }

  for (const edge of edges) {
    // Guard against edges referring to non-existent nodes
    if (inDegree[edge.targetNodeId] !== undefined) {
      inDegree[edge.targetNodeId]++;
    }
    if (adjacency[edge.sourceNodeId] !== undefined) {
      adjacency[edge.sourceNodeId].push(edge.targetNodeId);
    }
  }

  // Queue initialized with all nodes having 0 incoming edges (in-degree == 0)
  const queue: string[] = [];
  for (const node of nodes) {
    if (inDegree[node.id] === 0) {
      queue.push(node.id);
    }
  }

  const topologicalOrder: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    topologicalOrder.push(current);

    const neighbors = adjacency[current] || [];
    for (const neighbor of neighbors) {
      if (inDegree[neighbor] !== undefined) {
        inDegree[neighbor]--;
        if (inDegree[neighbor] === 0) {
          queue.push(neighbor);
        }
      }
    }
  }

  const hasCycle = topologicalOrder.length !== nodes.length;
  const cycleNodes: string[] = [];

  if (hasCycle) {
    for (const node of nodes) {
      if ((inDegree[node.id] ?? 0) > 0) {
        cycleNodes.push(node.id);
      }
    }
  }

  return {
    hasCycle,
    cycleNodes,
    topologicalOrder,
  };
}

/**
 * Returns topological ordering of nodes, throwing an error if a cycle exists.
 */
export function sortDagTopologically(
  nodes: HabitDagNode[],
  edges: HabitDagEdge[]
): string[] {
  const result = detectCyclesInDag(nodes, edges);
  if (result.hasCycle) {
    throw new Error(
      `Cyclic dependency detected in Habit Stacking DAG: nodes [${result.cycleNodes.join(
        ', '
      )}] form a closed loop`
    );
  }
  return result.topologicalOrder;
}

/**
 * Calculates behavioral domino momentum and cognitive resistance reduction.
 * P(Next | Anchor) = clamp(P0 + synapticWeight * (0.50 * priorMomentum), 0.1, 0.98)
 */
export function calculateDominoMomentum(
  anchorNode: HabitDagNode,
  edge: HabitDagEdge,
  priorMomentum: number = 1.0
): DominoMomentumCalculation {
  const baseProbability = 0.45; // Cold start baseline
  const weight = Math.max(0, Math.min(1, edge.synapticWeight));
  const momentumMultiplier = Math.max(0.5, Math.min(2.0, priorMomentum));

  // Anchor completion bonus
  const anchorMultiplier = anchorNode.completionStatus === 'completed' ? 1.0 : 0.6;

  const successProbability = Math.min(
    0.98,
    Math.max(
      0.1,
      baseProbability + weight * 0.45 * momentumMultiplier * anchorMultiplier
    )
  );

  // Momentum transferred to child
  const momentumTransferred = Math.min(
    2.0,
    1.0 + weight * 0.5 * anchorMultiplier
  );

  // Cognitive resistance reduction percentage
  const cognitiveResistanceReductionPct = Math.round(
    weight * 65 * anchorMultiplier
  );

  return {
    successProbability: Number(successProbability.toFixed(3)),
    momentumTransferred: Number(momentumTransferred.toFixed(3)),
    cognitiveResistanceReductionPct,
  };
}

/**
 * Evaluates the completion of a node within the DAG chain.
 * Cascades momentum down to children and grants "Synaptic Surge" (+20% XP & +20 Prana)
 * if all nodes in the chain are completed.
 */
export function evaluateChainCascade(
  chain: HabitDagChain,
  completedNodeId: string,
  now: number = Date.now()
): DominoCascadeEvaluation {
  const nodeIndex = chain.nodes.findIndex((n) => n.id === completedNodeId);
  if (nodeIndex === -1) {
    throw new Error(`Node with id ${completedNodeId} not found in chain`);
  }

  // Update node status
  const updatedNodes = chain.nodes.map((node) => {
    if (node.id === completedNodeId) {
      return {
        ...node,
        completionStatus: 'completed' as NodeCompletionStatus,
        completedAt: now,
      };
    }
    return node;
  });

  const completedNode = updatedNodes[nodeIndex];

  // Find direct downstream children
  const outgoingEdges = chain.edges.filter(
    (e) => e.sourceNodeId === completedNodeId
  );
  const downstreamChildIds = new Set(outgoingEdges.map((e) => e.targetNodeId));
  const downstreamNodes = updatedNodes.filter((n) =>
    downstreamChildIds.has(n.id)
  );

  // Check if all nodes in the entire chain are now completed
  const allCompleted = updatedNodes.every(
    (n) => n.completionStatus === 'completed'
  );

  const synapticSurgeActive = allCompleted;
  const baseBonusXp = completedNode.isAnchor ? 25 : 15;
  const surgeMultiplier = synapticSurgeActive ? 1.2 : 1.0;
  const bonusXpAwarded = Math.round(baseBonusXp * surgeMultiplier);
  const pranaAwarded = synapticSurgeActive ? 25 : 10;

  const totalCascades = allCompleted
    ? chain.totalCascadesCompleted + 1
    : chain.totalCascadesCompleted;

  let summaryMessage = `✨ เช็กอิน "${completedNode.habitTitle}" สำเร็จ! ส่งต่อแรงกระตุ้นโดมิโนไปยัง ${downstreamNodes.length} นิสัยถัดไป (+${bonusXpAwarded} XP)`;
  if (synapticSurgeActive) {
    summaryMessage = `⚡ ห่วงโซ่โดมิโนสมบูรณ์แบบ (Synaptic Surge)! ปลดล็อกโบนัส +20% XP และชาร์จพลัง +${pranaAwarded} Prana สู่สวนพฤกษา!`;
  }

  const updatedChain: HabitDagChain = {
    ...chain,
    nodes: updatedNodes,
    totalCascadesCompleted: totalCascades,
    updatedAt: now,
  };

  return {
    completedNode,
    downstreamNodes,
    isFullChainComplete: allCompleted,
    synapticSurgeActive,
    bonusXpAwarded,
    pranaAwarded,
    summaryMessage,
    updatedChain,
  };
}

/**
 * Graceful Reroute Bypass Protocol:
 * If a user must skip an intermediate habit, this function reroutes incoming edges
 * to downstream children with an attenuated synaptic weight (0.70x), preserving momentum
 * and shielding against guilt and streak collapse.
 */
export function bypassNodeGracefully(
  chain: HabitDagChain,
  skippedNodeId: string,
  now: number = Date.now()
): GracefulBypassResult {
  const nodeIndex = chain.nodes.findIndex((n) => n.id === skippedNodeId);
  if (nodeIndex === -1) {
    throw new Error(`Node with id ${skippedNodeId} not found in chain`);
  }

  const skippedNode = {
    ...chain.nodes[nodeIndex],
    completionStatus: 'skipped' as NodeCompletionStatus,
  };

  const updatedNodes = chain.nodes.map((node) =>
    node.id === skippedNodeId ? skippedNode : node
  );

  // Incoming edges to this skipped node
  const incomingEdges = chain.edges.filter(
    (e) => e.targetNodeId === skippedNodeId
  );
  // Outgoing edges from this skipped node
  const outgoingEdges = chain.edges.filter(
    (e) => e.sourceNodeId === skippedNodeId
  );

  const reroutedEdges: HabitDagEdge[] = [];

  // Create bridged edges: source of incoming -> target of outgoing
  for (const inc of incomingEdges) {
    for (const out of outgoingEdges) {
      reroutedEdges.push({
        id: `bypass_${inc.sourceNodeId}_to_${out.targetNodeId}_${Date.now()}`,
        sourceNodeId: inc.sourceNodeId,
        targetNodeId: out.targetNodeId,
        delayMinutes: inc.delayMinutes + out.delayMinutes,
        synapticWeight: Number(
          (inc.synapticWeight * out.synapticWeight * 0.7).toFixed(3)
        ),
        transitionPrompt: `ทางลัดนุ่มนวล: ข้าม ${skippedNode.habitTitle} มุ่งตรงสู่ขั้นถัดไป`,
      });
    }
  }

  // Filter out edges directly attached to the skipped node and add rerouted bridges
  const newEdges = [
    ...chain.edges.filter(
      (e) => e.sourceNodeId !== skippedNodeId && e.targetNodeId !== skippedNodeId
    ),
    ...reroutedEdges,
  ];

  const updatedChain: HabitDagChain = {
    ...chain,
    nodes: updatedNodes,
    edges: newEdges,
    updatedAt: now,
  };

  return {
    skippedNode,
    updatedChain,
    reroutedEdges,
    attenuatedMomentum: 0.7,
    bypassMessage: `🛡️ ทางลัดนุ่มนวล (Graceful Bypass): ข้าม "${skippedNode.habitTitle}" โดยรักษาแรงส่งไซแนปส์ไว้ 70% และเชื่อมโยงสู่เป้าหมายถัดไปทันที`,
  };
}

/**
 * Evaluates contextual trigger sensor events (NFC, Wi-Fi, Charging, Circadian slot)
 * against the chain's triggers to find primed habit nodes ready for 1-tap activation.
 */
export function evaluateContextTriggerMesh(
  chain: HabitDagChain,
  event: { triggerType: ContextTriggerType; triggerValue: string },
  now: number = Date.now()
): { matchedTriggers: ContextTrigger[]; primedNodeIds: string[] } {
  const matchedTriggers = chain.triggers.filter(
    (t) =>
      t.isEnabled &&
      t.triggerType === event.triggerType &&
      t.triggerValue.toLowerCase() === event.triggerValue.toLowerCase()
  );

  const primedNodeIds = Array.from(
    new Set(matchedTriggers.map((t) => t.nodeId))
  );

  return {
    matchedTriggers,
    primedNodeIds,
  };
}

/**
 * Computes comprehensive metrics and health indicators for a habit DAG chain.
 */
export function computeDagChainMetrics(chain: HabitDagChain): HabitDagMetrics {
  const totalNodes = chain.nodes.length;
  const totalEdges = chain.edges.length;

  const completedCount = chain.nodes.filter(
    (n) => n.completionStatus === 'completed'
  ).length;
  const skippedCount = chain.nodes.filter(
    (n) => n.completionStatus === 'skipped'
  ).length;
  const pendingCount = chain.nodes.filter(
    (n) => n.completionStatus === 'pending'
  ).length;

  const completionRatePct =
    totalNodes > 0 ? Math.round((completedCount / totalNodes) * 100) : 0;

  const cycleResult = detectCyclesInDag(chain.nodes, chain.edges);
  const isAcyclic = !cycleResult.hasCycle;

  // Critical path duration: sum of estimated minutes along topological path
  const criticalPathMinutes = chain.nodes.reduce(
    (acc, curr) => acc + (curr.estimatedMinutes || 5),
    0
  );

  const totalEnergyCost = chain.nodes.reduce(
    (acc, curr) => acc + (curr.energyCost || 1),
    0
  );

  const avgSynapticWeight =
    totalEdges > 0
      ? Number(
          (
            chain.edges.reduce((acc, curr) => acc + curr.synapticWeight, 0) /
            totalEdges
          ).toFixed(2)
        )
      : 0;

  const hasActiveSurge = totalNodes > 0 && completedCount === totalNodes;

  return {
    totalNodes,
    totalEdges,
    completedCount,
    skippedCount,
    pendingCount,
    completionRatePct,
    isAcyclic,
    criticalPathMinutes,
    totalEnergyCost,
    avgSynapticWeight,
    hasActiveSurge,
  };
}

/**
 * Generates an exemplary default Morning Anchor Habit Stacking DAG Chain.
 */
export function createDefaultMorningDagChain(userId: string = 'local-user'): HabitDagChain {
  const now = Date.now();

  const nodes: HabitDagNode[] = [
    {
      id: 'node_wake_coffee',
      habitId: 'habit_coffee_anchor',
      habitTitle: 'ตื่นนอน & ดื่มกาแฟเช้า (Anchor)',
      energyCost: 1,
      estimatedMinutes: 5,
      isAnchor: true,
      completionStatus: 'pending',
      icon: '☕',
    },
    {
      id: 'node_drink_water',
      habitId: 'habit_drink_water',
      habitTitle: 'ดื่มน้ำสะอาด 500ml',
      energyCost: 2,
      estimatedMinutes: 2,
      isAnchor: false,
      completionStatus: 'pending',
      icon: '💧',
    },
    {
      id: 'node_stretch_core',
      habitId: 'habit_morning_stretch',
      habitTitle: 'ยืดเหยียดกล้ามเนื้อ & วิดพื้น 10 ครั้ง',
      energyCost: 4,
      estimatedMinutes: 8,
      isAnchor: false,
      completionStatus: 'pending',
      icon: '🧘',
    },
    {
      id: 'node_meditation',
      habitId: 'habit_mindfulness',
      habitTitle: 'นั่งสมาธิมีสติ 5 นาที',
      energyCost: 3,
      estimatedMinutes: 5,
      isAnchor: false,
      completionStatus: 'pending',
      icon: '🧠',
    },
  ];

  const edges: HabitDagEdge[] = [
    {
      id: 'edge_coffee_to_water',
      sourceNodeId: 'node_wake_coffee',
      targetNodeId: 'node_drink_water',
      delayMinutes: 2,
      synapticWeight: 0.9,
      transitionPrompt: 'ขณะรอกาแฟดริป ให้หยิบแก้วน้ำเทน้ำดื่มทันที',
    },
    {
      id: 'edge_water_to_stretch',
      sourceNodeId: 'node_drink_water',
      targetNodeId: 'node_stretch_core',
      delayMinutes: 3,
      synapticWeight: 0.82,
      transitionPrompt: 'วางแก้วน้ำลง แล้วก้าวเข้าสู่เสื่อโยคะ',
    },
    {
      id: 'edge_stretch_to_meditation',
      sourceNodeId: 'node_stretch_core',
      targetNodeId: 'node_meditation',
      delayMinutes: 1,
      synapticWeight: 0.88,
      transitionPrompt: 'ปรับลมหายใจให้นิ่ง นั่งหลังตรงเริ่มสมาธิ 5 นาที',
    },
  ];

  const triggers: ContextTrigger[] = [
    {
      id: 'trig_kitchen_nfc',
      nodeId: 'node_wake_coffee',
      triggerType: 'nfc_tag',
      triggerValue: 'kitchen_counter_nfc',
      label: 'แตะ NFC เคาน์เตอร์ครัว',
      isEnabled: true,
    },
    {
      id: 'trig_home_wifi',
      nodeId: 'node_drink_water',
      triggerType: 'wifi_ssid',
      triggerValue: 'Home_Sanctuary_5G',
      label: 'เชื่อมต่อ Wi-Fi ในบ้าน',
      isEnabled: true,
    },
    {
      id: 'trig_desk_charger',
      nodeId: 'node_meditation',
      triggerType: 'device_charging',
      triggerValue: 'charging_true',
      label: 'เสียบสายชาร์จโต๊ะทำงาน',
      isEnabled: true,
    },
  ];

  return {
    id: 'chain_morning_atomic_cascade',
    userId,
    title: '🌞 ห่วงโซ่พลังยามเช้า (Morning Atomic Cascade)',
    description: 'ห่วงโซ่เริ่มต้นวันใหม่แบบอัตโนมัติ ส่งต่อแรงเฉื่อยจากกาแฟสู่น้ำดื่ม ยืดเส้น และสมาธิ',
    rootAnchorNodeId: 'node_wake_coffee',
    nodes,
    edges,
    triggers,
    isActive: true,
    totalCascadesCompleted: 3,
    createdAt: now - 86400000 * 7,
    updatedAt: now,
  };
}
