// packages/core/test/dopamineReroute.test.ts
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMandatoryFrictionSeconds,
  evaluateInterception,
  mintDopaminePass,
  consumeDopaminePass,
  hasValidActivePass,
  computeCostOfDistraction,
  getPrebuiltInterceptionTargets,
  getPrebuiltMicroHabitSwaps,
  type InterceptionTarget,
  type DopaminePassToken,
  type MicroHabitOption,
  type InterceptionLogEntry,
} from '../src/dopamineReroute.ts';

describe('Sprint 46: Dopamine Re-routing, Screen-Time Friction & Premack Substitution Engine', () => {
  const mockTarget: InterceptionTarget = {
    id: 'test_instagram',
    name: 'Instagram',
    bundleId: 'com.burbn.instagram',
    category: 'social_media',
    enabled: true,
    baseFrictionSeconds: 5.7,
    maxFrictionSeconds: 30.0,
    frictionGrowthFactor: 1.35,
    circadianAware: true,
  };

  const mockMicroHabit: MicroHabitOption = {
    habitId: 'swap_pushups',
    title: '10 Pushups',
    category: 'physical',
    estimatedSeconds: 45,
    dopaminePassMinutesReward: 20,
    effortLevel: 'light',
    icon: '💪',
  };

  it('TC-DOP-01: returns base 5.7s friction on first open of the day (daily count <= 0)', () => {
    const frictionZero = calculateMandatoryFrictionSeconds(mockTarget, 0);
    assert.equal(frictionZero, 5.7);

    const frictionNegative = calculateMandatoryFrictionSeconds(mockTarget, -1);
    assert.equal(frictionNegative, 5.7);
  });

  it('TC-DOP-02: progressively scales friction exponentially and respects max cap ceiling', () => {
    // Open 1: 5.7 * 1.35^1 = 7.695 -> 7.7
    const open1 = calculateMandatoryFrictionSeconds(mockTarget, 1);
    assert.equal(open1, 7.7);

    // Open 3: 5.7 * 1.35^3 = 14.02 -> 14.0
    const open3 = calculateMandatoryFrictionSeconds(mockTarget, 3);
    assert.equal(open3, 14.0);

    // Open 7: 5.7 * 1.35^7 = 46.57 -> clamped to maxFrictionSeconds (30.0)
    const open7 = calculateMandatoryFrictionSeconds(mockTarget, 7);
    assert.equal(open7, 30.0);
  });

  it('TC-DOP-03: applies circadian vulnerability adjustments for melatonin wind-down and afternoon dip', () => {
    // Open 1 base is 7.7s. Melatonin wind-down adds 5.0s -> 12.7s
    const lateNight = calculateMandatoryFrictionSeconds(mockTarget, 1, 'melatonin_wind_down');
    assert.equal(lateNight, 12.7);

    // Afternoon dip adds 2.5s -> 7.7 + 2.5 = 10.2s
    const afternoonDip = calculateMandatoryFrictionSeconds(mockTarget, 1, 'dip');
    assert.equal(afternoonDip, 10.2);

    // Target with circadianAware = false ignores circadian zone
    const targetNoCircadian = { ...mockTarget, circadianAware: false };
    const ignoredZone = calculateMandatoryFrictionSeconds(targetNoCircadian, 1, 'melatonin_wind_down');
    assert.equal(ignoredZone, 7.7);
  });

  it('TC-DOP-04: unexpired active Dopamine Pass bypasses friction gate completely (0s)', () => {
    const now = new Date('2026-11-27T22:00:00Z');
    const activePass: DopaminePassToken = {
      id: 'dp_valid',
      userId: 'user_1',
      targetAppId: 'test_instagram',
      targetAppName: 'Instagram',
      grantedMinutes: 15,
      remainingMinutes: 10,
      earnedFromHabitId: 'swap_pushups',
      habitTitle: '10 Pushups',
      issuedAt: '2026-11-27T21:55:00Z',
      expiresAt: '2026-11-27T22:15:00Z', // Still valid
      isActive: true,
    };

    const decision = evaluateInterception({
      target: mockTarget,
      dailyOpenCountToday: 2,
      activePass,
      recommendedMicroHabits: [mockMicroHabit],
    }, now);

    assert.equal(decision.hasActivePass, true);
    assert.equal(decision.mandatoryFrictionSeconds, 0);
    assert.equal(decision.breathingPattern.cycles, 0);
    assert.equal(decision.recommendedHabit, null);
  });

  it('TC-DOP-05: expired or depleted Dopamine Pass enforces full resonant breathing delay', () => {
    const now = new Date('2026-11-27T22:30:00Z');
    const expiredPass: DopaminePassToken = {
      id: 'dp_expired',
      userId: 'user_1',
      targetAppId: 'test_instagram',
      targetAppName: 'Instagram',
      grantedMinutes: 15,
      remainingMinutes: 10,
      earnedFromHabitId: 'swap_pushups',
      habitTitle: '10 Pushups',
      issuedAt: '2026-11-27T21:55:00Z',
      expiresAt: '2026-11-27T22:10:00Z', // Expired 20 mins ago
      isActive: true,
    };

    const decision = evaluateInterception({
      target: mockTarget,
      dailyOpenCountToday: 0,
      activePass: expiredPass,
      recommendedMicroHabits: [mockMicroHabit],
    }, now);

    assert.equal(decision.hasActivePass, false);
    assert.equal(decision.mandatoryFrictionSeconds, 5.7);
    assert.equal(decision.breathingPattern.cycles, 1);
    assert.deepEqual(decision.recommendedHabit, mockMicroHabit);
  });

  it('TC-DOP-06: Premack Habit Swap mints a valid pass with exact duration and expiration', () => {
    const now = new Date('2026-11-27T22:00:00Z');
    const pass = mintDopaminePass('user_42', { id: 'test_instagram', name: 'Instagram' }, mockMicroHabit, now);

    assert.equal(pass.userId, 'user_42');
    assert.equal(pass.targetAppId, 'test_instagram');
    assert.equal(pass.grantedMinutes, 20);
    assert.equal(pass.remainingMinutes, 20);
    assert.equal(pass.earnedFromHabitId, 'swap_pushups');
    assert.equal(pass.isActive, true);
    assert.equal(pass.expiresAt, new Date(now.getTime() + 20 * 60 * 1000).toISOString());

    // Valid check
    assert.equal(hasValidActivePass(pass, 'test_instagram', now), true);
    // Mismatched target
    assert.equal(hasValidActivePass(pass, 'tiktok', now), false);
  });

  it('TC-DOP-07: consuming pass decrements balance and deactivates upon depletion or expiry', () => {
    const now = new Date('2026-11-27T22:00:00Z');
    const pass = mintDopaminePass('user_42', { id: 'test_instagram', name: 'Instagram' }, mockMicroHabit, now);

    // Consume 8 minutes
    const consumed1 = consumeDopaminePass(pass, 8, now);
    assert.equal(consumed1.remainingMinutes, 12);
    assert.equal(consumed1.isActive, true);

    // Consume remaining 12 minutes
    const consumed2 = consumeDopaminePass(consumed1, 15, now);
    assert.equal(consumed2.remainingMinutes, 0);
    assert.equal(consumed2.isActive, false);

    // Consume with time past expiration
    const pastExpiry = new Date(now.getTime() + 30 * 60 * 1000);
    const expiredConsume = consumeDopaminePass(consumed1, 2, pastExpiry);
    assert.equal(expiredConsume.isActive, false);
  });

  it('TC-DOP-08: computes Cost-of-Distraction equivalent metrics translating doomscroll into life gains', () => {
    const logs: InterceptionLogEntry[] = [
      { outcome: 'resisted_and_closed', frictionSecondsElapsed: 5.7, estimatedMinutesSaved: 20 },
      { outcome: 'resisted_and_closed', frictionSecondsElapsed: 7.7, estimatedMinutesSaved: 20 },
      { outcome: 'swapped_for_habit', frictionSecondsElapsed: 4.0, estimatedMinutesSaved: 20, swappedHabitId: 'swap_pushups' },
      { outcome: 'opened_after_friction', frictionSecondsElapsed: 15.0, estimatedMinutesSaved: 0 },
      { outcome: 'emergency_bypassed', frictionSecondsElapsed: 1.0, estimatedMinutesSaved: 0 },
    ];

    const metrics = computeCostOfDistraction(logs);
    assert.equal(metrics.totalInterventionsCount, 5);
    assert.equal(metrics.successfulResistCount, 2);
    assert.equal(metrics.habitsSwappedCount, 1);
    assert.equal(metrics.openedAfterFrictionCount, 1);
    assert.equal(metrics.emergencyBypassedCount, 1);
    assert.equal(metrics.minutesSavedEstimated, 60); // 20 + 20 + 20
    assert.equal(metrics.deepWorkHoursEstimated, 1.0); // 60 / 60
    assert.equal(metrics.workoutsEquivalentEstimated, 2.0); // 60 / 30
    assert.equal(metrics.booksEquivalentEstimated, 0.3); // 60 / 240 = 0.25 -> 0.3
    assert.equal(metrics.resistedPercentage, 60); // (2 + 1) / 5 = 60%
  });

  it('TC-DOP-09: resonant breathing cycles scale correctly with calculated friction time (0.1 Hz)', () => {
    // 5.7s -> 1 cycle (10s)
    const context1 = {
      target: mockTarget,
      dailyOpenCountToday: 0,
      recommendedMicroHabits: [mockMicroHabit],
    };
    const decision1 = evaluateInterception(context1);
    assert.equal(decision1.breathingPattern.cycles, 1);
    assert.equal(decision1.breathingPattern.frequencyHz, 0.1);

    // 25.0s -> 3 cycles (ceil(25/10) = 3)
    const context2 = {
      target: { ...mockTarget, baseFrictionSeconds: 25.0 },
      dailyOpenCountToday: 0,
      recommendedMicroHabits: [mockMicroHabit],
    };
    const decision2 = evaluateInterception(context2);
    assert.equal(decision2.breathingPattern.cycles, 3);
  });

  it('TC-DOP-10: prebuilt library contains curated distraction targets and micro-habit options', () => {
    const targets = getPrebuiltInterceptionTargets();
    assert.ok(targets.length >= 5);
    assert.ok(targets.some(t => t.id === 'target_instagram'));
    assert.ok(targets.some(t => t.id === 'target_tiktok'));

    const swaps = getPrebuiltMicroHabitSwaps();
    assert.ok(swaps.length >= 5);
    assert.ok(swaps.some(s => s.habitId === 'swap_hydrate_300ml'));
    assert.ok(swaps.some(s => s.habitId === 'swap_10_pushups'));
  });
});
