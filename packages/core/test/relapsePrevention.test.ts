import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from '../src/logical-date.ts';
import {
  categorizeHourToBucket,
  extractDecimalHour,
  calculateBehavioralEntropy,
  calculateRelapseHazard,
  calculateMVA,
  getSocraticReframes,
  evaluateCircuitBreaker,
  type CheckinTimestampLog,
} from '../src/relapsePrevention.ts';
import type { HabitRule } from '../src/streak.ts';

describe('Relapse Prevention & Circuit Breaker Engine', () => {
  it('categorizes decimal hours into correct circadian buckets', () => {
    assert.equal(categorizeHourToBucket(7.5), 'morning'); // 07:30
    assert.equal(categorizeHourToBucket(10.99), 'morning');
    assert.equal(categorizeHourToBucket(11.0), 'midday');
    assert.equal(categorizeHourToBucket(15.25), 'midday'); // 15:15
    assert.equal(categorizeHourToBucket(17.0), 'evening');
    assert.equal(categorizeHourToBucket(21.75), 'evening');
    assert.equal(categorizeHourToBucket(22.0), 'night');
    assert.equal(categorizeHourToBucket(2.5), 'night'); // 02:30
    assert.equal(categorizeHourToBucket(26.0), 'night'); // modulo 24 = 2.0
  });

  it('extracts decimal fractional hour from ISO strings accurately', () => {
    // 08:30 -> 8.5
    const hour = extractDecimalHour('2026-11-27T08:30:00');
    assert.equal(Math.round(hour * 10) / 10, 8.5);

    // Invalid string fallback
    assert.equal(extractDecimalHour('invalid-date'), 9.0);
  });

  it('computes low entropy for stable morning habit and high entropy for scattered check-ins', () => {
    const today = '2026-11-27';

    // Stable habit: everyday at 07:15
    const stableLogs: CheckinTimestampLog[] = [
      { logicalDate: '2026-11-20', kind: 'complete', value: 1, occurredAt: '2026-11-20T07:15:00' },
      { logicalDate: '2026-11-21', kind: 'complete', value: 1, occurredAt: '2026-11-21T07:12:00' },
      { logicalDate: '2026-11-22', kind: 'complete', value: 1, occurredAt: '2026-11-22T07:20:00' },
      { logicalDate: '2026-11-23', kind: 'complete', value: 1, occurredAt: '2026-11-23T07:10:00' },
      { logicalDate: '2026-11-24', kind: 'complete', value: 1, occurredAt: '2026-11-24T07:18:00' },
      { logicalDate: '2026-11-25', kind: 'complete', value: 1, occurredAt: '2026-11-25T07:14:00' },
      { logicalDate: '2026-11-26', kind: 'complete', value: 1, occurredAt: '2026-11-26T07:15:00' },
    ];

    const stableProfile = calculateBehavioralEntropy(stableLogs, today, 14);
    assert.equal(stableProfile.dominantBucket, 'morning');
    assert.ok(stableProfile.normalizedEntropy <= 0.15, 'Stable check-ins must yield near-zero entropy');
    assert.equal(stableProfile.sampleCount, 7);

    // Chaotic habit: scattered across morning, midday, evening, night
    const chaoticLogs: CheckinTimestampLog[] = [
      { logicalDate: '2026-11-20', kind: 'complete', value: 1, occurredAt: '2026-11-20T07:00:00' },
      { logicalDate: '2026-11-21', kind: 'complete', value: 1, occurredAt: '2026-11-21T13:00:00' },
      { logicalDate: '2026-11-22', kind: 'complete', value: 1, occurredAt: '2026-11-22T19:00:00' },
      { logicalDate: '2026-11-23', kind: 'complete', value: 1, occurredAt: '2026-11-23T23:30:00' },
    ];

    const chaoticProfile = calculateBehavioralEntropy(chaoticLogs, today, 14);
    assert.ok(chaoticProfile.normalizedEntropy >= 0.85, 'Uniformly dispersed check-ins must yield high entropy');
  });

  it('detects latency drift when recent completions shift significantly later in the day', () => {
    const today = '2026-11-27';
    // Baseline: early morning (07:00). Recent 3 days: late evening (22:00)
    const logs: CheckinTimestampLog[] = [
      { logicalDate: '2026-11-20', kind: 'complete', value: 1, occurredAt: '2026-11-20T07:00:00' },
      { logicalDate: '2026-11-21', kind: 'complete', value: 1, occurredAt: '2026-11-21T07:00:00' },
      { logicalDate: '2026-11-22', kind: 'complete', value: 1, occurredAt: '2026-11-22T07:00:00' },
      { logicalDate: '2026-11-23', kind: 'complete', value: 1, occurredAt: '2026-11-23T07:00:00' },
      { logicalDate: '2026-11-24', kind: 'complete', value: 1, occurredAt: '2026-11-24T22:00:00' },
      { logicalDate: '2026-11-25', kind: 'complete', value: 1, occurredAt: '2026-11-25T22:00:00' },
      { logicalDate: '2026-11-26', kind: 'complete', value: 1, occurredAt: '2026-11-26T22:00:00' },
    ];

    const profile = calculateBehavioralEntropy(logs, today, 14);
    assert.ok(profile.latencyDriftHours > 3.0, `Expected latency drift > 3.0, got ${profile.latencyDriftHours}`);
  });

  it('calculates dynamic Minimum Viable Action (MVA) scaling', () => {
    const booleanRule: HabitRule = { startDate: '2026-11-01', target: 1, schedule: { type: 'daily' } };
    const mvaBool = calculateMVA('h1', booleanRule, 'ครั้ง');
    assert.equal(mvaBool.mvaTarget, 1);

    const quantRule: HabitRule = { startDate: '2026-11-01', target: 50, schedule: { type: 'daily' } };
    const mvaQuant = calculateMVA('h2', quantRule, 'pushups');
    // 15% of 50 = 7.5 -> Math.floor = 7
    assert.equal(mvaQuant.mvaTarget, 7);
    assert.ok(mvaQuant.instructions.includes('7 pushups'));
  });

  it('evaluates circuit breaker state machine transitions correctly', () => {
    const today = '2026-11-27';
    const rule: HabitRule = { startDate: '2026-11-01', target: 10, schedule: { type: 'daily' } };

    // Case 1: Healthy habit with strong consistency (30 days completed)
    const matureLogs: CheckinTimestampLog[] = [];
    for (let d = -30; d < 0; d++) {
      const date = addDays(today, d);
      matureLogs.push({
        logicalDate: date,
        kind: 'complete',
        value: 10,
        occurredAt: `${date}T08:00:00`,
      });
    }
    const matureRule: HabitRule = { startDate: '2026-10-01', target: 10, schedule: { type: 'daily' } };
    const evalHealthy = evaluateCircuitBreaker('h-health', matureRule, matureLogs, today, 'pages');
    assert.equal(evalHealthy.state, 'healthy');
    assert.equal(evalHealthy.effectiveTargetToday, 10);
    assert.equal(evalHealthy.streakProtected, true);

    // Case 2: Missed yesterday (2026-11-26) -> RECOVERY_STAGED ("Never Miss Twice")
    const recoveryLogs: CheckinTimestampLog[] = [
      { logicalDate: '2026-11-25', kind: 'complete', value: 10, occurredAt: '2026-11-25T08:00:00' },
      // 2026-11-26 is missing
    ];
    const evalRecovery = evaluateCircuitBreaker('h-recov', rule, recoveryLogs, today, 'pages');
    assert.equal(evalRecovery.state, 'recovery_staged');
    assert.equal(evalRecovery.shieldActive, true);
    assert.equal(evalRecovery.streakProtected, true);
    // Target is scaled down to MVA (15% of 10 = 1)
    assert.equal(evalRecovery.effectiveTargetToday, 1);

    // Case 3: Missed two consecutive days (2026-11-25 and 2026-11-26) -> COMPASSIONATE_RESET
    const resetLogs: CheckinTimestampLog[] = [
      { logicalDate: '2026-11-24', kind: 'complete', value: 10, occurredAt: '2026-11-24T08:00:00' },
      // 2026-11-25 and 2026-11-26 are both missing
    ];
    const evalReset = evaluateCircuitBreaker('h-reset', rule, resetLogs, today, 'pages');
    assert.equal(evalReset.state, 'compassionate_reset');
    assert.equal(evalReset.streakProtected, false);
    assert.equal(evalReset.effectiveTargetToday, 1); // target reset to MVA to easily rebuild momentum
  });

  it('provides comprehensive Socratic Cognitive Reframing guides', () => {
    const reframes = getSocraticReframes();
    assert.equal(reframes.length, 5);
    const fatigue = reframes.find((r) => r.category === 'energy_fatigue');
    assert.ok(fatigue);
    assert.ok(fatigue?.reframeTh.includes('สรีรวิทยา'));
  });
});
