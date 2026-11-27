import test from 'node:test';
import assert from 'node:assert/strict';

import {
  assessInitiationParalysis,
  constructActivationLadder,
  advanceLadderRung,
  computeVisualPacerStep,
  pairDopamineAnchor,
  calculateRsdImmuneReentry,
  getPrebuiltActivationLadders,
  DEFAULT_DOPAMINE_ANCHORS,
  type ExecutiveStateInput,
} from '../src/executiveProsthesis.ts';

test('assessInitiationParalysis: nominal high-energy state recommends standard start', () => {
  const input: ExecutiveStateInput = {
    habitFriction: 2.0,
    userReportedEnergy: 4.5,
    delayHours: 0,
    consecutivePostponements: 0,
    sensoryOverloadScore: 0.1,
  };

  const assessment = assessInitiationParalysis(input);
  assert.equal(assessment.isParalyzed, false);
  assert.ok(assessment.paralysisRisk < 0.4);
  assert.equal(assessment.recommendedIntervention, 'standard_start');
});

test('assessInitiationParalysis: high procrastination drift and snoozing triggers gateway ramp', () => {
  const input: ExecutiveStateInput = {
    habitFriction: 4.0,
    userReportedEnergy: 2.5,
    delayHours: 5,
    consecutivePostponements: 3,
    sensoryOverloadScore: 0.3,
  };

  const assessment = assessInitiationParalysis(input);
  assert.equal(assessment.isParalyzed, true);
  assert.ok(assessment.paralysisRisk >= 0.65);
  assert.equal(assessment.recommendedIntervention, 'gateway_ramp');
  assert.equal(assessment.recommendedSpiciness, 1);
});

test('assessInitiationParalysis: acute sensory overload triggers somatic reset', () => {
  const input: ExecutiveStateInput = {
    habitFriction: 3.0,
    userReportedEnergy: 3.0,
    sensoryOverloadScore: 0.85,
  };

  const assessment = assessInitiationParalysis(input);
  assert.equal(assessment.recommendedIntervention, 'somatic_reset');
  assert.equal(assessment.recommendedSpiciness, 1);
});

test('assessInitiationParalysis: extreme energy depletion triggers compassionate pause', () => {
  const input: ExecutiveStateInput = {
    habitFriction: 4.5,
    userReportedEnergy: 1.0,
    delayHours: 4,
    sensoryOverloadScore: 0.5,
  };

  const assessment = assessInitiationParalysis(input);
  assert.equal(assessment.isParalyzed, true);
  assert.equal(assessment.recommendedIntervention, 'compassionate_pause');
});

test('constructActivationLadder: constructs proper 3-tier rungs with custom gateway', () => {
  const ladder = constructActivationLadder(
    'habit_run_5k',
    'Morning 5K Jog',
    'Run 5 Kilometers',
    1800, // 30 minutes
    4.0,
    'Put on running sneakers & step onto porch',
  );

  assert.equal(ladder.rungs.length, 3);
  assert.equal(ladder.rungs[0].isGateway, true);
  assert.equal(ladder.rungs[0].title, 'Put on running sneakers & step onto porch');
  assert.equal(ladder.rungs[0].estimatedSeconds, 45);
  assert.ok(ladder.rungs[0].frictionScore <= 1.0);

  assert.equal(ladder.rungs[1].rung, 2);
  assert.ok(ladder.rungs[1].estimatedSeconds <= 180);
  assert.ok(ladder.rungs[1].frictionScore < 4.0);

  assert.equal(ladder.rungs[2].rung, 3);
  assert.equal(ladder.rungs[2].estimatedSeconds, 1800);
});

test('advanceLadderRung: correctly updates progress, currentRung, and dopamine prompt', () => {
  const ladder = constructActivationLadder(
    'habit_meditation',
    'Mindful Meditation',
    '15 minutes vipassana',
    900,
    3.0,
  );

  // Complete Rung 1
  const step1 = advanceLadderRung(ladder, 1);
  assert.deepEqual(step1.updatedLadder.completedRungs, [1]);
  assert.equal(step1.updatedLadder.currentRung, 2);
  assert.equal(step1.isFinished, false);
  assert.ok(step1.unlockedDopamineSpark);
  assert.match(step1.promptMessage, /Gateway conquered/);

  // Complete Rung 2
  const step2 = advanceLadderRung(step1.updatedLadder, 2);
  assert.deepEqual(step2.updatedLadder.completedRungs, [1, 2]);
  assert.equal(step2.updatedLadder.currentRung, 3);
  assert.equal(step2.isFinished, false);
  assert.match(step2.promptMessage, /Momentum unlocked/);

  // Complete Rung 3
  const step3 = advanceLadderRung(step2.updatedLadder, 3);
  assert.deepEqual(step3.updatedLadder.completedRungs, [1, 2, 3]);
  assert.equal(step3.updatedLadder.currentRung, 3);
  assert.equal(step3.isFinished, true);
  assert.match(step3.promptMessage, /Full completion achieved/);
});

test('computeVisualPacerStep: computes radial angle, calming colors, and milestones', () => {
  // At 10%
  const pacer1 = computeVisualPacerStep(600, 60);
  assert.equal(pacer1.progressPct, 0.1);
  assert.equal(pacer1.sweepAngleDegrees, 36);
  assert.equal(pacer1.currentColorTheme, 'calm_teal');
  assert.equal(pacer1.isCompleted, false);

  // At 50%
  const pacer2 = computeVisualPacerStep(600, 300);
  assert.equal(pacer2.progressPct, 0.5);
  assert.equal(pacer2.sweepAngleDegrees, 180);
  assert.equal(pacer2.currentColorTheme, 'amber_focus');
  assert.equal(pacer2.hapticCue, 'halfway_chime');

  // At 80%
  const pacer3 = computeVisualPacerStep(600, 480);
  assert.equal(pacer3.progressPct, 0.8);
  assert.equal(pacer3.currentColorTheme, 'gentle_lilac');

  // At 95%
  const pacer4 = computeVisualPacerStep(600, 570);
  assert.equal(pacer4.progressPct, 0.95);
  assert.equal(pacer4.currentColorTheme, 'soft_glow');

  // At 100%
  const pacer5 = computeVisualPacerStep(600, 600);
  assert.equal(pacer5.progressPct, 1.0);
  assert.equal(pacer5.sweepAngleDegrees, 360);
  assert.equal(pacer5.isCompleted, true);
  assert.equal(pacer5.hapticCue, 'gentle_arrival');
});

test('pairDopamineAnchor: selects high-synergy anchor and reduces effective friction', () => {
  const bundle = pairDopamineAnchor('habit_study', 4.0, 0.85, DEFAULT_DOPAMINE_ANCHORS);
  assert.ok(bundle.anchor);
  assert.ok(bundle.netBarrierReduction > 0);
  assert.ok(bundle.effectiveFriction < 4.0);
  assert.match(bundle.couplingInstructions, /Pair/);

  // Filter with preferred category 'sensory'
  const sensoryBundle = pairDopamineAnchor('habit_study', 4.0, 0.4, DEFAULT_DOPAMINE_ANCHORS, ['sensory']);
  assert.equal(sensoryBundle.anchor.category, 'sensory');
});

test('calculateRsdImmuneReentry: protects retention and provides zero-shame validation', () => {
  // 1-day pause
  const day1 = calculateRsdImmuneReentry('habit_read', 14, 1);
  assert.equal(day1.reentryState, 'restorative_rest');
  assert.equal(day1.strengthRetentionFactor, 0.92);
  assert.match(day1.empatheticMessage, /Rest is not failure/);

  // 3-day sensory pause
  const day3 = calculateRsdImmuneReentry('habit_read', 14, 3, true);
  assert.equal(day3.reentryState, 'gateway_salvage');
  assert.equal(day3.strengthRetentionFactor, 0.88);
  assert.match(day3.empatheticMessage, /resuming from mastery/);

  // Long pause (e.g. 7 days)
  const day7 = calculateRsdImmuneReentry('habit_read', 14, 7);
  assert.equal(day7.reentryState, 'compassionate_reset');
  assert.equal(day7.strengthRetentionFactor, 0.82);
  assert.match(day7.empatheticMessage, /guilt-free/);
});

test('getPrebuiltActivationLadders: returns high-leverage 3-tier scaffolds with gateway micro-steps', () => {
  const ladders = getPrebuiltActivationLadders();
  assert.equal(ladders.length >= 5, true);

  for (const ladder of ladders) {
    assert.equal(ladder.rungs.length, 3);
    const [rung1, rung2, rung3] = ladder.rungs;

    // Rung 1 must be zero-friction gateway
    assert.equal(rung1.isGateway, true);
    assert.ok(rung1.frictionScore <= 1.2);
    assert.ok(rung1.estimatedSeconds <= 60);

    // Rung 2 must be momentum launchpad
    assert.equal(rung2.isGateway, false);
    assert.ok(rung2.estimatedSeconds <= 180);

    // Rung 3 must be standard target
    assert.ok(rung3.estimatedSeconds > rung2.estimatedSeconds);
  }

  // Advance first rung of coding ladder
  const codingLadder = ladders[0];
  const advanced = advanceLadderRung(codingLadder, 1);
  assert.equal(advanced.updatedLadder.currentRung, 2);
  assert.deepEqual(advanced.updatedLadder.completedRungs, [1]);
  assert.equal(advanced.isFinished, false);
  assert.equal(advanced.unlockedDopamineSpark, true);
});

