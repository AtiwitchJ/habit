// packages/core/test/behavioralBarometer.test.ts
// Unit Tests for Sprint 44: Behavioral Barometer, Root-Cause Failure Attribution & Cognitive Reframing Engine

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBarometerEntry,
  calculateBarometerMetrics,
  generateTailoredIntervention,
  getCognitiveReframePrompt,
  getSampleBarometerHistory,
  BOTTLENECK_CATALOG,
  REST_EXCUSE_CATALOG,
  type BarometerEntry,
  type RootCauseBottleneck,
} from '../src/behavioralBarometer.ts';

describe('Sprint 44: Behavioral Barometer & Root-Cause CBT Engine', () => {
  it('defines comprehensive catalog of bottlenecks and rest excuses', () => {
    assert.equal(Object.keys(BOTTLENECK_CATALOG).length, 6);
    assert.ok(BOTTLENECK_CATALOG.energy_depletion);
    assert.ok(BOTTLENECK_CATALOG.time_compression);
    assert.ok(BOTTLENECK_CATALOG.environment_friction);
    assert.ok(BOTTLENECK_CATALOG.cognitive_overload);
    assert.ok(BOTTLENECK_CATALOG.emotional_resistance);
    assert.ok(BOTTLENECK_CATALOG.social_sabotage);

    assert.equal(Object.keys(REST_EXCUSE_CATALOG).length, 5);
    assert.ok(REST_EXCUSE_CATALOG.intentional_rest_day.protectsStreak);
    assert.ok(REST_EXCUSE_CATALOG.illness_or_injury.protectsStreak);
  });

  it('creates valid barometer entry for success', () => {
    const entry = createBarometerEntry({
      habitId: 'habit-water',
      date: '2026-11-27',
      status: 'success',
      perceivedEffort: 2,
    });

    assert.equal(entry.habitId, 'habit-water');
    assert.equal(entry.date, '2026-11-27');
    assert.equal(entry.status, 'success');
    assert.equal(entry.perceivedEffort, 2);
    assert.equal(entry.rootCause, undefined);
    assert.equal(entry.excuseCategory, undefined);
    assert.equal(entry.cognitiveReframe, undefined);
    assert.ok(entry.id.startsWith('baro_'));
  });

  it('attaches automatic CBT cognitive reframe on friction slips', () => {
    const entry = createBarometerEntry({
      habitId: 'habit-run',
      date: '2026-11-27',
      status: 'friction_slip',
      rootCause: 'environment_friction',
      userReflection: 'หาหูฟังไม่เจอ รองเท้าเปียกฝน',
      nextActionAdjustment: 'วางรองเท้าคู่สำรองไว้ในตู้แห้ง',
    });

    assert.equal(entry.status, 'friction_slip');
    assert.equal(entry.rootCause, 'environment_friction');
    assert.ok(entry.cognitiveReframe?.includes('20 วินาที'));
    assert.equal(entry.nextActionAdjustment, 'วางรองเท้าคู่สำรองไว้ในตู้แห้ง');
  });

  it('supports legitimate rest days with streak protection excuse', () => {
    const entry = createBarometerEntry({
      habitId: 'habit-weights',
      date: '2026-11-27',
      status: 'rest_skip',
      excuseCategory: 'intentional_rest_day',
      userReflection: 'พักฟื้นกล้ามเนื้อขาหลังเล่นหนักเมื่อวาน',
    });

    assert.equal(entry.status, 'rest_skip');
    assert.equal(entry.excuseCategory, 'intentional_rest_day');
    assert.equal(entry.rootCause, undefined);
    assert.equal(entry.cognitiveReframe, undefined);
  });

  it('validates date format and required habitId', () => {
    assert.throws(() => {
      createBarometerEntry({
        habitId: '',
        date: '2026-11-27',
        status: 'success',
      });
    }, /habitId is required/);

    assert.throws(() => {
      createBarometerEntry({
        habitId: 'habit-1',
        date: 'invalid-date',
        status: 'success',
      });
    }, /date must be valid YYYY-MM-DD/);
  });

  it('handles empty entries gracefully in metrics computation', () => {
    const metrics = calculateBarometerMetrics([]);
    assert.equal(metrics.totalLoggedDays, 0);
    assert.equal(metrics.successCount, 0);
    assert.equal(metrics.frictionSlipCount, 0);
    assert.equal(metrics.successRate, 0);
    assert.equal(metrics.dominantBottleneck, null);
    assert.equal(metrics.frictionVulnerabilityScore, 0);
    assert.equal(metrics.restIntegrityScore, 100);
  });

  it('calculates accurate Pareto distribution of root causes', () => {
    const entries: BarometerEntry[] = [
      createBarometerEntry({ habitId: 'h1', date: '2026-11-20', status: 'success' }),
      createBarometerEntry({ habitId: 'h1', date: '2026-11-21', status: 'success' }),
      createBarometerEntry({ habitId: 'h1', date: '2026-11-22', status: 'rest_skip', excuseCategory: 'intentional_rest_day' }),
      createBarometerEntry({ habitId: 'h1', date: '2026-11-23', status: 'friction_slip', rootCause: 'time_compression' }),
      createBarometerEntry({ habitId: 'h1', date: '2026-11-24', status: 'friction_slip', rootCause: 'time_compression' }),
      createBarometerEntry({ habitId: 'h1', date: '2026-11-25', status: 'friction_slip', rootCause: 'energy_depletion' }),
      createBarometerEntry({ habitId: 'h1', date: '2026-11-26', status: 'partial_step' }),
    ];

    const metrics = calculateBarometerMetrics(entries);

    assert.equal(metrics.totalLoggedDays, 7);
    assert.equal(metrics.successCount, 2);
    assert.equal(metrics.restSkipCount, 1);
    assert.equal(metrics.frictionSlipCount, 3);
    assert.equal(metrics.partialCount, 1);

    // Dominant bottleneck should be time_compression (2 out of 3 slips = 67%)
    assert.equal(metrics.dominantBottleneck, 'time_compression');
    assert.equal(metrics.bottleneckBreakdown.time_compression.count, 2);
    assert.equal(metrics.bottleneckBreakdown.time_compression.percentage, 67);
    assert.equal(metrics.bottleneckBreakdown.energy_depletion.count, 1);
    assert.equal(metrics.bottleneckBreakdown.energy_depletion.percentage, 33);

    // Active days = 7 - 1 = 6. Success rate = 2 / 6 = 0.33
    assert.equal(metrics.successRate, 0.33);

    // FVS = 3/7 * 100 = 43
    assert.equal(metrics.frictionVulnerabilityScore, 43);

    // Tailored intervention recommends environmental/scheduling buffer
    assert.ok(metrics.suggestedIntervention.includes('เวลาบีบคั้น'));
    assert.equal(metrics.interventionCategory, 'environmental');
  });

  it('evaluates rest integrity and flags burnout hazard when 0% rest over 14 days', () => {
    const straightSuccesses: BarometerEntry[] = [];
    for (let i = 1; i <= 15; i++) {
      straightSuccesses.push(
        createBarometerEntry({
          habitId: 'h-intense',
          date: `2026-11-${i.toString().padStart(2, '0')}`,
          status: 'success',
        })
      );
    }

    const metrics = calculateBarometerMetrics(straightSuccesses);
    assert.equal(metrics.totalLoggedDays, 15);
    assert.equal(metrics.restSkipCount, 0);
    assert.equal(metrics.restIntegrityScore, 65); // Burnout warning threshold
  });

  it('generates specific tailored interventions for each bottleneck type', () => {
    const testCases: RootCauseBottleneck[] = [
      'energy_depletion',
      'time_compression',
      'environment_friction',
      'cognitive_overload',
      'emotional_resistance',
      'social_sabotage',
    ];

    for (const bottleneck of testCases) {
      const res = generateTailoredIntervention(bottleneck, {
        fvs: 50,
        successRate: 0.5,
        frictionSlipCount: 3,
        total: 6,
      });
      assert.ok(res.intervention.length > 20);
      assert.ok(['environmental', 'cognitive', 'pacing', 'social'].includes(res.category));

      const prompt = getCognitiveReframePrompt(bottleneck);
      assert.ok(prompt.length > 10);
    }
  });

  it('seeds rich sample barometer history without errors', () => {
    const history = getSampleBarometerHistory('sample-habit-123');
    assert.ok(history.length >= 8);
    const metrics = calculateBarometerMetrics(history);
    assert.ok(metrics.totalLoggedDays >= 8);
    assert.ok(metrics.dominantBottleneck !== null);
  });
});
