import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBurstRiskProbability,
  calculateLabileStrength,
  calculateAmygdalaVmpfcSafetyIndex,
  determineExtinctionPhase,
  generateExtinctionBurstForecast,
  getSomatosensoryCounterActions,
  createExtinctionBurstProfile,
  openLabileReconsolidationSession,
  applySomaticCounterConditioning,
  evaluateShockAbsorber,
  getPrebuiltExtinctionArchetypes,
} from '../src/memoryReconsolidation.ts';
import type {
  ExtinctionBurstProfile,
  LabileReconsolidationSession,
  SomatosensoryCounterAction,
} from '../src/memoryReconsolidation.ts';

describe('Sprint 69: Habit Memory Reconsolidation & Extinction Bursts Mitigation Engine', () => {
  describe('1. Extinction Burst Probability Hazard Model P_burst(t)', () => {
    it('should model low hazard probability during early honeymoon days', () => {
      const day1Risk = calculateBurstRiskProbability(1);
      const day4Risk = calculateBurstRiskProbability(4);

      assert.ok(day1Risk >= 0.08 && day1Risk <= 0.15, `Expected Day 1 risk around 0.08-0.15, got ${day1Risk}`);
      assert.ok(day4Risk < 0.25, `Expected Day 4 risk < 0.25, got ${day4Risk}`);
    });

    it('should reach acute peak hazard around Days 11-13 (Extinction Burst Zone)', () => {
      const day11Risk = calculateBurstRiskProbability(11);
      const day12Risk = calculateBurstRiskProbability(12);
      const day13Risk = calculateBurstRiskProbability(13);

      assert.ok(day12Risk >= 0.85, `Expected peak hazard at Day 12 >= 0.85, got ${day12Risk}`);
      assert.ok(day11Risk >= 0.80, `Expected Day 11 hazard >= 0.80, got ${day11Risk}`);
      assert.ok(day13Risk >= 0.80, `Expected Day 13 hazard >= 0.80, got ${day13Risk}`);
    });

    it('should subside during synaptic remodeling days 20+', () => {
      const day22Risk = calculateBurstRiskProbability(22);
      const day30Risk = calculateBurstRiskProbability(30);

      assert.ok(day22Risk < 0.35, `Expected Day 22 hazard < 0.35, got ${day22Risk}`);
      assert.ok(day30Risk <= 0.18, `Expected Day 30 hazard <= 0.18, got ${day30Risk}`);
    });

    it('should scale peak amplitude with vice severity multiplier', () => {
      const mildPeak = calculateBurstRiskProbability(12, 0.7);
      const severePeak = calculateBurstRiskProbability(12, 1.2);

      assert.ok(severePeak > mildPeak, `Severe peak (${severePeak}) should exceed mild peak (${mildPeak})`);
      assert.ok(severePeak <= 1.0, 'Probability must never exceed 1.0');
    });
  });

  describe('2. Labile Reconsolidation Plasticity Curve L_recon(τ)', () => {
    it('should ramp up from 0 to 1 during the initial 15-minute destabilization phase', () => {
      const tau0 = calculateLabileStrength(0);
      const tau7 = calculateLabileStrength(7.5);
      const tau15 = calculateLabileStrength(15);

      assert.equal(tau0, 0.0);
      assert.equal(tau7, 0.5);
      assert.equal(tau15, 1.0);
    });

    it('should maintain maximal plasticity (1.0) during the 15-90 minute prime window', () => {
      const tau30 = calculateLabileStrength(30);
      const tau60 = calculateLabileStrength(60);
      const tau90 = calculateLabileStrength(90);

      assert.equal(tau30, 1.0);
      assert.equal(tau60, 1.0);
      assert.equal(tau90, 1.0);
    });

    it('should exponentially decay during 90-240 minutes and seal completely after 240 minutes', () => {
      const tau150 = calculateLabileStrength(150);
      const tau240 = calculateLabileStrength(240);
      const tau241 = calculateLabileStrength(241);

      assert.ok(tau150 < 1.0 && tau150 > 0.60, `Expected tau150 in (0.60, 1.0), got ${tau150}`);
      assert.ok(tau240 > 0.30 && tau240 < 0.40, `Expected tau240 in (0.30, 0.40), got ${tau240}`);
      assert.equal(tau241, 0.0, 'Plasticity should be 0.0 once 240-minute window closes');
    });
  });

  describe('3. Amygdala-VMPFC Safety Buffering Index (ASBI)', () => {
    it('should calculate 0.0 for worst-case unbuffered state (urge 10, downregulation 0, 0 interventions)', () => {
      const asbi = calculateAmygdalaVmpfcSafetyIndex({
        urgePeak: 10,
        somaticDownregulation: 0,
        labileInterventionsCount: 0,
      });

      assert.equal(asbi, 0.0);
    });

    it('should calculate 1.0 for optimal safety buffering (urge 0, downregulation 10, 5+ interventions)', () => {
      const asbi = calculateAmygdalaVmpfcSafetyIndex({
        urgePeak: 0,
        somaticDownregulation: 10,
        labileInterventionsCount: 5,
      });

      assert.equal(asbi, 1.0);
    });

    it('should compute balanced intermediate score correctly', () => {
      const asbi = calculateAmygdalaVmpfcSafetyIndex({
        urgePeak: 6,
        somaticDownregulation: 7,
        labileInterventionsCount: 3,
      });

      // term1: (1 - 0.6) * 0.35 = 0.14
      // term2: (0.7) * 0.35 = 0.245
      // term3: (3 / 5) * 0.30 = 0.18
      // sum = 0.565
      assert.equal(asbi, 0.565);
    });
  });

  describe('4. Extinction Phase Classification & 30-Day Forecast', () => {
    it('should correctly classify phases based on day boundaries', () => {
      assert.equal(determineExtinctionPhase(3), 'honeymoon');
      assert.equal(determineExtinctionPhase(7), 'honeymoon');
      assert.equal(determineExtinctionPhase(8), 'extinction_burst_active');
      assert.equal(determineExtinctionPhase(12), 'extinction_burst_active');
      assert.equal(determineExtinctionPhase(16), 'extinction_burst_active');
      assert.equal(determineExtinctionPhase(17), 'synaptic_remodeling');
      assert.equal(determineExtinctionPhase(30), 'synaptic_remodeling');
      assert.equal(determineExtinctionPhase(31), 'consolidated_extinction');
      assert.equal(determineExtinctionPhase(60), 'consolidated_extinction');
    });

    it('should generate a full 30-day forecast array with current and historical flags', () => {
      const forecast = generateExtinctionBurstForecast(12);

      assert.equal(forecast.length, 30);
      assert.equal(forecast[0].day, 1);
      assert.equal(forecast[29].day, 30);

      const day12Point = forecast.find((p) => p.day === 12);
      assert.ok(day12Point);
      assert.equal(day12Point.isCurrentDay, true);
      assert.equal(day12Point.isHistorical, false);
      assert.equal(day12Point.phase, 'extinction_burst_active');

      const day5Point = forecast.find((p) => p.day === 5);
      assert.ok(day5Point);
      assert.equal(day5Point.isHistorical, true);
      assert.equal(day5Point.isCurrentDay, false);
    });
  });

  describe('5. Somatosensory Counter-Action Arsenal', () => {
    it('should provide comprehensive evidence-based somatic interventions', () => {
      const actions = getSomatosensoryCounterActions();
      assert.ok(actions.length >= 5);

      const diveReflex = actions.find((a) => a.id === 'dive-reflex-cold');
      assert.ok(diveReflex);
      assert.equal(diveReflex.modality, 'temperature_shock');
      assert.ok(diveReflex.somaticReliefPotentialScore >= 9.0);
      assert.ok(diveReflex.instructionsTh.length >= 3);

      const vagalSigh = actions.find((a) => a.id === 'physiological-vagal-sigh');
      assert.ok(vagalSigh);
      assert.equal(vagalSigh.modality, 'vagal_reset');

      const emdrTap = actions.find((a) => a.id === 'bilateral-emdr-tap');
      assert.ok(emdrTap);
      assert.equal(emdrTap.modality, 'bilateral_stimulation');
    });
  });

  describe('6. Active Labile Reconsolidation Session & Re-encoding', () => {
    it('should open a session with 0 elapsed minutes and open_labile status', () => {
      const session = openLabileReconsolidationSession({
        habitId: 'habit-vape-1',
        habitNameTh: 'งดบุหรี่ไฟฟ้า',
        triggerCueDescriptionTh: 'กลิ่นควันจากเพื่อนร่วมงานหลังอาหารกลางวัน',
        initialUrgeIntensity: 8,
        expectedVicePleasureScore: 9,
      });

      assert.ok(session.sessionId.startsWith('recon-'));
      assert.equal(session.reconsolidationStatus, 'open_labile');
      assert.equal(session.isWindowOpen, true);
      assert.equal(session.initialUrgeIntensity, 8);
      assert.equal(session.expectedVicePleasureScore, 9);
      assert.equal(session.pranaEarned, 0);
    });

    it('should apply somatic counter-action, calculate high attenuation when within optimal window, and award Prana', () => {
      const startTime = Date.now() - 30 * 60 * 1000; // 30 minutes ago (within optimal window L_recon = 1.0)
      const session = openLabileReconsolidationSession({
        habitId: 'habit-vape-1',
        habitNameTh: 'งดบุหรี่ไฟฟ้า',
        triggerCueDescriptionTh: 'กลิ่นควันจากเพื่อนร่วมงาน',
        initialUrgeIntensity: 9,
        expectedVicePleasureScore: 8,
        reactivationTimestamp: startTime,
      });

      const vagalAction = getSomatosensoryCounterActions().find((a) => a.id === 'physiological-vagal-sigh')!;
      const postUrge = 3; // Down from 9 to 3
      const outcomeScore = 9; // High somatic calm

      const completedSession = applySomaticCounterConditioning(
        session,
        vagalAction,
        postUrge,
        outcomeScore,
        Date.now()
      );

      assert.equal(completedSession.reconsolidationStatus, 'reencoded_attenuated');
      assert.equal(completedSession.isWindowOpen, true);
      assert.equal(completedSession.currentLabileStrength, 1.0);
      assert.equal(completedSession.engramAttenuationMultiplier, 2.5); // (1.5 + 1.0) = 2.5x max attenuation
      assert.ok(completedSession.predictionErrorDelta > 0);
      assert.ok(completedSession.pranaEarned >= 45);
    });

    it('should mark session as locked_unaltered if action happens past 240 minutes', () => {
      const startTime = Date.now() - 300 * 60 * 1000; // 300 minutes ago (closed window)
      const session = openLabileReconsolidationSession({
        habitId: 'habit-sugar-1',
        habitNameTh: 'งดน้ำตาลดึก',
        triggerCueDescriptionTh: 'ดูทีวีแล้วอยากกินไอศกรีม',
        initialUrgeIntensity: 7,
        expectedVicePleasureScore: 8,
        reactivationTimestamp: startTime,
      });

      const diveReflex = getSomatosensoryCounterActions().find((a) => a.id === 'dive-reflex-cold')!;
      const completed = applySomaticCounterConditioning(session, diveReflex, 4, 8, Date.now());

      assert.equal(completed.isWindowOpen, false);
      assert.equal(completed.currentLabileStrength, 0.0);
      assert.equal(completed.reconsolidationStatus, 'locked_unaltered');
      assert.equal(completed.engramAttenuationMultiplier, 1.0);
    });
  });

  describe('7. Extinction Burst Relapse Shock-Absorber Evaluation', () => {
    it('should protect streak, award Prana, and provide AVE cognitive inoculation', () => {
      const profile = createExtinctionBurstProfile({
        habitId: 'habit-nicotine-test',
        habitNameTh: 'งดบุหรี่ไฟฟ้า',
        habitNameEn: 'Nicotine Cessation',
        targetViceDescriptionTh: 'ความอยากนิโคตินหลังเครียด',
        cessationStartDate: '2026-11-18',
        daysSinceCessation: 11, // Peak burst day
      });

      assert.equal(profile.isInsideBurstWindow, true);
      assert.equal(profile.extinctionPhase, 'extinction_burst_active');

      const session: LabileReconsolidationSession = {
        sessionId: 'session-test-1',
        habitId: 'habit-nicotine-test',
        habitNameTh: 'งดบุหรี่ไฟฟ้า',
        triggerCueDescriptionTh: 'ประชุมตึงเครียด',
        reactivationTimestamp: Date.now() - 25 * 60 * 1000,
        elapsedMinutes: 25,
        currentLabileStrength: 1.0,
        isWindowOpen: true,
        reconsolidationStatus: 'reencoded_attenuated',
        initialUrgeIntensity: 9,
        expectedVicePleasureScore: 9,
        postInterventionUrgeIntensity: 2,
        actualSomaticOutcomeScore: 8,
        predictionErrorDelta: 3.5,
        engramAttenuationMultiplier: 2.5,
        pranaEarned: 55,
      };

      const { updatedProfile, assessment } = evaluateShockAbsorber(profile, session);

      // Invariant: Zero streak loss upon honest check-in
      assert.equal(assessment.streakProtected, true);
      assert.equal(assessment.graceApplied, true);
      assert.equal(assessment.pranaAwarded, 45);
      assert.ok(assessment.aveInoculationMessageTh.includes('Extinction Burst'));
      assert.ok(updatedProfile.successfullySurgedEventsCount > 0);
      assert.ok(updatedProfile.totalPranaHarvestedFromSurges >= 45);
      assert.ok(updatedProfile.amygdalaVmpfcSafetyIndex >= 0.50);
    });
  });

  describe('8. Prebuilt Clinical Archetypes Catalog', () => {
    it('should return valid predefined addiction/vice profiles', () => {
      const archetypes = getPrebuiltExtinctionArchetypes();
      assert.equal(archetypes.length, 4);

      const nicotine = archetypes.find((a) => a.habitId === 'archetype-nicotine-vape');
      assert.ok(nicotine);
      assert.equal(nicotine.daysSinceCessation, 11);
      assert.equal(nicotine.isInsideBurstWindow, true);

      const dopamine = archetypes.find((a) => a.habitId === 'archetype-dopamine-scroll');
      assert.ok(dopamine);
      assert.equal(dopamine.extinctionPhase, 'honeymoon');
    });
  });
});
