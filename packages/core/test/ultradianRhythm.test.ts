/**
 * @file packages/core/test/ultradianRhythm.test.ts
 * @description Comprehensive Unit Test Suite for Sprint 64: Chronobiological Ultradian Rhythm Synchronizer
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateUltradianPhase,
  calculateBorbelyAlertness,
  computeEffectiveAlertness,
  computeSleepDebtProfile,
  calculateCHAI,
  calculateZeitgeberAnchors,
  getPrebuiltChronotypeHabitTemplates,
  getPrebuiltTroughProtocols,
  computeUltradianDashboardState,
  BRAC_CYCLE_MINUTES,
  ASCENDING_PHASE_END,
  PEAK_FLOW_PHASE_END,
  DESCENDING_PHASE_END,
  type HabitDemandTier,
} from '../src/ultradianRhythm.ts';

describe('Sprint 64: Chronobiological Ultradian Rhythm & Diurnal Habit Alignment', () => {
  describe('Kleitman 90-Minute BRAC Ultradian Cycle Engine', () => {
    it('accurately identifies the 4 phase tiers across a 105-minute cycle', () => {
      // 1. Ascending Activation (0 to 24 min)
      const t0 = calculateUltradianPhase(0);
      assert.equal(t0.cycleNumber, 1);
      assert.equal(t0.cycleMinute, 0);
      assert.equal(t0.phase, 'ascending_activation');
      assert.equal(t0.phaseMinutesRemaining, 25);
      assert.equal(t0.phaseProgressPercent, 0);

      const t15 = calculateUltradianPhase(15);
      assert.equal(t15.phase, 'ascending_activation');
      assert.equal(t15.phaseMinutesRemaining, 10);
      assert.equal(t15.phaseProgressPercent, 60);

      // 2. Peak Cortical Flow (25 to 74 min)
      const t25 = calculateUltradianPhase(25);
      assert.equal(t25.phase, 'peak_flow');
      assert.equal(t25.phaseMinutesRemaining, 50);
      assert.equal(t25.phaseProgressPercent, 0);

      const t50 = calculateUltradianPhase(50);
      assert.equal(t50.phase, 'peak_flow');
      assert.equal(t50.phaseMinutesRemaining, 25);
      assert.equal(t50.phaseProgressPercent, 50);

      const t74 = calculateUltradianPhase(74);
      assert.equal(t74.phase, 'peak_flow');
      assert.equal(t74.phaseMinutesRemaining, 1);

      // 3. Descending Wind-down (75 to 89 min)
      const t75 = calculateUltradianPhase(75);
      assert.equal(t75.phase, 'descending_winddown');
      assert.equal(t75.phaseMinutesRemaining, 15);
      assert.equal(t75.phaseProgressPercent, 0);

      const t85 = calculateUltradianPhase(85);
      assert.equal(t85.phase, 'descending_winddown');
      assert.equal(t85.phaseMinutesRemaining, 5);

      // 4. Restorative Biological Trough (90 to 104 min)
      const t90 = calculateUltradianPhase(90);
      assert.equal(t90.phase, 'biological_trough');
      assert.equal(t90.phaseMinutesRemaining, 15);
      assert.equal(t90.phaseProgressPercent, 0);

      const t100 = calculateUltradianPhase(100);
      assert.equal(t100.phase, 'biological_trough');
      assert.equal(t100.phaseMinutesRemaining, 5);
      assert.equal(t100.phaseProgressPercent, 67);
    });

    it('rolls over cleanly across cycle boundaries', () => {
      // 105 min marks the start of Cycle 2
      const t105 = calculateUltradianPhase(105);
      assert.equal(t105.cycleNumber, 2);
      assert.equal(t105.cycleMinute, 0);
      assert.equal(t105.phase, 'ascending_activation');

      // 210 min marks the start of Cycle 3
      const t210 = calculateUltradianPhase(210);
      assert.equal(t210.cycleNumber, 3);
      assert.equal(t210.cycleMinute, 0);
      assert.equal(t210.phase, 'ascending_activation');

      // 315 min marks the start of Cycle 4
      const t315 = calculateUltradianPhase(315);
      assert.equal(t315.cycleNumber, 4);
      assert.equal(t315.cycleMinute, 0);
    });

    it('theta radians is strictly periodic within [0, 2*PI)', () => {
      for (let m = 0; m <= 315; m += 15) {
        const snap = calculateUltradianPhase(m);
        assert.ok(snap.thetaRadians >= 0, `Theta ${snap.thetaRadians} should be >= 0`);
        assert.ok(snap.thetaRadians < 2 * Math.PI, `Theta ${snap.thetaRadians} should be < 2*PI`);
      }
    });

    it('handles negative or zero input safely', () => {
      const snapZero = calculateUltradianPhase(0);
      assert.equal(snapZero.cycleNumber, 1);
      assert.equal(snapZero.cycleMinute, 0);

      const snapNeg = calculateUltradianPhase(-45);
      assert.equal(snapNeg.cycleNumber, 1);
      assert.equal(snapNeg.cycleMinute, 0);
    });
  });

  describe('Borbély Two-Process Model & Circadian Alertness Curves', () => {
    it('classifies the 5 diurnal circadian windows accurately', () => {
      // Morning Cortisol Prime (0 to 3h)
      const w1 = calculateBorbelyAlertness(1.5);
      assert.equal(w1.circadianWindow, 'morning_cortisol_prime');
      assert.ok(w1.netAlertnessScore >= 0.50);

      // Midday Linear Flow (3 to 6h)
      const w2 = calculateBorbelyAlertness(4.5);
      assert.equal(w2.circadianWindow, 'midday_linear_flow');

      // Post-Prandial Dip (6 to 8.5h)
      const w3 = calculateBorbelyAlertness(7.0);
      assert.equal(w3.circadianWindow, 'post_prandial_dip');

      // Afternoon Second Wind (8.5 to 12h)
      const w4 = calculateBorbelyAlertness(10.0);
      assert.equal(w4.circadianWindow, 'afternoon_second_wind');

      // Evening Melatonin Descent (12h+)
      const w5 = calculateBorbelyAlertness(14.5);
      assert.equal(w5.circadianWindow, 'evening_melatonin_descent');
      assert.ok(w5.sleepPressureS > 0.15, 'Adenosine should be elevated in the evening');
    });

    it('validates that sleep debt dampens net alertness', () => {
      const fresh = calculateBorbelyAlertness(4.0, 0);
      const sleepDeprived = calculateBorbelyAlertness(4.0, 6.0); // 6 hours debt

      assert.ok(
        sleepDeprived.netAlertnessScore < fresh.netAlertnessScore,
        'Sleep debt must decrease net alertness score'
      );
    });

    it('clamps net alertness strictly between 0.10 and 1.00', () => {
      for (let h = 0; h <= 24; h += 0.5) {
        const snap = calculateBorbelyAlertness(h, 8.0);
        assert.ok(snap.netAlertnessScore >= 0.10, `Net alertness ${snap.netAlertnessScore} should be >= 0.10`);
        assert.ok(snap.netAlertnessScore <= 1.00, `Net alertness ${snap.netAlertnessScore} should be <= 1.00`);
      }
    });
  });

  describe('Composite Effective Alertness Harmonic Integration', () => {
    it('boosts energy at peak flow and dampens energy during trough', () => {
      const baseAlertness = 0.70;
      // Peak flow corresponds to theta around PI
      const peakEffective = computeEffectiveAlertness(Math.PI, baseAlertness);
      // Trough corresponds to theta around 0 or 2*PI
      const troughEffective = computeEffectiveAlertness(0, baseAlertness);

      assert.ok(
        peakEffective > troughEffective,
        `Peak flow effective energy (${peakEffective}) must be greater than trough (${troughEffective})`
      );
      assert.ok(peakEffective >= baseAlertness);
      assert.ok(troughEffective <= baseAlertness);
    });
  });

  describe('Rolling Sleep Debt Accumulator', () => {
    it('computes minimal debt and optimal severity for adequate sleep', () => {
      const profile = computeSleepDebtProfile(8.0, [8.0, 8.0, 8.5, 8.0, 8.0, 8.0, 8.0]);
      assert.equal(profile.accumulatedSleepDebtHours, 0);
      assert.equal(profile.severity, 'optimal');
      assert.equal(profile.energyDampeningFactor, 1.0);
    });

    it('identifies mild, moderate, and severe sleep debt tiers accurately', () => {
      // Mild debt (approx 2.5h)
      const mild = computeSleepDebtProfile(8.0, [7.5, 7.5, 7.5, 7.5, 8.0]);
      assert.equal(mild.severity, 'mild');
      assert.equal(mild.energyDampeningFactor, 0.92);

      // Moderate debt (approx 5.5h)
      const moderate = computeSleepDebtProfile(8.0, [7.0, 6.5, 7.0, 6.5, 7.5]);
      assert.equal(moderate.severity, 'moderate');
      assert.equal(moderate.energyDampeningFactor, 0.82);

      // Severe debt (>= 8h)
      const severe = computeSleepDebtProfile(8.0, [5.5, 6.0, 5.0, 6.0, 5.5]);
      assert.equal(severe.severity, 'severe');
      assert.equal(severe.energyDampeningFactor, 0.70);
    });
  });

  describe('Chronobiological Habit Alignment Index (CHAI)', () => {
    it('awards high CHAI when habit demand matches alertness', () => {
      // High cognitive habit during high alertness (0.85)
      const resHigh = calculateCHAI('high_cognitive', 0.85);
      assert.ok(resHigh.chaiScore >= 0.90);
      assert.equal(resHigh.isOptimal, true);
      assert.equal(resHigh.optimalWindow, 'morning_cortisol_prime');

      // Parasympathetic rest during low alertness (0.30)
      const resRest = calculateCHAI('parasympathetic_rest', 0.30);
      assert.ok(resRest.chaiScore >= 0.90);
      assert.equal(resRest.isOptimal, true);
      assert.equal(resRest.optimalWindow, 'evening_melatonin_descent');
    });

    it('penalizes mismatch when attempting high cognitive habits in biological troughs', () => {
      // High cognitive demand (needs 0.85) during low alertness (0.25)
      const mismatch = calculateCHAI('high_cognitive', 0.25);
      assert.ok(mismatch.chaiScore < 0.40);
      assert.equal(mismatch.isOptimal, false);
      assert.ok(mismatch.verdictTh.includes('ฝืนจังหวะชีววิทยา'));
      assert.equal(mismatch.recommendedCategory, 'parasympathetic_rest');
    });

    it('matches physical athletic habits best to moderate-high afternoon levels', () => {
      const athleticAlign = calculateCHAI('physical_athletic', 0.75);
      assert.ok(athleticAlign.chaiScore >= 0.90);
      assert.equal(athleticAlign.isOptimal, true);
      assert.equal(athleticAlign.optimalWindow, 'afternoon_second_wind');
    });
  });

  describe('Zeitgeber Solar Anchors & Photic Schedules', () => {
    it('computes accurate sunlight and blue light windows from wake time', () => {
      const schedule = calculateZeitgeberAnchors('07:00');
      assert.equal(schedule.morningSunlightWindow.start, '07:15');
      assert.equal(schedule.morningSunlightWindow.end, '08:00');
      assert.equal(schedule.postPrandialDipWindow.start, '13:30');
      assert.equal(schedule.postPrandialDipWindow.end, '15:00');
      assert.equal(schedule.peakAthleticWindow.start, '16:00');
      assert.equal(schedule.peakAthleticWindow.end, '18:30');
      assert.equal(schedule.eveningBlueLightCutoff.start, '21:00');
      assert.equal(schedule.targetBedtimeHHMM, '23:00');
    });

    it('handles different wake times like 06:30 correctly', () => {
      const scheduleEarly = calculateZeitgeberAnchors('06:30');
      assert.equal(scheduleEarly.morningSunlightWindow.start, '06:45');
      assert.equal(scheduleEarly.targetBedtimeHHMM, '22:30');
    });
  });

  describe('Prebuilt Templates & Trough Protocols', () => {
    it('provides valid chronotype habit templates with appropriate demand tiers', () => {
      const templates = getPrebuiltChronotypeHabitTemplates();
      assert.ok(templates.length >= 5);
      assert.ok(templates.some((t) => t.demandTier === 'high_cognitive'));
      assert.ok(templates.some((t) => t.demandTier === 'physical_athletic'));
      assert.ok(templates.some((t) => t.demandTier === 'parasympathetic_rest'));
    });

    it('provides structured trough recharge protocols with actionable steps and rewards', () => {
      const protocols = getPrebuiltTroughProtocols();
      assert.ok(protocols.length >= 4);
      for (const p of protocols) {
        assert.ok(p.durationMinutes > 0);
        assert.ok(p.instructionsTh.length >= 3);
        assert.ok(p.pranaReward >= 10);
      }
    });
  });

  describe('Full Dashboard State Integration', () => {
    it('computes coherent overview for morning deep work session', () => {
      const dashboard = computeUltradianDashboardState('07:00', '08:30', 1.0, [
        { id: 'h1', name: 'เขียนโค้ดระบบ', demandTier: 'high_cognitive' },
        { id: 'h2', name: 'ยกเวท', demandTier: 'physical_athletic' },
      ]);

      assert.equal(dashboard.minutesSinceWake, 90);
      assert.equal(dashboard.ultradian.cycleNumber, 1);
      assert.equal(dashboard.ultradian.phase, 'biological_trough');
      // In biological trough, recommended current demand shifts to parasympathetic rest
      assert.equal(dashboard.recommendedCurrentDemand, 'parasympathetic_rest');
      assert.equal(dashboard.habitAlignments.length, 2);
    });

    it('computes peak flow overview during cycle 1 minute 45', () => {
      const dashboard = computeUltradianDashboardState('07:00', '07:45', 0.5, [
        { id: 'h1', name: 'เขียนโค้ดสถาปัตยกรรม', demandTier: 'high_cognitive' },
      ]);

      assert.equal(dashboard.minutesSinceWake, 45);
      assert.equal(dashboard.ultradian.phase, 'peak_flow');
      assert.ok(dashboard.compositeEffectiveEnergy >= 0.70);
      assert.equal(dashboard.recommendedCurrentDemand, 'high_cognitive');
      assert.ok(dashboard.habitAlignments[0].isOptimalNow);
    });
  });
});
