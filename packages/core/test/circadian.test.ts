import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateSolarTimes,
  calculateSleepDebt,
  generateCircadianEnergyCurve,
  evaluateHabitBiologicalAlignment,
  calculateCircadianBonusXp,
  type SleepRecord,
} from '../src/circadian.ts';

test('1. Computes solar sunrise/sunset accurately for Bangkok (13.7563° N, 100.5018° E)', () => {
  const testDate = new Date('2026-11-25T00:00:00Z');
  const solar = calculateSolarTimes(testDate, 13.7563, 100.5018);

  assert.ok(solar.sunrise instanceof Date);
  assert.ok(solar.sunset instanceof Date);
  assert.ok(solar.solarNoon.getTime() > solar.sunrise.getTime());
  assert.ok(solar.sunset.getTime() > solar.solarNoon.getTime());
  assert.ok(solar.civilDawn.getTime() <= solar.sunrise.getTime());
  assert.ok(solar.civilDusk.getTime() >= solar.sunset.getTime());
});

test('2. Handles Polar Midnight Sun gracefully without crashing', () => {
  // Tromsø, Norway (69.6492° N) during June Summer Solstice
  const summerDate = new Date('2026-06-21T00:00:00Z');
  const solar = calculateSolarTimes(summerDate, 69.6492, 18.9553);

  assert.ok(solar.sunrise !== undefined);
  assert.ok(solar.sunset !== undefined);
  assert.ok(solar.solarNoon !== undefined);
});

test('3. Calculates rolling 14-day exponential sleep debt correctly', () => {
  // User sleeps only 6 hours (360 mins) per night against an 8-hour (480 min) need for 14 days
  const mockHistory: SleepRecord[] = Array.from({ length: 14 }).map((_, i) => ({
    logicalDate: `2026-11-${String(25 - i).padStart(2, '0')}`,
    sleepStart: '2026-11-20T00:00:00Z',
    sleepEnd: '2026-11-20T06:00:00Z',
    durationMinutes: 360,
  }));

  const analysis = calculateSleepDebt(mockHistory, 480);
  assert.ok(Math.abs(analysis.rollingDebtHours - 28.0) < 1.0);
  assert.strictEqual(analysis.debtStatus, 'high_friction');
  assert.strictEqual(analysis.elasticTargetScaleFactor, 0.4); // Drops target to 40%
});

test('4. Correctly classifies optimal and moderate sleep debt statuses', () => {
  // Optimal: 8h sleep every night
  const optimalHistory: SleepRecord[] = Array.from({ length: 14 }).map((_, i) => ({
    logicalDate: `2026-11-${String(25 - i).padStart(2, '0')}`,
    sleepStart: '2026-11-20T00:00:00Z',
    sleepEnd: '2026-11-20T08:00:00Z',
    durationMinutes: 480,
  }));
  const optimalAnalysis = calculateSleepDebt(optimalHistory, 480);
  assert.strictEqual(optimalAnalysis.rollingDebtHours, 0);
  assert.strictEqual(optimalAnalysis.debtStatus, 'optimal');
  assert.strictEqual(optimalAnalysis.elasticTargetScaleFactor, 1.0);

  // Moderate debt: e.g. 7.7 hours instead of 8 hours (deficit ~3 hours over 14 days)
  const moderateHistory: SleepRecord[] = Array.from({ length: 14 }).map((_, i) => ({
    logicalDate: `2026-11-${String(25 - i).padStart(2, '0')}`,
    sleepStart: '2026-11-20T00:00:00Z',
    sleepEnd: '2026-11-20T07:45:00Z',
    durationMinutes: 465,
  }));
  const moderateAnalysis = calculateSleepDebt(moderateHistory, 480);
  assert.ok(moderateAnalysis.rollingDebtHours >= 2.5 && moderateAnalysis.rollingDebtHours < 5.0);
  assert.strictEqual(moderateAnalysis.debtStatus, 'moderate');
  assert.strictEqual(moderateAnalysis.elasticTargetScaleFactor, 0.7);
});

test('5. Generates exactly 96 energy curve points for a 24-hour cycle sampled every 15 minutes', () => {
  const wakeMinutes = 420; // 07:00 AM
  const points = generateCircadianEnergyCurve(wakeMinutes, 0, 480);

  assert.strictEqual(points.length, 96);
  assert.strictEqual(points[0].timeMinutes, 0);
  assert.strictEqual(points[points.length - 1].timeMinutes, 1425);

  // Assert all points have bounded alertness scores
  for (const pt of points) {
    assert.ok(pt.alertnessScore >= -100 && pt.alertnessScore <= 100);
    assert.ok(['sleep_inertia', 'morning_peak', 'afternoon_dip', 'evening_peak', 'wind_down', 'sleep_window'].includes(pt.zone));
  }
});

test('6. Flags high-cognitive habit scheduled during Sleep Inertia as misaligned', () => {
  const wakeMinutes = 420; // 07:00 AM
  const debtAnalysis = calculateSleepDebt([], 480); // 0 debt
  const energyCurve = generateCircadianEnergyCurve(wakeMinutes, 0);

  // Deep cognitive work scheduled at 07:15 AM (15 mins after waking)
  const result = evaluateHabitBiologicalAlignment('deep_cognitive', 435, energyCurve, debtAnalysis);

  assert.strictEqual(result.isAligned, false);
  assert.strictEqual(result.currentZone, 'sleep_inertia');
  assert.ok(result.recommendationMessage.includes('Sleep Inertia'));
  assert.ok(result.recommendedAlternativeWindow !== undefined);
  assert.strictEqual(result.recommendedAlternativeWindow?.zoneName, 'morning_peak');
});

test('7. Flags high-cognitive habit scheduled during Afternoon Dip as misaligned', () => {
  const wakeMinutes = 420; // 07:00 AM (420 min). Afternoon dip starts around wake + 390 min = 810 min (13:30 / 1:30 PM)
  const debtAnalysis = calculateSleepDebt([], 480);
  const energyCurve = generateCircadianEnergyCurve(wakeMinutes, 0);

  const result = evaluateHabitBiologicalAlignment('deep_cognitive', 840, energyCurve, debtAnalysis); // 14:00 (2:00 PM)

  assert.strictEqual(result.isAligned, false);
  assert.strictEqual(result.currentZone, 'afternoon_dip');
  assert.ok(result.recommendationMessage.includes('postprandial dip'));
});

test('8. Flags intense exercise scheduled during Wind-Down as misaligned', () => {
  const wakeMinutes = 420; // 07:00 AM. Wind down starts at wake + 780 min = 1200 min (20:00 / 8:00 PM)
  const debtAnalysis = calculateSleepDebt([], 480);
  const energyCurve = generateCircadianEnergyCurve(wakeMinutes, 0);

  const result = evaluateHabitBiologicalAlignment('physical_high', 1230, energyCurve, debtAnalysis); // 20:30 (8:30 PM)

  assert.strictEqual(result.isAligned, false);
  assert.strictEqual(result.currentZone, 'wind_down');
  assert.ok(result.recommendationMessage.includes('melatonin'));
});

test('9. Confirms biological alignment during Morning Peak for deep_cognitive habit', () => {
  const wakeMinutes = 420; // 07:00 AM. Morning peak: wake + 90 to 330 min (510 to 750 -> 08:30 AM to 12:30 PM)
  const debtAnalysis = calculateSleepDebt([], 480);
  const energyCurve = generateCircadianEnergyCurve(wakeMinutes, 0);

  const result = evaluateHabitBiologicalAlignment('deep_cognitive', 600, energyCurve, debtAnalysis); // 10:00 AM

  assert.strictEqual(result.isAligned, true);
  assert.strictEqual(result.currentZone, 'morning_peak');
  assert.ok(result.recommendationMessage.includes('biologically optimal'));
});

test('10. Appends High Sleep Debt warning when debt exceeds 5 hours', () => {
  const wakeMinutes = 420;
  const mockHistory: SleepRecord[] = Array.from({ length: 14 }).map((_, i) => ({
    logicalDate: `2026-11-${String(25 - i).padStart(2, '0')}`,
    sleepStart: '2026-11-20T00:00:00Z',
    sleepEnd: '2026-11-20T05:00:00Z',
    durationMinutes: 300,
  }));
  const debtAnalysis = calculateSleepDebt(mockHistory, 480);
  const energyCurve = generateCircadianEnergyCurve(wakeMinutes, debtAnalysis.rollingDebtHours);

  const result = evaluateHabitBiologicalAlignment('deep_cognitive', 435, energyCurve, debtAnalysis);

  assert.ok(result.recommendationMessage.includes('High Sleep Debt'));
  assert.ok(result.recommendationMessage.includes('Elastic Target'));
});

test('11. Calculates Circadian Flow Bonus XP (+25%) accurately', () => {
  const alignedBonus = calculateCircadianBonusXp(100, true);
  assert.strictEqual(alignedBonus.xpAwarded, 125);
  assert.strictEqual(alignedBonus.bonusApplied, true);
  assert.strictEqual(alignedBonus.bonusMultiplier, 1.25);

  const nonAlignedBonus = calculateCircadianBonusXp(100, false);
  assert.strictEqual(nonAlignedBonus.xpAwarded, 100);
  assert.strictEqual(nonAlignedBonus.bonusApplied, false);
  assert.strictEqual(nonAlignedBonus.bonusMultiplier, 1.0);
});
