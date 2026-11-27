// packages/core/test/arboretum.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGrowthStage,
  evaluateArborealSession,
  computeCanopyHealthScore,
  computeBiodiversityIndex,
  transmuteWitheredTreeToBiochar,
  computeArboretumCarbonOffset,
  evaluateMycorrhizalGlade,
  ARBOREAL_CATALOG,
  type PlantedTreeRecord,
  type GladePlanter,
} from '../src/arboretum.ts';

test('calculateGrowthStage progresses accurately across elapsed thresholds', () => {
  assert.equal(calculateGrowthStage(0, 50), 'sprout');
  assert.equal(calculateGrowthStage(9, 50), 'sprout'); // 18%
  assert.equal(calculateGrowthStage(10, 50), 'sapling'); // 20%
  assert.equal(calculateGrowthStage(29, 50), 'sapling'); // 58%
  assert.equal(calculateGrowthStage(30, 50), 'blossom'); // 60%
  assert.equal(calculateGrowthStage(49, 50), 'blossom'); // 98%
  assert.equal(calculateGrowthStage(50, 50), 'mature'); // 100%
  assert.equal(calculateGrowthStage(65, 50), 'mature'); // > 100%
  assert.equal(calculateGrowthStage(10, 0), 'mature'); // Target <= 0 guard
});

test('evaluateArborealSession handles successful mature completion with streaks & bonuses', () => {
  const result = evaluateArborealSession({
    targetMinutes: 30,
    elapsedMinutes: 30,
    interruptionSeconds: 0,
    speciesId: 'oak_wisdom',
    currentStreak: 10, // Multiplier: 1 + 10 * 0.02 = 1.20
  });

  assert.equal(result.isMature, true);
  assert.equal(result.isWithered, false);
  assert.equal(result.stage, 'mature');
  assert.equal(result.progressPct, 100);
  assert.equal(result.streakMultiplier, 1.20);
  // Base seeds: 30 * 0.25 * 1.2 = 9.0
  assert.equal(result.baseSeeds, 9.0);
  // Completion bonus for oak: 10 * 1.2 = 12
  assert.equal(result.bonusSeeds, 12);
  assert.equal(result.seedsEarned, 21);
  assert.match(result.summaryMessage, /Majestic Ancient Oak of Wisdom fully grown/);
});

test('evaluateArborealSession protects session with graceful tolerance on short interruptions', () => {
  const result = evaluateArborealSession({
    targetMinutes: 40,
    elapsedMinutes: 25, // 62.5% -> blossom
    interruptionSeconds: 60, // 60s <= 90s grace buffer
    speciesId: 'bamboo_resilience',
  });

  assert.equal(result.isMature, false);
  assert.equal(result.isWithered, false);
  assert.equal(result.savedByGrace, true);
  assert.equal(result.stage, 'blossom');
  assert.equal(result.progressPct, 63);
  assert.match(result.summaryMessage, /Session paused within grace window/);
});

test('evaluateArborealSession marks tree withered and salvages scraps when interruption exceeds grace', () => {
  const result = evaluateArborealSession({
    targetMinutes: 60,
    elapsedMinutes: 20,
    interruptionSeconds: 150, // 150s > 90s grace buffer
    speciesId: 'celestial_sequoia',
  });

  assert.equal(result.isMature, false);
  assert.equal(result.isWithered, true);
  assert.equal(result.savedByGrace, false);
  assert.equal(result.stage, 'withered');
  assert.equal(result.bonusSeeds, 0);
  assert.ok(result.seedsEarned > 0); // Scraps salvage
  assert.match(result.summaryMessage, /withered from prolonged absence/);
});

test('evaluateArborealSession stacks biochar and mycorrhizal buffs properly', () => {
  const result = evaluateArborealSession({
    targetMinutes: 20,
    elapsedMinutes: 20,
    interruptionSeconds: 0,
    speciesId: 'sunflower_vitality',
    hasBiocharBuff: true, // +25%
    isMycorrhizalGlade: true, // +15%
  });

  assert.equal(result.isMature, true);
  // Base rate 0.20 * 20 = 4.0; buffMultiplier = 1.0 + 0.25 + 0.15 = 1.40
  // Base seeds = 4.0 * 1.4 = 5.6
  assert.equal(result.baseSeeds, 5.6);
  // Bonus seeds = 8 * 1.4 = 11.2 -> 11
  assert.equal(result.bonusSeeds, 11);
  assert.equal(result.seedsEarned, 17);
});

test('computeCanopyHealthScore calculates weighted ratio and mitigates withered penalty after biochar composting', () => {
  const emptyScore = computeCanopyHealthScore([]);
  assert.equal(emptyScore, 100);

  const trees: PlantedTreeRecord[] = [
    {
      id: 't1',
      userId: 'u1',
      habitId: 'h1',
      speciesId: 'oak_wisdom',
      tier: 'common',
      targetMinutes: 25,
      elapsedMinutes: 25,
      stage: 'mature',
      isMature: true,
      isWithered: false,
      isComposted: false,
      seedsEarned: 20,
      plantedAt: '2026-11-26T10:00:00Z',
    },
    {
      id: 't2',
      userId: 'u1',
      habitId: 'h2',
      speciesId: 'pine_fortitude',
      tier: 'epic',
      targetMinutes: 45,
      elapsedMinutes: 45,
      stage: 'mature',
      isMature: true,
      isWithered: false,
      isComposted: false,
      seedsEarned: 60,
      plantedAt: '2026-11-26T11:00:00Z',
    },
    {
      id: 't3',
      userId: 'u1',
      habitId: 'h3',
      speciesId: 'sunflower_vitality',
      tier: 'common',
      targetMinutes: 15,
      elapsedMinutes: 5,
      stage: 'withered',
      isMature: false,
      isWithered: true,
      isComposted: false, // Uncomposted penalty = 2.0
      seedsEarned: 1,
      plantedAt: '2026-11-26T12:00:00Z',
    },
  ];

  // Mature weighted sum: Oak (common: 1.0) + Pine (epic: 2.2) = 3.2
  // Uncomposted withered penalty: 2.0
  // Score = 3.2 / (3.2 + 2.0) = 3.2 / 5.2 = 61.5%
  const scoreBeforeCompost = computeCanopyHealthScore(trees);
  assert.equal(scoreBeforeCompost, 61.5);

  // Now mark t3 as composted
  trees[2].isComposted = true;
  // Composted penalty is reduced to 0.5
  // Score = 3.2 / (3.2 + 0.5) = 3.2 / 3.7 = 86.5%
  const scoreAfterCompost = computeCanopyHealthScore(trees);
  assert.equal(scoreAfterCompost, 86.5);
  assert.ok(scoreAfterCompost > scoreBeforeCompost);
});

test('computeBiodiversityIndex evaluates Shannon entropy and evenness', () => {
  // Empty
  assert.equal(computeBiodiversityIndex([]).shannonIndex, 0);

  // Monoculture
  const monoculture: PlantedTreeRecord[] = Array.from({ length: 5 }, (_, i) => ({
    id: `m${i}`,
    userId: 'u1',
    habitId: 'h1',
    speciesId: 'oak_wisdom',
    tier: 'common',
    targetMinutes: 20,
    elapsedMinutes: 20,
    stage: 'mature',
    isMature: true,
    isWithered: false,
    isComposted: false,
    seedsEarned: 15,
    plantedAt: '2026-11-26T10:00:00Z',
  }));
  const monoResult = computeBiodiversityIndex(monoculture);
  assert.equal(monoResult.shannonIndex, 0);
  assert.equal(monoResult.speciesCount, 1);
  assert.equal(monoResult.diversityRating, 'monoculture');

  // Diverse sanctuary with 4 species
  const diverseTrees: PlantedTreeRecord[] = [
    { ...monoculture[0], id: 'd1', speciesId: 'oak_wisdom' },
    { ...monoculture[1], id: 'd2', speciesId: 'sakura_mindfulness' },
    { ...monoculture[2], id: 'd3', speciesId: 'bamboo_resilience' },
    { ...monoculture[3], id: 'd4', speciesId: 'pine_fortitude' },
  ];
  const diverseResult = computeBiodiversityIndex(diverseTrees);
  // Equal distribution of 4 species: H = ln(4) = ~1.386, evenness = 1.0
  assert.ok(diverseResult.shannonIndex > 1.3);
  assert.equal(diverseResult.evenness, 1.0);
  assert.equal(diverseResult.speciesCount, 4);
  assert.equal(diverseResult.diversityRating, 'balanced');
});

test('transmuteWitheredTreeToBiochar creates charges according to species tier and rejects invalid calls', () => {
  const witheredTree: PlantedTreeRecord = {
    id: 'tree-w1',
    userId: 'u1',
    habitId: 'h1',
    speciesId: 'sakura_mindfulness',
    tier: 'rare',
    targetMinutes: 25,
    elapsedMinutes: 10,
    stage: 'withered',
    isMature: false,
    isWithered: true,
    isComposted: false,
    seedsEarned: 2,
    plantedAt: '2026-11-26T14:00:00Z',
  };

  const biochar = transmuteWitheredTreeToBiochar(witheredTree);
  assert.equal(biochar.chargesAwarded, 2); // Rare = 2 charges
  assert.equal(biochar.nitrogenRestored, 50);
  assert.equal(biochar.buffDurationMinutes, 60);
  assert.match(biochar.message, /composted into 2 Biochar/);

  // Throws if tree is mature
  const matureTree = { ...witheredTree, isWithered: false, isMature: true, stage: 'mature' as const };
  assert.throws(() => transmuteWitheredTreeToBiochar(matureTree), /Only withered trees/);

  // Throws if already composted
  const compostedTree = { ...witheredTree, isComposted: true };
  assert.throws(() => transmuteWitheredTreeToBiochar(compostedTree), /already been composted/);
});

test('computeArboretumCarbonOffset quantifies annual CO2, real trees, and vehicle equivalence', () => {
  const trees: PlantedTreeRecord[] = [
    {
      id: 'c1',
      userId: 'u1',
      habitId: 'h1',
      speciesId: 'oak_wisdom', // 22.0 kg/yr
      tier: 'common',
      targetMinutes: 30,
      elapsedMinutes: 30,
      stage: 'mature',
      isMature: true,
      isWithered: false,
      isComposted: false,
      seedsEarned: 25,
      plantedAt: '2026-11-26T10:00:00Z',
    },
    {
      id: 'c2',
      userId: 'u1',
      habitId: 'h2',
      speciesId: 'celestial_sequoia', // 50.0 kg/yr
      tier: 'legendary',
      targetMinutes: 60,
      elapsedMinutes: 60,
      stage: 'mature',
      isMature: true,
      isWithered: false,
      isComposted: false,
      seedsEarned: 120,
      plantedAt: '2026-11-26T11:00:00Z',
    },
  ];

  // Total seeds: 6,000 -> 2 real trees sponsorable (2500 * 2 = 5000)
  // Real tree absorption: 2 * 22 = 44 kg
  // Digital trees: 22 + 50 = 72 kg
  // Total annual: 72 + 44 = 116 kg
  const metrics = computeArboretumCarbonOffset(trees, 6000, 2500);

  assert.equal(metrics.totalMatureTrees, 2);
  assert.equal(metrics.realTreesSponsorable, 2);
  assert.equal(metrics.seedsToNextTree, 1500);
  assert.equal(metrics.annualCo2Kg, 116.0);
  assert.ok(metrics.lifetimeCo2Tons > 0);
  assert.ok(metrics.equivalentKmCarOffset > 900);
});

test('evaluateMycorrhizalGlade scales root synergy and activates sanctuary shield on communal sessions', () => {
  // Empty glade
  const emptyGlade = evaluateMycorrhizalGlade([]);
  assert.equal(emptyGlade.canopyAura, 'dormant');
  assert.equal(emptyGlade.rootSynergyBonusPct, 0);
  assert.equal(emptyGlade.hasSanctuaryRootShield, false);

  const planters: GladePlanter[] = [
    { userId: 'u1', userName: 'Alice', speciesId: 'oak_wisdom', elapsedMinutes: 15, targetMinutes: 30, isActive: true },
    { userId: 'u2', userName: 'Bob', speciesId: 'bamboo_resilience', elapsedMinutes: 10, targetMinutes: 25, isActive: true },
    { userId: 'u3', userName: 'Charlie', speciesId: 'sakura_mindfulness', elapsedMinutes: 20, targetMinutes: 20, isActive: true },
    { userId: 'u4', userName: 'Diana', speciesId: 'pine_fortitude', elapsedMinutes: 5, targetMinutes: 45, isActive: true },
  ];

  // 4 active planters
  const glade = evaluateMycorrhizalGlade(planters);
  assert.equal(glade.activePlanterCount, 4);
  assert.equal(glade.rootSynergyBonusPct, 15); // (4-1)*5 = 15%
  assert.equal(glade.hasSanctuaryRootShield, true); // 4 >= 3
  assert.equal(glade.canopyAura, 'harmonized');
  assert.match(glade.synergyMessage, /Sanctuary Root Net active/);

  // 6 active planters caps at +25% and triggers ancient_grove
  const largeGladePlanters = [
    ...planters,
    { userId: 'u5', userName: 'Eve', speciesId: 'sunflower_vitality', elapsedMinutes: 10, targetMinutes: 20, isActive: true },
    { userId: 'u6', userName: 'Frank', speciesId: 'celestial_sequoia', elapsedMinutes: 30, targetMinutes: 60, isActive: true },
  ];
  const largeGlade = evaluateMycorrhizalGlade(largeGladePlanters);
  assert.equal(largeGlade.activePlanterCount, 6);
  assert.equal(largeGlade.rootSynergyBonusPct, 25);
  assert.equal(largeGlade.canopyAura, 'ancient_grove');
});

// ============================================================================
// Sprint 53: Biophilic Living Forest & Circadian Weather Unit Tests
// ============================================================================
import {
  calculateCircadianWeather,
  calculateLivingCanopyStage,
  issueCarbonOffsetVoucher,
  getPrebuiltGroves,
} from '../src/arboretum.ts';

test('calculateCircadianWeather maps 24h clock to biophilic weather atmospheres and modifiers', () => {
  // Dawn Mist (05:00 - 08:00)
  const dawn = calculateCircadianWeather(6.5);
  assert.equal(dawn.weather, 'dawn_mist');
  assert.equal(dawn.growthModifier, 1.10);
  assert.equal(dawn.ambientParticle, 'mist_droplets');
  assert.match(dawn.thaiLabel, /หมอกน้ำค้าง/);

  // Zenith Sun (08:00 - 16:00)
  const noon = calculateCircadianWeather(12.0);
  assert.equal(noon.weather, 'zenith_sun');
  assert.equal(noon.growthModifier, 1.15);
  assert.equal(noon.ambientParticle, 'sunbeams');
  assert.match(noon.thaiLabel, /แสงสุริยัน/);

  // Golden Hour (16:00 - 18:30)
  const dusk = calculateCircadianWeather(17.0);
  assert.equal(dusk.weather, 'golden_hour');
  assert.equal(dusk.growthModifier, 1.20);
  assert.equal(dusk.ambientParticle, 'golden_sparks');
  assert.match(dusk.thaiLabel, /แสงสีทอง/);

  // Twilight Aurora (18:30 - 22:00)
  const twilight = calculateCircadianWeather(20.0);
  assert.equal(twilight.weather, 'twilight_aurora');
  assert.equal(twilight.growthModifier, 1.05);
  assert.equal(twilight.ambientParticle, 'aurora_lights');
  assert.match(twilight.thaiLabel, /ออโรรา/);

  // Deep Canopy Night (22:00 - 05:00)
  const midnight = calculateCircadianWeather(1.5);
  assert.equal(midnight.weather, 'deep_canopy_night');
  assert.equal(midnight.growthModifier, 1.00);
  assert.equal(midnight.ambientParticle, 'fireflies_stars');
  assert.match(midnight.thaiLabel, /ราตรีสงัด/);
});

test('calculateLivingCanopyStage assigns accurate 6-tier progression states', () => {
  assert.equal(calculateLivingCanopyStage(0.0), 'seed');
  assert.equal(calculateLivingCanopyStage(0.18), 'seed');
  assert.equal(calculateLivingCanopyStage(0.20), 'sprout');
  assert.equal(calculateLivingCanopyStage(0.35), 'sprout');
  assert.equal(calculateLivingCanopyStage(0.40), 'sapling');
  assert.equal(calculateLivingCanopyStage(0.65), 'sapling');
  assert.equal(calculateLivingCanopyStage(0.70), 'mature');
  assert.equal(calculateLivingCanopyStage(0.88), 'mature');
  assert.equal(calculateLivingCanopyStage(0.90), 'ancient_tree');
  assert.equal(calculateLivingCanopyStage(0.98), 'ancient_tree');
  assert.equal(calculateLivingCanopyStage(1.00), 'sacred_blossom');
  assert.equal(calculateLivingCanopyStage(1.25), 'sacred_blossom');
});

test('issueCarbonOffsetVoucher creates cryptographically verified eco vouchers', () => {
  const tree: PlantedTreeRecord = {
    id: 't-sequoia-real',
    userId: 'user_eco',
    habitId: 'habit_deep_work',
    speciesId: 'celestial_sequoia',
    tier: 'legendary',
    targetMinutes: 60,
    elapsedMinutes: 60,
    stage: 'mature',
    isMature: true,
    isWithered: false,
    isComposted: false,
    seedsEarned: 150,
    plantedAt: '2026-11-28T04:00:00Z',
  };

  const voucher = issueCarbonOffsetVoucher(tree, 'Eden Reforestation Projects');
  assert.match(voucher.voucherCode, /^ECO-CEL-/);
  assert.equal(voucher.kgCo2Offset, 50.0);
  assert.equal(voucher.partnerName, 'Eden Reforestation Projects');
  assert.equal(voucher.verifiedStatus, 'issued');
  assert.match(voucher.verificationHash, /^carb_[0-9a-f]{16}$/);
});

test('getPrebuiltGroves returns rich biomes with valid planted tree records', () => {
  const groves = getPrebuiltGroves();
  assert.ok(groves.length >= 2);
  const zen = groves[0];
  assert.equal(zen.biomeType, 'zen_water_garden');
  assert.ok(zen.trees.length >= 2);
  assert.ok(zen.totalCarbonOffsetKg > 0);
  assert.ok(zen.canopyDensity > 0.5);
});
