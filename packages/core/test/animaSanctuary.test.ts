import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapCategoryToAspect,
  calculateHabitPranaReward,
  createInitialFamiliar,
  evaluateFamiliarGrowth,
  computeDominantAspect,
  applyHabitToFamiliar,
  petFamiliar,
  dispatchExpedition,
  getRemainingExpeditionMinutes,
  checkExpeditionStatus,
  resolveExpeditionChoice,
  evaluateInactivityState,
  triggerHomecomingEmbrace,
  synchronizeCircadianSleep,
  BIOMES,
  EVOLUTION_TIERS,
  type AnimaFamiliar,
} from '../src/animaSanctuary.ts';

test('mapCategoryToAspect maps habit categories to correct elemental archetypes', () => {
  assert.equal(mapCategoryToAspect('fitness and running'), 'ignis');
  assert.equal(mapCategoryToAspect('morning workout'), 'ignis');
  assert.equal(mapCategoryToAspect('mental_health and journaling'), 'aqua');
  assert.equal(mapCategoryToAspect('sleep hygiene'), 'aqua');
  assert.equal(mapCategoryToAspect('finance and budget review'), 'terra');
  assert.equal(mapCategoryToAspect('room cleaning chores'), 'terra');
  assert.equal(mapCategoryToAspect('reading deep work'), 'zephyr');
  assert.equal(mapCategoryToAspect('coding practice'), 'zephyr');
  assert.equal(mapCategoryToAspect('meditation mindfulness'), 'aether');
  assert.equal(mapCategoryToAspect(undefined), 'aether');
});

test('calculateHabitPranaReward computes scaled rewards with circadian and novelty bonuses', () => {
  // Baseline check
  const reward1 = calculateHabitPranaReward({ basePrana: 10, difficulty: 3, automaticity: 0.8, isCircadianOptimal: false });
  assert.equal(reward1.pranaEarned, 14); // 10 * 1.4 * 1.0 * 1.0 = 14
  assert.equal(reward1.noveltyBonus, false);
  assert.equal(reward1.circadianBonus, false);

  // Novelty spark (< 0.30 automaticity gives 1.5x)
  const reward2 = calculateHabitPranaReward({ basePrana: 10, difficulty: 1, automaticity: 0.1, isCircadianOptimal: false });
  assert.equal(reward2.noveltyBonus, true);
  assert.equal(reward2.pranaEarned, 15); // 10 * 1.0 * 1.0 * 1.5 = 15

  // Circadian flow bonus (+25%)
  const reward3 = calculateHabitPranaReward({ basePrana: 10, difficulty: 1, automaticity: 0.8, isCircadianOptimal: true });
  assert.equal(reward3.circadianBonus, true);
  assert.equal(reward3.pranaEarned, 13); // 10 * 1.0 * 1.25 * 1.0 = 12.5 -> 13
});

test('createInitialFamiliar sets valid Hatchling baseline state', () => {
  const fam = createInitialFamiliar('user_123', 'Lumina');
  assert.equal(fam.userId, 'user_123');
  assert.equal(fam.name, 'Lumina');
  assert.equal(fam.stage, 'hatchling');
  assert.equal(fam.level, 1);
  assert.equal(fam.prana, 20);
  assert.equal(fam.state, 'idle');
  assert.equal(fam.unlockedPerks.includes('cozy_purr'), true);
});

test('evaluateFamiliarGrowth handles level ups and evolutionary stage transitions', () => {
  const fam = createInitialFamiliar('user_1', 'Puff');
  
  // Level 1 requires 100 XP to hit Level 2
  const growth1 = evaluateFamiliarGrowth(fam, 150);
  assert.equal(growth1.newLevel, 2);
  assert.equal(growth1.newStage, 'hatchling');
  assert.equal(growth1.stageEvolved, false);

  // Reach Level 5 -> Fledgling transition
  const growth2 = evaluateFamiliarGrowth(fam, 1000); // 100+200+300+400 = 1000 -> Level 5
  assert.equal(growth2.newLevel, 5);
  assert.equal(growth2.newStage, 'fledgling');
  assert.equal(growth2.stageEvolved, true);
  assert.equal(growth2.unlockedPerks.includes('starlight_compass'), true);

  // Reach Level 12 -> Guardian
  const growth3 = evaluateFamiliarGrowth({ ...fam, level: 11, exp: 0 }, 1100);
  assert.equal(growth3.newLevel, 12);
  assert.equal(growth3.newStage, 'guardian');
  assert.equal(growth3.unlockedPerks.includes('raid_aegis_cheer'), true);

  // Reach Level 25 -> Elder Paragon
  const growth4 = evaluateFamiliarGrowth({ ...fam, level: 24, exp: 0 }, 2400);
  assert.equal(growth4.newLevel, 25);
  assert.equal(growth4.newStage, 'elder_paragon');
  assert.equal(growth4.unlockedPerks.includes('prana_wellspring'), true);
});

test('computeDominantAspect resolves highest elemental affinity', () => {
  assert.equal(
    computeDominantAspect({ ignis: 10, aqua: 5, terra: 2, zephyr: 4, aether: 8 }),
    'ignis'
  );
  assert.equal(
    computeDominantAspect({ ignis: 2, aqua: 20, terra: 12, zephyr: 4, aether: 8 }),
    'aqua'
  );
});

test('applyHabitToFamiliar updates affinities, prana, and accelerates active expedition', () => {
  const fam = createInitialFamiliar('user_1', 'IgnisWisp');
  const reward = calculateHabitPranaReward({ basePrana: 10, difficulty: 4, category: 'fitness' });
  
  const updated = applyHabitToFamiliar(fam, reward);
  assert.ok(updated.prana > fam.prana);
  assert.ok(updated.affinities.ignis > fam.affinities.ignis);
  assert.equal(updated.exp, reward.xpEarned);
});

test('petFamiliar rewards gentle micro-touches and limits daily spam', () => {
  const fam = createInitialFamiliar('user_1', 'Cuddle');
  const now = 1700000000000;

  // First pet
  const { updatedFamiliar: pet1, result: res1 } = petFamiliar(fam, now);
  assert.equal(res1.success, true);
  assert.equal(res1.pranaAwarded, 2);
  assert.equal(pet1.dailyPetCount, 1);

  // Rapid tap within 10s cooldown
  const { updatedFamiliar: pet2, result: res2 } = petFamiliar(pet1, now + 3000);
  assert.equal(res2.success, false);
  assert.equal(res2.pranaAwarded, 0);

  // Pet 5 times after cooldown
  let current = pet1;
  for (let i = 2; i <= 5; i++) {
    const { updatedFamiliar } = petFamiliar(current, now + i * 15000);
    current = updatedFamiliar;
  }
  assert.equal(current.dailyPetCount, 5);

  // 6th pet blocked by daily cap
  const { result: res6 } = petFamiliar(current, now + 6 * 15000);
  assert.equal(res6.success, false);
  assert.equal(res6.pranaAwarded, 0);
  assert.ok(res6.message.includes('resting comfortably'));
});

test('dispatchExpedition enforces prana cost, stage gating and sets active expedition', () => {
  const fam = createInitialFamiliar('user_1', 'Pip');
  
  // Insufficient prana
  const lowPranaFam = { ...fam, prana: 10 };
  const fail1 = dispatchExpedition(lowPranaFam, 'whispering_grove');
  assert.equal(fail1.success, false);
  assert.ok(fail1.error?.includes('Insufficient Prana'));

  // Stage gate failure (Celestial Observatory requires Fledgling)
  const highPranaHatchling = { ...fam, prana: 80, stage: 'hatchling' as const };
  const fail2 = dispatchExpedition(highPranaHatchling, 'celestial_observatory');
  assert.equal(fail2.success, false);
  assert.ok(fail2.error?.includes('Requires fledgling stage'));

  // Successful dispatch
  const success = dispatchExpedition(highPranaHatchling, 'whispering_grove');
  assert.equal(success.success, true);
  assert.equal(success.familiar.state, 'expedition');
  assert.equal(success.familiar.prana, 40); // 80 - 40
  assert.equal(success.familiar.activeExpedition?.biome, 'whispering_grove');
});

test('getRemainingExpeditionMinutes and checkExpeditionStatus track acceleration and completion', () => {
  const fam = createInitialFamiliar('user_1', 'Pip');
  const now = 1700000000000;
  const dispatched = dispatchExpedition({ ...fam, prana: 80 }, 'whispering_grove', now).familiar;
  
  // Check after 60 minutes
  const remaining1 = getRemainingExpeditionMinutes(dispatched.activeExpedition!, now + 60 * 60000);
  assert.equal(remaining1, 180); // 240 - 60 = 180

  // Accelerate with habit completions (+30 min each)
  const habitReward = calculateHabitPranaReward({ basePrana: 10 });
  const acceleratedFam = applyHabitToFamiliar(dispatched, habitReward, now + 60 * 60000);
  const remaining2 = getRemainingExpeditionMinutes(acceleratedFam.activeExpedition!, now + 60 * 60000);
  assert.equal(remaining2, 150); // 180 - 30 = 150

  // Check completion after full duration
  const completeCheck = checkExpeditionStatus(acceleratedFam, now + 250 * 60000);
  assert.equal(completeCheck.isComplete, true);
  assert.equal(completeCheck.familiar.state, 'resting');
});

test('resolveExpeditionChoice applies personality trait deltas and awards relic', () => {
  const fam = createInitialFamiliar('user_1', 'Pip');
  const dispatched = dispatchExpedition({ ...fam, prana: 80 }, 'whispering_grove').familiar;
  const restingFam: AnimaFamiliar = {
    ...dispatched,
    state: 'resting',
  };

  const initialCompassion = restingFam.personality.compassion;
  const result = resolveExpeditionChoice(restingFam, 'A');
  
  assert.equal(result.updatedFamiliar.state, 'idle');
  assert.equal(result.updatedFamiliar.activeExpedition, null);
  assert.ok(result.updatedFamiliar.personality.compassion > initialCompassion);
  assert.equal(result.relicAwarded?.id, 'moss_agate');
});

test('evaluateInactivityState and triggerHomecomingEmbrace provide zero-guilt restorative return', () => {
  const fam = createInitialFamiliar('user_1', 'Pip');
  const now = 1700000000000;
  const threeDaysLater = now + (72 * 60 * 60 * 1000);

  // Inactivity triggers gentle slumber without stat decay
  const { shouldSlumber, updatedFamiliar: slumberingFam } = evaluateInactivityState(
    { ...fam, lastActiveTimestamp: now },
    threeDaysLater
  );
  assert.equal(shouldSlumber, true);
  assert.equal(slumberingFam.state, 'slumbering');
  assert.equal(slumberingFam.level, fam.level); // No level/XP loss

  // Homecoming embrace restores state, awards +30 Prana and warm welcome
  const { updatedFamiliar: activeFam, bonusPrana, welcomeMessage } = triggerHomecomingEmbrace(
    slumberingFam,
    threeDaysLater
  );
  assert.equal(activeFam.state, 'idle');
  assert.equal(bonusPrana, 30);
  assert.ok(activeFam.prana >= 50);
  assert.equal(activeFam.homecomingCount, 1);
  assert.ok(welcomeMessage.includes('Welcome back'));
});

test('synchronizeCircadianSleep puts familiar in resting sleep posture during night hours', () => {
  const fam = createInitialFamiliar('user_1', 'Pip');

  // 23:00 at night -> sleeping
  const nightFam = synchronizeCircadianSleep(fam, 23);
  assert.equal(nightFam.state, 'sleeping');

  // 08:00 in the morning -> awake / idle
  const morningFam = synchronizeCircadianSleep(nightFam, 8);
  assert.equal(morningFam.state, 'idle');
});
