// packages/core/test/autonomicGovernor.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeZScore,
  computeRecoveryScore,
  throttleHabit,
  throttleHabitBatch,
  createBiologicalShieldRecord,
  getDefaultBiometricBaseline,
  getPrebuiltSampleBiometrics,
  getSampleHabitsForGovernor,
  type HabitRecord,
  type UserBiometricBaseline,
  type AutonomicBiometrics,
} from '../src/autonomicGovernor.ts';

test('computeZScore calculates standardized scores with minStd clamping', () => {
  // Mean 50, std 10, value 60 -> Z = +1.0
  const z1 = computeZScore(60, 50, 10);
  assert.equal(z1, 1.0);

  // Mean 50, std 10, value 40 -> Z = -1.0
  const z2 = computeZScore(40, 50, 10);
  assert.equal(z2, -1.0);

  // Very small standard deviation clamped to minStd (default 2.0)
  const zClamped = computeZScore(52, 50, 0.1, 2.0);
  assert.equal(zClamped, 1.0); // (52 - 50) / 2.0 = 1.0

  // Extreme outlier clamped to +4.0 / -4.0
  const zExtreme = computeZScore(500, 50, 10);
  assert.equal(zExtreme, 4.0);
});

test('computeRecoveryScore classifies peak_athlete into optimal_flow band', () => {
  const baseline = getDefaultBiometricBaseline();
  const biometrics = getPrebuiltSampleBiometrics('peak_athlete');

  const assessment = computeRecoveryScore(biometrics, baseline);
  assert.ok(assessment.recoveryScore >= 67, `Expected score >= 67, got ${assessment.recoveryScore}`);
  assert.equal(assessment.recoveryBand, 'optimal_flow');
  assert.equal(assessment.allostaticStrainLevel, 'low');
  assert.equal(assessment.isBiologicalShieldActive, false);
  assert.equal(assessment.recommendedStrainCapacity, 1.2);
  assert.equal(assessment.bonusXpMultiplier, 1.25);
  assert.ok(assessment.hrvZScore > 0);
  assert.ok(assessment.rhrZScore < 0);
});

test('computeRecoveryScore classifies normal_day into standard baseline band', () => {
  const baseline = getDefaultBiometricBaseline();
  const biometrics = getPrebuiltSampleBiometrics('normal_day');

  const assessment = computeRecoveryScore(biometrics, baseline);
  assert.ok(assessment.recoveryScore >= 34 && assessment.recoveryScore < 67, `Expected 34-66, got ${assessment.recoveryScore}`);
  assert.equal(assessment.recoveryBand, 'standard');
  assert.equal(assessment.allostaticStrainLevel, 'moderate');
  assert.equal(assessment.isBiologicalShieldActive, false);
  assert.equal(assessment.recommendedStrainCapacity, 1.0);
  assert.equal(assessment.bonusXpMultiplier, 1.0);
});

test('computeRecoveryScore triggers restorative_sanctuary on acute burnout/fever biometrics', () => {
  const baseline = getDefaultBiometricBaseline();
  const biometrics = getPrebuiltSampleBiometrics('burnout_fever');

  const assessment = computeRecoveryScore(biometrics, baseline);
  assert.ok(assessment.recoveryScore < 34, `Expected score < 34, got ${assessment.recoveryScore}`);
  assert.equal(assessment.recoveryBand, 'restorative_sanctuary');
  assert.equal(assessment.isBiologicalShieldActive, true);
  assert.equal(assessment.allostaticStrainLevel, 'systemic_strain');
  assert.ok(assessment.temperaturePenalty > 0);
  assert.ok(assessment.recommendedStrainCapacity <= 0.3);
  assert.equal(assessment.bonusXpMultiplier, 1.5);
  assert.match(assessment.preservationReason, /Restorative Sanctuary active/);
});

test('computeRecoveryScore handles zero-wearable subjective energy fallback', () => {
  const baseline = getDefaultBiometricBaseline();

  // Low energy (2/10) -> triggers restorative sanctuary
  const lowEnergyBio: AutonomicBiometrics = {
    hrvRmssdMs: 0,
    restingHeartRateBpm: 0,
    sleepDurationMinutes: 0,
    subjectiveEnergyScore: 2,
    measuredAt: new Date().toISOString(),
  };
  const lowEval = computeRecoveryScore(lowEnergyBio, baseline);
  assert.equal(lowEval.recoveryScore, 20);
  assert.equal(lowEval.recoveryBand, 'restorative_sanctuary');
  assert.equal(lowEval.isBiologicalShieldActive, true);
  assert.match(lowEval.preservationReason, /Manual Sanctuary Override/);

  // High energy (8/10) -> optimal flow
  const highEnergyBio: AutonomicBiometrics = {
    hrvRmssdMs: 0,
    restingHeartRateBpm: 0,
    sleepDurationMinutes: 0,
    subjectiveEnergyScore: 8,
    measuredAt: new Date().toISOString(),
  };
  const highEval = computeRecoveryScore(highEnergyBio, baseline);
  assert.equal(highEval.recoveryScore, 80);
  assert.equal(highEval.recoveryBand, 'optimal_flow');
  assert.equal(highEval.isBiologicalShieldActive, false);
});

test('throttleHabit preserves full targets during optimal_flow and standard bands', () => {
  const habits = getSampleHabitsForGovernor();
  const runHabit = habits.find((h) => h.id === 'h_running_10k')!;
  
  const standardAssessment = computeRecoveryScore(
    getPrebuiltSampleBiometrics('normal_day'),
    getDefaultBiometricBaseline()
  );

  const plan = throttleHabit(runHabit, standardAssessment);
  assert.equal(plan.effectiveTarget, 10);
  assert.equal(plan.isThrottled, false);
  assert.equal(plan.shieldProtected, false);
  assert.equal(plan.unit, 'km');
});

test('throttleHabit scales high-strain habits into restorative alternatives during sanctuary', () => {
  const habits = getSampleHabitsForGovernor();
  const runHabit = habits.find((h) => h.id === 'h_running_10k')!;
  const codeHabit = habits.find((h) => h.id === 'h_deep_work_code')!;
  const bookHabit = habits.find((h) => h.id === 'h_reading_book')!;
  const waterHabit = habits.find((h) => h.id === 'h_hydration_morning')!;

  const sanctuaryAssessment = computeRecoveryScore(
    getPrebuiltSampleBiometrics('burnout_fever'),
    getDefaultBiometricBaseline()
  );

  // 1. High physical habit throttled to restorative alternative
  const runPlan = throttleHabit(runHabit, sanctuaryAssessment);
  assert.equal(runPlan.isThrottled, true);
  assert.equal(runPlan.isRestorativeAction, true);
  assert.equal(runPlan.shieldProtected, true);
  assert.equal(runPlan.effectiveTarget, 1.5);
  assert.match(runPlan.name, /Gentle Sunlight Stroll/);

  // 2. High cognitive habit throttled
  const codePlan = throttleHabit(codeHabit, sanctuaryAssessment);
  assert.equal(codePlan.isThrottled, true);
  assert.equal(codePlan.effectiveTarget, 15);
  assert.match(codePlan.name, /Passive Tech Podcast/);

  // 3. Moderate habit throttled to 50%
  const bookPlan = throttleHabit(bookHabit, sanctuaryAssessment);
  assert.equal(bookPlan.isThrottled, true);
  assert.equal(bookPlan.effectiveTarget, 15); // 30 * 0.5 = 15

  // 4. Restorative low habit remains intact with shield active
  const waterPlan = throttleHabit(waterHabit, sanctuaryAssessment);
  assert.equal(waterPlan.isThrottled, false);
  assert.equal(waterPlan.effectiveTarget, 500);
  assert.equal(waterPlan.shieldProtected, true);
});

test('throttleHabitBatch and createBiologicalShieldRecord generate consistent audit trail', () => {
  const habits = getSampleHabitsForGovernor();
  const sanctuaryAssessment = computeRecoveryScore(
    getPrebuiltSampleBiometrics('burnout_fever'),
    getDefaultBiometricBaseline()
  );

  const plans = throttleHabitBatch(habits, sanctuaryAssessment);
  assert.equal(plans.length, habits.length);
  
  // All habits should be marked shieldProtected: true during sanctuary
  const allProtected = plans.every((p) => p.shieldProtected);
  assert.equal(allProtected, true);

  const log = createBiologicalShieldRecord('user_alpha', '2026-11-28', sanctuaryAssessment, plans);
  assert.equal(log.userId, 'user_alpha');
  assert.equal(log.date, '2026-11-28');
  assert.equal(log.streakProtected, true);
  assert.equal(log.habitsProtectedCount, habits.length);
  assert.equal(log.pranaBonusAwarded, 25);
  assert.ok(log.verificationHash.startsWith('bio_shield_'));
});
