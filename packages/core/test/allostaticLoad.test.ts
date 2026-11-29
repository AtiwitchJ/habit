import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAllostaticLoadIndex,
  resolveAllostaticTier,
  computeAutonomicRatio,
  calculateAdaptiveDeloadFactor,
  applyAdaptiveDeloadToHabit,
  evaluatePranaShieldAbsorption,
  depositPranaToShield,
  generateAllostaticRecommendations,
  computeFullAllostaticState,
  PREBUILT_AUTONOMIC_HABITS,
  RESTORATIVE_PROTOCOLS,
} from '../src/allostaticLoad.ts';
import type {
  HabitAutonomicProfile,
  AllostaticStressVector,
  PranaShieldPool,
} from '../src/allostaticLoad.ts';

describe('Sprint 66: Allostatic Load Balancer & Neuro-Adaptive Recovery Buffer', () => {
  describe('Allostatic Load Index (ALI) Calculation', () => {
    it('1. should calculate low ALI under optimal, restful conditions', () => {
      const vector: AllostaticStressVector = {
        habitStrainLoad: 0.1,
        sleepDebtHours: 0,
        subjectiveTensionScore: 2,
        restorativeBufferCredit: 0.8,
      };

      const ali = calculateAllostaticLoadIndex(vector);
      assert.ok(ali >= 0.0 && ali <= 0.25, `Expected low ALI, got ${ali}`);
    });

    it('2. should calculate high ALI and trigger overload under severe sleep debt and high tension', () => {
      const vector: AllostaticStressVector = {
        habitStrainLoad: 0.9,
        sleepDebtHours: 5.5,
        subjectiveTensionScore: 9,
        restorativeBufferCredit: 0.05,
      };

      const ali = calculateAllostaticLoadIndex(vector);
      assert.ok(ali >= 0.70, `Expected high ALI above 0.70, got ${ali}`);
      assert.ok(ali <= 1.0, 'ALI must clamp to 1.0');
    });

    it('3. should factor in HRV depression when biometric data is present', () => {
      const baseVector: AllostaticStressVector = {
        habitStrainLoad: 0.4,
        sleepDebtHours: 2.0,
        subjectiveTensionScore: 5,
        restorativeBufferCredit: 0.2,
      };

      const aliWithoutHrv = calculateAllostaticLoadIndex(baseVector);
      const aliWithHrvDepressed = calculateAllostaticLoadIndex({
        ...baseVector,
        hrvDepressionFactor: 0.9,
      });

      assert.ok(
        aliWithHrvDepressed > aliWithoutHrv,
        `Depressed HRV should increase ALI. base: ${aliWithoutHrv}, with HRV: ${aliWithHrvDepressed}`
      );
    });

    it('4. should clamp within [0.00, 1.00] under extreme values', () => {
      const negativeVector: AllostaticStressVector = {
        habitStrainLoad: 0,
        sleepDebtHours: 0,
        subjectiveTensionScore: 1,
        restorativeBufferCredit: 1.0,
      };
      assert.strictEqual(calculateAllostaticLoadIndex(negativeVector), 0.0);

      const extremeVector: AllostaticStressVector = {
        habitStrainLoad: 1.5,
        sleepDebtHours: 20,
        subjectiveTensionScore: 10,
        restorativeBufferCredit: 0,
        hrvDepressionFactor: 1.5,
      };
      assert.strictEqual(calculateAllostaticLoadIndex(extremeVector), 1.0);
    });
  });

  describe('Allostatic Tier Mapping', () => {
    it('5. should map ALI to correct clinical tiers and descriptions', () => {
      const optimal = resolveAllostaticTier(0.20);
      assert.strictEqual(optimal.tier, 'optimal_homeostasis');
      assert.match(optimal.labelTh, /Optimal Homeostasis/);

      const moderate = resolveAllostaticTier(0.45);
      assert.strictEqual(moderate.tier, 'moderate_strain');
      assert.match(moderate.labelTh, /Moderate Strain/);

      const overload = resolveAllostaticTier(0.75);
      assert.strictEqual(overload.tier, 'allostatic_overload');
      assert.match(overload.labelTh, /Allostatic Overload/);

      const critical = resolveAllostaticTier(0.92);
      assert.strictEqual(critical.tier, 'critical_exhaustion');
      assert.match(critical.labelTh, /Critical Exhaustion/);
    });
  });

  describe('Autonomic Tone Ratio (Theta_autonomic)', () => {
    const mockHabits: HabitAutonomicProfile[] = [
      {
        habitId: 'h_workout',
        habitName: 'HIIT Workout',
        autonomicBranch: 'sympathetic_activator',
        strainCost: 8,
        restorationYield: 1,
        standardTargetDescriptionTh: '45 mins',
        floorTargetDescriptionTh: '10 mins',
        floorTargetRatio: 0.25,
      },
      {
        habitId: 'h_breathwork',
        habitName: 'Pranayama',
        autonomicBranch: 'parasympathetic_restorer',
        strainCost: 1,
        restorationYield: 8,
        standardTargetDescriptionTh: '20 mins',
        floorTargetDescriptionTh: '5 mins',
        floorTargetRatio: 0.25,
      },
      {
        habitId: 'h_water',
        habitName: 'Hydration',
        autonomicBranch: 'neutral_equilibrium',
        strainCost: 1,
        restorationYield: 2,
        standardTargetDescriptionTh: '2L',
        floorTargetDescriptionTh: '1 glass',
        floorTargetRatio: 0.3,
      },
    ];

    it('6. should detect sympathetic overdrive when intense habits dominate', () => {
      const completions = [
        { habitId: 'h_workout', count: 3 }, // 3 * 8 = 24 strain
        { habitId: 'h_breathwork', count: 0 },
      ];

      const res = computeAutonomicRatio(mockHabits, completions);
      assert.strictEqual(res.status, 'sympathetic_overdrive');
      assert.ok(res.ratio > 2.5, `Ratio should exceed 2.5, got ${res.ratio}`);
      assert.strictEqual(res.sympatheticStrain, 24);
    });

    it('7. should detect balanced equilibrium and parasympathetic dominance', () => {
      const balancedCompletions = [
        { habitId: 'h_workout', count: 1 }, // 8 strain
        { habitId: 'h_breathwork', count: 1 }, // 8 restoration
      ];
      const balancedRes = computeAutonomicRatio(mockHabits, balancedCompletions);
      assert.strictEqual(balancedRes.status, 'balanced_equilibrium');

      const restorativeCompletions = [
        { habitId: 'h_workout', count: 0 },
        { habitId: 'h_breathwork', count: 2 }, // 16 restoration
      ];
      const restRes = computeAutonomicRatio(mockHabits, restorativeCompletions);
      assert.strictEqual(restRes.status, 'parasympathetic_restorative');
      assert.ok(restRes.ratio < 0.8);
    });
  });

  describe('Adaptive Deload Protocol & Target Scaling', () => {
    it('8. should maintain 100% target when ALI <= 0.60', () => {
      const factorNormal = calculateAdaptiveDeloadFactor(0.35);
      assert.strictEqual(factorNormal, 1.00);

      const factorThreshold = calculateAdaptiveDeloadFactor(0.60);
      assert.strictEqual(factorThreshold, 1.00);
    });

    it('9. should downscale smoothly when ALI > 0.60 or manual deload is engaged', () => {
      const factorOverload = calculateAdaptiveDeloadFactor(0.80);
      assert.ok(factorOverload < 1.0 && factorOverload >= 0.50, `Expected deload factor around 0.60, got ${factorOverload}`);

      const factorCritical = calculateAdaptiveDeloadFactor(1.0);
      assert.strictEqual(factorCritical, 0.20);

      const factorManual = calculateAdaptiveDeloadFactor(0.20, true);
      assert.strictEqual(factorManual, 0.30);
    });

    it('10. should apply adaptive deload to habit with streak protection and floor descriptions', () => {
      const habit = PREBUILT_AUTONOMIC_HABITS[0]; // HIIT workout
      const standardQuantity = 45; // 45 minutes

      // Not deloaded
      const normalResult = applyAdaptiveDeloadToHabit(habit, 1.0, standardQuantity);
      assert.strictEqual(normalResult.isDeloaded, false);
      assert.strictEqual(normalResult.scaledQuantity, 45);
      assert.strictEqual(normalResult.streakProtected, true);

      // Deloaded
      const deloadResult = applyAdaptiveDeloadToHabit(habit, 0.25, standardQuantity);
      assert.strictEqual(deloadResult.isDeloaded, true);
      assert.ok(deloadResult.scaledQuantity <= 15, `Scaled quantity should be <= 15, got ${deloadResult.scaledQuantity}`);
      assert.strictEqual(deloadResult.streakProtected, true);
      assert.match(deloadResult.activeTargetDescriptionTh, /ยืดเหยียดข้อต่อ/);
    });
  });

  describe('Prana Grace Shield Buffer & Absorption', () => {
    it('11. should absorb excess allostatic strain when Prana is sufficient', () => {
      const pool: PranaShieldPool = {
        currentPrana: 150,
        maxCapacity: 300,
        absorbedStrainsCount: 2,
      };

      const evaluation = evaluatePranaShieldAbsorption(pool, 0.85);
      assert.strictEqual(evaluation.absorbed, true);
      assert.ok(evaluation.remainingPrana < 150, 'Prana should be deducted');
      assert.ok(evaluation.aliReduction > 0, 'ALI should be reduced');
      assert.match(evaluation.messageTh, /เกราะพรานาดูดซับแรงกดดันสำเร็จ/);
    });

    it('12. should handle insufficient Prana gracefully without error', () => {
      const emptyPool: PranaShieldPool = {
        currentPrana: 10,
        maxCapacity: 300,
        absorbedStrainsCount: 0,
      };

      const evaluation = evaluatePranaShieldAbsorption(emptyPool, 0.90);
      assert.strictEqual(evaluation.absorbed, false);
      assert.strictEqual(evaluation.remainingPrana, 10);
      assert.match(evaluation.messageTh, /พรานาในคลังไม่เพียงพอ/);
    });

    it('13. should deposit Prana into pool capped by max capacity', () => {
      const pool: PranaShieldPool = {
        currentPrana: 180,
        maxCapacity: 200,
        absorbedStrainsCount: 1,
      };

      const updated = depositPranaToShield(pool, 50);
      assert.strictEqual(updated.currentPrana, 200, 'Should cap at maxCapacity');
    });
  });

  describe('Full Dashboard State Integration & Recommendations', () => {
    it('14. should generate comprehensive clinical state and Thai recommendations', () => {
      const state = computeFullAllostaticState({
        stressVector: {
          habitStrainLoad: 0.8,
          sleepDebtHours: 3.5,
          subjectiveTensionScore: 8,
          restorativeBufferCredit: 0.1,
        },
        habitProfiles: PREBUILT_AUTONOMIC_HABITS,
        completions: [
          { habitId: 'habit_hiit_workout', count: 2 },
          { habitId: 'habit_deep_work', count: 1 },
        ],
        shieldPrana: 120,
      });

      assert.ok(state.allostaticLoadIndex >= 0.60);
      assert.ok(state.isDeloadActive === true);
      assert.strictEqual(state.autonomicRatioStatus, 'sympathetic_overdrive');
      assert.ok(state.recommendationsTh.length >= 2);
      assert.ok(state.suggestedRestorativeHabits.length >= 2);
    });

    it('15. should verify prebuilt library integrity', () => {
      assert.ok(PREBUILT_AUTONOMIC_HABITS.length >= 5);
      for (const h of PREBUILT_AUTONOMIC_HABITS) {
        assert.ok(h.habitId && h.habitName);
        assert.ok(h.strainCost >= 1 && h.strainCost <= 10);
        assert.ok(h.restorationYield >= 0 && h.restorationYield <= 10);
        assert.ok(h.standardTargetDescriptionTh && h.floorTargetDescriptionTh);
      }

      assert.ok(RESTORATIVE_PROTOCOLS.length >= 3);
      for (const p of RESTORATIVE_PROTOCOLS) {
        assert.ok(p.id && p.nameTh && p.durationMinutes > 0 && p.pranaYield > 0);
      }
    });
  });
});
