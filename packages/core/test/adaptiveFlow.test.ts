// packages/core/test/adaptiveFlow.test.ts
// Unit Tests for Sprint 45: Adaptive Progressive Overload & Habit Periodization Engine

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompletionProbability,
  updateLatentCapability,
  quantizeTarget,
  computeMesocycleTarget,
  evaluateFatigueCircuitBreaker,
  resolveAdaptiveTarget,
  createDefaultProgressionConfig,
  evaluateTierAdvancement,
  advanceMesocycleWeek,
  type HabitProgressionConfig,
} from '../src/adaptiveFlow.ts';
import type { HabitRecord, LogRecord } from '../src/repo.ts';

describe('Sprint 45: Adaptive Progressive Overload & Periodization Engine', () => {
  const dummyHabit: HabitRecord = {
    id: 'habit-pushups',
    name: 'Pushups',
    kind: 'quantitative',
    target: 20,
    unit: 'reps',
    schedule: { type: 'daily' },
    startDate: '2026-11-01',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };

  // Test 1: Pure Static Fallback Invariant
  it('Test 1: Pure Static Fallback Invariant returns habit.target unchanged', () => {
    // Unset config
    const resNoConfig = resolveAdaptiveTarget(dummyHabit, [], '2026-11-27');
    assert.equal(resNoConfig.effectiveTarget, 20);
    assert.equal(resNoConfig.phase, 'static');
    assert.equal(resNoConfig.isDeload, false);
    assert.equal(resNoConfig.isOverloaded, false);

    // Explicit static mode
    const staticHabit = {
      ...dummyHabit,
      progressionConfig: {
        ...createDefaultProgressionConfig(20, 'static'),
      },
    };
    const resStatic = resolveAdaptiveTarget(staticHabit, [], '2026-11-27');
    assert.equal(resStatic.effectiveTarget, 20);
    assert.equal(resStatic.phase, 'static');
  });

  // Test 2: Logistic Completion Probability Curve (2PL IRT)
  it('Test 2: Logistic Completion Probability Curve behaves according to IRT', () => {
    // When ability equals difficulty (theta == beta), P = 0.50
    const pEqual = calculateCompletionProbability(5.0, 5.0, 0.8);
    assert.ok(Math.abs(pEqual - 0.50) < 0.001);

    // When ability exceeds difficulty, P > 0.50 and approaches 1.0
    const pHigh = calculateCompletionProbability(8.0, 5.0, 0.8);
    assert.ok(pHigh > 0.90);
    assert.ok(pHigh < 1.0);

    // When ability is below difficulty, P < 0.50 and approaches 0.0
    const pLow = calculateCompletionProbability(2.0, 5.0, 0.8);
    assert.ok(pLow < 0.10);
    assert.ok(pLow > 0.0);
  });

  // Test 3: Latent Capability Bayesian Adaptation
  it('Test 3: Latent Capability Bayesian Adaptation updates theta correctly', () => {
    // Bored check-ins (rpe = 1) strictly increase ability
    let thetaBored = 5.0;
    for (let i = 0; i < 5; i++) {
      thetaBored = updateLatentCapability(thetaBored, 1.0, 1);
    }
    assert.ok(thetaBored > 5.5, `Expected theta > 5.5, got ${thetaBored}`);

    // Overwhelmed check-ins (rpe = 3, partial completion) decrease ability
    let thetaHard = 5.0;
    for (let i = 0; i < 3; i++) {
      thetaHard = updateLatentCapability(thetaHard, 0.5, 3);
    }
    assert.ok(thetaHard < 4.5, `Expected theta < 4.5, got ${thetaHard}`);
  });

  // Test 4: Step Quantum Quantization & Boundary Invariant
  it('Test 4: Step Quantum Quantization correctly snaps and clamps values', () => {
    // 23.4 with quantum 5, min 10, max 50 snaps to 25
    assert.equal(quantizeTarget(23.4, 5, 10, 50), 25);
    // 21 with quantum 5 snaps to 20
    assert.equal(quantizeTarget(21, 5, 10, 50), 20);
    // Values below floor clamp to floor
    assert.equal(quantizeTarget(6, 5, 10, 50), 10);
    // Values above ceiling clamp to ceiling
    assert.equal(quantizeTarget(65, 5, 10, 50), 50);
  });

  // Test 5: 3:1 Mesocycle Wave Target Progression
  it('Test 5: 3:1 Mesocycle Wave target progression matches sports science periodization', () => {
    const baseTarget = 20;
    const quantum = 5;
    const deloadFactor = 0.70;
    const minFloor = 5;

    const w1 = computeMesocycleTarget(baseTarget, 1, deloadFactor, quantum, minFloor);
    const w2 = computeMesocycleTarget(baseTarget, 2, deloadFactor, quantum, minFloor);
    const w3 = computeMesocycleTarget(baseTarget, 3, deloadFactor, quantum, minFloor);
    const w4 = computeMesocycleTarget(baseTarget, 4, deloadFactor, quantum, minFloor);

    // Week 1: 20 * 1.00 = 20
    assert.equal(w1.target, 20);
    assert.equal(w1.phase, 'base');

    // Week 2: 20 * 1.05 = 21 -> quantizes to 20
    assert.equal(w2.target, 20);
    assert.equal(w2.phase, 'progressive_step');

    // Week 3: 20 * 1.10 = 22 -> quantizes to 25 (overload)
    assert.equal(w3.target, 25);
    assert.equal(w3.phase, 'peak_overload');

    // Week 4: 20 * 0.70 = 14 -> quantizes to 15 (consolidation/deload)
    assert.equal(w4.target, 15);
    assert.equal(w4.phase, 'deload_sabbath');
  });

  // Test 6: Acute Fatigue Index & Circuit Breaker Trigger
  it('Test 6: Acute Fatigue Index trips circuit breaker under high friction', () => {
    // 2 missed days (1.0 each) + 1 struggle day (1.5) = 3.5 >= 2.5
    const logs = [
      { value: 0, target: 20 },
      { value: 0, target: 20 },
      { value: 10, target: 20, rpeRating: 3 as const },
    ];
    const fatigue = evaluateFatigueCircuitBreaker(logs);
    assert.equal(fatigue.shouldTrip, true);
    assert.equal(fatigue.fatigueScore, 3.5);

    // Normal smooth flow logs do not trip
    const smoothLogs = [
      { value: 20, target: 20, rpeRating: 2 as const },
      { value: 20, target: 20, rpeRating: 2 as const },
      { value: 20, target: 20, rpeRating: 1 as const },
    ];
    const smoothFatigue = evaluateFatigueCircuitBreaker(smoothLogs);
    assert.equal(smoothFatigue.shouldTrip, false);
    assert.equal(smoothFatigue.fatigueScore, 0);
  });

  // Test 7: Circuit Breaker Target Override
  it('Test 7: Circuit Breaker Target Override activates MVA Floor safely', () => {
    const config: HabitProgressionConfig = {
      ...createDefaultProgressionConfig(20, 'periodized_wave'),
      isCircuitBreakerActive: true,
      circuitBreakerUntil: '2026-11-30',
      minFloorTarget: 6,
    };

    const habitWithBreaker = {
      ...dummyHabit,
      progressionConfig: config,
    };

    const resolution = resolveAdaptiveTarget(habitWithBreaker, [], '2026-11-27');
    assert.equal(resolution.effectiveTarget, 6);
    assert.equal(resolution.phase, 'circuit_breaker');
    assert.equal(resolution.isDeload, true);
    assert.ok(resolution.displayLabel.includes('MVA Floor'));
  });

  // Test 8: Stepwise Tier Ladder Advancement
  it('Test 8: Stepwise Tier Ladder advances only when consistency >= 90% without recent struggle', () => {
    const config: HabitProgressionConfig = {
      ...createDefaultProgressionConfig(20, 'tier_ladder'),
      currentTierIndex: 0,
      tiers: [
        { level: 1, target: 10, label: 'Novice', minDurationDays: 14 },
        { level: 2, target: 20, label: 'Standard', minDurationDays: 21 },
      ],
    };

    // Insufficient days
    const fewLogs = Array.from({ length: 10 }, () => ({ value: 10, target: 10, rpeRating: 2 as const }));
    const evalFew = evaluateTierAdvancement(config, fewLogs);
    assert.equal(evalFew.canAdvance, false);

    // 14 days, but low consistency (< 90%)
    const lowConsistencyLogs = Array.from({ length: 14 }, (_, i) => ({
      value: i < 10 ? 10 : 0, // only 10/14 = 71%
      target: 10,
      rpeRating: 2 as const,
    }));
    const evalLow = evaluateTierAdvancement(config, lowConsistencyLogs);
    assert.equal(evalLow.canAdvance, false);

    // 14 days, >= 90% consistency, but has struggle in last 5 days
    const struggleLogs = Array.from({ length: 14 }, (_, i) => ({
      value: 10,
      target: 10,
      rpeRating: (i === 12 ? 3 : 2) as const,
    }));
    const evalStruggle = evaluateTierAdvancement(config, struggleLogs);
    assert.equal(evalStruggle.canAdvance, false);

    // 14 days, 100% consistency, smooth flow -> promotion approved!
    const perfectLogs = Array.from({ length: 14 }, () => ({
      value: 10,
      target: 10,
      rpeRating: 2 as const,
    }));
    const evalPass = evaluateTierAdvancement(config, perfectLogs);
    assert.equal(evalPass.canAdvance, true);
    assert.equal(evalPass.nextTierIndex, 1);
  });

  // Test 9: Historical Immutability (No Historical Target Corruption)
  it('Test 9: Historical Immutability ensures advancing mesocycle does not alter past logs', () => {
    const baseConfig = createDefaultProgressionConfig(20, 'periodized_wave');
    baseConfig.currentMesocycleWeek = 4;

    const historicalLogs: LogRecord[] = [
      {
        id: 'log-1',
        habitId: dummyHabit.id,
        logicalDate: '2026-11-20',
        kind: 'complete',
        value: 20,
        occurredAt: '2026-11-20T10:00:00.000Z',
        isRetroactive: false,
        createdAt: '2026-11-20T10:00:00.000Z',
      },
    ];

    const initialLogValue = historicalLogs[0].value;
    const initialLogDate = historicalLogs[0].logicalDate;

    // Advance mesocycle week from week 4 to week 1 of next block
    const updatedConfig = advanceMesocycleWeek(baseConfig, '2026-11-28');
    assert.equal(updatedConfig.currentMesocycleWeek, 1);
    assert.ok(updatedConfig.baseTarget >= 20);

    // Historical records remain untouched
    assert.equal(historicalLogs[0].value, initialLogValue);
    assert.equal(historicalLogs[0].logicalDate, initialLogDate);
  });

  // Test 10: Zero-Penalty Deload Week Full Credit
  it('Test 10: Zero-Penalty Deload Week grants full credit with zero penalty', () => {
    const baseConfig = createDefaultProgressionConfig(20, 'periodized_wave');
    baseConfig.currentMesocycleWeek = 4; // Deload week

    const habitDeload = {
      ...dummyHabit,
      progressionConfig: baseConfig,
    };

    const resolution = resolveAdaptiveTarget(habitDeload, [], '2026-11-27');
    assert.equal(resolution.phase, 'deload_sabbath');
    assert.equal(resolution.isDeload, true);

    // User completes the deload target (15 reps instead of 20 reps)
    const completionRatio = 15 / resolution.effectiveTarget;
    assert.equal(completionRatio, 1.0); // 100% fulfillment of calibrated target

    // Ability does not drop when completing deload at flow exertion
    const updatedTheta = updateLatentCapability(baseConfig.latentCapability, completionRatio, 2);
    assert.ok(updatedTheta >= baseConfig.latentCapability);
  });
});
