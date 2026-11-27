import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAutomaticityStage,
  createSynapticEdge,
  validateNoCircularStackEdge,
  pruneExpiredPrimedAnchors,
  triggerAnchor,
  evaluateTargetCompletion,
  generateTwoMinuteBridge,
  computeSynapticStackMetrics,
  type SynapticEdge,
  type PrimedAnchor,
} from '../src/habitStacking.ts';

test('1. calculateAutomaticityStage maps synaptic strength accurately across Hebbian thresholds', () => {
  assert.equal(calculateAutomaticityStage(0.0), 'unpaired');
  assert.equal(calculateAutomaticityStage(0.19), 'unpaired');
  assert.equal(calculateAutomaticityStage(0.20), 'fragile_synapse');
  assert.equal(calculateAutomaticityStage(0.49), 'fragile_synapse');
  assert.equal(calculateAutomaticityStage(0.50), 'reinforced_pathway');
  assert.equal(calculateAutomaticityStage(0.79), 'reinforced_pathway');
  assert.equal(calculateAutomaticityStage(0.80), 'myelinated_reflex');
  assert.equal(calculateAutomaticityStage(1.0), 'myelinated_reflex');
});

test('2. createSynapticEdge enforces valid parameter boundaries and default values', () => {
  const edge = createSynapticEdge({
    id: 'edge-1',
    userId: 'user-kairos',
    anchorType: 'habit',
    anchorId: 'h-coffee',
    anchorLabel: 'ชงกาแฟยามเช้า',
    targetHabitId: 'h-meditate',
    targetHabitTitle: 'นั่งสมาธิ 5 นาที',
    latencyWindowMinutes: 25,
    momentumMultiplier: 1.75,
  });

  assert.equal(edge.id, 'edge-1');
  assert.equal(edge.anchorId, 'h-coffee');
  assert.equal(edge.targetHabitId, 'h-meditate');
  assert.equal(edge.latencyWindowMinutes, 25);
  assert.equal(edge.momentumMultiplier, 1.75);
  assert.equal(edge.synapticStrength, 0.1);
  assert.equal(edge.automaticityStage, 'unpaired');
  assert.equal(edge.totalTriggerCount, 0);
  assert.equal(edge.successfulResonanceCount, 0);
  assert.equal(edge.active, true);
});

test('3. validateNoCircularStackEdge detects self-loops and complex multi-node cycles', () => {
  const edges: SynapticEdge[] = [
    createSynapticEdge({
      id: 'e1',
      userId: 'u1',
      anchorType: 'habit',
      anchorId: 'A',
      anchorLabel: 'A',
      targetHabitId: 'B',
      targetHabitTitle: 'B',
    }),
    createSynapticEdge({
      id: 'e2',
      userId: 'u1',
      anchorType: 'habit',
      anchorId: 'B',
      anchorLabel: 'B',
      targetHabitId: 'C',
      targetHabitTitle: 'C',
    }),
  ];

  // Self-loop: A -> A
  const selfLoop = validateNoCircularStackEdge(edges, {
    anchorId: 'A',
    anchorType: 'habit',
    targetHabitId: 'A',
  });
  assert.equal(selfLoop.valid, false);
  assert.match(selfLoop.error ?? '', /Self-referencing cycle/);

  // Transitive cycle: C -> A would close the loop A -> B -> C -> A
  const circularLoop = validateNoCircularStackEdge(edges, {
    anchorId: 'C',
    anchorType: 'habit',
    targetHabitId: 'A',
  });
  assert.equal(circularLoop.valid, false);
  assert.match(circularLoop.error ?? '', /Circular dependency detected/);

  // Valid branch: C -> D (No cycle)
  const validBranch = validateNoCircularStackEdge(edges, {
    anchorId: 'C',
    anchorType: 'habit',
    targetHabitId: 'D',
  });
  assert.equal(validBranch.valid, true);

  // Non-habit anchor (e.g. situational) cannot cause habit cycle
  const situational = validateNoCircularStackEdge(edges, {
    anchorId: 'wake_up',
    anchorType: 'situational',
    targetHabitId: 'A',
  });
  assert.equal(situational.valid, true);
});

test('4. triggerAnchor primes downstream habits and increments edge metrics', () => {
  const edge = createSynapticEdge({
    id: 'e-domino-1',
    userId: 'u1',
    anchorType: 'habit',
    anchorId: 'h-coffee',
    anchorLabel: 'Morning Coffee',
    targetHabitId: 'h-read',
    targetHabitTitle: 'Read Book',
    latencyWindowMinutes: 20,
  });

  const now = 1000000;
  const { updatedEdges, updatedPrimed, newlyPrimedEdges } = triggerAnchor(
    [edge],
    [],
    'h-coffee',
    'habit',
    now
  );

  assert.equal(updatedEdges[0].totalTriggerCount, 1);
  assert.equal(updatedEdges[0].lastTriggeredAt, now);
  assert.equal(newlyPrimedEdges.length, 1);
  assert.equal(updatedPrimed.length, 1);
  assert.equal(updatedPrimed[0].targetHabitId, 'h-read');
  assert.equal(updatedPrimed[0].triggeredAt, now);
  assert.equal(updatedPrimed[0].expiresAt, now + 20 * 60 * 1000);

  // Test pruning of expired entries
  const pruned = pruneExpiredPrimedAnchors(updatedPrimed, now + 25 * 60 * 1000);
  assert.equal(pruned.length, 0);
});

test('5. evaluateTargetCompletion handles resonant completion, Hebbian reinforcement, and downstream cascades', () => {
  // Chain: Coffee -> Read -> Journal
  const edge1 = createSynapticEdge({
    id: 'e-1',
    userId: 'u1',
    anchorType: 'habit',
    anchorId: 'h-coffee',
    anchorLabel: 'Morning Coffee',
    targetHabitId: 'h-read',
    targetHabitTitle: 'Read 10 Pages',
    latencyWindowMinutes: 30,
    momentumMultiplier: 1.5,
    initialStrength: 0.3, // fragile_synapse
  });

  const edge2 = createSynapticEdge({
    id: 'e-2',
    userId: 'u1',
    anchorType: 'habit',
    anchorId: 'h-read',
    anchorLabel: 'Read 10 Pages',
    targetHabitId: 'h-journal',
    targetHabitTitle: 'Daily Journal',
    latencyWindowMinutes: 15,
    momentumMultiplier: 1.75,
    initialStrength: 0.1,
  });

  const edges = [edge1, edge2];
  const startTime = 1700000000000;

  // 1. Trigger Morning Coffee
  const triggerRes = triggerAnchor(edges, [], 'h-coffee', 'habit', startTime);
  assert.equal(triggerRes.updatedPrimed.length, 1);

  // 2. Complete Read 10 Pages after 10 minutes (well within 30 min window)
  const completeTime = startTime + 10 * 60 * 1000;
  const evalRes = evaluateTargetCompletion(
    triggerRes.updatedEdges,
    triggerRes.updatedPrimed,
    'h-read',
    completeTime,
    { baseXp: 20, baseGold: 10 }
  );

  assert.ok(evalRes.result);
  assert.equal(evalRes.result.isResonant, true);
  assert.equal(evalRes.result.latencyMinutesElapsed, 10);
  assert.equal(evalRes.result.momentumMultiplierAwarded, 1.5);
  assert.equal(evalRes.result.bonusXp, 10); // 20 * (1.5 - 1.0) = 10
  assert.equal(evalRes.result.bonusGold, 5); // 10 * (1.5 - 1.0) = 5
  assert.equal(evalRes.result.bonusAnimaPrana, 15);
  assert.ok(evalRes.result.newSynapticStrength > 0.3); // Reinforced!

  // Check that completing 'h-read' automatically primed downstream 'h-journal'!
  assert.equal(evalRes.result.subsequentPrimedEdges.length, 1);
  assert.equal(evalRes.result.subsequentPrimedEdges[0].targetHabitId, 'h-journal');
  assert.equal(evalRes.updatedPrimed.length, 1);
  assert.equal(evalRes.updatedPrimed[0].targetHabitId, 'h-journal');
});

test('6. generateTwoMinuteBridge cushions edge and grants partial momentum on completion', () => {
  const edge = createSynapticEdge({
    id: 'e-bridge-test',
    userId: 'u1',
    anchorType: 'habit',
    anchorId: 'h-work-end',
    anchorLabel: 'Shutdown Workstation',
    targetHabitId: 'h-workout',
    targetHabitTitle: 'Gym Workout 45m',
    momentumMultiplier: 2.0,
    initialStrength: 0.6,
  });

  const bridge = generateTwoMinuteBridge(edge, 'Gym Workout 45m', 'ยืดเหยียด 2 นาทีและวิดพื้น 5 ครั้ง');
  assert.equal(bridge.edgeId, edge.id);
  assert.equal(bridge.timeRemainingMinutes, 2);
  assert.match(bridge.miniActionDescription, /ยืดเหยียด/);

  // Evaluate bridge completion
  const primed: PrimedAnchor = {
    edgeId: edge.id,
    anchorType: 'habit',
    anchorId: 'h-work-end',
    targetHabitId: 'h-workout',
    triggeredAt: 1000,
    expiresAt: 5000,
  };

  const evalRes = evaluateTargetCompletion([edge], [primed], 'h-workout', 3000, {
    baseXp: 40,
    isBridgeCompletion: true,
  });

  assert.ok(evalRes.result);
  assert.equal(evalRes.result.bridgeUsed, true);
  assert.ok(evalRes.result.momentumMultiplierAwarded > 1.0);
  assert.match(evalRes.result.feedbackMessage, /2-Minute Bridge Saved/);
});

test('7. computeSynapticStackMetrics produces comprehensive analytical summary', () => {
  const edge1 = createSynapticEdge({
    id: 'e1',
    userId: 'u1',
    anchorType: 'habit',
    anchorId: 'A',
    anchorLabel: 'A',
    targetHabitId: 'B',
    targetHabitTitle: 'B',
    initialStrength: 0.85, // myelinated_reflex
  });
  edge1.totalTriggerCount = 10;
  edge1.successfulResonanceCount = 9;

  const edge2 = createSynapticEdge({
    id: 'e2',
    userId: 'u1',
    anchorType: 'situational',
    anchorId: 'desk',
    anchorLabel: 'Desk Arrival',
    targetHabitId: 'C',
    targetHabitTitle: 'C',
    initialStrength: 0.55, // reinforced_pathway
  });
  edge2.totalTriggerCount = 5;
  edge2.successfulResonanceCount = 4;

  const metrics = computeSynapticStackMetrics([edge1, edge2]);
  assert.equal(metrics.totalEdges, 2);
  assert.equal(metrics.activeEdges, 2);
  assert.equal(metrics.myelinatedCount, 1);
  assert.equal(metrics.stageCounts.myelinated_reflex, 1);
  assert.equal(metrics.stageCounts.reinforced_pathway, 1);
  assert.equal(metrics.totalResonanceCount, 13);
  assert.equal(metrics.overallResonanceRate, Number((13 / 15).toFixed(4)));
  assert.ok(metrics.avgSynapticStrength > 0.6);
});
