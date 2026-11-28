import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyDopamineTier,
  calculateDopamineToneIndex,
  calculateCravingDecay,
  calculateHedonicContrast,
  calculateFastingPranaReward,
  getEpistemicFastingProtocols,
  getCravingSiphonExercises,
  getSensoryContrastPrompts,
  createEpistemicFastingSession,
  tickFastingSession,
  completeFastingSession,
  createCravingSiphonSession,
  tickCravingSiphon,
  completeCravingSiphon,
  createSensoryContrastLog,
} from '../src/dopamineBaseline.ts';

describe('Sprint 62: Neurochemical Dopamine Resensitization & Hedonic Baseline Restoration Engine', () => {
  it('1. should classify dopamine tiers accurately based on DTI thresholds', () => {
    assert.strictEqual(classifyDopamineTier(0.25), 'trough_depleted');
    assert.strictEqual(classifyDopamineTier(0.34), 'trough_depleted');
    assert.strictEqual(classifyDopamineTier(0.35), 'recovering');
    assert.strictEqual(classifyDopamineTier(0.55), 'recovering');
    assert.strictEqual(classifyDopamineTier(0.60), 'recovering');
    assert.strictEqual(classifyDopamineTier(0.61), 'resensitized');
    assert.strictEqual(classifyDopamineTier(0.80), 'resensitized');
    assert.strictEqual(classifyDopamineTier(0.85), 'resensitized');
    assert.strictEqual(classifyDopamineTier(0.86), 'radiant_flow');
    assert.strictEqual(classifyDopamineTier(0.99), 'radiant_flow');
  });

  it('2. should calculate Dopamine Tone Index (DTI) accurately and clamp within [0.10, 1.00]', () => {
    // Standard baseline
    const normal = calculateDopamineToneIndex({
      restingTone: 0.7,
      troughDebtHours: 0,
      fastingMinutesToday: 0,
      cravingsSiphoned: 0,
    });
    // 0.45 * 0.7 + 0.35 * 1.0 + 0 = 0.315 + 0.35 = 0.665 -> 0.67
    assert.strictEqual(normal.dtiScore >= 0.65 && normal.dtiScore <= 0.68, true);
    assert.strictEqual(normal.tier, 'resensitized');

    // Heavy trough debt (doomscrolling)
    const depleted = calculateDopamineToneIndex({
      restingTone: 0.4,
      troughDebtHours: 8, // Exceeds 5h max debt
      fastingMinutesToday: 0,
      cravingsSiphoned: 0,
    });
    // 0.45 * 0.4 + 0.35 * 0 + 0 = 0.18
    assert.strictEqual(depleted.dtiScore <= 0.25, true);
    assert.strictEqual(depleted.tier, 'trough_depleted');
    assert.strictEqual(depleted.resensitizationTrend, 'depleted');

    // High recovery via epistemic fasting
    const recovered = calculateDopamineToneIndex({
      restingTone: 0.8,
      troughDebtHours: 1,
      fastingMinutesToday: 30, // Max fasting credit
      cravingsSiphoned: 4, // Max siphon credit
    });
    assert.strictEqual(recovered.dtiScore >= 0.80, true);
    assert.strictEqual(recovered.resensitizationTrend, 'improving');
  });

  it('3. should model acute craving exponential attenuation with >= 70% decay over 90-120 seconds', () => {
    const initialUrge = 9; // Severe acute craving
    const decay0s = calculateCravingDecay(initialUrge, 0, 1.0);
    assert.strictEqual(decay0s, 9);

    const decay45s = calculateCravingDecay(initialUrge, 45, 1.4);
    assert.strictEqual(decay45s < initialUrge, true);

    const decay90s = calculateCravingDecay(initialUrge, 90, 1.6);
    // At 90s with friction 1.6: 9 * exp(-0.023 * 90) / 1.3 = 9 * 0.126 / 1.3 = ~0.87
    assert.strictEqual(decay90s <= 2.5, true, 'Craving dropped from 9 to <= 2.5 in 90s');

    const decay120s = calculateCravingDecay(initialUrge, 120, 2.0);
    assert.strictEqual(decay120s <= 1.0, true, 'Craving decayed > 85% by 120s');
  });

  it('4. should compute Hedonic Contrast Multiplier correctly', () => {
    // When DTI is low (preDti 0.2), fasting creates high contrast enhancement
    const highContrast = calculateHedonicContrast(15, 0.2);
    // 1.0 + ln(2) * 0.8 = 1.0 + 0.693 * 0.8 = 1.55
    assert.strictEqual(highContrast >= 1.5, true);

    // Zero fasting duration yields base multiplier 1.0
    const noFasting = calculateHedonicContrast(0, 0.5);
    assert.strictEqual(noFasting, 1.0);

    // Already radiant baseline (preDti 1.0) yields base multiplier 1.0
    const radiant = calculateHedonicContrast(15, 1.0);
    assert.strictEqual(radiant, 1.0);
  });

  it('5. should provide rich standard libraries for protocols, siphon exercises, and prompts', () => {
    const protocols = getEpistemicFastingProtocols();
    assert.strictEqual(protocols.length >= 4, true, 'At least 4 fasting protocols');
    const micro = protocols.find((p) => p.durationMinutes === 3);
    assert.ok(micro, '3-minute micro-reset exists');
    assert.strictEqual(micro.sensoryMode, 'pure_silence');

    const exercises = getCravingSiphonExercises();
    assert.strictEqual(exercises.length >= 4, true, 'At least 4 siphon exercises');
    const sigh = exercises.find((e) => e.type === 'physiological_sigh');
    assert.ok(sigh, 'Physiological sigh exercise exists');
    assert.strictEqual(sigh.targetDurationSeconds, 45);

    const prompts = getSensoryContrastPrompts();
    assert.strictEqual(prompts.length >= 5, true, 'At least 5 sensory contrast prompts');
  });

  it('6. should manage Epistemic Fasting Session lifecycle: create, tick, and complete', () => {
    const session = createEpistemicFastingSession('fast-micro-reset-3', 0.4);
    assert.strictEqual(session.status, 'active');
    assert.strictEqual(session.durationMinutes, 3);
    assert.strictEqual(session.secondsElapsed, 0);
    assert.strictEqual(session.secondsRemaining, 180);
    assert.strictEqual(session.projectedDtiAfter > session.baselineDtiBefore, true);

    // Tick 60 seconds
    const ticked = tickFastingSession(session, 60);
    assert.strictEqual(ticked.secondsElapsed, 60);
    assert.strictEqual(ticked.secondsRemaining, 120);
    assert.strictEqual(ticked.status, 'active');

    // Complete remaining 120 seconds
    const fullyTicked = tickFastingSession(ticked, 120);
    assert.strictEqual(fullyTicked.status, 'completed');
    assert.strictEqual(fullyTicked.secondsRemaining, 0);

    // Complete session
    const currentState = calculateDopamineToneIndex({ restingTone: 0.6, troughDebtHours: 2 });
    const { session: completed, newDtiState, pranaAwarded } = completeFastingSession(
      fullyTicked,
      currentState,
      'รู้สึกสงบ สมองโล่งขึ้นมาก'
    );
    assert.strictEqual(completed.status, 'completed');
    assert.strictEqual(completed.sensoryNotes, 'รู้สึกสงบ สมองโล่งขึ้นมาก');
    assert.strictEqual(pranaAwarded >= 20, true);
    assert.strictEqual(newDtiState.fastingMinutesToday, currentState.fastingMinutesToday + 3);
  });

  it('7. should manage Craving Siphon Session lifecycle: create, tick, and complete with decay evaluation', () => {
    const session = createCravingSiphonSession('siphon-physiological-sigh', 8, 'อยากเปิด Reels ดูคลิปสั้น');
    assert.strictEqual(session.initialUrgeIntensity, 8);
    assert.strictEqual(session.triggerName, 'อยากเปิด Reels ดูคลิปสั้น');
    assert.strictEqual(session.isCompleted, false);

    // Tick 45 seconds (full duration of physiological sigh)
    const ticked = tickCravingSiphon(session, 45);
    assert.strictEqual(ticked.isCompleted, true);
    assert.strictEqual(ticked.decayPercentage > 50, true);

    const currentState = calculateDopamineToneIndex({ restingTone: 0.5, troughDebtHours: 1 });
    const { session: finalized, decayAchieved, newDtiState, pranaAwarded } = completeCravingSiphon(
      ticked,
      2, // Dropped from 8 to 2
      currentState
    );
    assert.strictEqual(finalized.isCompleted, true);
    assert.strictEqual(finalized.finalUrgeIntensity, 2);
    assert.strictEqual(decayAchieved, 75); // (8 - 2) / 8 = 75%
    assert.strictEqual(pranaAwarded, 20);
    assert.strictEqual(newDtiState.cravingsSiphonedCount, currentState.cravingsSiphonedCount + 1);
  });

  it('8. should create Sensory Contrast Log entries and link to habits', () => {
    const log = createSensoryContrastLog(
      'taste_hydration',
      'ดื่มน้ำเย็นช้าๆ ชื่นใจมาก',
      0.45,
      'habit-water-1'
    );
    assert.ok(log.id.startsWith('contrast-'));
    assert.strictEqual(log.stimulusCategory, 'taste_hydration');
    assert.strictEqual(log.description, 'ดื่มน้ำเย็นช้าๆ ชื่นใจมาก');
    assert.strictEqual(log.associatedHabitId, 'habit-water-1');
    assert.strictEqual(log.hedonicContrastScore >= 1.0, true);
  });

  it('9. should ensure mathematical robustness and safe fallback on extreme inputs', () => {
    const extremeDecay = calculateCravingDecay(0, 100);
    assert.strictEqual(extremeDecay, 0);

    const negativeDecay = calculateCravingDecay(-5, 50);
    assert.strictEqual(negativeDecay, 0);

    const zeroTimeDecay = calculateCravingDecay(8, -10);
    assert.strictEqual(zeroTimeDecay, 8);

    const clampedDti = calculateDopamineToneIndex({
      restingTone: -5,
      troughDebtHours: 999,
    });
    assert.strictEqual(clampedDti.dtiScore >= 0.10, true);

    const rewardAbandoned = calculateFastingPranaReward(10, 0.5, false);
    assert.strictEqual(rewardAbandoned, 2);
  });
});
