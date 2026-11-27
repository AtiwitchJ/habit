import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateTierCompletion,
  calculateElasticRewards,
  createElasticCheckin,
  calculateExertionDensity,
  evaluateDownshiftAdvice,
  formatTierStreakSummary,
  TIER_EXERTION_WEIGHTS,
  PRESET_ELASTIC_TEMPLATES,
  type HabitModality,
  type ElasticHabitDefinition,
  type ElasticCheckinRecord,
} from '../src/elasticHabit.ts';

const mockModality: HabitModality = {
  id: 'pushups',
  name: 'Pushups & Calisthenics',
  unit: 'reps',
  miniTarget: 5,
  plusTarget: 25,
  eliteTarget: 60,
};

const mockHabit: ElasticHabitDefinition = {
  id: 'h_elastic_fitness',
  userId: 'usr_alpha',
  title: 'Daily Movement & Strength',
  category: 'fitness',
  defaultModalityId: 'pushups',
  targetDaysPerWeek: 7,
  createdAt: '2026-11-27T00:00:00.000Z',
  modalities: [
    mockModality,
    {
      id: 'running',
      name: 'Outdoor Running',
      unit: 'km',
      miniTarget: 0.5,
      plusTarget: 3.0,
      eliteTarget: 7.0,
    },
  ],
};

test('evaluateTierCompletion correctly categorizes achievements into tiers', () => {
  // 0 or negative -> rest
  assert.equal(evaluateTierCompletion(mockModality, 0), 'rest');
  assert.equal(evaluateTierCompletion(mockModality, -5), 'rest');

  // Below 50% of mini (< 2.5) -> rest
  assert.equal(evaluateTierCompletion(mockModality, 1), 'rest');

  // At least 50% of mini (>= 2.5) -> compassionate mini
  assert.equal(evaluateTierCompletion(mockModality, 3), 'mini');

  // Exactly or above mini target -> mini
  assert.equal(evaluateTierCompletion(mockModality, 5), 'mini');
  assert.equal(evaluateTierCompletion(mockModality, 24), 'mini');

  // Exactly or above plus target -> plus
  assert.equal(evaluateTierCompletion(mockModality, 25), 'plus');
  assert.equal(evaluateTierCompletion(mockModality, 59), 'plus');

  // Exactly or above elite target -> elite
  assert.equal(evaluateTierCompletion(mockModality, 60), 'elite');
  assert.equal(evaluateTierCompletion(mockModality, 120), 'elite');
});

test('calculateElasticRewards scales with tier and logarithmic streak bonus', () => {
  const baseMini = calculateElasticRewards('mini', 0);
  assert.equal(baseMini.xp, 10);
  assert.equal(baseMini.gold, 5);
  assert.equal(baseMini.animaPrana, 2);
  assert.equal(baseMini.shieldShards, 0);

  const basePlus = calculateElasticRewards('plus', 0);
  assert.equal(basePlus.xp, 25);
  assert.equal(basePlus.gold, 15);
  assert.equal(basePlus.animaPrana, 5);
  assert.equal(basePlus.shieldShards, 1);

  const baseElite = calculateElasticRewards('elite', 0);
  assert.equal(baseElite.xp, 60);
  assert.equal(baseElite.gold, 35);
  assert.equal(baseElite.animaPrana, 15);
  assert.equal(baseElite.shieldShards, 2);

  const restReward = calculateElasticRewards('rest', 0);
  assert.equal(restReward.xp, 5);
  assert.equal(restReward.gold, 0);

  // With a 9-day streak: streakBonus = 1 + log10(10)*0.25 = 1.25
  const streakElite = calculateElasticRewards('elite', 9);
  assert.equal(streakElite.xp, Math.round(60 * 1.25)); // 75
  assert.equal(streakElite.gold, Math.round(35 * 1.25)); // 44
});

test('createElasticCheckin creates a fully populated checkin record', () => {
  const checkin = createElasticCheckin({
    habit: mockHabit,
    date: '2026-11-27',
    modalityId: 'running',
    achievedValue: 3.5,
    currentStreak: 5,
    notes: 'Morning run in the park',
  });

  assert.equal(checkin.habitId, mockHabit.id);
  assert.equal(checkin.date, '2026-11-27');
  assert.equal(checkin.modalityId, 'running');
  assert.equal(checkin.achievedValue, 3.5);
  assert.equal(checkin.unit, 'km');
  assert.equal(checkin.tier, 'plus'); // 3.5 km >= plusTarget (3.0)
  assert.equal(checkin.exertionScore, TIER_EXERTION_WEIGHTS.plus); // 3
  assert.ok(checkin.xpAwarded > 0);
  assert.equal(checkin.notes, 'Morning run in the park');
});

test('calculateExertionDensity computes accurate density and velocity states', () => {
  // Scenario 1: Steady growth (mixture of Plus and Mini)
  const mockRecords: ElasticCheckinRecord[] = [
    {
      id: '1',
      habitId: 'h1',
      date: '2026-11-20',
      tier: 'plus',
      modalityId: 'pushups',
      achievedValue: 25,
      targetValue: 25,
      unit: 'reps',
      exertionScore: 3,
      xpAwarded: 25,
      goldAwarded: 15,
      animaPranaAwarded: 5,
      shieldShardsAwarded: 1,
      timestamp: Date.now(),
    },
    {
      id: '2',
      habitId: 'h1',
      date: '2026-11-21',
      tier: 'plus',
      modalityId: 'pushups',
      achievedValue: 25,
      targetValue: 25,
      unit: 'reps',
      exertionScore: 3,
      xpAwarded: 25,
      goldAwarded: 15,
      animaPranaAwarded: 5,
      shieldShardsAwarded: 1,
      timestamp: Date.now(),
    },
    {
      id: '3',
      habitId: 'h1',
      date: '2026-11-22',
      tier: 'mini',
      modalityId: 'pushups',
      achievedValue: 5,
      targetValue: 5,
      unit: 'reps',
      exertionScore: 1,
      xpAwarded: 10,
      goldAwarded: 5,
      animaPranaAwarded: 2,
      shieldShardsAwarded: 0,
      timestamp: Date.now(),
    },
    {
      id: '4',
      habitId: 'h1',
      date: '2026-11-23',
      tier: 'plus',
      modalityId: 'pushups',
      achievedValue: 30,
      targetValue: 25,
      unit: 'reps',
      exertionScore: 3,
      xpAwarded: 25,
      goldAwarded: 15,
      animaPranaAwarded: 5,
      shieldShardsAwarded: 1,
      timestamp: Date.now(),
    },
    {
      id: '5',
      habitId: 'h1',
      date: '2026-11-24',
      tier: 'elite',
      modalityId: 'pushups',
      achievedValue: 65,
      targetValue: 60,
      unit: 'reps',
      exertionScore: 6,
      xpAwarded: 60,
      goldAwarded: 35,
      animaPranaAwarded: 15,
      shieldShardsAwarded: 2,
      timestamp: Date.now(),
    },
    {
      id: '6',
      habitId: 'h1',
      date: '2026-11-25',
      tier: 'mini',
      modalityId: 'pushups',
      achievedValue: 10,
      targetValue: 5,
      unit: 'reps',
      exertionScore: 1,
      xpAwarded: 10,
      goldAwarded: 5,
      animaPranaAwarded: 2,
      shieldShardsAwarded: 0,
      timestamp: Date.now(),
    },
    {
      id: '7',
      habitId: 'h1',
      date: '2026-11-26',
      tier: 'plus',
      modalityId: 'pushups',
      achievedValue: 25,
      targetValue: 25,
      unit: 'reps',
      exertionScore: 3,
      xpAwarded: 25,
      goldAwarded: 15,
      animaPranaAwarded: 5,
      shieldShardsAwarded: 1,
      timestamp: Date.now(),
    },
  ];

  // Total scores = 3 + 3 + 1 + 3 + 6 + 1 + 3 = 20. Baseline for 7 days = 7 * 3 = 21.
  // Exertion density = 20 / 21 = 0.95 (steady_growth)
  const metrics = calculateExertionDensity(mockRecords, 7, 7);
  assert.equal(metrics.totalCheckins, 7);
  assert.equal(metrics.miniCount, 2);
  assert.equal(metrics.plusCount, 4);
  assert.equal(metrics.eliteCount, 1);
  assert.equal(metrics.totalExertionScore, 20);
  assert.equal(metrics.maxBaselineScore, 21);
  assert.equal(metrics.exertionDensity, 0.95);
  assert.equal(metrics.velocityState, 'steady_growth');
  assert.equal(metrics.antiFragileSaveRate, 0.29); // 2 / 7 = 0.29
});

test('calculateExertionDensity identifies Overdrive and Preservation velocity states', () => {
  // Overdrive scenario (many elite days)
  const eliteRecords: ElasticCheckinRecord[] = Array.from({ length: 5 }, (_, i) => ({
    id: `e_${i}`,
    habitId: 'h1',
    date: `2026-11-${20 + i}`,
    tier: 'elite',
    modalityId: 'pushups',
    achievedValue: 70,
    targetValue: 60,
    unit: 'reps',
    exertionScore: 6,
    xpAwarded: 60,
    goldAwarded: 35,
    animaPranaAwarded: 15,
    shieldShardsAwarded: 2,
    timestamp: Date.now(),
  }));

  // 5 * 6 = 30 points. Baseline for 5 days = 15 points. Density = 30 / 15 = 2.0 (Overdrive)
  const overdriveMetrics = calculateExertionDensity(eliteRecords, 5, 5);
  assert.equal(overdriveMetrics.velocityState, 'overdrive');
  assert.equal(overdriveMetrics.exertionDensity, 2.0);

  // Preservation scenario (only mini days, low density)
  const miniRecords: ElasticCheckinRecord[] = Array.from({ length: 7 }, (_, i) => ({
    id: `m_${i}`,
    habitId: 'h1',
    date: `2026-11-${20 + i}`,
    tier: 'mini',
    modalityId: 'pushups',
    achievedValue: 5,
    targetValue: 5,
    unit: 'reps',
    exertionScore: 1,
    xpAwarded: 10,
    goldAwarded: 5,
    animaPranaAwarded: 2,
    shieldShardsAwarded: 0,
    timestamp: Date.now(),
  }));

  // 7 * 1 = 7 points. Baseline for 7 days = 21 points. Density = 7 / 21 = 0.33 (Preservation)
  const presMetrics = calculateExertionDensity(miniRecords, 7, 7);
  assert.equal(presMetrics.velocityState, 'preservation');
  assert.equal(presMetrics.exertionDensity, 0.33);
  assert.equal(presMetrics.antiFragileSaveRate, 1.0);
});

test('evaluateDownshiftAdvice triggers correct downshift advice based on cognitive friction signals', () => {
  // High Sleep Debt
  const sleepDebtAdvice = evaluateDownshiftAdvice({ sleepDebtHours: 4.5 }, mockHabit);
  assert.equal(sleepDebtAdvice.shouldDownshift, true);
  assert.equal(sleepDebtAdvice.recommendedTier, 'mini');
  assert.equal(sleepDebtAdvice.reasonCode, 'HIGH_SLEEP_DEBT');

  // Overtraining Prevention (3+ consecutive elite days)
  const overtrainingAdvice = evaluateDownshiftAdvice({ consecutiveEliteDays: 4 }, mockHabit);
  assert.equal(overtrainingAdvice.shouldDownshift, true);
  assert.equal(overtrainingAdvice.recommendedTier, 'mini');
  assert.equal(overtrainingAdvice.reasonCode, 'OVERTRAINING_PREVENTION');

  // Late Night Rush (>= 22h)
  const lateNightAdvice = evaluateDownshiftAdvice({ currentHour: 23 }, mockHabit);
  assert.equal(lateNightAdvice.shouldDownshift, true);
  assert.equal(lateNightAdvice.recommendedTier, 'mini');
  assert.equal(lateNightAdvice.reasonCode, 'LATE_NIGHT_RUSH');

  // Low Energy (<= 2)
  const lowEnergyAdvice = evaluateDownshiftAdvice({ selfReportedEnergy: 2 }, mockHabit);
  assert.equal(lowEnergyAdvice.shouldDownshift, true);
  assert.equal(lowEnergyAdvice.recommendedTier, 'mini');
  assert.equal(lowEnergyAdvice.reasonCode, 'LOW_ENERGY');

  // Craving Surge
  const cravingAdvice = evaluateDownshiftAdvice({ isCravingSurge: true }, mockHabit);
  assert.equal(cravingAdvice.shouldDownshift, true);
  assert.equal(cravingAdvice.recommendedTier, 'mini');
  assert.equal(cravingAdvice.reasonCode, 'CRAVING_ATTENUATION');

  // Optimal Conditions (default to plus)
  const optimalAdvice = evaluateDownshiftAdvice({ selfReportedEnergy: 4, currentHour: 10 }, mockHabit);
  assert.equal(optimalAdvice.shouldDownshift, false);
  assert.equal(optimalAdvice.recommendedTier, 'plus');
  assert.equal(optimalAdvice.reasonCode, 'OPTIMAL_CONDITIONS');
});

test('formatTierStreakSummary generates expected badge text', () => {
  const metrics = calculateExertionDensity([], 7, 14);
  metrics.miniCount = 3;
  metrics.plusCount = 8;
  metrics.eliteCount = 3;
  metrics.exertionDensity = 1.05;
  metrics.velocityState = 'steady_growth';

  const summary = formatTierStreakSummary(metrics);
  assert.ok(summary.includes('14 วัน'));
  assert.ok(summary.includes('Mini 3'));
  assert.ok(summary.includes('Plus 8'));
  assert.ok(summary.includes('Elite 3'));
  assert.ok(summary.includes('1.05'));
});

test('PRESET_ELASTIC_TEMPLATES are well-formed with strictly increasing targets', () => {
  assert.ok(PRESET_ELASTIC_TEMPLATES.length >= 3);
  for (const tpl of PRESET_ELASTIC_TEMPLATES) {
    assert.ok(tpl.modalities.length >= 2);
    for (const mod of tpl.modalities) {
      assert.ok(mod.miniTarget > 0);
      assert.ok(mod.plusTarget > mod.miniTarget, `${mod.name} plusTarget should exceed miniTarget`);
      assert.ok(mod.eliteTarget > mod.plusTarget, `${mod.name} eliteTarget should exceed plusTarget`);
    }
  }
});
