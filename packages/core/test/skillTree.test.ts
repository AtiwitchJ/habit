// packages/core/test/skillTree.test.ts
// Unit Tests for Sprint 43: Habit Skill Trees, Prerequisite DAGs & Synergistic Set Buffs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateDAGTopology,
  calculateMasteryScore,
  resolveTreeStatuses,
  calculateActiveSynergies,
  commitUserNode,
  masterUserNode,
  getPrebuiltSkillTrees,
} from '../src/skillTree.ts';
import type {
  TreeNodeDefinition,
  UserNodeState,
  SynergyBuffDefinition,
} from '../src/skillTree.ts';

describe('Habit Skill Tree & Prerequisite DAG Engine', () => {
  const sampleNodes: TreeNodeDefinition[] = [
    {
      id: 'root-wake',
      treeId: 'vitality',
      name: 'Circadian Anchor',
      tagline: 'Wake at the same time',
      icon: '🌅',
      tier: 'keystone',
      posX: 250,
      posY: 100,
      minHabitStrength: 60,
      minStreakDays: 14,
      xpRewardOnUnlock: 100,
      pranaRewardOnMastery: 30,
      passivePerkDescription: 'Reduce sleep inertia',
      prerequisiteNodeIds: [],
    },
    {
      id: 'child-sunlight',
      treeId: 'vitality',
      name: 'Morning Sunlight',
      tagline: 'Sunlight in eyes',
      icon: '☀️',
      tier: 'major',
      posX: 120,
      posY: 240,
      minHabitStrength: 50,
      minStreakDays: 7,
      xpRewardOnUnlock: 75,
      pranaRewardOnMastery: 20,
      passivePerkDescription: 'Boost serotonin',
      prerequisiteNodeIds: ['root-wake'],
    },
    {
      id: 'child-water',
      treeId: 'vitality',
      name: 'Hydration 500ml',
      tagline: 'Drink water upon waking',
      icon: '💧',
      tier: 'minor',
      posX: 380,
      posY: 240,
      minHabitStrength: 40,
      minStreakDays: 7,
      xpRewardOnUnlock: 60,
      pranaRewardOnMastery: 15,
      passivePerkDescription: 'Cellular recovery',
      prerequisiteNodeIds: ['root-wake'],
    },
    {
      id: 'apex-mastery',
      treeId: 'vitality',
      name: 'Apex Dawn Archon',
      tagline: 'Full morning ritual mastery',
      icon: '👑',
      tier: 'mastery',
      posX: 250,
      posY: 380,
      minHabitStrength: 75,
      minStreakDays: 21,
      xpRewardOnUnlock: 250,
      pranaRewardOnMastery: 60,
      passivePerkDescription: 'Mastery of mornings',
      prerequisiteNodeIds: ['child-sunlight', 'child-water'],
    },
  ];

  it('correctly passes valid DAG without cycles', () => {
    const res = validateDAGTopology(sampleNodes);
    assert.equal(res.isValidDAG, true);
    assert.equal(res.error, undefined);
  });

  it('detects cyclic dependencies and returns descriptive error', () => {
    const cyclicNodes: TreeNodeDefinition[] = [
      { ...sampleNodes[0], prerequisiteNodeIds: ['apex-mastery'] },
      { ...sampleNodes[1] },
      { ...sampleNodes[2] },
      { ...sampleNodes[3] },
    ];
    const res = validateDAGTopology(cyclicNodes);
    assert.equal(res.isValidDAG, false);
    assert.ok(res.error?.includes('Cyclic dependency detected'));
  });

  it('detects missing prerequisite reference', () => {
    const brokenNodes: TreeNodeDefinition[] = [
      { ...sampleNodes[0], prerequisiteNodeIds: ['non-existent-node-id'] },
    ];
    const res = validateDAGTopology(brokenNodes);
    assert.equal(res.isValidDAG, false);
    assert.ok(res.error?.includes('references non-existent prerequisite'));
  });

  it('handles empty nodes list cleanly', () => {
    const res = validateDAGTopology([]);
    assert.equal(res.isValidDAG, true);
  });

  it('calculates mastery score correctly and flags unmet conditions', () => {
    const node = sampleNodes[0];

    // Unrecorded state
    const unrecorded = calculateMasteryScore(node);
    assert.equal(unrecorded.isMastered, false);
    assert.equal(unrecorded.masteryScore, 0);

    // Partial state: 7 days streak (min 14), 45% strength (min 60%)
    const partialState: UserNodeState = {
      nodeId: node.id,
      status: 'in_progress',
      currentStreak: 7,
      currentHabitStrength: 45,
      recent30DaysCompletionRate: 0.5,
    };
    const partialRes = calculateMasteryScore(node, partialState);
    assert.equal(partialRes.isMastered, false);
    assert.ok(partialRes.missingRequirements.length >= 2);

    // Mastered state: 14 days streak, 65% strength, 90% completion
    const masteredState: UserNodeState = {
      nodeId: node.id,
      status: 'in_progress',
      currentStreak: 14,
      currentHabitStrength: 65,
      recent30DaysCompletionRate: 0.9,
    };
    const masteredRes = calculateMasteryScore(node, masteredState);
    assert.equal(masteredRes.isMastered, true);
    assert.ok(masteredRes.masteryScore >= 75);
    assert.equal(masteredRes.missingRequirements.length, 0);
  });

  it('resolves tree statuses correctly (locked, available, in_progress, mastered)', () => {
    const userStates = new Map<string, UserNodeState>();

    // Initially: root is available, children are locked
    let statuses = resolveTreeStatuses(sampleNodes, userStates);
    assert.equal(statuses.get('root-wake'), 'available');
    assert.equal(statuses.get('child-sunlight'), 'locked');
    assert.equal(statuses.get('child-water'), 'locked');
    assert.equal(statuses.get('apex-mastery'), 'locked');

    // Root in_progress but not mastered yet
    userStates.set('root-wake', {
      nodeId: 'root-wake',
      status: 'in_progress',
      currentStreak: 5,
      currentHabitStrength: 30,
      recent30DaysCompletionRate: 0.4,
    });
    statuses = resolveTreeStatuses(sampleNodes, userStates);
    assert.equal(statuses.get('root-wake'), 'in_progress');
    assert.equal(statuses.get('child-sunlight'), 'locked');

    // Root mastered -> child-sunlight and child-water become available, but apex remains locked
    userStates.set('root-wake', {
      nodeId: 'root-wake',
      status: 'mastered',
      currentStreak: 14,
      currentHabitStrength: 65,
      recent30DaysCompletionRate: 0.9,
    });
    statuses = resolveTreeStatuses(sampleNodes, userStates);
    assert.equal(statuses.get('root-wake'), 'mastered');
    assert.equal(statuses.get('child-sunlight'), 'available');
    assert.equal(statuses.get('child-water'), 'available');
    assert.equal(statuses.get('apex-mastery'), 'locked');

    // When both children are mastered -> apex becomes available
    userStates.set('child-sunlight', {
      nodeId: 'child-sunlight',
      status: 'mastered',
      currentStreak: 8,
      currentHabitStrength: 55,
      recent30DaysCompletionRate: 0.85,
    });
    userStates.set('child-water', {
      nodeId: 'child-water',
      status: 'mastered',
      currentStreak: 10,
      currentHabitStrength: 50,
      recent30DaysCompletionRate: 0.9,
    });
    statuses = resolveTreeStatuses(sampleNodes, userStates);
    assert.equal(statuses.get('apex-mastery'), 'available');
  });

  it('calculates active synergy buffs and compounds multipliers accurately', () => {
    const synergies: SynergyBuffDefinition[] = [
      {
        id: 'syn-dawn-duo',
        treeId: 'vitality',
        name: 'Dawn Duo',
        description: 'Sunlight and Hydration together',
        icon: '✨',
        requiredNodeIds: ['child-sunlight', 'child-water'],
        xpMultiplierBonus: 0.20,
        goldMultiplierBonus: 0.15,
        pranaTickBonus: 10,
      },
    ];

    const userStates = new Map<string, UserNodeState>();

    // Neither in progress -> 1.0x multiplier
    let synRes = calculateActiveSynergies(synergies, userStates);
    assert.equal(synRes.totalXpMultiplier, 1.0);
    assert.equal(synRes.activeSynergies.length, 0);

    // Both in_progress with average strength 80%
    userStates.set('child-sunlight', {
      nodeId: 'child-sunlight',
      status: 'in_progress',
      currentStreak: 7,
      currentHabitStrength: 80,
      recent30DaysCompletionRate: 0.8,
    });
    userStates.set('child-water', {
      nodeId: 'child-water',
      status: 'mastered',
      currentStreak: 14,
      currentHabitStrength: 80,
      recent30DaysCompletionRate: 0.9,
    });

    synRes = calculateActiveSynergies(synergies, userStates);
    assert.equal(synRes.activeSynergies.length, 1);
    assert.ok(synRes.totalXpMultiplier > 1.10);
    assert.ok(synRes.totalGoldMultiplier > 1.05);
    assert.ok(synRes.totalPranaTickBonus >= 5);
  });

  it('commitUserNode transitions available node to in_progress', () => {
    const node = sampleNodes[1];
    const state = commitUserNode(node);
    assert.equal(state.nodeId, node.id);
    assert.equal(state.status, 'in_progress');
    assert.ok(state.unlockedAt);
  });

  it('masterUserNode updates state and awards XP and Prana', () => {
    const node = sampleNodes[0];
    const initial = commitUserNode(node);
    const result = masterUserNode(node, initial);

    assert.equal(result.updatedState.status, 'mastered');
    assert.equal(result.updatedState.timesMastered, 1);
    assert.ok(result.updatedState.masteredAt);
    assert.equal(result.xpAwarded, node.xpRewardOnUnlock);
    assert.equal(result.pranaAwarded, node.pranaRewardOnMastery);
  });

  it('verifies that all curated prebuilt skill trees are valid DAGs with zero cycles', () => {
    const trees = getPrebuiltSkillTrees();
    assert.ok(trees.length >= 2);

    for (const tree of trees) {
      assert.ok(tree.id);
      assert.ok(tree.title);
      assert.ok(tree.nodes.length >= 4);

      // Validate topology
      const topoRes = validateDAGTopology(tree.nodes);
      assert.equal(topoRes.isValidDAG, true, `Tree [${tree.title}] has invalid DAG topology: ${topoRes.error}`);

      // Verify root node exists
      const root = tree.nodes.find(n => n.id === tree.rootNodeId);
      assert.ok(root, `Tree [${tree.title}] root node ${tree.rootNodeId} must exist`);
      assert.equal(root.prerequisiteNodeIds.length, 0, `Root node must have 0 prerequisites`);

      // Verify synergies reference existing nodes
      for (const syn of tree.synergies) {
        for (const reqId of syn.requiredNodeIds) {
          const exists = tree.nodes.some(n => n.id === reqId);
          assert.ok(exists, `Synergy [${syn.name}] references unknown node [${reqId}]`);
        }
      }
    }
  });
});
