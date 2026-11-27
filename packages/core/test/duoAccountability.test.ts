import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateResonanceMultiplier,
  generatePactInviteCode,
  isValidPactInviteCode,
  createPendingDuoPact,
  acceptDuoPact,
  evaluatePactDailyStatus,
  executeMutualRescue,
  evaluateGhostingState,
  transitionToHeroicSolo,
  createEmpathyVibe,
  getPresetEmpathyVibes,
  type DuoPartnerProfile,
  type DuoPact,
  type EmpathyVibe,
} from '../src/duoAccountability.ts';

describe('Sprint 49: Symbiotic Duo Pacts & Ghosting-Resilient Peer Accountability', () => {
  const alice: DuoPartnerProfile = {
    id: 'user_alice_01',
    name: 'Alice',
    avatarIcon: '🦊',
    animaName: 'Ignis',
    habitId: 'habit_meditation',
    habitTitle: 'Morning Meditation 10m',
    currentSoloStreak: 12,
    lastActiveDate: '2026-11-28',
  };

  const bob: DuoPartnerProfile = {
    id: 'user_bob_02',
    name: 'Bob',
    avatarIcon: '🐼',
    animaName: 'Bramble',
    habitId: 'habit_reading',
    habitTitle: 'Deep Reading 20m',
    currentSoloStreak: 5,
    lastActiveDate: '2026-11-28',
  };

  it('1. Calculates Symbiotic Resonance Multiplier scaling up to 1.50x', () => {
    assert.equal(calculateResonanceMultiplier(0), 1.0);
    assert.equal(calculateResonanceMultiplier(1), 1.05);
    assert.equal(calculateResonanceMultiplier(5), 1.25);
    assert.equal(calculateResonanceMultiplier(10), 1.5);
    assert.equal(calculateResonanceMultiplier(30), 1.5); // Capped at 1.50
  });

  it('2. Generates and validates cryptographic invite code format PACT-XXXX-YYYY', () => {
    const code = generatePactInviteCode('user_alice_seed_123');
    assert.match(code, /^PACT-[0-9A-F]{4}-[0-9A-F]{4}$/);
    assert.equal(isValidPactInviteCode(code), true);
    assert.equal(isValidPactInviteCode('INVALID-CODE-123'), false);
    assert.equal(isValidPactInviteCode('PACT-123-456'), false);
  });

  it('3. Creates pending Duo Pact with 1 complimentary emergency rescue token', () => {
    const pact = createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-28');
    assert.equal(pact.status, 'pending_invite');
    assert.equal(pact.partnerA.id, 'user_alice_01');
    assert.equal(pact.partnerB, undefined);
    assert.equal(pact.rescueTokensBank, 1);
    assert.equal(pact.jointStreak, 0);
    assert.equal(pact.resonanceMultiplier, 1.0);
  });

  it('4. Rejects self-pairing and activates pact when partner B accepts', () => {
    const pact = createPendingDuoPact(alice, 'complementary_anchor', '2026-11-28');

    // Self pairing must throw
    assert.throws(() => {
      acceptDuoPact(pact, alice);
    }, /Creator cannot pair with themselves/);

    // Valid join
    const activePact = acceptDuoPact(pact, bob);
    assert.equal(activePact.status, 'active');
    assert.equal(activePact.partnerB?.id, 'user_bob_02');
  });

  it('5. Daily Evaluation: Perfect Resonance when both complete on the same date', () => {
    const basePact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-28'),
      bob
    );

    const result = evaluatePactDailyStatus(basePact, {
      date: '2026-11-28',
      userACompleted: true,
      userBCompleted: true,
    });

    assert.equal(result.nextStatus, 'active');
    assert.equal(result.jointStreakUpdated, 1);
    assert.equal(result.resonanceMultiplierUpdated, 1.05);
    assert.equal(result.rescueTokenEarned, false);
    assert.match(result.summaryMessage, /Perfect Resonance/);
  });

  it('6. Daily Evaluation: Earns 1 rescue token on day 7 milestone', () => {
    let pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-21'),
      bob
    );
    pact.jointStreak = 6;
    pact.rescueTokensBank = 1;

    const result = evaluatePactDailyStatus(pact, {
      date: '2026-11-28',
      userACompleted: true,
      userBCompleted: true,
    });

    assert.equal(result.jointStreakUpdated, 7);
    assert.equal(result.rescueTokenEarned, true);
  });

  it('7. Daily Evaluation: Identifies Partner at Risk when one completes and one misses', () => {
    const pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-28'),
      bob
    );
    pact.jointStreak = 5;

    const result = evaluatePactDailyStatus(pact, {
      date: '2026-11-28',
      userACompleted: true,
      userBCompleted: false,
    });

    assert.equal(result.nextStatus, 'partner_at_risk');
    assert.equal(result.partnerAtRiskId, 'user_bob_02');
    assert.equal(result.jointStreakUpdated, 5); // Protected under 24h grace
    assert.equal(result.canExecuteRescue, true);
    assert.match(result.summaryMessage, /Alice completed, but Bob has not checked in yet/);
  });

  it('8. Daily Evaluation: Resets joint streak when both partners miss', () => {
    const pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-28'),
      bob
    );
    pact.jointStreak = 4;

    const result = evaluatePactDailyStatus(pact, {
      date: '2026-11-28',
      userACompleted: false,
      userBCompleted: false,
    });

    assert.equal(result.jointStreakUpdated, 0);
    assert.equal(result.resonanceMultiplierUpdated, 1.0);
    assert.match(result.summaryMessage, /Both partners missed check-ins/);
  });

  it('9. Executes Guardian Angel Mutual Rescue cleanly', () => {
    const pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-28'),
      bob
    );
    pact.rescueTokensBank = 2;
    pact.jointStreak = 8;

    const { updatedPact, rescueRecord } = executeMutualRescue(pact, 'user_alice_01', '2026-11-28');

    assert.equal(updatedPact.status, 'rescue_active');
    assert.equal(updatedPact.rescueTokensBank, 1);
    assert.equal(updatedPact.totalRescuesPerformed, 1);
    assert.equal(rescueRecord.rescuerId, 'user_alice_01');
    assert.equal(rescueRecord.rescuedPartnerId, 'user_bob_02');
    assert.equal(rescueRecord.targetDate, '2026-11-28');
  });

  it('10. Throws error when attempting rescue with zero tokens', () => {
    const pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-28'),
      bob
    );
    pact.rescueTokensBank = 0;

    assert.throws(() => {
      executeMutualRescue(pact, 'user_alice_01', '2026-11-28');
    }, /No mutual rescue tokens available/);
  });

  it('11. Detects ghosting when partner is inactive past the threshold', () => {
    const pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-20'),
      {
        ...bob,
        lastActiveDate: '2026-11-20', // 8 days inactive compared to now
      }
    );

    const { updatedPact, isGhostingDetected, daysInactive } = evaluateGhostingState(
      pact,
      'user_alice_01',
      5
    );

    assert.equal(isGhostingDetected, true);
    assert.equal(updatedPact.status, 'ghosting_warning');
    assert.ok(daysInactive >= 5);
  });

  it('12. Transitions to Heroic Solo without streak destruction (Ghosting-Proof Decoupling)', () => {
    const pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-01'),
      bob
    );
    pact.jointStreak = 16;
    pact.bestJointStreak = 16;

    const soloPact = transitionToHeroicSolo(pact, 'user_alice_01', '2026-11-28');

    assert.equal(soloPact.status, 'heroic_solo_transitioned');
    assert.equal(soloPact.heroicSoloHistory?.preservedJointStreak, 16);
    assert.match(soloPact.heroicSoloHistory?.trophyBadge || '', /Steadfast Companion Seal/);
  });

  it('13. Rejects unauthorized Heroic Solo transition attempts', () => {
    const pact = acceptDuoPact(
      createPendingDuoPact(alice, 'synchronous_mirror', '2026-11-01'),
      bob
    );

    assert.throws(() => {
      transitionToHeroicSolo(pact, 'stranger_user_99', '2026-11-28');
    }, /not authorized to transition this pact/);
  });

  it('14. Creates asynchronous empathy vibe with correct Prana bonuses', () => {
    const vibe = createEmpathyVibe('pact_test_1', 'user_alice_01', 'fist_bump', []);
    assert.equal(vibe.vibeType, 'fist_bump');
    assert.equal(vibe.pranaBonus, 5);
    assert.equal(vibe.senderId, 'user_alice_01');
  });

  it('15. Enforces anti-nagging rate limit on Gentle Bell (max 1 per 12 hours)', () => {
    const recentNudge: EmpathyVibe = {
      id: 'vibe_prev',
      pactId: 'pact_test_1',
      senderId: 'user_alice_01',
      vibeType: 'gentle_nudge',
      timestamp: new Date().toISOString(), // Just sent!
      pranaBonus: 2,
    };

    assert.throws(() => {
      createEmpathyVibe('pact_test_1', 'user_alice_01', 'gentle_nudge', [recentNudge]);
    }, /Gentle nudge can only be sent once every 12 hours/);
  });

  it('16. Preset empathy vibes list contains all 6 non-toxic archetypes', () => {
    const presets = getPresetEmpathyVibes();
    assert.equal(presets.length, 6);
    const types = presets.map((p) => p.type);
    assert.ok(types.includes('fist_bump'));
    assert.ok(types.includes('warm_hug'));
    assert.ok(types.includes('shield_gift'));
    assert.ok(types.includes('battle_cry'));
    assert.ok(types.includes('prana_spark'));
    assert.ok(types.includes('gentle_nudge'));
  });
});
