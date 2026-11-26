import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateKineticRaidDamage,
  resolveBossTurnWithAegisShield,
  publishAuraEcho,
  checkAuraResonance,
  applyMicroSpark,
  toggleCompassionateSanctuary,
  scaleRaidBossForParty,
  calculateRaidLootDistribution,
  RAID_BOSS_TEMPLATES,
  type RaidParticipant,
  type SyndicateRaidQuest,
} from '../src/syndicateRaid.ts';

test('calculateKineticRaidDamage: Vanguard physical affinity and streak scaling', () => {
  // Base vanguard with workout habit and 0 streak
  const result = calculateKineticRaidDamage({
    habitCategory: 'fitness',
    habitWeight: 2,
    streak: 0,
    archetype: 'vanguard',
  });

  assert.equal(result.archetypeAffinityApplied, true);
  assert.equal(result.breakdown.affinityMultiplier, 1.35);
  // Base 2 * 20 = 40. Multiplier 1.35 * 1.0 = 54. Non-guardians get 10% shield = 5.
  assert.equal(result.kineticDamage, 54);
  assert.equal(result.shieldGenerated, 5);

  // Vanguard with 9-day streak: log10(9+1)*0.25 = 0.25 -> 1.25 multiplier
  const streakResult = calculateKineticRaidDamage({
    habitCategory: 'fitness',
    habitWeight: 2,
    streak: 9,
    archetype: 'vanguard',
  });
  // 40 * 1.25 * 1.35 = 67.5 -> 68
  assert.equal(streakResult.kineticDamage, 68);
  assert.ok(streakResult.kineticDamage > result.kineticDamage);
});

test('calculateKineticRaidDamage: Guardian redirects 40% damage to Aegis shield with amplification', () => {
  const result = calculateKineticRaidDamage({
    habitCategory: 'mindfulness',
    habitWeight: 3, // Base: 60
    streak: 0,
    archetype: 'guardian',
  });

  assert.equal(result.archetypeAffinityApplied, true);
  // Total raw power = 60 * 1.35 = 81
  // Kinetic damage = 60% of 81 = 49
  // Shield generated = 40% of 81 * 1.3 = 32.4 * 1.3 = 42
  assert.equal(result.kineticDamage, 49);
  assert.equal(result.shieldGenerated, 42);
  assert.ok(result.shieldGenerated > 30);
});

test('calculateKineticRaidDamage: Ranger critical surge and asynchronous Aura resonance', () => {
  const normalResult = calculateKineticRaidDamage({
    habitCategory: 'outdoor',
    habitWeight: 2,
    streak: 0,
    archetype: 'ranger',
    isCriticalSurge: false,
    hasRecentAuraResonance: false,
  });

  const boostedResult = calculateKineticRaidDamage({
    habitCategory: 'outdoor',
    habitWeight: 2,
    streak: 0,
    archetype: 'ranger',
    isCriticalSurge: true, // 2.25x crit multiplier for Ranger
    hasRecentAuraResonance: true, // 1.2x resonance wave
  });

  assert.equal(boostedResult.isCrit, true);
  assert.equal(boostedResult.resonanceBonusApplied, true);
  // 40 * 1.35 * 1.2 * 2.25 = 145.8 -> 146
  assert.equal(boostedResult.kineticDamage, 146);
  assert.ok(boostedResult.kineticDamage > normalResult.kineticDamage * 2.5);
});

test('resolveBossTurnWithAegisShield: Full shield absorption prevents any player harm', () => {
  const quest: SyndicateRaidQuest = {
    id: 'quest_1',
    templateId: 'procrastination_behemoth',
    bossName: 'The Procrastination Behemoth',
    bossAvatar: '🦥',
    maxHp: 1500,
    currentHp: 1200,
    partyAegisShield: 200,
    bossGlitchEnergy: 0,
    bossAttackPower: 25,
    enragePhase: 1,
    status: 'active',
    startedAt: new Date(Date.now() - 3600000).toISOString(),
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
    distortionDebuffActive: false,
  };

  const participants: RaidParticipant[] = [
    {
      userId: 'u1',
      displayName: 'Alice',
      archetype: 'vanguard',
      level: 5,
      streak: 4,
      damageDealt: 120,
      shieldContributed: 20,
      checkinCount: 2,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
    {
      userId: 'u2',
      displayName: 'Bob',
      archetype: 'sage',
      level: 4,
      streak: 2,
      damageDealt: 90,
      shieldContributed: 10,
      checkinCount: 1,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
  ];

  // Alice missed 1 habit, Bob missed 1 habit = 2 missed * 10 = 20 glitch energy
  // Damage = 20 * (25/25) * 1.0 = 20 glitch damage
  // Shield has 200 -> absorbs all 20 -> shield drops to 180
  const turn = resolveBossTurnWithAegisShield(quest, participants, { u1: 1, u2: 1 });

  assert.equal(turn.glitchDamageAttempted, 20);
  assert.equal(turn.damageAbsorbedByShield, 20);
  assert.equal(turn.excessDamageToTeam, 0);
  assert.equal(turn.currentShield, 180);
  assert.equal(turn.distortionTriggered, false);
});

test('resolveBossTurnWithAegisShield: Autonomous Compassionate Sanctuary produces zero glitch energy', () => {
  const quest: SyndicateRaidQuest = {
    id: 'quest_2',
    templateId: 'procrastination_behemoth',
    bossName: 'The Procrastination Behemoth',
    bossAvatar: '🦥',
    maxHp: 1500,
    currentHp: 800,
    partyAegisShield: 100,
    bossGlitchEnergy: 0,
    bossAttackPower: 25,
    enragePhase: 1,
    status: 'active',
    startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
    distortionDebuffActive: false,
  };

  const participants: RaidParticipant[] = [
    {
      userId: 'u1',
      displayName: 'Active Hero',
      archetype: 'vanguard',
      level: 6,
      streak: 10,
      damageDealt: 200,
      shieldContributed: 30,
      checkinCount: 3,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
    {
      userId: 'u2',
      displayName: 'Resting Friend',
      archetype: 'sage',
      level: 5,
      streak: 0,
      damageDealt: 0,
      shieldContributed: 0,
      checkinCount: 0,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: true, // IN SANCTUARY (e.g. sick, exhausted, traveling)
      sanctuaryReason: 'illness',
    },
  ];

  // Resting Friend missed 5 habits, but is in sanctuary!
  // Active Hero missed 0 habits.
  // Glitch damage should be strictly 0!
  const turn = resolveBossTurnWithAegisShield(quest, participants, { u1: 0, u2: 5 });

  assert.equal(turn.sanctuaryMembersCount, 1);
  assert.equal(turn.activeMembersCount, 1);
  assert.equal(turn.glitchDamageAttempted, 0);
  assert.equal(turn.excessDamageToTeam, 0);
  assert.equal(turn.currentShield, 100); // Shield intact
});

test('resolveBossTurnWithAegisShield: Enrage phase triggers when boss HP drops <= 50% and <= 20%', () => {
  const questPhase2: SyndicateRaidQuest = {
    id: 'quest_3',
    templateId: 'hydra_of_distraction',
    bossName: 'Hydra of Fragmented Focus',
    bossAvatar: '🐍',
    maxHp: 2000,
    currentHp: 900, // 45% -> should transition to Phase 2
    partyAegisShield: 50,
    bossGlitchEnergy: 0,
    bossAttackPower: 25,
    enragePhase: 1,
    status: 'active',
    startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
    distortionDebuffActive: false,
  };

  const turn = resolveBossTurnWithAegisShield(questPhase2, [], {});
  assert.equal(turn.enrageTransitioned, true);
  assert.equal(turn.newEnragePhase, 2);

  const questPhase3: SyndicateRaidQuest = {
    ...questPhase2,
    currentHp: 300, // 15% -> should transition to Phase 3 (Frenzy)
    enragePhase: 2,
  };
  const turnPhase3 = resolveBossTurnWithAegisShield(questPhase3, [], {});
  assert.equal(turnPhase3.enrageTransitioned, true);
  assert.equal(turnPhase3.newEnragePhase, 3);
});

test('publishAuraEcho & checkAuraResonance: detects active body doubling window', () => {
  const aura = publishAuraEcho('user_a', 'Ploy', 'Morning Meditation', 'mindfulness', 'peaceful', 60);

  // Check resonance immediately (0 min elapsed)
  const immediate = checkAuraResonance(aura, new Date().toISOString());
  assert.equal(immediate.isResonating, true);
  assert.ok(immediate.remainingMinutes >= 59);
  assert.equal(immediate.auraOwner, 'Ploy');

  // Check resonance after 65 minutes (expired)
  const futureIso = new Date(Date.now() + 65 * 60 * 1000).toISOString();
  const expired = checkAuraResonance(aura, futureIso);
  assert.equal(expired.isResonating, false);
  assert.equal(expired.remainingMinutes, 0);
});

test('applyMicroSpark: increments spark count and strengthens party Aegis shield', () => {
  const aura = publishAuraEcho('user_b', 'Beam', 'Sprint 5km', 'fitness');
  const initialShield = 50;

  // Send a shield spark (+10)
  const sparkRes1 = applyMicroSpark(aura, 'shield', initialShield);
  assert.equal(sparkRes1.updatedShield, 60);
  assert.equal(sparkRes1.updatedAura.sparksReceived.shield, 1);

  // Send a momentum spark (+5)
  const sparkRes2 = applyMicroSpark(sparkRes1.updatedAura, 'momentum', sparkRes1.updatedShield);
  assert.equal(sparkRes2.updatedShield, 65);
  assert.equal(sparkRes2.updatedAura.sparksReceived.momentum, 1);
  assert.ok(sparkRes2.toastMessage.includes('+5 Aegis Shield added'));
});

test('scaleRaidBossForParty: scales appropriately with party size and average level', () => {
  const template = RAID_BOSS_TEMPLATES.procrastination_behemoth;

  const soloParty: RaidParticipant[] = [
    {
      userId: 'u1',
      displayName: 'Solo',
      archetype: 'vanguard',
      level: 1,
      streak: 0,
      damageDealt: 0,
      shieldContributed: 0,
      checkinCount: 0,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
  ];

  const soloScaling = scaleRaidBossForParty(template, soloParty);
  assert.equal(soloScaling.scaledHp, 1500); // 1.0x

  const squadParty: RaidParticipant[] = [
    soloParty[0],
    { ...soloParty[0], userId: 'u2', level: 5 },
    { ...soloParty[0], userId: 'u3', level: 10 },
  ];
  // 3 members -> headcount factor = 1 + 2 * 0.7 = 2.4. Avg level = 5.33 -> factor ~ 1.21
  const squadScaling = scaleRaidBossForParty(template, squadParty);
  assert.ok(squadScaling.scaledHp > 3500);
  assert.ok(squadScaling.scaledAttack > template.baseAttackPower);
});

test('calculateRaidLootDistribution: Gini-fair tiered rewards and anti-free-rider protection', () => {
  const quest: SyndicateRaidQuest = {
    id: 'quest_victory',
    templateId: 'procrastination_behemoth',
    bossName: 'The Procrastination Behemoth',
    bossAvatar: '🦥',
    maxHp: 1500,
    currentHp: 0,
    partyAegisShield: 80,
    bossGlitchEnergy: 0,
    bossAttackPower: 25,
    enragePhase: 3,
    status: 'victory',
    startedAt: new Date(Date.now() - 72 * 3600000).toISOString(),
    expiresAt: new Date().toISOString(),
    distortionDebuffActive: false,
  };

  const participants: RaidParticipant[] = [
    {
      userId: 'u_mvp',
      displayName: 'Top Damager',
      archetype: 'vanguard',
      level: 8,
      streak: 15,
      damageDealt: 900,
      shieldContributed: 50,
      checkinCount: 10,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
    {
      userId: 'u_vanguard',
      displayName: 'Solid Contributor',
      archetype: 'sage',
      level: 5,
      streak: 5,
      damageDealt: 450,
      shieldContributed: 40,
      checkinCount: 6,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
    {
      userId: 'u_stalwart',
      displayName: 'Occasional Contributor',
      archetype: 'guardian',
      level: 3,
      streak: 1,
      damageDealt: 150,
      shieldContributed: 80,
      checkinCount: 2,
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
    {
      userId: 'u_leech',
      displayName: 'Zero Contributor',
      archetype: 'ranger',
      level: 1,
      streak: 0,
      damageDealt: 0,
      shieldContributed: 0,
      checkinCount: 0, // 0 checkins!
      lastActiveAt: new Date().toISOString(),
      inSanctuary: false,
    },
  ];

  const claims = calculateRaidLootDistribution(quest, participants);

  assert.equal(claims.length, 4);

  const mvpClaim = claims.find((c) => c.userId === 'u_mvp')!;
  assert.equal(mvpClaim.tier, 'mvp');
  assert.equal(mvpClaim.rewards?.valorCrests, 5);
  assert.equal(mvpClaim.rewards?.bonusItemName, 'Crown of the Syndicate Champion');

  const vanguardClaim = claims.find((c) => c.userId === 'u_vanguard')!;
  assert.equal(vanguardClaim.tier, 'vanguard');
  assert.equal(vanguardClaim.rewards?.valorCrests, 3);

  const stalwartClaim = claims.find((c) => c.userId === 'u_stalwart')!;
  assert.equal(stalwartClaim.tier, 'stalwart');
  assert.equal(stalwartClaim.rewards?.valorCrests, 1);

  const leechClaim = claims.find((c) => c.userId === 'u_leech')!;
  assert.equal(leechClaim.tier, 'ineligible');
  assert.equal(leechClaim.rewards, null);
});
