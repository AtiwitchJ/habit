import test from 'node:test';
import assert from 'node:assert/strict';
import { toLogicalDate } from '../src/logical-date.ts';
import {
  calculateKineticRaidDamage,
  resolveBossTurnWithAegisShield,
  type RaidParticipant,
  type SyndicateRaidQuest,
} from '../src/syndicateRaid.ts';

function participant(userId: string, overrides: Partial<RaidParticipant> = {}): RaidParticipant {
  return {
    userId,
    displayName: userId,
    archetype: 'vanguard',
    level: 1,
    streak: 0,
    damageDealt: 0,
    shieldContributed: 0,
    checkinCount: 0,
    lastActiveAt: '2026-03-29T00:00:00.000Z',
    inSanctuary: false,
    ...overrides,
  };
}

function quest(overrides: Partial<SyndicateRaidQuest> = {}): SyndicateRaidQuest {
  return {
    id: 'integration-quest',
    templateId: 'procrastination_behemoth',
    bossName: 'Integration Boss',
    bossAvatar: '🦥',
    maxHp: 1000,
    currentHp: 1000,
    partyAegisShield: 100,
    bossGlitchEnergy: 0,
    bossAttackPower: 25,
    enragePhase: 1,
    status: 'active',
    startedAt: '2026-03-28T00:00:00.000Z',
    expiresAt: '2099-01-01T00:00:00.000Z',
    distortionDebuffActive: false,
    ...overrides,
  };
}

test('raid damage uses the streak from the timezone-resolved logical check-in day', () => {
  // Europe/Berlin jumps from 01:59 to 03:00 on this instant. A 04:00
  // rollover keeps the 03:30 check-in in the previous logical day.
  const beforeRollover = toLogicalDate(new Date('2026-03-29T01:30:00.000Z'), {
    timeZone: 'Europe/Berlin',
    rolloverMinutes: 240,
  });
  const atRollover = toLogicalDate(new Date('2026-03-29T02:00:00.000Z'), {
    timeZone: 'Europe/Berlin',
    rolloverMinutes: 240,
  });

  assert.equal(beforeRollover, '2026-03-28');
  assert.equal(atRollover, '2026-03-29');

  const damageFromResolvedCheckIn = calculateKineticRaidDamage({
    habitCategory: 'fitness',
    habitWeight: 2,
    streak: beforeRollover < atRollover ? 4 : 0,
    archetype: 'vanguard',
  });
  assert.equal(damageFromResolvedCheckIn.kineticDamage, 63);
});

test('raid turn aggregates active-member misses and absorbs glitch damage with Aegis', () => {
  const active = [participant('u1'), participant('u2', { archetype: 'sage' })];
  const result = resolveBossTurnWithAegisShield(
    quest({ partyAegisShield: 30 }),
    active,
    { u1: 1, u2: 2 },
  );

  assert.equal(result.glitchDamageAttempted, 30);
  assert.equal(result.damageAbsorbedByShield, 30);
  assert.equal(result.excessDamageToTeam, 0);
  assert.equal(result.currentShield, 0);
  assert.equal(result.distortionTriggered, false);
});

test('timezone-derived missed member is excluded from raid glitch while in sanctuary', () => {
  const logicalDay = toLogicalDate(new Date('2026-11-25T02:30:00.000Z'), {
    timeZone: 'Asia/Bangkok',
    rolloverMinutes: 240,
  });
  assert.equal(logicalDay, '2026-11-25');

  const result = resolveBossTurnWithAegisShield(
    quest({ partyAegisShield: 0 }),
    [participant('active'), participant('resting', { inSanctuary: true, sanctuaryReason: 'illness' })],
    { active: 1, resting: 5 },
  );

  assert.equal(result.activeMembersCount, 1);
  assert.equal(result.sanctuaryMembersCount, 1);
  assert.equal(result.glitchDamageAttempted, 10);
  assert.equal(result.excessDamageToTeam, 10);
});
