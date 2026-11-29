import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFrictionIndex,
  getFrictionTier,
  calculateFoggActionProbability,
  calculateSludgeImpulseDecay,
  evaluateFrictionAudit,
  getPrebuiltLaunchpadTemplates,
  getPrebuiltSludgeBarrierTemplates,
  getPrebuiltEnvironmentalCues,
  calculateEnvironmentalReadinessScore,
  computeFrictionOverview,
  executeLaunchpadIgnition,
  recordSludgeInterception,
  type FrictionAuditInput,
  type HabitLaunchpadConfig,
  type SludgeBarrierConfig,
  type EnvironmentalCuePrimingItem,
} from '../src/frictionInversion.ts';

describe('Sprint 63: Contextual Friction Inversion, Sludge Eradication & Choice Architecture Saliency Lattice', () => {
  it('1. should calculate Environmental Friction Index (FI) accurately and clamp within [0.10, 5.00]', () => {
    // Minimal friction input (1 step, lowest ambiguity, no clutter, arm's reach)
    const minInput: FrictionAuditInput = {
      habitId: 'habit_water',
      habitName: 'Drink Water',
      stepsCount: 1,
      cognitiveAmbiguity: 1,
      digitalClutterScore: 1,
      physicalProximityScore: 1,
    };
    const minFI = calculateFrictionIndex(minInput);
    assert.strictEqual(minFI, 1.0);
    assert.strictEqual(getFrictionTier(minFI), 'frictionless_flow');

    // High friction input (10 steps, highest ambiguity, maximum clutter, faraway)
    const maxInput: FrictionAuditInput = {
      habitId: 'habit_gym',
      habitName: 'Gym Workout',
      stepsCount: 10,
      cognitiveAmbiguity: 5,
      digitalClutterScore: 5,
      physicalProximityScore: 5,
    };
    const maxFI = calculateFrictionIndex(maxInput);
    assert.strictEqual(maxFI, 5.0);
    assert.strictEqual(getFrictionTier(maxFI), 'severe_sludge');

    // Moderate friction
    const midInput: FrictionAuditInput = {
      habitId: 'habit_study',
      habitName: 'Study Math',
      stepsCount: 4,
      cognitiveAmbiguity: 3,
      digitalClutterScore: 2,
      physicalProximityScore: 2,
    };
    const midFI = calculateFrictionIndex(midInput);
    assert.ok(midFI >= 2.0 && midFI <= 3.0);
    assert.strictEqual(getFrictionTier(midFI), 'moderate_drag');
  });

  it('2. should correctly classify all 4 friction severity tiers', () => {
    assert.strictEqual(getFrictionTier(0.8), 'frictionless_flow');
    assert.strictEqual(getFrictionTier(1.49), 'frictionless_flow');
    assert.strictEqual(getFrictionTier(1.5), 'moderate_drag');
    assert.strictEqual(getFrictionTier(2.79), 'moderate_drag');
    assert.strictEqual(getFrictionTier(2.8), 'high_resistance');
    assert.strictEqual(getFrictionTier(3.99), 'high_resistance');
    assert.strictEqual(getFrictionTier(4.0), 'severe_sludge');
    assert.strictEqual(getFrictionTier(5.0), 'severe_sludge');
  });

  it('3. should verify B.J. Fogg MAP Action Line Probability curves', () => {
    // Low motivation (2/10) with severe friction (4.5) -> low completion probability (< 25%)
    const lowProb = calculateFoggActionProbability(2, 4.5);
    assert.ok(lowProb < 0.25, `Expected lowProb < 0.25, got ${lowProb}`);

    // Same low motivation (2/10) with near-zero friction launchpad (1.05) -> high completion probability (> 60%)
    const boostedProb = calculateFoggActionProbability(2, 1.05);
    assert.ok(boostedProb > 0.60, `Expected boostedProb > 0.60, got ${boostedProb}`);
    assert.ok(boostedProb > lowProb, 'Launchpad must significantly increase completion probability');

    // High motivation (9/10) with low friction (1.2) -> near certainty (> 95%)
    const peakProb = calculateFoggActionProbability(9, 1.2);
    assert.ok(peakProb >= 0.95, `Expected peakProb >= 0.95, got ${peakProb}`);
  });

  it('4. should calculate Sludge Impulse Decay dynamics and defusal probability', () => {
    // 0s delay -> 0% defusal
    const zeroDelay = calculateSludgeImpulseDecay(0);
    assert.strictEqual(zeroDelay.decayRatio, 1.0);
    assert.strictEqual(zeroDelay.defusalProbability, 0.0);

    // 15s delay -> over 50% impulse defused
    const delay15 = calculateSludgeImpulseDecay(15);
    assert.ok(delay15.defusalProbability >= 0.50, `Expected defusal >= 50%, got ${delay15.defusalProbability}`);

    // 30s delay -> over 75% impulse defused
    const delay30 = calculateSludgeImpulseDecay(30);
    assert.ok(delay30.defusalProbability >= 0.75, `Expected defusal >= 75%, got ${delay30.defusalProbability}`);

    // 45s delay -> over 88% impulse defused
    const delay45 = calculateSludgeImpulseDecay(45);
    assert.ok(delay45.defusalProbability >= 0.88, `Expected defusal >= 88%, got ${delay45.defusalProbability}`);
  });

  it('5. should evaluate friction audit and generate contextual 20-second entry gates', () => {
    const readingAudit = evaluateFrictionAudit({
      habitId: 'h_read',
      habitName: 'Read 30 mins of book',
      stepsCount: 5,
      cognitiveAmbiguity: 2,
      digitalClutterScore: 3,
      physicalProximityScore: 3,
      currentMotivationLevel: 4,
    });

    assert.ok(readingAudit.frictionIndex > 2.0);
    assert.ok(readingAudit.frictionReductionPercentage > 50);
    assert.ok(readingAudit.suggestedEntryGate.includes('book'));
    assert.ok(readingAudit.suggestedEntryGateTh.includes('หนังสือ'));
    assert.ok(readingAudit.projectedActionProbabilityWithLaunchpad > readingAudit.actionProbability);

    const codingAudit = evaluateFrictionAudit({
      habitId: 'h_code',
      habitName: 'Code TypeScript Project',
      stepsCount: 7,
      cognitiveAmbiguity: 4,
      digitalClutterScore: 4,
      physicalProximityScore: 2,
    });
    assert.ok(codingAudit.suggestedEntryGate.includes('IDE') || codingAudit.suggestedEntryGate.includes('code'));
    assert.ok(codingAudit.suggestedEntryGateTh.includes('โค้ด'));
  });

  it('6. should provide rich pre-built templates for launchpads, sludge barriers, and cues', () => {
    const launchpads = getPrebuiltLaunchpadTemplates();
    assert.ok(launchpads.length >= 4);
    for (const lp of launchpads) {
      assert.ok(lp.id.startsWith('lp_'));
      assert.ok(lp.subTwentySecondGate.length > 5);
      assert.ok(lp.preStagedCues.length >= 2);
      assert.ok(lp.optimizedFrictionIndex < lp.originalFrictionIndex);
      assert.strictEqual(lp.isActive, true);
    }

    const sludgeBarriers = getPrebuiltSludgeBarrierTemplates();
    assert.ok(sludgeBarriers.length >= 3);
    for (const sb of sludgeBarriers) {
      assert.ok(sb.id.startsWith('sb_'));
      assert.ok(sb.delayDurationSeconds >= 15);
      assert.ok(sb.mindfulPassphrase);
      assert.ok(sb.redirectLaunchpadId);
      assert.strictEqual(sb.isActive, true);
    }

    const cues = getPrebuiltEnvironmentalCues();
    assert.ok(cues.length >= 5);
    const score = calculateEnvironmentalReadinessScore(cues);
    assert.ok(score >= 0 && score <= 100);
  });

  it('7. should execute Launchpad ignition and award Prana points', () => {
    const launchpad: HabitLaunchpadConfig = {
      id: 'lp_test',
      habitId: 'h_test',
      habitName: 'Test Habit',
      launchpadTitle: 'Test Launchpad',
      launchpadTitleTh: 'แท่นทดสอบ',
      subTwentySecondGate: 'Do 1 step in 5s',
      subTwentySecondGateTh: 'ทำขั้นตอนแรกใน 5 วิ',
      preStagedCues: ['Cue 1'],
      preStagedCuesTh: ['คิว 1'],
      originalFrictionIndex: 3.5,
      optimizedFrictionIndex: 1.1,
      isActive: true,
      launchesCount: 2,
    };

    const result = executeLaunchpadIgnition(launchpad);
    assert.strictEqual(result.updatedLaunchpad.launchesCount, 3);
    assert.ok(result.updatedLaunchpad.lastLaunchedAt);
    assert.strictEqual(result.pranaAwarded, 15);
  });

  it('8. should record Sludge Barrier interception and handle defusal state', () => {
    const barrier: SludgeBarrierConfig = {
      id: 'sb_test',
      targetViceOrDistraction: 'Social Media',
      targetViceOrDistractionTh: 'โซเชียลมีเดีย',
      barrierType: 'time_lock_delay',
      delayDurationSeconds: 20,
      isActive: true,
      interceptionsCount: 5,
      impulsesDefusedCount: 3,
    };

    // Defused case
    const defusedResult = recordSludgeInterception(barrier, true);
    assert.strictEqual(defusedResult.updatedBarrier.interceptionsCount, 6);
    assert.strictEqual(defusedResult.updatedBarrier.impulsesDefusedCount, 4);
    assert.strictEqual(defusedResult.pranaAwarded, 25);

    // Bypassed case
    const bypassedResult = recordSludgeInterception(barrier, false);
    assert.strictEqual(bypassedResult.updatedBarrier.interceptionsCount, 6);
    assert.strictEqual(bypassedResult.updatedBarrier.impulsesDefusedCount, 3);
    assert.strictEqual(bypassedResult.pranaAwarded, 5);
  });

  it('9. should compute complete friction overview accurately', () => {
    const audits = [
      evaluateFrictionAudit({
        habitId: 'h1',
        habitName: 'Hydration',
        stepsCount: 1,
        cognitiveAmbiguity: 1,
        digitalClutterScore: 1,
        physicalProximityScore: 1,
      }),
      evaluateFrictionAudit({
        habitId: 'h2',
        habitName: 'Intense Workout',
        stepsCount: 8,
        cognitiveAmbiguity: 4,
        digitalClutterScore: 4,
        physicalProximityScore: 4,
      }),
    ];

    const launchpads = getPrebuiltLaunchpadTemplates();
    const sludge = getPrebuiltSludgeBarrierTemplates();
    const cues = getPrebuiltEnvironmentalCues();

    const overview = computeFrictionOverview(audits, launchpads, sludge, cues);
    assert.strictEqual(overview.totalAudits, 2);
    assert.strictEqual(overview.frictionlessHabitsCount, 1);
    assert.strictEqual(overview.sludgeHabitsCount, 1);
    assert.strictEqual(overview.activeLaunchpadsCount, 4);
    assert.strictEqual(overview.activeSludgeBarriersCount, 3);
    assert.ok(overview.overallEnvironmentalReadinessScore > 0);
  });
});
