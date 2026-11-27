import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectSensorAnomalies,
  deduplicateTelemetryStream,
  aggregateMetricValue,
  calculateConfidenceScore,
  evaluateTelemetryVerification,
  generateReceiptProofHash,
  generateProofReceipt,
  createSampleTelemetryPayload,
  formatTelemetryReceiptMarkdown,
  DEFAULT_SENSOR_TRUST_PROFILES,
  type TelemetrySample,
  type SensorTrustProfile,
} from '../src/passiveTelemetry.ts';

describe('Sprint 50: Ambient Passive Telemetry & Zero-Friction Sensor Verification', () => {
  it('1. Detects sensor anomalies: clock inversion, negative values, and vehicle vibration cadence', () => {
    const anomalousSamples: TelemetrySample[] = [
      {
        id: 'anomaly_inverted',
        source: 'web_sensor',
        deviceId: 'device_01',
        metricKey: 'steps',
        value: 100,
        unit: 'count',
        startTimestamp: '2026-11-28T10:00:00.000Z',
        endTimestamp: '2026-11-28T09:50:00.000Z', // Inverted clock!
      },
      {
        id: 'anomaly_negative',
        source: 'iot_webhook',
        deviceId: 'scale_01',
        metricKey: 'weight_kg',
        value: -65.5, // Negative value!
        unit: 'kg',
        startTimestamp: '2026-11-28T08:00:00.000Z',
        endTimestamp: '2026-11-28T08:01:00.000Z',
      },
      {
        id: 'anomaly_vehicle_vibration',
        source: 'health_connect',
        deviceId: 'phone_dashboard',
        metricKey: 'steps',
        value: 2000,
        unit: 'count',
        startTimestamp: '2026-11-28T14:00:00.000Z',
        endTimestamp: '2026-11-28T14:01:00.000Z', // 2000 steps in 60s = 33.3 steps/s!
      },
      {
        id: 'anomaly_extreme_hydration',
        source: 'iot_webhook',
        deviceId: 'bottle_01',
        metricKey: 'hydration_ml',
        value: 8000, // 8 liters in one gulp
        unit: 'ml',
        startTimestamp: '2026-11-28T15:00:00.000Z',
        endTimestamp: '2026-11-28T15:01:00.000Z',
      },
    ];

    const anomalies = detectSensorAnomalies(anomalousSamples);
    assert.equal(anomalies.length, 4);
    assert.equal(anomalies[0].reason, 'inverted_timestamps');
    assert.equal(anomalies[1].reason, 'negative_value');
    assert.equal(anomalies[2].reason, 'impossible_rate');
    assert.equal(anomalies[3].reason, 'extreme_outlier');
  });

  it('2. Multi-device stream deduplication prevents double-counting between smartwatch and phone', () => {
    // Both Apple Watch and iPhone recording steps during the same walk
    const overlappingStream: TelemetrySample[] = [
      {
        id: 'watch_walk',
        source: 'wearable_sync',
        deviceId: 'apple_watch',
        metricKey: 'steps',
        value: 3500,
        unit: 'count',
        startTimestamp: '2026-11-28T07:00:00.000Z',
        endTimestamp: '2026-11-28T07:45:00.000Z',
      },
      {
        id: 'phone_walk_duplicate',
        source: 'apple_health',
        deviceId: 'iphone_pocket',
        metricKey: 'steps',
        value: 3300,
        unit: 'count',
        startTimestamp: '2026-11-28T07:02:00.000Z',
        endTimestamp: '2026-11-28T07:44:00.000Z',
      },
      {
        id: 'phone_afternoon_solo',
        source: 'apple_health',
        deviceId: 'iphone_pocket',
        metricKey: 'steps',
        value: 1200,
        unit: 'count',
        startTimestamp: '2026-11-28T13:00:00.000Z',
        endTimestamp: '2026-11-28T13:20:00.000Z',
      },
    ];

    const result = deduplicateTelemetryStream(overlappingStream);

    // Raw sum would be 3500 + 3300 + 1200 = 8000
    // Deduplicated sum should be 3500 (watch wins walk) + 1200 (phone solo) = 4700
    assert.equal(result.droppedOverlapCount, 1);
    assert.equal(result.deduplicatedSamples.length, 2);
    assert.equal(result.deduplicatedSavings, 3300);

    const dedupSum = result.deduplicatedSamples.reduce((sum, s) => sum + s.value, 0);
    assert.equal(dedupSum, 4700);
  });

  it('3. Metric aggregations support all 4 behavioral archetypes correctly', () => {
    // A. Cumulative (steps)
    const stepsSamples: TelemetrySample[] = [
      {
        id: 's1',
        source: 'apple_health',
        deviceId: 'd1',
        metricKey: 'steps',
        value: 4000,
        unit: 'count',
        startTimestamp: '2026-11-28T08:00:00Z',
        endTimestamp: '2026-11-28T09:00:00Z',
      },
      {
        id: 's2',
        source: 'apple_health',
        deviceId: 'd1',
        metricKey: 'steps',
        value: 6500,
        unit: 'count',
        startTimestamp: '2026-11-28T17:00:00Z',
        endTimestamp: '2026-11-28T18:00:00Z',
      },
    ];
    assert.equal(aggregateMetricValue(stepsSamples, 'cumulative'), 10500);

    // B. Duration (sleep minutes)
    const sleepSamples: TelemetrySample[] = [
      {
        id: 'sl1',
        source: 'wearable_sync',
        deviceId: 'oura',
        metricKey: 'sleep_minutes',
        value: 120,
        unit: 'minutes',
        startTimestamp: '2026-11-28T01:00:00Z',
        endTimestamp: '2026-11-28T03:00:00Z',
      },
      {
        id: 'sl2',
        source: 'wearable_sync',
        deviceId: 'oura',
        metricKey: 'sleep_minutes',
        value: 360,
        unit: 'minutes',
        startTimestamp: '2026-11-28T03:00:00Z',
        endTimestamp: '2026-11-28T09:00:00Z',
      },
    ];
    assert.equal(aggregateMetricValue(sleepSamples, 'duration'), 480);

    // C. Instantaneous Threshold (resting heart rate - latest reading wins)
    const rhrSamples: TelemetrySample[] = [
      {
        id: 'rhr1',
        source: 'wearable_sync',
        deviceId: 'watch',
        metricKey: 'rhr',
        value: 62,
        unit: 'bpm',
        startTimestamp: '2026-11-28T06:00:00Z',
        endTimestamp: '2026-11-28T06:01:00Z',
      },
      {
        id: 'rhr2',
        source: 'wearable_sync',
        deviceId: 'watch',
        metricKey: 'rhr',
        value: 57,
        unit: 'bpm',
        startTimestamp: '2026-11-28T11:00:00Z',
        endTimestamp: '2026-11-28T11:01:00Z',
      },
    ];
    assert.equal(aggregateMetricValue(rhrSamples, 'threshold_instant'), 57);

    // D. Negative Ceiling (screen time)
    const screenSamples: TelemetrySample[] = [
      {
        id: 'sc1',
        source: 'apple_health',
        deviceId: 'phone',
        metricKey: 'screen_time',
        value: 50,
        unit: 'minutes',
        startTimestamp: '2026-11-28T10:00:00Z',
        endTimestamp: '2026-11-28T12:00:00Z',
      },
      {
        id: 'sc2',
        source: 'apple_health',
        deviceId: 'phone',
        metricKey: 'screen_time',
        value: 40,
        unit: 'minutes',
        startTimestamp: '2026-11-28T18:00:00Z',
        endTimestamp: '2026-11-28T19:00:00Z',
      },
    ];
    assert.equal(aggregateMetricValue(screenSamples, 'negative_ceiling'), 90);
  });

  it('4. Multi-source corroboration yields higher confidence score with bonus', () => {
    const singleSourceSamples: TelemetrySample[] = [
      {
        id: 's1',
        source: 'web_sensor',
        deviceId: 'browser',
        metricKey: 'focus_time',
        value: 30,
        unit: 'minutes',
        startTimestamp: '2026-11-28T09:00:00Z',
        endTimestamp: '2026-11-28T09:30:00Z',
      },
    ];
    const singleScore = calculateConfidenceScore(singleSourceSamples);
    assert.equal(singleScore, 0.85);

    const multiSourceSamples: TelemetrySample[] = [
      {
        id: 's1',
        source: 'wearable_sync',
        deviceId: 'watch',
        metricKey: 'active_min',
        value: 30,
        unit: 'minutes',
        startTimestamp: '2026-11-28T09:00:00Z',
        endTimestamp: '2026-11-28T09:30:00Z',
      },
      {
        id: 's2',
        source: 'apple_health',
        deviceId: 'phone',
        metricKey: 'active_min',
        value: 20,
        unit: 'minutes',
        startTimestamp: '2026-11-28T14:00:00Z',
        endTimestamp: '2026-11-28T14:20:00Z',
      },
    ];
    const multiScore = calculateConfidenceScore(multiSourceSamples);
    // Base is ~0.965 + 0.05 bonus capped at 1.0 = 1.00
    assert.equal(multiScore, 1.0);
  });

  it('5. Tri-State Verification Gate triggers auto_completed for 10k steps walk benchmark', () => {
    const samples = createSampleTelemetryPayload('10k_steps_walk');
    const result = evaluateTelemetryVerification({
      habitId: 'habit_daily_steps',
      date: '2026-11-28',
      target: 10000,
      metricType: 'cumulative',
      samples,
    });

    // 3850 (watch) + 2400 (phone errands) + 4600 (watch run) = 10,850 (phone duplicate 3620 deduplicated)
    assert.equal(result.rawSum, 14470);
    assert.equal(result.deduplicatedValue, 10850);
    assert.equal(result.deduplicatedSavings, 3620);
    assert.equal(result.isSatisfied, true);
    assert.equal(result.verdict, 'auto_completed');
    assert.ok(result.confidenceScore >= 0.95);
  });

  it('6. Evaluates sleep staging benchmark and generates tamper-evident proof receipt', () => {
    const sleepSamples = createSampleTelemetryPayload('sleep_8h');
    const result = evaluateTelemetryVerification({
      habitId: 'habit_sleep_recovery',
      date: '2026-11-28',
      target: 480, // 8 hours = 480 mins
      metricType: 'duration',
      samples: sleepSamples,
    });

    assert.equal(result.deduplicatedValue, 490); // 110 + 125 + 255 = 490 mins
    assert.equal(result.isSatisfied, true);
    assert.equal(result.verdict, 'auto_completed');

    const receipt = generateProofReceipt(result);
    assert.ok(receipt.receiptId.startsWith('rcpt_'));
    assert.ok(receipt.proofHash.startsWith('vreceipt_'));
    assert.equal(receipt.edgePrivacyScrubbed, true);
    assert.equal(receipt.target, 480);
    assert.equal(receipt.achievedValue, 490);

    const markdown = formatTelemetryReceiptMarkdown(receipt);
    assert.ok(markdown.includes('[AUTO-VERIFIED]'));
    assert.ok(markdown.includes('Edge-Only Scrubbed'));
  });

  it('7. Negative ceiling habit honors limits and raises violation_warning when exceeded', () => {
    // Screen time under 120 mins target
    const compliantSamples = createSampleTelemetryPayload('screen_time_limit'); // 45 + 55 = 100 mins
    const compliantResult = evaluateTelemetryVerification({
      habitId: 'habit_screen_detox',
      date: '2026-11-28',
      target: 120,
      metricType: 'negative_ceiling',
      samples: compliantSamples,
    });

    assert.equal(compliantResult.isSatisfied, true);
    assert.equal(compliantResult.verdict, 'auto_completed');

    // Add extra binge session that pushes to 160 mins
    const violationSamples = [
      ...compliantSamples,
      {
        id: 'screen_binge',
        source: 'apple_health' as const,
        deviceId: 'iphone_16_pro',
        metricKey: 'screen_time_minutes',
        value: 60,
        unit: 'minutes',
        startTimestamp: '2026-11-28T22:00:00.000Z',
        endTimestamp: '2026-11-28T23:00:00.000Z',
      },
    ];

    const violationResult = evaluateTelemetryVerification({
      habitId: 'habit_screen_detox',
      date: '2026-11-28',
      target: 120,
      metricType: 'negative_ceiling',
      samples: violationSamples,
    });

    assert.equal(violationResult.isSatisfied, false);
    assert.equal(violationResult.verdict, 'violation_warning');
    assert.equal(violationResult.deduplicatedValue, 160);
  });

  it('8. Near-completion threshold triggers soft_suggestion for 1-tap confirmation', () => {
    const nearGoalSamples: TelemetrySample[] = [
      {
        id: 'water_s1',
        source: 'iot_webhook',
        deviceId: 'hidratespark',
        metricKey: 'hydration_ml',
        value: 1700, // 1700ml out of 2000ml goal (85%)
        unit: 'ml',
        startTimestamp: '2026-11-28T09:00:00Z',
        endTimestamp: '2026-11-28T17:00:00Z',
      },
    ];

    const result = evaluateTelemetryVerification({
      habitId: 'habit_hydration',
      date: '2026-11-28',
      target: 2000,
      metricType: 'cumulative',
      samples: nearGoalSamples,
    });

    assert.equal(result.isSatisfied, false);
    assert.equal(result.verdict, 'soft_suggestion');
    assert.equal(result.percentage, 85);
  });

  it('9. Deterministic proof hash produces reproducible signatures for audit trail', () => {
    const payload = 'habit_test|2026-11-28|steps|10000|10500|auto_completed|0.95|apple_health|2026-11-28T00:00:00.000Z';
    const hash1 = generateReceiptProofHash(payload);
    const hash2 = generateReceiptProofHash(payload);

    assert.equal(hash1, hash2);
    assert.ok(hash1.length > 10);
  });
});
