import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculatePRDConstant,
  initPRDState,
  rollPRDDrop,
  rollCriticalSurge,
  generateMysteryLoot,
  calculatePhoenixShards,
  generateMonumentEpitaph,
  transmuteStreakToPhoenixMonument,
  evaluateActiveReboundBuff,
  combineShieldShards,
  applyCelestialRelicBonus,
} from '../src/variableReward.ts';

test('calculatePRDConstant produces valid positive constants for target probabilities', () => {
  const c10 = calculatePRDConstant(0.10);
  const c20 = calculatePRDConstant(0.20);
  const c30 = calculatePRDConstant(0.30);
  const c50 = calculatePRDConstant(0.50);

  assert.ok(c10 > 0 && c10 < c20);
  assert.ok(c20 > 0 && c20 < c30);
  assert.ok(c30 > 0 && c30 < c50);
  assert.ok(Math.abs(c20 - 0.05564) < 0.001);
});

test('rollPRDDrop increments attempts and probability on miss, and resets to 1 upon drop', () => {
  const state = initPRDState(0.20);
  assert.equal(state.attemptsSinceLastDrop, 1);

  // 1st attempt: roll 0.99 (miss)
  const res1 = rollPRDDrop(state, 0.99);
  assert.equal(res1.dropped, false);
  assert.equal(res1.updatedPRDState.attemptsSinceLastDrop, 2);
  assert.ok(res1.currentProbability < 0.10);

  // 2nd attempt: roll 0.99 (miss)
  const res2 = rollPRDDrop(res1.updatedPRDState, 0.99);
  assert.equal(res2.dropped, false);
  assert.equal(res2.updatedPRDState.attemptsSinceLastDrop, 3);
  assert.ok(res2.currentProbability > res1.currentProbability);

  // 3rd attempt: roll 0.01 (hit)
  const res3 = rollPRDDrop(res2.updatedPRDState, 0.01, 0.1, 0.1);
  assert.equal(res3.dropped, true);
  assert.ok(res3.item !== undefined);
  assert.equal(res3.updatedPRDState.attemptsSinceLastDrop, 1); // Reset
});

test('rollCriticalSurge returns normal multiplier on roll >= probability', () => {
  const normal = rollCriticalSurge(
    { baseXp: 20, baseGold: 5, difficulty: 'medium' },
    0.99 // roll high
  );

  assert.equal(normal.isCritical, false);
  assert.equal(normal.multiplier, 1.0);
  assert.equal(normal.effectiveXp, 20);
  assert.equal(normal.effectiveGold, 5);
  assert.equal(normal.surgeType, 'normal');
});

test('rollCriticalSurge applies flow bonus and jackpot multiplier on critical roll', () => {
  const crit = rollCriticalSurge(
    {
      baseXp: 20,
      baseGold: 10,
      difficulty: 'hard',
      isOnTime: true,
      flowScore: 5,
      rpeStreak: 3,
    },
    0.01, // roll low -> guaranteed crit
    0.95 // jackpot tier
  );

  assert.equal(crit.isCritical, true);
  assert.ok(crit.multiplier >= 2.0 && crit.multiplier <= 2.5);
  assert.ok(crit.effectiveXp >= 40);
  assert.ok(crit.effectiveGold >= 20);
  assert.equal(crit.surgeType, 'jackpot_crit');
});

test('generateMysteryLoot generates items across all 4 tiers deterministically', () => {
  // Common (roll < 0.60)
  const commonXp = generateMysteryLoot(0.20, 0.10);
  assert.equal(commonXp.rarity, 'common');
  assert.equal(commonXp.type, 'bonus_xp');
  assert.equal(commonXp.properties.xpValue, 25);

  const commonGold = generateMysteryLoot(0.20, 0.80);
  assert.equal(commonGold.rarity, 'common');
  assert.equal(commonGold.type, 'gold_cache');
  assert.equal(commonGold.properties.goldValue, 8);

  // Uncommon (0.60 <= roll < 0.85)
  const uncommonPotion = generateMysteryLoot(0.70, 0.20);
  assert.equal(uncommonPotion.rarity, 'uncommon');
  assert.equal(uncommonPotion.type, 'xp_boost_potion');
  assert.equal(uncommonPotion.properties.xpMultiplier, 1.5);

  // Rare (0.85 <= roll < 0.95)
  const rareShield = generateMysteryLoot(0.90, 0.50);
  assert.equal(rareShield.rarity, 'rare');
  assert.equal(rareShield.type, 'shield_shard');
  assert.equal(rareShield.properties.shieldShardCount, 1);

  // Legendary (roll >= 0.95)
  const legendaryRelic = generateMysteryLoot(0.98, 0.0);
  assert.equal(legendaryRelic.rarity, 'legendary');
  assert.equal(legendaryRelic.type, 'celestial_relic');
  assert.ok(legendaryRelic.properties.relicId !== undefined);
});

test('calculatePhoenixShards scales with streak length and automaticity', () => {
  assert.equal(calculatePhoenixShards(0), 0);
  
  const shards7 = calculatePhoenixShards(7, 0.8);
  const shards30 = calculatePhoenixShards(30, 0.8);
  const shards100 = calculatePhoenixShards(100, 0.8);

  assert.ok(shards7 >= 20);
  assert.ok(shards30 > shards7);
  assert.ok(shards100 > shards30);
  assert.ok(shards100 >= 70);
});

test('generateMonumentEpitaph tailors message based on streak scale', () => {
  const shortMsg = generateMonumentEpitaph('Morning Run', 5);
  const monthMsg = generateMonumentEpitaph('Meditation', 45);
  const centuryMsg = generateMonumentEpitaph('Deep Code', 120);

  assert.ok(shortMsg.includes('took root'));
  assert.ok(monthMsg.includes('Pillar'));
  assert.ok(centuryMsg.includes('Century Citadel'));
});

test('transmuteStreakToPhoenixMonument awards shards, monument, and 72h rebound buff', () => {
  const fixedNow = '2026-11-26T18:00:00.000Z';
  const result = transmuteStreakToPhoenixMonument(
    {
      habitId: 'habit-meditate',
      habitTitle: 'Silent Meditation',
      streakLength: 42,
      startDate: '2026-10-15',
      endDate: '2026-11-25',
      totalCheckins: 42,
      automaticity: 0.9,
      currentShards: 10,
      idGenerator: () => 'test-monument-uuid',
    },
    fixedNow
  );

  assert.ok(result.shardsAwarded > 40);
  assert.equal(result.updatedShardsTotal, 10 + result.shardsAwarded);
  assert.equal(result.monument.id, 'test-monument-uuid');
  assert.equal(result.monument.streakLength, 42);
  assert.ok(result.monument.epitaph.includes('Pillar'));

  assert.equal(result.reboundBuff.habitId, 'habit-meditate');
  assert.equal(result.reboundBuff.xpBonusPercent, 25);
  assert.equal(result.reboundBuff.graceBufferDays, 1);
  assert.equal(result.reboundBuff.expiresAt, '2026-11-29T18:00:00.000Z');
});

test('evaluateActiveReboundBuff correctly assesses active and expired buffs', () => {
  const fixedNow = '2026-11-26T18:00:00.000Z';
  const buffs = [
    {
      habitId: 'habit-active',
      expiresAt: '2026-11-28T18:00:00.000Z', // 48h remaining
      xpBonusPercent: 25,
      graceBufferDays: 1,
    },
    {
      habitId: 'habit-expired',
      expiresAt: '2026-11-25T18:00:00.000Z', // Expired
      xpBonusPercent: 25,
      graceBufferDays: 1,
    },
  ];

  const activeRes = evaluateActiveReboundBuff(buffs, 'habit-active', fixedNow);
  assert.equal(activeRes.hasActiveBuff, true);
  assert.equal(activeRes.xpMultiplier, 1.25);
  assert.equal(activeRes.graceDaysRemaining, 1);

  const expiredRes = evaluateActiveReboundBuff(buffs, 'habit-expired', fixedNow);
  assert.equal(expiredRes.hasActiveBuff, false);
  assert.equal(expiredRes.xpMultiplier, 1.0);

  const missingRes = evaluateActiveReboundBuff(buffs, 'habit-nonexistent', fixedNow);
  assert.equal(missingRes.hasActiveBuff, false);
});

test('combineShieldShards correctly forges shields and retains remainder', () => {
  const res1 = combineShieldShards(2);
  assert.equal(res1.forgedShields, 0);
  assert.equal(res1.remainingShards, 2);

  const res2 = combineShieldShards(7);
  assert.equal(res2.forgedShields, 2); // 3 * 2 = 6
  assert.equal(res2.remainingShards, 1);
});

test('applyCelestialRelicBonus accurately modifies game context based on equipped relics', () => {
  const context = {
    xp: 50,
    gold: 20,
    gracePeriodMinutes: 30,
    frictionScore: 4.0,
    transmutationShards: 40,
    isMorning: true,
  };

  const equipped = [
    'aegis_chronos',
    'chameleon_feather',
    'phoenix_talisman',
    'zephyr_sandals',
  ];

  const buffed = applyCelestialRelicBonus(equipped, context);

  assert.equal(buffed.effectiveGracePeriodMinutes, 90); // 30 + 60
  assert.equal(buffed.effectiveFrictionScore, 2.0); // 4.0 * 0.5
  assert.equal(buffed.effectiveTransmutationShards, 50); // 40 * 1.25
  assert.equal(buffed.effectiveGold, 40); // 20 * 2 (morning zephyr)
});
