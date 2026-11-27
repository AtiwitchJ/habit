// packages/core/src/skillTree.ts
// Pure TypeScript Domain Engine for Habit Skill Trees, Prerequisite DAGs & Synergistic Set Buffs
// Sprint 43: RPG Constellation & Anti-Overwhelm Behavioral Scaffolding Engine

export type NodeTier = 'keystone' | 'major' | 'minor' | 'mastery';
export type NodeStatus = 'locked' | 'available' | 'in_progress' | 'mastered';

export interface TreeNodeDefinition {
  id: string;
  treeId: string;
  name: string;
  tagline: string;
  icon: string;
  tier: NodeTier;
  posX: number;
  posY: number;
  minHabitStrength: number; // e.g. 60%
  minStreakDays: number;    // e.g. 14 days
  xpRewardOnUnlock: number;
  pranaRewardOnMastery: number;
  passivePerkDescription: string;
  prerequisiteNodeIds: string[];
}

export interface UserNodeState {
  nodeId: string;
  status: NodeStatus;
  currentStreak: number;
  currentHabitStrength: number; // 0 - 100
  recent30DaysCompletionRate: number; // 0.0 - 1.0
  unlockedAt?: string;
  masteredAt?: string;
  timesMastered?: number;
}

export interface SynergyBuffDefinition {
  id: string;
  treeId: string;
  name: string;
  description: string;
  icon: string;
  requiredNodeIds: string[];
  xpMultiplierBonus: number;   // e.g. 0.25 = +25%
  goldMultiplierBonus: number; // e.g. 0.20 = +20%
  pranaTickBonus: number;      // e.g. +10 Prana
}

export interface SkillTreeDefinition {
  id: string;
  title: string;
  slug: string;
  category: 'vitality' | 'mind' | 'focus' | 'discipline' | 'zen';
  description: string;
  icon: string;
  colorPrimary: string;
  colorGlow: string;
  rootNodeId: string;
  nodes: TreeNodeDefinition[];
  synergies: SynergyBuffDefinition[];
}

export interface MasteryEvaluationResult {
  nodeId: string;
  masteryScore: number; // 0 - 100
  isMastered: boolean;
  missingRequirements: string[];
  streakScore: number;
  strengthScore: number;
  consistencyScore: number;
}

/**
 * 1. Kahn's Algorithm for DAG Cycle Detection
 * Guarantees that the habit constellation has zero cyclic deadlocks.
 * Complexity: O(|V| + |E|)
 */
export function validateDAGTopology(nodes: TreeNodeDefinition[]): { isValidDAG: boolean; error?: string } {
  if (nodes.length === 0) {
    return { isValidDAG: true };
  }

  const nodeIds = new Set(nodes.map(n => n.id));
  const inDegree: Map<string, number> = new Map();
  const adjacency: Map<string, string[]> = new Map();

  for (const n of nodes) {
    inDegree.set(n.id, 0);
    adjacency.set(n.id, []);
  }

  for (const n of nodes) {
    for (const prereqId of n.prerequisiteNodeIds) {
      if (!nodeIds.has(prereqId)) {
        return {
          isValidDAG: false,
          error: `Node [${n.id}] references non-existent prerequisite [${prereqId}]`,
        };
      }
      adjacency.get(prereqId)!.push(n.id);
      inDegree.set(n.id, (inDegree.get(n.id) || 0) + 1);
    }
  }

  // Queue of nodes with zero in-degree (root nodes)
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  let visitedCount = 0;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    visitedCount++;

    for (const neighbor of adjacency.get(curr) || []) {
      const nextDeg = (inDegree.get(neighbor) || 0) - 1;
      inDegree.set(neighbor, nextDeg);
      if (nextDeg === 0) {
        queue.push(neighbor);
      }
    }
  }

  if (visitedCount !== nodes.length) {
    return {
      isValidDAG: false,
      error: `Cyclic dependency detected in Habit Skill Tree! Visited ${visitedCount} of ${nodes.length} nodes.`,
    };
  }

  return { isValidDAG: true };
}

/**
 * 2. Calculate Composite Mastery Score for a Node
 * Scientific Formula:
 * M(u) = 0.30 * StreakScore + 0.50 * HabitStrengthScore + 0.20 * 30DayConsistencyScore
 * Satisfied when M(u) >= 75 and all absolute minimum constraints are met.
 */
export function calculateMasteryScore(
  node: TreeNodeDefinition,
  userState?: UserNodeState
): MasteryEvaluationResult {
  if (!userState) {
    return {
      nodeId: node.id,
      masteryScore: 0,
      isMastered: false,
      missingRequirements: ['ยังไม่มีประวัติการฝึกฝน'],
      streakScore: 0,
      strengthScore: 0,
      consistencyScore: 0,
    };
  }

  const streakRatio = Math.min(1.0, userState.currentStreak / Math.max(1, node.minStreakDays));
  const streakScore = Math.round(streakRatio * 100);

  const strengthRatio = Math.min(1.0, userState.currentHabitStrength / Math.max(1, node.minHabitStrength));
  const strengthScore = Math.round(strengthRatio * 100);

  const consistencyScore = Math.round(Math.min(1.0, Math.max(0, userState.recent30DaysCompletionRate)) * 100);

  const compositeScore = Math.round(
    (0.30 * streakScore) + (0.50 * strengthScore) + (0.20 * consistencyScore)
  );

  const missing: string[] = [];
  if (userState.currentStreak < node.minStreakDays) {
    missing.push(`สตรีคต่อเนื่อง: ${userState.currentStreak}/${node.minStreakDays} วัน`);
  }
  if (userState.currentHabitStrength < node.minHabitStrength) {
    missing.push(`ความแข็งแกร่งของนิสัย: ${Math.round(userState.currentHabitStrength)}% / ${node.minHabitStrength}%`);
  }
  if (compositeScore < 75) {
    missing.push(`คะแนนความชำนาญรวม (Mastery): ${compositeScore}/75 คะแนน`);
  }

  const isMastered = missing.length === 0;

  return {
    nodeId: node.id,
    masteryScore: compositeScore,
    isMastered,
    missingRequirements: missing,
    streakScore,
    strengthScore,
    consistencyScore,
  };
}

/**
 * 3. Resolve Node Status Across the Tree
 * Determines which nodes are LOCKED, AVAILABLE, IN_PROGRESS, or MASTERED.
 */
export function resolveTreeStatuses(
  nodes: TreeNodeDefinition[],
  userStates: Map<string, UserNodeState>
): Map<string, NodeStatus> {
  const resolvedStatuses: Map<string, NodeStatus> = new Map();
  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  // First pass: evaluate nodes with user states
  for (const node of nodes) {
    const currState = userStates.get(node.id);

    if (currState?.status === 'mastered') {
      resolvedStatuses.set(node.id, 'mastered');
      continue;
    }

    if (currState?.status === 'in_progress') {
      const evalRes = calculateMasteryScore(node, currState);
      if (evalRes.isMastered) {
        resolvedStatuses.set(node.id, 'mastered');
      } else {
        resolvedStatuses.set(node.id, 'in_progress');
      }
      continue;
    }
  }

  // Second pass: topological propagation for locked vs available
  for (const node of nodes) {
    if (resolvedStatuses.has(node.id)) continue;

    const currState = userStates.get(node.id);
    if (currState?.status === 'available') {
      resolvedStatuses.set(node.id, 'available');
      continue;
    }

    // Root nodes (zero prerequisites) are available by default
    if (node.prerequisiteNodeIds.length === 0) {
      resolvedStatuses.set(node.id, 'available');
      continue;
    }

    // Check if ALL parent prerequisites are satisfied
    const allPrereqsMastered = node.prerequisiteNodeIds.every(prereqId => {
      const pNode = nodeMap.get(prereqId);
      const pState = userStates.get(prereqId);
      if (!pNode) return false;
      if (pState?.status === 'mastered') return true;
      if (pState) {
        return calculateMasteryScore(pNode, pState).isMastered;
      }
      return false;
    });

    if (allPrereqsMastered) {
      resolvedStatuses.set(node.id, 'available');
    } else {
      resolvedStatuses.set(node.id, 'locked');
    }
  }

  return resolvedStatuses;
}

/**
 * 4. Active Synergy Buff Calculator
 * Evaluates active synergistic sets and compounds XP/Gold multipliers and Prana flow.
 */
export function calculateActiveSynergies(
  synergies: SynergyBuffDefinition[],
  userStates: Map<string, UserNodeState>
): {
  totalXpMultiplier: number;
  totalGoldMultiplier: number;
  totalPranaTickBonus: number;
  activeSynergies: SynergyBuffDefinition[];
} {
  let xpBonusTotal = 0;
  let goldBonusTotal = 0;
  let pranaTickTotal = 0;
  const active: SynergyBuffDefinition[] = [];

  for (const syn of synergies) {
    const isSatisfied = syn.requiredNodeIds.every(nodeId => {
      const state = userStates.get(nodeId);
      return state && (state.status === 'in_progress' || state.status === 'mastered');
    });

    if (isSatisfied) {
      // Scaling bonus by the average habit strength of the composite nodes:
      const avgStrength = syn.requiredNodeIds.reduce((acc, id) => {
        return acc + (userStates.get(id)?.currentHabitStrength || 50);
      }, 0) / Math.max(1, syn.requiredNodeIds.length);

      const strengthFactor = Math.max(0.2, avgStrength / 100);
      xpBonusTotal += syn.xpMultiplierBonus * strengthFactor;
      goldBonusTotal += syn.goldMultiplierBonus * strengthFactor;
      pranaTickTotal += Math.round(syn.pranaTickBonus * strengthFactor);
      active.push(syn);
    }
  }

  return {
    totalXpMultiplier: Number((1.0 + xpBonusTotal).toFixed(2)),
    totalGoldMultiplier: Number((1.0 + goldBonusTotal).toFixed(2)),
    totalPranaTickBonus: pranaTickTotal,
    activeSynergies: active,
  };
}

/**
 * 5. Commit User to an Available Node
 * Switches an available node to in_progress state and initializes progress ledger.
 */
export function commitUserNode(
  node: TreeNodeDefinition,
  existingState?: UserNodeState
): UserNodeState {
  return {
    nodeId: node.id,
    status: 'in_progress',
    currentStreak: existingState?.currentStreak || 0,
    currentHabitStrength: existingState?.currentHabitStrength || 15,
    recent30DaysCompletionRate: existingState?.recent30DaysCompletionRate || 0.1,
    unlockedAt: existingState?.unlockedAt || new Date().toISOString(),
    timesMastered: existingState?.timesMastered || 0,
  };
}

/**
 * 6. Master Node Transition
 * Awards mastery perks, updates timesMastered, and stamps masteredAt timestamp.
 */
export function masterUserNode(
  node: TreeNodeDefinition,
  currentState: UserNodeState
): {
  updatedState: UserNodeState;
  xpAwarded: number;
  pranaAwarded: number;
} {
  return {
    updatedState: {
      ...currentState,
      status: 'mastered',
      masteredAt: new Date().toISOString(),
      timesMastered: (currentState.timesMastered || 0) + 1,
    },
    xpAwarded: node.xpRewardOnUnlock,
    pranaAwarded: node.pranaRewardOnMastery,
  };
}

/**
 * 7. Curated Starter Habit Skill Trees (Mastery Constellations)
 * Scientifically structured behavioral trees inspired by Charles Duhigg, Huberman Lab, and RPG Talent Trees.
 */
export function getPrebuiltSkillTrees(): SkillTreeDefinition[] {
  return [
    {
      id: 'tree-morning-vitality',
      title: 'กลุ่มดาวอรุณรุ่งมีชีวิต (Morning Vitality Constellation)',
      slug: 'morning-vitality',
      category: 'vitality',
      description: 'ระบบโครงข่ายปรับสัญญาณชีวภาพ (Zeitgeber) ผสานการตื่นนอน แสงแดดยามเช้า และการไฮเดรตเพื่อสมดุลอะดีโนซีนตลอดวัน',
      icon: '🌅',
      colorPrimary: '#F59E0B',
      colorGlow: 'rgba(245, 158, 11, 0.4)',
      rootNodeId: 'node-circadian-anchor',
      nodes: [
        {
          id: 'node-circadian-anchor',
          treeId: 'tree-morning-vitality',
          name: 'สมอเวลาชีวภาพ (Circadian Anchor)',
          tagline: 'ตื่นนอนเวลาเดิมสม่ำเสมอ ±30 นาทีเพื่อกำหนดจังหวะ Biological Clock',
          icon: '⏰',
          tier: 'keystone',
          posX: 250,
          posY: 100,
          minHabitStrength: 60,
          minStreakDays: 14,
          xpRewardOnUnlock: 150,
          pranaRewardOnMastery: 40,
          passivePerkDescription: 'ลดอาการงัวเงีย (Sleep Inertia) และเพิ่มความตื่นตัวช่วงเช้า +20%',
          prerequisiteNodeIds: [],
        },
        {
          id: 'node-solar-photon-gaze',
          treeId: 'tree-morning-vitality',
          name: 'รับแสงแดดยามเช้า (Solar Photon Gaze)',
          tagline: 'รับแสงแดดธรรมชาติ 10-15 นาทีเพื่อกระตุ้น Cortisol Awakening Response',
          icon: '☀️',
          tier: 'major',
          posX: 120,
          posY: 240,
          minHabitStrength: 50,
          minStreakDays: 10,
          xpRewardOnUnlock: 100,
          pranaRewardOnMastery: 30,
          passivePerkDescription: 'เพิ่มระดับพลังงานและการสังเคราะห์เซโรโทนินระหว่างวัน +15%',
          prerequisiteNodeIds: ['node-circadian-anchor'],
        },
        {
          id: 'node-cellular-hydration',
          treeId: 'tree-morning-vitality',
          name: 'ไฮเดรตเซลล์ 500ml (Cellular Hydration)',
          tagline: 'ดื่มน้ำแร่ผสมเกลือสมุทรเล็กน้อยทันทีหลังลุกจากเตียงเพื่อฟื้นฟูอิเล็กโทรไลต์',
          icon: '💧',
          tier: 'minor',
          posX: 380,
          posY: 240,
          minHabitStrength: 45,
          minStreakDays: 7,
          xpRewardOnUnlock: 80,
          pranaRewardOnMastery: 25,
          passivePerkDescription: 'ชดเชยการสูญเสียน้ำขณะหลับ ลดอาการปวดหัวและสมองตื้อ',
          prerequisiteNodeIds: ['node-circadian-anchor'],
        },
        {
          id: 'node-somatic-activation',
          treeId: 'tree-morning-vitality',
          name: 'กายกรรมเบา 10 นาที (Somatic Activation)',
          tagline: 'ยืดเหยียด โยคะ หรือวอร์มอัปข้อต่อเพื่อกระจายการไหลเวียนเลือดสู่กล้ามเนื้อ',
          icon: '🧘',
          tier: 'major',
          posX: 250,
          posY: 380,
          minHabitStrength: 55,
          minStreakDays: 12,
          xpRewardOnUnlock: 120,
          pranaRewardOnMastery: 35,
          passivePerkDescription: 'ปลุกข้อต่อและพังผืด เตรียมความพร้อมรับมือภาระงานทั้งวัน',
          prerequisiteNodeIds: ['node-solar-photon-gaze', 'node-cellular-hydration'],
        },
        {
          id: 'node-invincible-dawn',
          treeId: 'tree-morning-vitality',
          name: 'มงกุฎรุ่งอรุณไร้พ่าย (Invincible Dawn Master)',
          tagline: 'สำเร็จกระบวนท่าเช้าตรู่ครบวงจรอย่างเป็นธรรมชาติระดับอัตโนมัติ',
          icon: '👑',
          tier: 'mastery',
          posX: 250,
          posY: 520,
          minHabitStrength: 75,
          minStreakDays: 21,
          xpRewardOnUnlock: 300,
          pranaRewardOnMastery: 80,
          passivePerkDescription: 'ปลดล็อกฉายา "Dawn Sovereign" และรับโบนัส XP สถิตถาวร +10%',
          prerequisiteNodeIds: ['node-somatic-activation'],
        },
      ],
      synergies: [
        {
          id: 'syn-solar-water',
          treeId: 'tree-morning-vitality',
          name: 'ชุดเสริมฤทธิ์: รุ่งสว่างและสายธาร (Solar Springs)',
          description: 'ฝึกฝนรับแสงแดดพร้อมดื่มน้ำชดเชยเซลล์ยามเช้า',
          icon: '✨',
          requiredNodeIds: ['node-solar-photon-gaze', 'node-cellular-hydration'],
          xpMultiplierBonus: 0.15,
          goldMultiplierBonus: 0.10,
          pranaTickBonus: 8,
        },
        {
          id: 'syn-total-vitality',
          treeId: 'tree-morning-vitality',
          name: 'ชุดเสริมฤทธิ์: ปฐมบทแห่งชีวิต (Apex Awakening)',
          description: 'รักษาความต่อเนื่องของสมอเวลา แสงแดด และกายกรรมพร้อมกัน',
          icon: '⚡',
          requiredNodeIds: ['node-circadian-anchor', 'node-solar-photon-gaze', 'node-somatic-activation'],
          xpMultiplierBonus: 0.30,
          goldMultiplierBonus: 0.25,
          pranaTickBonus: 20,
        },
      ],
    },
    {
      id: 'tree-deep-monk-focus',
      title: 'ต้นไม้แห่งสมาธิสมณะ (Deep Monk Focus Tree)',
      slug: 'deep-monk-focus',
      category: 'focus',
      description: 'ระบบโครงข่ายขจัดสิ่งรบกวน สร้างอุโมงค์สมาธิลึก (Hyperfocus) ตามแบบฉบับ Cal Newport & Mihaly Csikszentmihalyi',
      icon: '🧠',
      colorPrimary: '#8B5CF6',
      colorGlow: 'rgba(139, 92, 246, 0.4)',
      rootNodeId: 'node-distraction-sandbox',
      nodes: [
        {
          id: 'node-distraction-sandbox',
          treeId: 'tree-deep-monk-focus',
          name: 'เกราะกันสิ่งรบกวน (Distraction Sandbox)',
          tagline: 'นำมือถือออกจากสายตาและปิดแถบแจ้งเตือนก่อนเริ่มทำงานสำคัญ',
          icon: '🛡️',
          tier: 'keystone',
          posX: 250,
          posY: 100,
          minHabitStrength: 55,
          minStreakDays: 10,
          xpRewardOnUnlock: 130,
          pranaRewardOnMastery: 35,
          passivePerkDescription: 'ลดการสูญเสียบริบท (Context Switching Penalty) ได้ถึง 40%',
          prerequisiteNodeIds: [],
        },
        {
          id: 'node-pomodoro-rhythm',
          treeId: 'tree-deep-monk-focus',
          name: 'จังหวะโพโมโดโร 50/10 (Ultradian Rhythm)',
          tagline: 'โฟกัส 50 นาที พักสายตา 10 นาทีตามคลื่นประสาท Ultradian Cycle',
          icon: '⏳',
          tier: 'major',
          posX: 130,
          posY: 240,
          minHabitStrength: 50,
          minStreakDays: 12,
          xpRewardOnUnlock: 110,
          pranaRewardOnMastery: 30,
          passivePerkDescription: 'คงระดับประสิทธิภาพสมาธิสูงสุดโดยไม่เหนื่อยล้าสะสม',
          prerequisiteNodeIds: ['node-distraction-sandbox'],
        },
        {
          id: 'node-mindful-closure',
          treeId: 'tree-deep-monk-focus',
          name: 'พิธีกรรมปิดวัน (Shutdown Ritual)',
          tagline: 'จดบันทึกงานค้างและวางแผนวันพรุ่งนี้ 10 นาทีก่อนเลิกงานเพื่อขจัด Zeigarnik Effect',
          icon: '📜',
          tier: 'minor',
          posX: 370,
          posY: 240,
          minHabitStrength: 45,
          minStreakDays: 7,
          xpRewardOnUnlock: 90,
          pranaRewardOnMastery: 25,
          passivePerkDescription: 'ช่วยให้สมองผ่อนคลายในเวลาส่วนตัว ไม่พะวงเรื่องงานที่คั่งค้าง',
          prerequisiteNodeIds: ['node-distraction-sandbox'],
        },
        {
          id: 'node-monastic-hyperfocus',
          treeId: 'tree-deep-monk-focus',
          name: 'ภาวะสมาธิลึก 90 นาที (Deep Monastic Flow)',
          tagline: 'ดำดิ่งสู่งานสร้างสรรค์ระดับสูงโดยไร้การขัดจังหวะต่อเนื่อง 90 นาที',
          icon: '🔥',
          tier: 'major',
          posX: 250,
          posY: 380,
          minHabitStrength: 65,
          minStreakDays: 14,
          xpRewardOnUnlock: 160,
          pranaRewardOnMastery: 45,
          passivePerkDescription: 'ผลิตผลงานคุณภาพสูง (High-Leap Output) ต่อหน่วยเวลาเพิ่มขึ้น 2 เท่า',
          prerequisiteNodeIds: ['node-pomodoro-rhythm'],
        },
        {
          id: 'node-zen-archon',
          treeId: 'tree-deep-monk-focus',
          name: 'จอมราชันย์แห่งจิตนิ่ง (Zen Mind Archon)',
          tagline: 'บรรลุความเชี่ยวชาญการควบคุมจิตใจ สามารถเข้าสู่สมาธิลึกได้ตามความต้องการ',
          icon: '🔮',
          tier: 'mastery',
          posX: 250,
          posY: 520,
          minHabitStrength: 80,
          minStreakDays: 28,
          xpRewardOnUnlock: 350,
          pranaRewardOnMastery: 100,
          passivePerkDescription: 'ปลดล็อกฉายา "Deep Thinker" และเพิ่มโอกาส Critical Flow Surge +15%',
          prerequisiteNodeIds: ['node-monastic-hyperfocus', 'node-mindful-closure'],
        },
      ],
      synergies: [
        {
          id: 'syn-monk-shield',
          treeId: 'tree-deep-monk-focus',
          name: 'ชุดเสริมฤทธิ์: ปราการแห่งความเงียบ (Sanctuary of Silence)',
          description: 'รักษาเกราะกันสิ่งรบกวนควบคู่กับการทำงานแบบมีจังหวะ Ultradian',
          icon: '🛡️',
          requiredNodeIds: ['node-distraction-sandbox', 'node-pomodoro-rhythm'],
          xpMultiplierBonus: 0.20,
          goldMultiplierBonus: 0.15,
          pranaTickBonus: 12,
        },
      ],
    },
  ];
}
