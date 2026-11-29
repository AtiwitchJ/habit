import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateVisceralResistanceCoefficient,
  getSomaticBlockadeStatus,
  calculateSomaticValenceShift,
  calculateInteroceptiveCoherenceGauge,
  calculateVagalResonancePranaBonus,
  getSomaticProtocolsCatalog,
  getProtocolById,
  recommendOptimalProtocol,
  evaluateSomaticIntervention,
  aggregateSomaticProfile,
  simulateBiofeedbackWave,
  DEFAULT_VISCERAL_WEIGHTS,
  type VisceralTensionVector,
  type SomaticInterventionSession,
} from '../src/somaticMarker.ts';

describe('Sprint 71: Interoceptive Attunement & Somatic Marker Visceral Feedback Engine', () => {
  describe('1. Visceral Resistance Coefficient (VRC) Formulation', () => {
    it('should compute exact VRC with default weights', () => {
      const tension: VisceralTensionVector = {
        thoracic: 0.80, // 0.8 * 0.40 = 0.32
        enteric: 0.60,  // 0.6 * 0.35 = 0.21
        muscular: 0.40, // 0.4 * 0.25 = 0.10 -> Total = 0.63
      };
      const vrc = calculateVisceralResistanceCoefficient(tension);
      assert.equal(vrc, 0.63);
    });

    it('should clamp out-of-range tension values to [0.0, 1.0]', () => {
      const negativeTension: VisceralTensionVector = { thoracic: -0.5, enteric: -1.0, muscular: -0.2 };
      assert.equal(calculateVisceralResistanceCoefficient(negativeTension), 0.0);

      const excessiveTension: VisceralTensionVector = { thoracic: 2.5, enteric: 1.8, muscular: 3.0 };
      assert.equal(calculateVisceralResistanceCoefficient(excessiveTension), 1.0);
    });

    it('should support custom visceral weights override', () => {
      const tension: VisceralTensionVector = { thoracic: 1.0, enteric: 0.0, muscular: 0.0 };
      const vrc = calculateVisceralResistanceCoefficient(tension, { thoracic: 0.9, enteric: 0.05, muscular: 0.05 });
      assert.equal(vrc, 0.9);
    });
  });

  describe('2. Somatic Blockade Status Classification', () => {
    it('should flag acute_blockade when VRC >= 0.65', () => {
      assert.equal(getSomaticBlockadeStatus(0.65), 'acute_blockade');
      assert.equal(getSomaticBlockadeStatus(0.85), 'acute_blockade');
    });

    it('should classify moderate_friction for 0.40 <= VRC < 0.65', () => {
      assert.equal(getSomaticBlockadeStatus(0.40), 'moderate_friction');
      assert.equal(getSomaticBlockadeStatus(0.64), 'moderate_friction');
    });

    it('should classify somatic_ease for 0.20 <= VRC < 0.40', () => {
      assert.equal(getSomaticBlockadeStatus(0.20), 'somatic_ease');
      assert.equal(getSomaticBlockadeStatus(0.39), 'somatic_ease');
    });

    it('should classify frictionless_flow for VRC < 0.20', () => {
      assert.equal(getSomaticBlockadeStatus(0.19), 'frictionless_flow');
      assert.equal(getSomaticBlockadeStatus(0.00), 'frictionless_flow');
    });
  });

  describe('3. Somatic Marker Valence Shift (ΔSMV)', () => {
    it('should calculate positive valence shifts accurately', () => {
      const shift = calculateSomaticValenceShift(-3.5, +2.5);
      assert.equal(shift, 6.0);
    });

    it('should calculate negative or zero valence shifts accurately', () => {
      const shiftDrop = calculateSomaticValenceShift(1.0, -1.5);
      assert.equal(shiftDrop, -2.5);

      const shiftZero = calculateSomaticValenceShift(2.0, 2.0);
      assert.equal(shiftZero, 0.0);
    });

    it('should clamp extreme valence bounds to [-5.0, +5.0]', () => {
      const shift = calculateSomaticValenceShift(-10.0, 10.0);
      assert.equal(shift, 10.0); // clamped -5.0 to +5.0 -> difference 10.0
    });
  });

  describe('4. Interoceptive Coherence Gauge (ICG) & Prana Bonus', () => {
    it('should calculate ICG combining tension relaxation and vagal resonance', () => {
      // VRC = 0.20 -> (1 - 0.20) * 0.60 = 0.48
      // VagalResonance = 0.80 -> 0.80 * 0.40 = 0.32
      // Total ICG = 0.48 + 0.32 = 0.80
      const icg = calculateInteroceptiveCoherenceGauge(0.20, 0.80);
      assert.equal(icg, 0.80);
    });

    it('should award Prana Bonus proportional to positive valence shift and ICG', () => {
      // deltaSMV = +3.0, ICG = 0.80 -> round(3.0 * 10 * 0.80) = round(24.0) = 24
      const bonus = calculateVagalResonancePranaBonus(3.0, 0.80);
      assert.equal(bonus, 24);
    });

    it('should award zero bonus if valence shift is non-positive or negative', () => {
      assert.equal(calculateVagalResonancePranaBonus(0.0, 0.90), 0);
      assert.equal(calculateVagalResonancePranaBonus(-2.5, 0.95), 0);
    });
  });

  describe('5. Protocols Catalog & Recommendation Engine', () => {
    it('should contain all 5 evidence-based protocols', () => {
      const catalog = getSomaticProtocolsCatalog();
      assert.equal(catalog.length, 5);
      const ids = catalog.map(p => p.id);
      assert.ok(ids.includes('proto_thoracic_sigh'));
      assert.ok(ids.includes('proto_enteric_grounding'));
      assert.ok(ids.includes('proto_muscular_jaw_release'));
      assert.ok(ids.includes('proto_vagal_humming_resonance'));
      assert.ok(ids.includes('proto_coherent_heart_rate'));
    });

    it('should retrieve protocol by ID correctly', () => {
      const proto = getProtocolById('proto_enteric_grounding');
      assert.ok(proto);
      assert.equal(proto?.targetModality, 'enteric_grounding');
      assert.equal(proto?.targetTensionZone, 'enteric');
    });

    it('should recommend thoracic sigh when chest tension dominates', () => {
      const tension: VisceralTensionVector = { thoracic: 0.85, enteric: 0.30, muscular: 0.40 };
      const rec = recommendOptimalProtocol(tension);
      assert.equal(rec.id, 'proto_thoracic_sigh');
    });

    it('should recommend enteric grounding when gut tension dominates', () => {
      const tension: VisceralTensionVector = { thoracic: 0.20, enteric: 0.80, muscular: 0.30 };
      const rec = recommendOptimalProtocol(tension);
      assert.equal(rec.id, 'proto_enteric_grounding');
    });

    it('should recommend muscular jaw release when shoulder/cervical tension dominates', () => {
      const tension: VisceralTensionVector = { thoracic: 0.30, enteric: 0.30, muscular: 0.85 };
      const rec = recommendOptimalProtocol(tension);
      assert.equal(rec.id, 'proto_muscular_jaw_release');
    });

    it('should recommend vagal humming when all tension vectors are severely high', () => {
      const tension: VisceralTensionVector = { thoracic: 0.85, enteric: 0.90, muscular: 0.85 };
      const rec = recommendOptimalProtocol(tension);
      assert.equal(rec.id, 'proto_vagal_humming_resonance');
    });
  });

  describe('6. End-to-End Somatic Intervention Session Evaluation', () => {
    it('should evaluate successful decoupling with large positive valence shift', () => {
      const session = evaluateSomaticIntervention({
        habitId: 'habit_deep_work',
        preTension: { thoracic: 0.80, enteric: 0.70, muscular: 0.60 }, // preVRC = 0.715 (acute blockade)
        preSMV: -3.5,
        protocolId: 'proto_thoracic_sigh',
        postTension: { thoracic: 0.20, enteric: 0.25, muscular: 0.20 }, // postVRC = 0.2175 (somatic ease)
        postSMV: +2.0,
      });

      assert.equal(session.habitId, 'habit_deep_work');
      assert.ok(session.preVRC >= 0.65, `Expected preVRC to be acute blockade, got ${session.preVRC}`);
      assert.ok(session.postVRC < 0.35, `Expected postVRC to be ease, got ${session.postVRC}`);
      assert.equal(session.deltaSMV, 5.5);
      assert.equal(session.decouplingSuccess, true);
      assert.ok(session.icg >= 0.70, `Expected high ICG, got ${session.icg}`);
      assert.ok(session.pranaBonus > 0, `Expected positive prana bonus, got ${session.pranaBonus}`);
    });

    it('should detect unsuccessful session when tension remains elevated and valence does not shift', () => {
      const session = evaluateSomaticIntervention({
        habitId: 'habit_gym',
        preTension: { thoracic: 0.80, enteric: 0.80, muscular: 0.80 },
        preSMV: -4.0,
        protocolId: 'proto_muscular_jaw_release',
        postTension: { thoracic: 0.75, enteric: 0.75, muscular: 0.70 },
        postSMV: -3.5, // deltaSMV = +0.5 (< 2.0 and postVRC > 0.35)
      });

      assert.equal(session.decouplingSuccess, false);
      assert.equal(session.deltaSMV, 0.5);
    });
  });

  describe('7. Historical Somatic Profile Aggregation', () => {
    it('should aggregate empty sessions into sensible baseline profile', () => {
      const profile = aggregateSomaticProfile('habit_new', []);
      assert.equal(profile.habitId, 'habit_new');
      assert.equal(profile.totalDecouplingSessions, 0);
      assert.equal(profile.successRate, 0.0);
      assert.equal(profile.predominantTensionZone, 'balanced');
      assert.equal(profile.readinessStatus, 'somatic_ease');
    });

    it('should correctly aggregate sessions, identify predominant tension zone, and compute success rate', () => {
      const sessions: SomaticInterventionSession[] = [
        evaluateSomaticIntervention({
          habitId: 'habit_reading',
          preTension: { thoracic: 0.90, enteric: 0.30, muscular: 0.20 },
          preSMV: -2.0,
          protocolId: 'proto_thoracic_sigh',
          postTension: { thoracic: 0.20, enteric: 0.20, muscular: 0.10 },
          postSMV: +2.0,
        }),
        evaluateSomaticIntervention({
          habitId: 'habit_reading',
          preTension: { thoracic: 0.85, enteric: 0.25, muscular: 0.20 },
          preSMV: -3.0,
          protocolId: 'proto_thoracic_sigh',
          postTension: { thoracic: 0.25, enteric: 0.20, muscular: 0.15 },
          postSMV: +2.5,
        }),
      ];

      const profile = aggregateSomaticProfile('habit_reading', sessions);
      assert.equal(profile.totalDecouplingSessions, 2);
      assert.equal(profile.successfulDecouplings, 2);
      assert.equal(profile.successRate, 1.0);
      assert.equal(profile.predominantTensionZone, 'thoracic');
      assert.ok(profile.averageDeltaSMV > 4.0);
      assert.equal(profile.recommendedProtocolId, 'proto_thoracic_sigh');
    });
  });

  describe('8. Real-Time Biofeedback Wave Generation', () => {
    it('should generate simulated waveform points with accurate breathing phases', () => {
      const wave = simulateBiofeedbackWave(10, 5); // 10s duration, 5s breath cycle (2 full cycles)
      assert.ok(wave.length >= 20);

      // Verify phase transitions exist
      const phases = new Set(wave.map(p => p.breathPhase));
      assert.ok(phases.has('inhale'));
      assert.ok(phases.has('exhale'));

      // Check vagal tone trajectory increases
      const initialVagal = wave[0].vagalTone;
      const finalVagal = wave[wave.length - 1].vagalTone;
      assert.ok(finalVagal >= initialVagal, `Expected final vagal tone (${finalVagal}) >= initial (${initialVagal})`);
    });
  });
});
