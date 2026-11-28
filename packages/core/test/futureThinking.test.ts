import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateChronoEmpathyScore,
  calculateDefusedDiscountRate,
  calculatePerceivedFutureValue,
  calculateChronoXp,
  evaluateTimeCapsuleUnlocks,
  assessChronoEmpathy,
  simulateEftSession,
  createFutureSelfVignette,
  createTimeCapsuleMessage,
  getHorizonConfig,
  getTemporalDelayDays,
  getPrebuiltVignetteTemplates,
  type FutureSelfVignette,
  type TimeCapsuleMessage,
  type TemporalHorizon,
} from '../src/futureThinking.ts';

describe('Sprint 57: Episodic Future Thinking & Chrono-Avatar Projection Engine', () => {
  it('1. Temporal Horizon Metadata returns accurate delay days and configuration', () => {
    const h3m = getHorizonConfig('3_months');
    assert.equal(h3m.delayDays, 90);
    assert.equal(h3m.horizonYears, 0.25);
    assert.equal(h3m.xpBonus, 10);

    const h1y = getHorizonConfig('1_year');
    assert.equal(h1y.delayDays, 365);
    assert.equal(h1y.horizonYears, 1.0);
    assert.equal(h1y.xpBonus, 20);

    const h5y = getHorizonConfig('5_years');
    assert.equal(h5y.delayDays, 1825);
    assert.equal(h5y.horizonYears, 5.0);
    assert.equal(h5y.xpBonus, 35);

    const h10y = getHorizonConfig('10_years');
    assert.equal(h10y.delayDays, 3650);
    assert.equal(h10y.horizonYears, 10.0);
    assert.equal(h10y.xpBonus, 50);

    assert.equal(getTemporalDelayDays('5_years'), 1825);
  });

  it('2. calculateChronoEmpathyScore bounds, clamping and recency decay', () => {
    // Peak condition: vividness 10, 10 reflections, 0 days since last simulation
    const peakScore = calculateChronoEmpathyScore({
      avgVividness: 10,
      reflectionsInLast30Days: 10,
      daysSinceLastSimulation: 0,
    });
    assert.ok(peakScore >= 0.95 && peakScore <= 1.0, `Peak score should be ~1.0, got ${peakScore}`);

    // Minimum condition
    const lowScore = calculateChronoEmpathyScore({
      avgVividness: 1,
      reflectionsInLast30Days: 0,
      daysSinceLastSimulation: 90,
    });
    assert.ok(lowScore >= 0.0 && lowScore <= 0.15, `Low score should be small, got ${lowScore}`);

    // Moderate condition
    const modScore = calculateChronoEmpathyScore({
      avgVividness: 7,
      reflectionsInLast30Days: 5,
      daysSinceLastSimulation: 3,
    });
    assert.ok(modScore >= 0.5 && modScore <= 0.8, `Moderate score expected ~0.65, got ${modScore}`);

    // Clamping invariant: negative numbers or overflows don't break [0, 1]
    const clampedOver = calculateChronoEmpathyScore({
      avgVividness: 50,
      reflectionsInLast30Days: 100,
      daysSinceLastSimulation: -5,
    });
    assert.equal(clampedOver, 1.0);
  });

  it('3. calculateDefusedDiscountRate cuts k_eff by up to 50%', () => {
    const baseK = 0.1;

    // S_chrono = 0 -> k_eff = baseK
    const kZero = calculateDefusedDiscountRate(baseK, 0);
    assert.equal(kZero, 0.1);

    // S_chrono = 0.5 -> k_eff = 0.1 * (1 - 0.25) = 0.075
    const kHalf = calculateDefusedDiscountRate(baseK, 0.5);
    assert.equal(kHalf, 0.075);

    // S_chrono = 1.0 -> k_eff = 0.1 * (1 - 0.5) = 0.05
    const kMax = calculateDefusedDiscountRate(baseK, 1.0);
    assert.equal(kMax, 0.05);
  });

  it('4. calculatePerceivedFutureValue demonstrates dramatic subjective utility boost', () => {
    // Reward A = 1000, 1 Year delay (D = 365)
    // Standard V = 1000 / (1 + 0.1 * 365) = 1000 / 37.5 = 26.67
    // Defused with S_chrono = 1.0 (k_eff = 0.05) -> V = 1000 / (1 + 0.05 * 365) = 1000 / 19.25 = 51.95
    // Multiplier ~ 1.95x
    const res = calculatePerceivedFutureValue(1000, 365, 0.1, 1.0);
    assert.equal(res.standardValue, 26.67);
    assert.equal(res.defusedValue, 51.95);
    assert.ok(res.multiplier >= 1.9, `Expected multiplier >= 1.9x, got ${res.multiplier}`);
  });

  it('5. calculateChronoXp adds horizon bonus and scales with empathy score', () => {
    // Base 20, 1_year (+20 bonus)
    // S_chrono = 0 -> 20 * 1.0 + 20 = 40
    const xp0 = calculateChronoXp(20, '1_year', 0);
    assert.equal(xp0, 40);

    // S_chrono = 1.0 -> 20 * (1.0 + 0.75) + 20 = 35 + 20 = 55
    const xpMax = calculateChronoXp(20, '1_year', 1.0);
    assert.equal(xpMax, 55);

    // 10_years horizon (+50 bonus)
    const xp10y = calculateChronoXp(20, '10_years', 1.0);
    assert.equal(xp10y, 85);
  });

  it('6. evaluateTimeCapsuleUnlocks triggers on reaching streak target and preserves unlocked state', () => {
    const capsules: TimeCapsuleMessage[] = [
      createTimeCapsuleMessage({
        id: 'c1',
        habitId: 'h_read',
        unlockStreakTarget: 7,
        messageText: 'ยินดีด้วยที่อ่านหนังสือครบ 7 วัน!',
      }),
      createTimeCapsuleMessage({
        id: 'c2',
        habitId: 'h_gym',
        unlockStreakTarget: 30,
        messageText: '30 วันแห่งการออกกำลังกาย กล้ามเนื้อคุณจำได้แล้ว!',
      }),
    ];

    // Case A: Streak not reached
    const eval1 = evaluateTimeCapsuleUnlocks(capsules, { h_read: 5, h_gym: 12 });
    assert.equal(eval1.newlyUnlocked.length, 0);
    assert.equal(eval1.updatedCapsules[0].isUnlocked, false);

    // Case B: Streak reached for c1 (7 days)
    const eval2 = evaluateTimeCapsuleUnlocks(capsules, { h_read: 7, h_gym: 12 });
    assert.equal(eval2.newlyUnlocked.length, 1);
    assert.equal(eval2.newlyUnlocked[0].id, 'c1');
    assert.equal(eval2.updatedCapsules[0].isUnlocked, true);
    assert.ok(eval2.updatedCapsules[0].unlockedAt);

    // Case C: Already unlocked capsules are not re-triggered as newly unlocked
    const eval3 = evaluateTimeCapsuleUnlocks(eval2.updatedCapsules, { h_read: 10, h_gym: 12 });
    assert.equal(eval3.newlyUnlocked.length, 0);
    assert.equal(eval3.updatedCapsules[0].isUnlocked, true);
  });

  it('7. assessChronoEmpathy aggregates vignettes and returns proper continuityStatus', () => {
    const emptyAssessment = assessChronoEmpathy([], []);
    assert.equal(emptyAssessment.continuityStatus, 'severed');
    assert.equal(emptyAssessment.activeVignettesCount, 0);

    const v1 = createFutureSelfVignette({
      id: 'v1',
      horizon: '1_year',
      title: 'ตัวฉันที่มีสุขภาพแข็งแกร่ง',
      sensoryNarrative: 'ฉันวิ่ง 5 กม. ได้อย่างสบายใจและหายใจคล่อง',
      associatedHabitIds: ['h_run'],
      vividnessRating: 8,
    });
    v1.simulationCount = 4;
    v1.lastSimulatedDate = new Date().toISOString();

    const assessment = assessChronoEmpathy([v1], []);
    assert.equal(assessment.activeVignettesCount, 1);
    assert.ok(assessment.chronoEmpathyScore > 0.4);
    assert.ok(['emerging', 'resonant', 'transcendent'].includes(assessment.continuityStatus));
  });

  it('8. simulateEftSession updates simulation count, calculates XP, and checks capsules', () => {
    const vignette = createFutureSelfVignette({
      id: 'v_sim',
      horizon: '3_months',
      title: '3 เดือนข้างหน้า',
      sensoryNarrative: 'รู้สึกกระปรี้กระเปร่า มีพลังเต็มเปี่ยม',
      associatedHabitIds: ['h_meditate'],
      vividnessRating: 7,
    });

    const capsule = createTimeCapsuleMessage({
      id: 'cap_sim',
      habitId: 'h_meditate',
      unlockStreakTarget: 5,
      messageText: 'ครบ 5 วันแล้ว!',
    });

    const session = simulateEftSession(
      vignette,
      9, // high vividness
      [capsule],
      { h_meditate: 5 } // streak threshold reached!
    );

    assert.equal(session.updatedVignette.simulationCount, 1);
    assert.equal(session.updatedVignette.vividnessRating, 9);
    assert.ok(session.result.chronoXpAwarded > 0);
    assert.equal(session.result.newlyUnlockedCapsules.length, 1);
    assert.equal(session.allCapsules[0].isUnlocked, true);
  });

  it('9. Prebuilt templates cover all 4 horizons with rich sensory narratives', () => {
    const templates = getPrebuiltVignetteTemplates();
    assert.equal(templates.length, 4);

    const horizons: TemporalHorizon[] = ['3_months', '1_year', '5_years', '10_years'];
    for (const h of horizons) {
      const match = templates.find((t) => t.horizon === h);
      assert.ok(match, `Missing template for horizon ${h}`);
      assert.ok(match.narrative.length > 50, `Narrative should be rich and detailed for ${h}`);
      assert.ok(match.recommendedHabits.length > 0);
    }
  });

  it('10. Invariant: edge cases like negative streak and invalid inputs are safely handled', () => {
    const capsule = createTimeCapsuleMessage({
      id: 'c_neg',
      habitId: 'h_neg',
      unlockStreakTarget: 10,
      messageText: 'test',
    });

    const res = evaluateTimeCapsuleUnlocks([capsule], { h_neg: -10 });
    assert.equal(res.newlyUnlocked.length, 0);
    assert.equal(res.updatedCapsules[0].isUnlocked, false);

    // Negative baseXp in XP calculation is clamped to 0
    const zeroXp = calculateChronoXp(-50, '3_months', 0);
    assert.ok(zeroXp >= 0);
  });
});
