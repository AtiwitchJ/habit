import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExpectedReward,
  determineVariableSurgeTier,
  computeRPEDelta,
  updateRescorlaWagnerValue,
  calculateMonotonyIndex,
  calculatePDMG,
  determineMomentumStatus,
  createHabitRPEProfile,
  executeRPECompletionSession,
  generateAntiAnhedoniaPrescription,
  PREBUILT_MICRO_NOVELTIES,
  PREBUILT_EPIPHANY_RELICS,
} from '../src/phasicDopamineRPE.ts';

describe('Sprint 70: Phasic Dopamine Reward Prediction Error (RPE) & Habit Rescorla-Wagner Engine', () => {
  describe('1. Expected Reward V(s) Formulation', () => {
    it('should clamp base value within physiological bounds [10, 100]', () => {
      const low = calculateExpectedReward(5, 0, 0.5);
      const high = calculateExpectedReward(250, 0, 0.5);
      assert.ok(low >= 10, `Expected low to be at least 10, got ${low}`);
      assert.ok(high <= 95, `Expected high to be at most 95, got ${high}`);
    });

    it('should scale expected reward higher as streak and automaticity grow', () => {
      const vDay1 = calculateExpectedReward(50, 0, 0.1);
      const vDay30 = calculateExpectedReward(50, 30, 0.9);
      assert.ok(vDay30 > vDay1, `Expected Day 30 V(s) (${vDay30}) to exceed Day 1 (${vDay1})`);
    });
  });

  describe('2. Variable Ratio (VR) Surge Tier Deterministic Matrix', () => {
    it('should classify baseline tier for rolls below 0.45', () => {
      const res = determineVariableSurgeTier(0.30, 0);
      assert.equal(res.tier, 'baseline');
      assert.equal(res.multiplier, 1.00);
      assert.equal(res.isCriticalSurge, false);
    });

    it('should classify mild spark tier for rolls between 0.45 and 0.74', () => {
      const res = determineVariableSurgeTier(0.60, 0);
      assert.equal(res.tier, 'mild_spark');
      assert.equal(res.multiplier, 1.35);
      assert.equal(res.isCriticalSurge, false);
    });

    it('should classify golden surge tier for rolls between 0.75 and 0.93', () => {
      const res = determineVariableSurgeTier(0.80, 0);
      assert.equal(res.tier, 'golden_surge');
      assert.equal(res.multiplier, 2.00);
      assert.equal(res.isCriticalSurge, false);
    });

    it('should classify celestial jackpot for rolls >= 0.94 and trigger critical surge flag', () => {
      const res = determineVariableSurgeTier(0.97, 0);
      assert.equal(res.tier, 'celestial_jackpot');
      assert.equal(res.multiplier, 3.50);
      assert.equal(res.isCriticalSurge, true);
    });
  });

  describe('3. Reward Prediction Error (δ_RPE = R - V(s))', () => {
    it('should compute positive prediction error when reward exceeds expectation', () => {
      const delta = computeRPEDelta(100, 60);
      assert.equal(delta, 40);
    });

    it('should compute negative prediction error when reward falls short', () => {
      const delta = computeRPEDelta(40, 70);
      assert.equal(delta, -30);
    });

    it('should compute zero prediction error when reward exactly matches expectation (Anhedonia point)', () => {
      const delta = computeRPEDelta(65.5, 65.5);
      assert.equal(delta, 0);
    });
  });

  describe('4. Rescorla-Wagner Associative Learning Update', () => {
    it('should update associative value upward on positive prediction error', () => {
      const priorV = 50;
      const delta = +30;
      const alpha = 0.20;
      const updatedV = updateRescorlaWagnerValue(priorV, delta, alpha);
      assert.equal(updatedV, 56); // 50 + 0.20 * 30 = 56
    });

    it('should update associative value downward on negative prediction error', () => {
      const priorV = 60;
      const delta = -25;
      const alpha = 0.20;
      const updatedV = updateRescorlaWagnerValue(priorV, delta, alpha);
      assert.equal(updatedV, 55); // 60 + 0.20 * (-25) = 55
    });

    it('should respect boundary clamping [10, 100]', () => {
      const low = updateRescorlaWagnerValue(12, -50, 0.50);
      const high = updateRescorlaWagnerValue(95, +80, 0.50);
      assert.equal(low, 10);
      assert.equal(high, 100);
    });
  });

  describe('5. Monotony Index and Phasic Momentum Gauge (PDMG)', () => {
    it('should maintain low monotony during early honeymoon days', () => {
      const monotony = calculateMonotonyIndex(1, 2);
      assert.equal(monotony, 0.10);
    });

    it('should increase monotony when many days pass without micro-novelty', () => {
      const fresh = calculateMonotonyIndex(0, 20);
      const stale = calculateMonotonyIndex(14, 20);
      assert.ok(stale > fresh, `Expected stale (${stale}) to exceed fresh (${fresh})`);
      assert.ok(stale >= 0.70, `Expected stale monotony >= 0.70, got ${stale}`);
    });

    it('should calculate PDMG within [0.00, 1.00] and reward positive RPE history', () => {
      const lowPdmg = calculatePDMG([-20, -30], 0.80, 50, 0);
      const highPdmg = calculatePDMG([+30, +40, +50], 0.15, 50, 2);

      assert.ok(lowPdmg >= 0.00 && lowPdmg <= 1.00);
      assert.ok(highPdmg >= 0.00 && highPdmg <= 1.00);
      assert.ok(highPdmg > lowPdmg, `Expected high PDMG (${highPdmg}) > low PDMG (${lowPdmg})`);
    });

    it('should detect anhedonia danger status when PDMG drops below 0.35 or monotony is high', () => {
      const status = determineMomentumStatus(0.28, 0.82);
      assert.equal(status, 'anhedonia_danger');
    });

    it('should detect peak phasic flow when PDMG is high and monotony is low', () => {
      const status = determineMomentumStatus(0.85, 0.20);
      assert.equal(status, 'peak_phasic_flow');
    });
  });

  describe('6. Habit RPE Session Execution & Epiphany Relics', () => {
    it('should create default habit RPE profile cleanly', () => {
      const profile = createHabitRPEProfile('habit-1', 'วิ่งออกกำลังกายเช้า', 'Morning Run', 50, 5);
      assert.equal(profile.habitId, 'habit-1');
      assert.equal(profile.habitNameTh, 'วิ่งออกกำลังกายเช้า');
      assert.ok(profile.expectedValue >= 50);
      assert.equal(profile.unlockedRelics.length, 0);
    });

    it('should execute session with baseline roll and award standard prana', () => {
      const profile = createHabitRPEProfile('habit-1', 'อ่านหนังสือ', 'Reading', 50, 2);
      const { profile: updated, result } = executeRPECompletionSession({
        profile,
        manualRoll: 0.20, // Baseline roll
      });

      assert.equal(result.surgeTier, 'baseline');
      assert.equal(result.multiplier, 1.00);
      assert.equal(result.isCriticalSurge, false);
      assert.equal(updated.streakDays, 3);
      assert.equal(updated.totalSurgeEvents, 1);
    });

    it('should unlock Epiphany Relic on Celestial Jackpot roll', () => {
      const profile = createHabitRPEProfile('habit-2', 'ฝึกสมาธิลึก', 'Deep Meditation', 50, 10);
      const { profile: updated, result } = executeRPECompletionSession({
        profile,
        manualRoll: 0.98, // Celestial Jackpot roll
      });

      assert.equal(result.surgeTier, 'celestial_jackpot');
      assert.equal(result.isCriticalSurge, true);
      assert.ok(result.rpeDelta > 0, `Expected positive RPE delta, got ${result.rpeDelta}`);
      assert.ok(result.epiphanyRelicUnlocked !== undefined, 'Expected relic to be unlocked');
      assert.equal(updated.unlockedRelics.length, 1);
      assert.equal(updated.criticalSurgesCount, 1);
    });

    it('should reset daysWithoutNovelty to 0 and boost multiplier when Micro-Novelty is applied', () => {
      const profile = createHabitRPEProfile('habit-3', 'เขียนโค้ด', 'Coding Routine', 50, 15);
      profile.daysWithoutNovelty = 10;
      profile.monotonyIndex = 0.75;

      const novelty = PREBUILT_MICRO_NOVELTIES[0]; // 40Hz Gamma Soundscape
      const { profile: updated, result } = executeRPECompletionSession({
        profile,
        microNovelty: novelty,
        manualRoll: 0.50, // Mild spark (1.35x) * 1.30x = ~1.76x
      });

      assert.equal(updated.daysWithoutNovelty, 0);
      assert.ok(updated.monotonyIndex < profile.monotonyIndex, 'Expected monotony index to decrease');
      assert.ok(result.multiplier > 1.35, `Expected multiplier > 1.35 with novelty, got ${result.multiplier}`);
      assert.equal(result.microNoveltyApplied?.id, novelty.id);
    });
  });

  describe('7. Anti-Anhedonia Diagnostic & Clinical Prescriptions', () => {
    it('should prescribe urgent micro-novelty intervention for anhedonia danger', () => {
      const profile = createHabitRPEProfile('h-dan', 'งานซ้ำซาก', 'Routine', 50, 35);
      profile.momentumStatus = 'anhedonia_danger';
      profile.currentPDMG = 0.25;
      profile.monotonyIndex = 0.85;

      const prescription = generateAntiAnhedoniaPrescription(profile);
      assert.equal(prescription.status, 'anhedonia_danger');
      assert.ok(prescription.riskLevelTh.includes('วิกฤต'));
      assert.ok(prescription.suggestedNovelties.length >= 2);
      assert.ok(prescription.recommendationTh.includes('Habit Anhedonia'));
    });

    it('should confirm peak phasic flow and praise dopamine momentum', () => {
      const profile = createHabitRPEProfile('h-flow', 'ดนตรีบำบัด', 'Music', 50, 20);
      profile.momentumStatus = 'peak_phasic_flow';
      profile.currentPDMG = 0.88;
      profile.monotonyIndex = 0.20;

      const prescription = generateAntiAnhedoniaPrescription(profile);
      assert.equal(prescription.status, 'peak_phasic_flow');
      assert.ok(prescription.recommendationTh.includes('โดพามีน'));
    });
  });
});
