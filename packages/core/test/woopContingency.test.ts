import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLaplaceEfficacy,
  calculateResilienceQuotient,
  computeObstacleShannonEntropy,
  createDefaultWoopPlan,
  executeContingencyPlan,
  generateObstacleAnalytics,
  selectOptimalContingencyPlan,
  getPrebuiltWoopTemplates,
  type WoopPlan,
  type ContingencyExecutionRecord,
} from '../src/woopContingency.ts';

test('calculateLaplaceEfficacy prevents zero-sample extremes and handles boundaries', () => {
  // 0 encounters should yield neutral prior 0.5 (1 / 2)
  assert.equal(calculateLaplaceEfficacy(0, 0), 0.5);

  // Negative values fallback to 0.5
  assert.equal(calculateLaplaceEfficacy(-1, 0), 0.5);

  // 1/1 should be (1+1)/(1+2) = 2/3 ≈ 0.667 (not 1.0)
  assert.equal(calculateLaplaceEfficacy(1, 1), 0.667);

  // 0/1 should be (0+1)/(1+2) = 1/3 ≈ 0.333 (not 0.0)
  assert.equal(calculateLaplaceEfficacy(0, 1), 0.333);

  // 10/10 should be 11/12 ≈ 0.917
  assert.equal(calculateLaplaceEfficacy(10, 10), 0.917);

  // 5/10 should be 6/12 = 0.500
  assert.equal(calculateLaplaceEfficacy(5, 10), 0.5);
});

test('createDefaultWoopPlan initializes valid and comprehensive WOOP model', () => {
  const plan = createDefaultWoopPlan({
    habitId: 'habit-meditate',
    habitName: 'ฝึกสมาธิ 15 นาที',
  });

  assert.ok(plan.id.startsWith('woop-'));
  assert.equal(plan.habitId, 'habit-meditate');
  assert.equal(plan.habitName, 'ฝึกสมาธิ 15 นาที');
  assert.equal(plan.active, true);
  assert.equal(plan.totalEncountered, 0);
  assert.equal(plan.totalConquered, 0);
  assert.equal(plan.lastExecutedAt, null);
  assert.ok(plan.wish.length > 5);
  assert.ok(plan.outcome.length > 5);
  assert.ok(plan.ifTrigger.length > 5);
  assert.ok(plan.thenAction.length > 5);
  assert.equal(plan.fallbackTarget, 2);
});

test('calculateResilienceQuotient evaluates tiers and handles edge cases', () => {
  // Empty plans
  const emptyRes = calculateResilienceQuotient([]);
  assert.equal(emptyRes.quotient, 50);
  assert.equal(emptyRes.tier, 'conditioning');

  // Vulnerable tier (< 40)
  const failingPlan = createDefaultWoopPlan({
    habitId: 'h1',
    habitName: 'Habit 1',
    totalEncountered: 10,
    totalConquered: 1, // Laplace: 2/12 = 0.167 -> 17%
  });
  const vulnRes = calculateResilienceQuotient([failingPlan]);
  assert.ok(vulnRes.quotient < 40);
  assert.equal(vulnRes.tier, 'vulnerable');

  // Conditioning tier (40-69)
  const moderatePlan = createDefaultWoopPlan({
    habitId: 'h2',
    habitName: 'Habit 2',
    totalEncountered: 8,
    totalConquered: 4, // Laplace: 5/10 = 0.50 -> 50%
  });
  const condRes = calculateResilienceQuotient([moderatePlan]);
  assert.ok(condRes.quotient >= 40 && condRes.quotient < 70);
  assert.equal(condRes.tier, 'conditioning');

  // Immunized tier (70-89)
  const strongPlan = createDefaultWoopPlan({
    habitId: 'h3',
    habitName: 'Habit 3',
    totalEncountered: 10,
    totalConquered: 8, // Laplace: 9/12 = 0.75 -> 75%
  });
  const immRes = calculateResilienceQuotient([strongPlan]);
  assert.ok(immRes.quotient >= 70 && immRes.quotient < 90);
  assert.equal(immRes.tier, 'immunized');

  // Unbreakable tier (>= 90)
  const elitePlan = createDefaultWoopPlan({
    habitId: 'h4',
    habitName: 'Habit 4',
    totalEncountered: 15,
    totalConquered: 14, // Laplace: 15/17 = 0.882... with max weight
  });
  const perfectPlan = createDefaultWoopPlan({
    habitId: 'h5',
    habitName: 'Habit 5',
    totalEncountered: 20,
    totalConquered: 20, // Laplace: 21/22 ≈ 0.955 -> 95%
  });
  const unbRes = calculateResilienceQuotient([perfectPlan]);
  assert.ok(unbRes.quotient >= 90);
  assert.equal(unbRes.tier, 'unbreakable');
});

test('computeObstacleShannonEntropy detects dominant obstacle and computes entropy', () => {
  // Empty records
  const empty = computeObstacleShannonEntropy([]);
  assert.equal(empty.entropy, 0);
  assert.equal(empty.normalizedEntropy, 0);
  assert.equal(empty.dominantObstacle, null);

  // Single obstacle concentration (Low entropy / Achilles' heel)
  const concentratedRecords: ContingencyExecutionRecord[] = [
    {
      id: 'r1',
      planId: 'p1',
      habitId: 'h1',
      date: '2026-11-20',
      obstacleType: 'energy_depletion',
      actionTaken: 'Took micro step',
      status: 'conquered',
      perceivedFrictionRating: 4,
      timestamp: '2026-11-20T21:00:00Z',
    },
    {
      id: 'r2',
      planId: 'p1',
      habitId: 'h1',
      date: '2026-11-21',
      obstacleType: 'energy_depletion',
      actionTaken: 'Took micro step',
      status: 'conquered',
      perceivedFrictionRating: 3,
      timestamp: '2026-11-21T21:00:00Z',
    },
    {
      id: 'r3',
      planId: 'p1',
      habitId: 'h1',
      date: '2026-11-22',
      obstacleType: 'energy_depletion',
      actionTaken: 'Yielded to fatigue',
      status: 'yielded',
      perceivedFrictionRating: 5,
      timestamp: '2026-11-22T21:00:00Z',
    },
  ];

  const concRes = computeObstacleShannonEntropy(concentratedRecords);
  assert.equal(concRes.entropy, 0);
  assert.equal(concRes.dominantObstacle, 'energy_depletion');

  // Distributed obstacles across all 5 archetypes (High entropy)
  const archetypes = [
    'energy_depletion',
    'temporal_scarcity',
    'cognitive_dread',
    'environmental_friction',
    'temptation_distraction',
  ] as const;

  const distributedRecords: ContingencyExecutionRecord[] = archetypes.map((arch, idx) => ({
    id: `r-dist-${idx}`,
    planId: `p-${idx}`,
    habitId: 'h1',
    date: `2026-11-2${idx}` as any,
    obstacleType: arch,
    actionTaken: 'Adapted',
    status: 'conquered',
    perceivedFrictionRating: 3,
    timestamp: '2026-11-20T12:00:00Z',
  }));

  const distRes = computeObstacleShannonEntropy(distributedRecords);
  assert.ok(distRes.entropy > 2.0); // log2(5) ≈ 2.322
  assert.ok(distRes.normalizedEntropy > 0.95);
});

test('executeContingencyPlan updates plan immutably, generates record, and calculates prana', () => {
  const plan = createDefaultWoopPlan({
    habitId: 'habit-run',
    habitName: 'วิ่ง 5 กิโลเมตร',
    pranaReward: 20,
    totalEncountered: 2,
    totalConquered: 1,
  });

  // Conquered with high friction (5/5)
  const result = executeContingencyPlan(
    plan,
    '2026-11-27',
    'conquered',
    5,
    'ฝนตกหนักมากเลยเปลี่ยนเป็นกระโดดเชือกในร่มแทน'
  );

  assert.equal(result.updatedPlan.totalEncountered, 3);
  assert.equal(result.updatedPlan.totalConquered, 2);
  assert.ok(result.updatedPlan.lastExecutedAt !== null);

  assert.equal(result.record.planId, plan.id);
  assert.equal(result.record.habitId, 'habit-run');
  assert.equal(result.record.status, 'conquered');
  assert.equal(result.record.perceivedFrictionRating, 5);
  assert.equal(result.record.reflectionNote, 'ฝนตกหนักมากเลยเปลี่ยนเป็นกระโดดเชือกในร่มแทน');

  // Base 20 + friction bonus ((5-1)*3 = 12) = 32
  assert.equal(result.earnedPrana, 32);

  // Yielded test: no prana awarded, totalEncountered increments, totalConquered stays
  const yieldedResult = executeContingencyPlan(plan, '2026-11-27', 'yielded', 3);
  assert.equal(yieldedResult.updatedPlan.totalEncountered, 3);
  assert.equal(yieldedResult.updatedPlan.totalConquered, 1);
  assert.equal(yieldedResult.earnedPrana, 0);
  assert.equal(yieldedResult.record.status, 'yielded');
});

test('generateObstacleAnalytics aggregates comprehensive breakdown', () => {
  const plans = [
    createDefaultWoopPlan({
      habitId: 'h1',
      habitName: 'Habit 1',
      obstacleType: 'energy_depletion',
      totalEncountered: 4,
      totalConquered: 3,
    }),
  ];

  const records: ContingencyExecutionRecord[] = [
    {
      id: 'rec-1',
      planId: plans[0].id,
      habitId: 'h1',
      date: '2026-11-26',
      obstacleType: 'energy_depletion',
      actionTaken: 'Took micro step',
      status: 'conquered',
      perceivedFrictionRating: 2,
      timestamp: '2026-11-26T20:00:00Z',
    },
    {
      id: 'rec-2',
      planId: plans[0].id,
      habitId: 'h1',
      date: '2026-11-27',
      obstacleType: 'temporal_scarcity',
      actionTaken: 'Postponed',
      status: 'yielded',
      perceivedFrictionRating: 4,
      timestamp: '2026-11-27T10:00:00Z',
    },
  ];

  const analytics = generateObstacleAnalytics(plans, records);
  assert.equal(analytics.totalEncountered, 2);
  assert.equal(analytics.totalConquered, 1);
  assert.equal(analytics.overallEfficacyRate, 0.5);
  assert.equal(analytics.obstacleBreakdown.energy_depletion.encountered, 1);
  assert.equal(analytics.obstacleBreakdown.energy_depletion.conquered, 1);
  assert.equal(analytics.obstacleBreakdown.temporal_scarcity.encountered, 1);
  assert.equal(analytics.obstacleBreakdown.temporal_scarcity.conquered, 0);
  assert.ok(analytics.resilienceQuotient > 0);
});

test('selectOptimalContingencyPlan routes contextually by obstacle and hour', () => {
  const planA = createDefaultWoopPlan({
    habitId: 'h1',
    habitName: 'Coding',
    obstacleType: 'cognitive_dread',
    actionStrategy: 'cognitive_reframe',
    totalEncountered: 5,
    totalConquered: 4,
  });

  const planB = createDefaultWoopPlan({
    habitId: 'h1',
    habitName: 'Coding',
    obstacleType: 'energy_depletion',
    actionStrategy: 'micro_scale',
    totalEncountered: 3,
    totalConquered: 1,
  });

  // 1. Explicit obstacle match
  const selectedObstacle = selectOptimalContingencyPlan([planA, planB], {
    reportedObstacle: 'cognitive_dread',
  });
  assert.equal(selectedObstacle?.id, planA.id);

  // 2. Late night hour (22:00) should favor energy_depletion / micro_scale
  const selectedNight = selectOptimalContingencyPlan([planA, planB], {
    currentHour: 22,
  });
  assert.equal(selectedNight?.id, planB.id);

  // 3. Fallback ranking by efficacy
  const selectedFallback = selectOptimalContingencyPlan([planA, planB]);
  assert.equal(selectedFallback?.id, planA.id); // planA has higher laplace efficacy
});

test('getPrebuiltWoopTemplates returns rich, psychology-grounded templates', () => {
  const templates = getPrebuiltWoopTemplates();
  assert.ok(templates.length >= 5);

  for (const tpl of templates) {
    assert.ok(tpl.wish.length > 5);
    assert.ok(tpl.outcome.length > 5);
    assert.ok(tpl.internalObstacle.length > 5);
    assert.ok(tpl.ifTrigger.length > 5);
    assert.ok(tpl.thenAction.length > 5);
    assert.ok(tpl.fallbackTarget > 0);
    assert.ok(tpl.pranaReward > 0);
  }
});
