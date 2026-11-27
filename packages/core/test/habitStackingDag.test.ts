// packages/core/test/habitStackingDag.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectCyclesInDag,
  sortDagTopologically,
  calculateDominoMomentum,
  evaluateChainCascade,
  bypassNodeGracefully,
  evaluateContextTriggerMesh,
  computeDagChainMetrics,
  createDefaultMorningDagChain,
  type HabitDagNode,
  type HabitDagEdge,
  type HabitDagChain,
} from '../src/habitStackingDag.ts';

test('detectCyclesInDag correctly handles empty and acyclic graphs', () => {
  // Empty graph
  const empty = detectCyclesInDag([], []);
  assert.equal(empty.hasCycle, false);
  assert.deepEqual(empty.topologicalOrder, []);

  // Linear DAG: A -> B -> C
  const nodes: HabitDagNode[] = [
    { id: 'A', habitId: 'hA', habitTitle: 'Habit A', energyCost: 2, estimatedMinutes: 5, isAnchor: true, completionStatus: 'pending' },
    { id: 'B', habitId: 'hB', habitTitle: 'Habit B', energyCost: 3, estimatedMinutes: 10, isAnchor: false, completionStatus: 'pending' },
    { id: 'C', habitId: 'hC', habitTitle: 'Habit C', energyCost: 1, estimatedMinutes: 5, isAnchor: false, completionStatus: 'pending' },
  ];
  const edges: HabitDagEdge[] = [
    { id: 'e1', sourceNodeId: 'A', targetNodeId: 'B', delayMinutes: 0, synapticWeight: 0.8, transitionPrompt: '' },
    { id: 'e2', sourceNodeId: 'B', targetNodeId: 'C', delayMinutes: 5, synapticWeight: 0.9, transitionPrompt: '' },
  ];

  const result = detectCyclesInDag(nodes, edges);
  assert.equal(result.hasCycle, false);
  assert.deepEqual(result.topologicalOrder, ['A', 'B', 'C']);
  assert.deepEqual(result.cycleNodes, []);
});

test('detectCyclesInDag detects diamond DAG and computes valid order', () => {
  // Diamond: A -> B, A -> C, B -> D, C -> D
  const nodes: HabitDagNode[] = [
    { id: 'A', habitId: 'hA', habitTitle: 'Habit A', energyCost: 2, estimatedMinutes: 5, isAnchor: true, completionStatus: 'pending' },
    { id: 'B', habitId: 'hB', habitTitle: 'Habit B', energyCost: 3, estimatedMinutes: 5, isAnchor: false, completionStatus: 'pending' },
    { id: 'C', habitId: 'hC', habitTitle: 'Habit C', energyCost: 4, estimatedMinutes: 5, isAnchor: false, completionStatus: 'pending' },
    { id: 'D', habitId: 'hD', habitTitle: 'Habit D', energyCost: 1, estimatedMinutes: 5, isAnchor: false, completionStatus: 'pending' },
  ];
  const edges: HabitDagEdge[] = [
    { id: 'e1', sourceNodeId: 'A', targetNodeId: 'B', delayMinutes: 0, synapticWeight: 0.8, transitionPrompt: '' },
    { id: 'e2', sourceNodeId: 'A', targetNodeId: 'C', delayMinutes: 0, synapticWeight: 0.7, transitionPrompt: '' },
    { id: 'e3', sourceNodeId: 'B', targetNodeId: 'D', delayMinutes: 0, synapticWeight: 0.9, transitionPrompt: '' },
    { id: 'e4', sourceNodeId: 'C', targetNodeId: 'D', delayMinutes: 0, synapticWeight: 0.85, transitionPrompt: '' },
  ];

  const result = detectCyclesInDag(nodes, edges);
  assert.equal(result.hasCycle, false);
  assert.equal(result.topologicalOrder[0], 'A');
  assert.equal(result.topologicalOrder[3], 'D');
  assert.ok(result.topologicalOrder.indexOf('B') < result.topologicalOrder.indexOf('D'));
  assert.ok(result.topologicalOrder.indexOf('C') < result.topologicalOrder.indexOf('D'));
});

test('detectCyclesInDag detects cycles and sortDagTopologically throws error', () => {
  // Cycle: A -> B -> C -> A
  const nodes: HabitDagNode[] = [
    { id: 'A', habitId: 'hA', habitTitle: 'Habit A', energyCost: 2, estimatedMinutes: 5, isAnchor: true, completionStatus: 'pending' },
    { id: 'B', habitId: 'hB', habitTitle: 'Habit B', energyCost: 3, estimatedMinutes: 5, isAnchor: false, completionStatus: 'pending' },
    { id: 'C', habitId: 'hC', habitTitle: 'Habit C', energyCost: 4, estimatedMinutes: 5, isAnchor: false, completionStatus: 'pending' },
  ];
  const edges: HabitDagEdge[] = [
    { id: 'e1', sourceNodeId: 'A', targetNodeId: 'B', delayMinutes: 0, synapticWeight: 0.8, transitionPrompt: '' },
    { id: 'e2', sourceNodeId: 'B', targetNodeId: 'C', delayMinutes: 0, synapticWeight: 0.9, transitionPrompt: '' },
    { id: 'e3', sourceNodeId: 'C', targetNodeId: 'A', delayMinutes: 0, synapticWeight: 0.7, transitionPrompt: '' },
  ];

  const result = detectCyclesInDag(nodes, edges);
  assert.equal(result.hasCycle, true);
  assert.ok(result.cycleNodes.length > 0);

  assert.throws(
    () => sortDagTopologically(nodes, edges),
    /Cyclic dependency detected in Habit Stacking DAG/
  );
});

test('calculateDominoMomentum computes higher probability on completed anchor and high weight', () => {
  const completedAnchor: HabitDagNode = {
    id: 'A',
    habitId: 'hA',
    habitTitle: 'Anchor Habit',
    energyCost: 1,
    estimatedMinutes: 5,
    isAnchor: true,
    completionStatus: 'completed',
  };
  const pendingAnchor: HabitDagNode = {
    ...completedAnchor,
    completionStatus: 'pending',
  };

  const edge: HabitDagEdge = {
    id: 'e1',
    sourceNodeId: 'A',
    targetNodeId: 'B',
    delayMinutes: 2,
    synapticWeight: 0.85,
    transitionPrompt: 'Next action',
  };

  const resCompleted = calculateDominoMomentum(completedAnchor, edge, 1.2);
  const resPending = calculateDominoMomentum(pendingAnchor, edge, 1.2);

  assert.ok(resCompleted.successProbability > resPending.successProbability);
  assert.ok(resCompleted.momentumTransferred > resPending.momentumTransferred);
  assert.ok(resCompleted.cognitiveResistanceReductionPct > resPending.cognitiveResistanceReductionPct);
  assert.ok(resCompleted.successProbability <= 0.98);
  assert.ok(resCompleted.cognitiveResistanceReductionPct >= 0 && resCompleted.cognitiveResistanceReductionPct <= 100);
});

test('evaluateChainCascade handles partial completion and full Synaptic Surge trigger', () => {
  const chain = createDefaultMorningDagChain('user_test');
  assert.equal(chain.nodes.length, 4);

  // Complete first node (Anchor: node_wake_coffee)
  const eval1 = evaluateChainCascade(chain, 'node_wake_coffee');
  assert.equal(eval1.completedNode.id, 'node_wake_coffee');
  assert.equal(eval1.completedNode.completionStatus, 'completed');
  assert.equal(eval1.isFullChainComplete, false);
  assert.equal(eval1.synapticSurgeActive, false);
  assert.equal(eval1.downstreamNodes.length, 1);
  assert.equal(eval1.downstreamNodes[0].id, 'node_drink_water');
  assert.equal(eval1.bonusXpAwarded, 25); // Anchor base XP

  // Progressively complete remaining nodes
  const eval2 = evaluateChainCascade(eval1.updatedChain, 'node_drink_water');
  assert.equal(eval2.isFullChainComplete, false);
  assert.equal(eval2.synapticSurgeActive, false);

  const eval3 = evaluateChainCascade(eval2.updatedChain, 'node_stretch_core');
  assert.equal(eval3.isFullChainComplete, false);

  const eval4 = evaluateChainCascade(eval3.updatedChain, 'node_meditation');
  assert.equal(eval4.isFullChainComplete, true);
  assert.equal(eval4.synapticSurgeActive, true);
  // Base 15 XP * 1.2 = 18 XP
  assert.equal(eval4.bonusXpAwarded, 18);
  assert.equal(eval4.pranaAwarded, 25);
  assert.equal(eval4.updatedChain.totalCascadesCompleted, chain.totalCascadesCompleted + 1);
  assert.match(eval4.summaryMessage, /Synaptic Surge/);
});

test('bypassNodeGracefully creates bridged edges with attenuated momentum without breaking DAG', () => {
  const chain = createDefaultMorningDagChain('user_bypass_test');
  
  // Skip the second node: 'node_drink_water'
  const bypass = bypassNodeGracefully(chain, 'node_drink_water');
  assert.equal(bypass.skippedNode.id, 'node_drink_water');
  assert.equal(bypass.skippedNode.completionStatus, 'skipped');
  assert.equal(bypass.attenuatedMomentum, 0.7);

  // Incoming was coffee -> water (weight 0.9)
  // Outgoing was water -> stretch (weight 0.82)
  // Bridged edge should connect coffee -> stretch with weight ~ 0.9 * 0.82 * 0.7 = 0.517
  assert.equal(bypass.reroutedEdges.length, 1);
  const bridge = bypass.reroutedEdges[0];
  assert.equal(bridge.sourceNodeId, 'node_wake_coffee');
  assert.equal(bridge.targetNodeId, 'node_stretch_core');
  assert.equal(bridge.synapticWeight, 0.517);
  assert.equal(bridge.delayMinutes, 5); // 2 + 3

  // The updated chain must still be acyclic
  const cycleCheck = detectCyclesInDag(bypass.updatedChain.nodes, bypass.updatedChain.edges);
  assert.equal(cycleCheck.hasCycle, false);
});

test('evaluateContextTriggerMesh matches sensory triggers accurately', () => {
  const chain = createDefaultMorningDagChain('user_trigger_test');

  // Match NFC trigger
  const resNfc = evaluateContextTriggerMesh(chain, {
    triggerType: 'nfc_tag',
    triggerValue: 'kitchen_counter_nfc',
  });
  assert.equal(resNfc.matchedTriggers.length, 1);
  assert.equal(resNfc.primedNodeIds.length, 1);
  assert.equal(resNfc.primedNodeIds[0], 'node_wake_coffee');

  // Non-matching trigger
  const resMissing = evaluateContextTriggerMesh(chain, {
    triggerType: 'wifi_ssid',
    triggerValue: 'CoffeeShop_Free_Wifi',
  });
  assert.equal(resMissing.matchedTriggers.length, 0);
  assert.equal(resMissing.primedNodeIds.length, 0);
});

test('computeDagChainMetrics summarizes metrics accurately', () => {
  const chain = createDefaultMorningDagChain('user_metrics_test');
  const metricsInitial = computeDagChainMetrics(chain);

  assert.equal(metricsInitial.totalNodes, 4);
  assert.equal(metricsInitial.totalEdges, 3);
  assert.equal(metricsInitial.completedCount, 0);
  assert.equal(metricsInitial.pendingCount, 4);
  assert.equal(metricsInitial.isAcyclic, true);
  assert.equal(metricsInitial.hasActiveSurge, false);
  assert.equal(metricsInitial.criticalPathMinutes, 20); // 5 + 2 + 8 + 5
  assert.equal(metricsInitial.totalEnergyCost, 10); // 1 + 2 + 4 + 3

  // Mark all completed
  const completedChain: HabitDagChain = {
    ...chain,
    nodes: chain.nodes.map((n) => ({ ...n, completionStatus: 'completed' })),
  };
  const metricsCompleted = computeDagChainMetrics(completedChain);
  assert.equal(metricsCompleted.completionRatePct, 100);
  assert.equal(metricsCompleted.hasActiveSurge, true);
});
