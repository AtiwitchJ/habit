import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCleanIndex,
  processUrgeSurfingSession,
  evaluateSlipWithRadicalHonesty,
  calculateReclaimedCapital,
  evaluateTitrationProgress,
  evaluateRecoveryMilestones,
  aggregateHarmReductionMetrics,
  STANDARD_RECOVERY_TIMELINES,
  type HarmReductionHabitConfig,
  type UrgeSurfingSession
} from '../src/harmReduction.ts';

test('calculateCleanIndex preserves resilience equity and avoids Abstinence Violation Effect (AVE)', () => {
  // Edge cases
  assert.equal(calculateCleanIndex(0, 0), 100);
  assert.equal(calculateCleanIndex(30, 0), 100);

  // 1 slip in 30 days: unlike Streaks which resets to 0%, our index retains ~96%
  const indexAfterOneSlip = calculateCleanIndex(30, 1, 0.5);
  assert.ok(indexAfterOneSlip >= 95 && indexAfterOneSlip <= 98, `Expected ~96%, got ${indexAfterOneSlip}`);

  // 2 slips in 60 days
  const indexAfterTwoSlips = calculateCleanIndex(60, 2, 0.5);
  assert.ok(indexAfterTwoSlips >= 95 && indexAfterTwoSlips <= 98, `Expected ~96%, got ${indexAfterTwoSlips}`);

  // Catastrophic slips clamped safely at 0
  assert.equal(calculateCleanIndex(10, 20), 0);
});

test('processUrgeSurfingSession rewards successful wave surfing and blunted cravings', () => {
  // Successful 10-minute surf: target 600s, actual 600s, craving drops from 9 to 3
  const successResult = processUrgeSurfingSession({
    targetDurationSeconds: 600,
    actualDurationSeconds: 600,
    initialCravingIntensity: 9,
    finalCravingIntensity: 3,
    primaryHaltTrigger: 'stressed',
    somaticTechnique: 'physiological_sigh_4_7_8',
  });

  assert.equal(successResult.outcome, 'surfed_successfully');
  assert.equal(successResult.cravingDelta, 6);
  assert.ok(successResult.xpAwarded >= 150, `Expected high XP for 6-point drop, got ${successResult.xpAwarded}`);
  assert.match(successResult.prideMessage, /rode the neurochemical wave/i);

  // Partial attenuation: 5 minutes of 10-minute target, craving drops by 1
  const partialResult = processUrgeSurfingSession({
    targetDurationSeconds: 600,
    actualDurationSeconds: 320,
    initialCravingIntensity: 8,
    finalCravingIntensity: 7,
    primaryHaltTrigger: 'tired',
    somaticTechnique: 'box_breathing_4x4',
  });

  assert.equal(partialResult.outcome, 'partial_attenuation');
  assert.equal(partialResult.cravingDelta, 1);
  assert.ok(partialResult.xpAwarded >= 35);
  assert.match(partialResult.prideMessage, /prefrontal wiring/i);

  // Interrupted early (e.g. 60 seconds) with no craving drop
  const interruptedResult = processUrgeSurfingSession({
    targetDurationSeconds: 600,
    actualDurationSeconds: 60,
    initialCravingIntensity: 9,
    finalCravingIntensity: 9,
    primaryHaltTrigger: 'hungry',
    somaticTechnique: 'sensory_grounding_5_4_3_2_1',
  });

  assert.equal(interruptedResult.outcome, 'interrupted_or_slipped');
  assert.equal(interruptedResult.cravingDelta, 0);
  assert.equal(interruptedResult.xpAwarded, 15); // Compassion XP for pausing
  assert.match(interruptedResult.prideMessage, /HUNGRY/);
});

test('evaluateSlipWithRadicalHonesty awards Truth XP and disarms shame with HALT guidance', () => {
  const result = evaluateSlipWithRadicalHonesty(
    {
      unitsConsumed: 2,
      haltTriggers: ['tired', 'stressed'],
      notes: 'Late night deadline caused cognitive fatigue collapse',
      counterMeasurePlanned: 'Set app block at 22:30 and drink herbal chamomile tea',
    },
    {
      totalDaysObserved: 45,
      slipsCount: 1,
      cleanDaysCount: 44,
    }
  );

  assert.equal(result.radicalHonestyXp, 45);
  assert.ok(result.updatedCleanIndex > 90, `Expected clean index to remain high, got ${result.updatedCleanIndex}`);
  assert.match(result.compassionNudge, /Radical Honesty/i);
  assert.match(result.compassionNudge, /Exhaustion dismantled your prefrontal executive control/i);
  assert.equal(result.incident.unitsConsumed, 2);
  assert.equal(result.incident.counterMeasurePlanned, 'Set app block at 22:30 and drink herbal chamomile tea');
});

test('calculateReclaimedCapital calculates accurate financial and time savings', () => {
  const config: HarmReductionHabitConfig = {
    id: 'cfg_1',
    habitId: 'h_smoke',
    userId: 'u_1',
    compulsionType: 'substance',
    strategy: 'cold_turkey_abstinence',
    unitName: 'cigarettes',
    unitCostCents: 50, // 50 cents per cigarette (~$10 a pack of 20)
    unitTimeCostMinutes: 7, // 7 minutes per cigarette break
    startDate: '2026-11-01',
    initialBaselineDailyUnits: 15, // Pack-a-day baseline
  };

  // 20 days active, only 5 cigarettes slipped during the entire 20 days
  // Expected counterfactual baseline = 15 * 20 = 300 cigarettes
  // Prevented = 300 - 5 = 295 cigarettes
  const capital = calculateReclaimedCapital(config, 20, 5);

  assert.equal(capital.totalUnitsPrevented, 295);
  assert.equal(capital.totalMoneySavedCents, 295 * 50); // 14,750 cents ($147.50)
  assert.equal(capital.totalHoursReclaimed, Math.round((295 * 7 / 60) * 10) / 10); // ~34.4 hours
  assert.equal(capital.dailyAverageSavingsCents, Math.round(14750 / 20)); // ~738 cents/day
});

test('evaluateTitrationProgress verifies stepped reduction quotas', () => {
  const titrationConfig: HarmReductionHabitConfig = {
    id: 'cfg_2',
    habitId: 'h_coffee',
    userId: 'u_1',
    compulsionType: 'behavioral_impulse',
    strategy: 'harm_reduction_titration',
    unitName: 'espresso_shots',
    unitCostCents: 250,
    unitTimeCostMinutes: 15,
    startDate: '2026-11-01',
    initialBaselineDailyUnits: 6,
    titrationSteps: [
      { targetWeek: 1, maxDailyUnits: 5 },
      { targetWeek: 2, maxDailyUnits: 4 },
      { targetWeek: 3, maxDailyUnits: 2 },
      { targetWeek: 4, maxDailyUnits: 1 },
    ],
  };

  // Week 2: Max allowed is 4
  const week2Pass = evaluateTitrationProgress(titrationConfig, 2, 3);
  assert.equal(week2Pass.isWithinTarget, true);
  assert.equal(week2Pass.maxAllowedUnits, 4);
  assert.equal(week2Pass.reductionPercentage, 50); // 6 down to 3 is 50% drop
  assert.match(week2Pass.statusMessage, /Target met!/i);

  // Week 3: Logged 3 units when max allowed is 2
  const week3Fail = evaluateTitrationProgress(titrationConfig, 3, 3);
  assert.equal(week3Fail.isWithinTarget, false);
  assert.equal(week3Fail.maxAllowedUnits, 2);
  assert.match(week3Fail.statusMessage, /Over quota by 1/i);

  // Frequency ceiling test
  const ceilingConfig: HarmReductionHabitConfig = {
    ...titrationConfig,
    strategy: 'frequency_ceiling',
    ceilingDailyUnits: 1,
  };
  const ceilingResult = evaluateTitrationProgress(ceilingConfig, 1, 1);
  assert.equal(ceilingResult.isWithinTarget, true);
  assert.equal(ceilingResult.maxAllowedUnits, 1);
});

test('evaluateRecoveryMilestones checks biological and neuroplastic benchmarks', () => {
  // Check substance milestones after 80 clean hours
  // 8h, 24h, 72h should be unlocked; 168h should remain locked
  const eval1 = evaluateRecoveryMilestones('substance', 80);
  assert.equal(eval1.milestones.length, STANDARD_RECOVERY_TIMELINES.substance.length);
  assert.equal(eval1.newlyUnlocked.length, 3); // 8h, 24h, 72h
  assert.equal(eval1.nextMilestone?.id, 'sub_168h');

  // Test already unlocked IDs set
  const alreadyUnlocked = new Set(['sub_8h', 'sub_24h']);
  const eval2 = evaluateRecoveryMilestones('substance', 80, alreadyUnlocked);
  assert.equal(eval2.newlyUnlocked.length, 1); // Only 72h is newly unlocked
  assert.equal(eval2.newlyUnlocked[0].id, 'sub_72h');

  // Digital doomscroll milestones at 200 clean hours (over 1 week)
  const digitalEval = evaluateRecoveryMilestones('digital_doomscroll', 200);
  const unlockedDigitalIds = digitalEval.milestones.filter(m => m.unlocked).map(m => m.id);
  assert.ok(unlockedDigitalIds.includes('dig_4h'));
  assert.ok(unlockedDigitalIds.includes('dig_24h'));
  assert.ok(unlockedDigitalIds.includes('dig_72h'));
  assert.ok(unlockedDigitalIds.includes('dig_168h'));
  assert.equal(digitalEval.nextMilestone?.id, 'dig_720h');
});

test('aggregateHarmReductionMetrics computes complete holistic dashboard data', () => {
  const config: HarmReductionHabitConfig = {
    id: 'cfg_doomscroll',
    habitId: 'h_doomscroll',
    userId: 'u_user',
    compulsionType: 'digital_doomscroll',
    strategy: 'cold_turkey_abstinence',
    unitName: 'hours_screen',
    unitCostCents: 0,
    unitTimeCostMinutes: 60,
    startDate: '2026-11-01',
    initialBaselineDailyUnits: 3, // 3 hours of doomscrolling/day
  };

  const sessions: UrgeSurfingSession[] = [
    {
      id: 's_1',
      configId: 'cfg_doomscroll',
      startedAt: '2026-11-20T21:00:00Z',
      durationSeconds: 600,
      targetDurationSeconds: 600,
      initialCravingIntensity: 8,
      finalCravingIntensity: 2,
      primaryHaltTrigger: 'bored',
      somaticTechnique: 'physiological_sigh_4_7_8',
      outcome: 'surfed_successfully',
      xpAwarded: 160,
    },
    {
      id: 's_2',
      configId: 'cfg_doomscroll',
      startedAt: '2026-11-22T23:00:00Z',
      durationSeconds: 300,
      targetDurationSeconds: 600,
      initialCravingIntensity: 9,
      finalCravingIntensity: 5,
      primaryHaltTrigger: 'tired',
      somaticTechnique: 'sensory_grounding_5_4_3_2_1',
      outcome: 'partial_attenuation',
      xpAwarded: 75,
    },
  ];

  const metrics = aggregateHarmReductionMetrics({
    config,
    totalDaysObserved: 25,
    cleanDaysCount: 23,
    consecutiveCleanDays: 10,
    slipsCount: 2,
    totalUnitsConsumed: 4, // Only 4 hours consumed across 25 days instead of 75
    surfingSessions: sessions,
  });

  assert.ok(metrics.cleanIndexPercentage > 90);
  assert.equal(metrics.totalUnitsPrevented, 71); // 75 - 4
  assert.equal(metrics.totalHoursReclaimed, 71);
  assert.equal(metrics.successfulUrgeSurfsCount, 1);
  assert.equal(metrics.averageCravingDrop, 5); // (6 + 4) / 2 = 5
  assert.ok(metrics.unlockedMilestones.length >= 3); // 10 days = 240 clean hours, unlocks 4h, 24h, 72h, 168h
});
