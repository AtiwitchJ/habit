import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSRBAIScore,
  determineAutomaticityStage,
  computeAutomaticityTrajectory,
  calculateCognitiveBandwidth,
  generateGraduationPerks,
  graduateHabit,
  evaluateSpotCheckPulse,
  getPrebuiltAutomaticityPresets,
  STAGE_COGNITIVE_COSTS,
  type SRBAIEvaluation,
  type AutomaticityTrajectory,
} from '../src/automaticityGraduation.ts';

test('calculateSRBAIScore computes normalized 0-100% score from 1-7 Likert ratings', () => {
  // Lowest possible rating (all 1s)
  const minScore = calculateSRBAIScore({
    automatic: 1,
    withoutConsciousMemory: 1,
    withoutThinking: 1,
    beforeRealizing: 1,
  });
  assert.equal(minScore, 0);

  // Maximum possible rating (all 7s)
  const maxScore = calculateSRBAIScore({
    automatic: 7,
    withoutConsciousMemory: 7,
    withoutThinking: 7,
    beforeRealizing: 7,
  });
  assert.equal(maxScore, 100);

  // Neutral rating (all 4s) => raw sum = 16 => (16 - 4) / 24 * 100 = 50.0%
  const neutralScore = calculateSRBAIScore({
    automatic: 4,
    withoutConsciousMemory: 4,
    withoutThinking: 4,
    beforeRealizing: 4,
  });
  assert.equal(neutralScore, 50.0);

  // Clamping test: negative or out-of-bounds ratings
  const clampedScore = calculateSRBAIScore({
    automatic: 0, // Clamps to 1
    withoutConsciousMemory: 10, // Clamps to 7
    withoutThinking: 4,
    beforeRealizing: 4,
  });
  // Sum = 1 + 7 + 4 + 4 = 16 => 50.0%
  assert.equal(clampedScore, 50.0);
});

test('determineAutomaticityStage classifies lifecycle correctly', () => {
  assert.equal(determineAutomaticityStage(25, false), 'initiation');
  assert.equal(determineAutomaticityStage(45, false), 'consolidation');
  assert.equal(determineAutomaticityStage(79, false), 'consolidation');
  assert.equal(determineAutomaticityStage(80, false), 'internalization');
  assert.equal(determineAutomaticityStage(95, false), 'internalization');

  // If already graduated, always returns graduated
  assert.equal(determineAutomaticityStage(50, true), 'graduated');
  assert.equal(determineAutomaticityStage(95, true), 'graduated');
});

test('computeAutomaticityTrajectory models asymptotic progression and graduation eligibility', () => {
  // Early stage micro habit (5 days tracked, 5 streak, no SRBAI survey)
  const early = computeAutomaticityTrajectory(
    'h1',
    'Drink morning water',
    'micro',
    5,
    5,
    []
  );
  assert.equal(early.complexity, 'micro');
  assert.equal(early.stage, 'initiation');
  assert.equal(early.cognitiveSlotCost, 1.0);
  assert.equal(early.isEligibleForGraduation, false);
  assert.ok(early.currentAutomaticityScore > 0 && early.currentAutomaticityScore < 60);

  // Advanced habit with high SRBAI evaluation (Score = 90%) and 25 streak
  const highEval: SRBAIEvaluation = {
    id: 'eval-1',
    habitId: 'h2',
    evaluatedAt: '2026-11-27T10:00:00Z',
    automatic: 7,
    withoutConsciousMemory: 6,
    withoutThinking: 6,
    beforeRealizing: 6,
    compositeScore: 87.5,
    consistencyRating: 0.95,
  };

  const mature = computeAutomaticityTrajectory(
    'h2',
    'Morning meditation',
    'moderate',
    35,
    25,
    [highEval]
  );
  assert.equal(mature.stage, 'internalization');
  assert.equal(mature.cognitiveSlotCost, 0.3);
  assert.equal(mature.isEligibleForGraduation, true);
  assert.ok(mature.currentAutomaticityScore >= 80);
});

test('calculateCognitiveBandwidth enforces Miller Law capacity and detects overload', () => {
  const tInitiation: AutomaticityTrajectory = {
    habitId: 'h1',
    habitName: 'Gym',
    complexity: 'complex',
    stage: 'initiation',
    currentAutomaticityScore: 20,
    peakAutomaticityScore: 20,
    daysTracked: 5,
    consecutiveStreak: 5,
    estimatedDaysToAsymptote: 84,
    daysRemainingToGraduation: 79,
    cognitiveSlotCost: 1.0,
    evaluations: [],
    isEligibleForGraduation: false,
    graduatedAt: null,
    glyphName: null,
    passivePranaBonus: 0,
    spotCheckIntervalDays: 14,
    lastSpotCheckedAt: null,
    nextSpotCheckDueAt: null,
    maintenanceHealth: 'pristine',
    totalSpotChecksPassed: 0,
  };

  const tGraduated: AutomaticityTrajectory = {
    ...tInitiation,
    habitId: 'h2',
    habitName: 'Drink Water',
    stage: 'graduated',
    cognitiveSlotCost: 0.0,
    graduatedAt: '2026-11-01T00:00:00Z',
  };

  // 1 initiation (1.0 slot) + 1 graduated (0.0 slot)
  const budgetNormal = calculateCognitiveBandwidth([tInitiation, tGraduated], 5.0);
  assert.equal(budgetNormal.usedSlots, 1.0);
  assert.equal(budgetNormal.availableSlots, 4.0);
  assert.equal(budgetNormal.activeFormativeCount, 1);
  assert.equal(budgetNormal.graduatedAutopilotCount, 1);
  assert.equal(budgetNormal.isOverloaded, false);
  assert.equal(budgetNormal.alertLevel, 'optimal');

  // Overload scenario: 6 initiation habits (6.0 slots > 5.0 capacity)
  const budgetOverload = calculateCognitiveBandwidth(
    [tInitiation, tInitiation, tInitiation, tInitiation, tInitiation, tInitiation],
    5.0
  );
  assert.equal(budgetOverload.usedSlots, 6.0);
  assert.equal(budgetOverload.isOverloaded, true);
  assert.equal(budgetOverload.alertLevel, 'overloaded');
  assert.ok(budgetOverload.recommendationTh.includes('มากเกินไป'));
});

test('graduateHabit awards perks and frees prefrontal cognitive slot to 0.0', () => {
  const trajectory: AutomaticityTrajectory = {
    habitId: 'h-meditate',
    habitName: 'Mindful Breathing',
    complexity: 'moderate',
    stage: 'internalization',
    currentAutomaticityScore: 88,
    peakAutomaticityScore: 88,
    daysTracked: 60,
    consecutiveStreak: 30,
    estimatedDaysToAsymptote: 66,
    daysRemainingToGraduation: 6,
    cognitiveSlotCost: 0.3,
    evaluations: [],
    isEligibleForGraduation: true,
    graduatedAt: null,
    glyphName: null,
    passivePranaBonus: 0,
    spotCheckIntervalDays: 14,
    lastSpotCheckedAt: null,
    nextSpotCheckDueAt: null,
    maintenanceHealth: 'pristine',
    totalSpotChecksPassed: 0,
  };

  const graduated = graduateHabit(trajectory, '2026-11-27T18:00:00Z');
  assert.equal(graduated.stage, 'graduated');
  assert.equal(graduated.cognitiveSlotCost, 0.0); // Willpower cost drops to zero!
  assert.equal(graduated.isEligibleForGraduation, false);
  assert.equal(graduated.glyphName, 'Glyph of Enduring Rhythm');
  assert.equal(graduated.passivePranaBonus, 15);
  assert.equal(graduated.nextSpotCheckDueAt, '2026-12-11');
});

test('evaluateSpotCheckPulse handles seamless, friction, and relapse conditions', () => {
  const baseGraduated: AutomaticityTrajectory = {
    habitId: 'h-floss',
    habitName: 'Daily Flossing',
    complexity: 'micro',
    stage: 'graduated',
    currentAutomaticityScore: 92,
    peakAutomaticityScore: 92,
    daysTracked: 90,
    consecutiveStreak: 90,
    estimatedDaysToAsymptote: 28,
    daysRemainingToGraduation: 0,
    cognitiveSlotCost: 0.0,
    evaluations: [],
    isEligibleForGraduation: false,
    graduatedAt: '2026-10-01T00:00:00Z',
    glyphName: 'Glyph of Autonomic Spark',
    passivePranaBonus: 10,
    spotCheckIntervalDays: 14,
    lastSpotCheckedAt: '2026-11-13',
    nextSpotCheckDueAt: '2026-11-27',
    maintenanceHealth: 'pristine',
    totalSpotChecksPassed: 2,
  };

  // Case 1: Seamless execution
  const resSeamless = evaluateSpotCheckPulse(baseGraduated, 'seamless', '2026-11-27T18:00:00Z');
  assert.equal(resSeamless.health, 'pristine');
  assert.equal(resSeamless.pranaAwarded, 25);
  assert.equal(resSeamless.requiresTuneUpSprint, false);
  assert.equal(resSeamless.updatedTrajectory.totalSpotChecksPassed, 3);
  assert.equal(resSeamless.updatedTrajectory.nextSpotCheckDueAt, '2026-12-11');

  // Case 2: Occasional friction
  const resFriction = evaluateSpotCheckPulse(baseGraduated, 'occasional_friction', '2026-11-27T18:00:00Z');
  assert.equal(resFriction.health, 'slipping');
  assert.equal(resFriction.pranaAwarded, 10);
  assert.equal(resFriction.requiresTuneUpSprint, false);
  assert.equal(resFriction.updatedTrajectory.nextSpotCheckDueAt, '2026-12-04'); // Check sooner (7 days)

  // Case 3: Relapse
  const resRelapse = evaluateSpotCheckPulse(baseGraduated, 'relapsing', '2026-11-27T18:00:00Z');
  assert.equal(resRelapse.health, 'needs_tuneup');
  assert.equal(resRelapse.requiresTuneUpSprint, true);
  assert.equal(resRelapse.updatedTrajectory.nextSpotCheckDueAt, '2026-11-30'); // Check in 3 days
});

test('getPrebuiltAutomaticityPresets returns valid presets covering micro to complex', () => {
  const presets = getPrebuiltAutomaticityPresets();
  assert.ok(presets.length >= 3);
  const micro = presets.find((p) => p.complexity === 'micro');
  const complex = presets.find((p) => p.complexity === 'complex');
  assert.ok(micro);
  assert.ok(complex);
  assert.equal(micro.typicalDaysToAsymptote, 28);
  assert.equal(complex.typicalDaysToAsymptote, 84);
});
