import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  diagnoseAutonomicState,
  getProtocolConfig,
  calculateVagalToneIndex,
  calculatePFCReengagementProb,
  calculateFrictionDefusion,
  calculateSomatoXP,
  createSomatoResetSession,
  assessVagalToneHistory,
  getPrebuiltSomatoPresets,
  type AutonomicState,
  type SomaticProtocolType,
  type SomatoResetSession,
} from '../src/somatoRegulation.ts';

describe('Sprint 58: Somato-Behavioral Regulation & Polyvagal Vagus Reset Engine', () => {
  it('1. diagnoseAutonomicState accurately maps the 3 polyvagal states to evidence-based protocols', () => {
    const sympathetic = diagnoseAutonomicState('sympathetic');
    assert.equal(sympathetic.state, 'sympathetic');
    assert.equal(sympathetic.recommendedProtocol, 'physiological_sigh');
    assert.ok(sympathetic.bodilySigns.length >= 3);
    assert.ok(sympathetic.accentColor.includes('f87171'));

    const dorsal = diagnoseAutonomicState('dorsal_vagal');
    assert.equal(dorsal.state, 'dorsal_vagal');
    assert.equal(dorsal.recommendedProtocol, 'bilateral_orienting');
    assert.ok(dorsal.primaryAction.includes('Bilateral'));

    const ventral = diagnoseAutonomicState('ventral_vagal');
    assert.equal(ventral.state, 'ventral_vagal');
    assert.equal(ventral.recommendedProtocol, 'heart_coherence');
    assert.ok(ventral.neurochemicalEffect.includes('Alpha Brainwave'));
  });

  it('2. getProtocolConfig returns accurate neuro-timings and phase sequences', () => {
    const sigh = getProtocolConfig('physiological_sigh');
    assert.equal(sigh.totalDurationSeconds, 45);
    assert.equal(sigh.cycleSeconds, 9);
    assert.equal(sigh.phases.length, 3);
    assert.equal(sigh.phases[0].visualCue, 'expand');
    assert.equal(sigh.phases[1].visualCue, 'top_up');
    assert.equal(sigh.phases[2].visualCue, 'contract');
    assert.equal(sigh.bonusXP, 15);

    const orienting = getProtocolConfig('bilateral_orienting');
    assert.equal(orienting.totalDurationSeconds, 48);
    assert.equal(orienting.phases.length, 3);
    assert.equal(orienting.phases[0].visualCue, 'tap_left');
    assert.equal(orienting.phases[1].visualCue, 'tap_right');
    assert.equal(orienting.bonusXP, 20);

    const coherence = getProtocolConfig('heart_coherence');
    assert.equal(coherence.cycleSeconds, 11);
    assert.equal(coherence.phases[0].durationSeconds, 5.5);
    assert.equal(coherence.phases[1].durationSeconds, 5.5);
    assert.equal(coherence.bonusXP, 25);
  });

  it('3. calculateVagalToneIndex correctly calculates weighted V_tone and clamps bounds', () => {
    // Peak state: coherence 1.0, friction 1/10 (norm 0), 5 weekly resets
    const peakTone = calculateVagalToneIndex({
      coherenceScore: 1.0,
      somaticFriction: 1,
      weeklyResetCount: 5,
    });
    // 0.40 * 1.0 + 0.35 * 1.0 + 0.25 * 1.0 = 1.0
    assert.equal(peakTone, 1.0);

    // Worst state: coherence 0.1, friction 10/10 (norm 1), 0 resets
    const worstTone = calculateVagalToneIndex({
      coherenceScore: 0.1,
      somaticFriction: 10,
      weeklyResetCount: 0,
    });
    // 0.40 * 0.1 + 0.35 * 0 + 0.25 * 0 = 0.04
    assert.equal(worstTone, 0.04);

    // Moderate state: coherence 0.8, friction 4/10 (norm 3/9 = 0.333), 3 resets (3/5 = 0.6)
    const modTone = calculateVagalToneIndex({
      coherenceScore: 0.8,
      somaticFomatic: undefined as any,
      somaticFriction: 4,
      weeklyResetCount: 3,
    });
    // 0.40 * 0.8 (0.32) + 0.35 * 0.6667 (0.2333) + 0.25 * 0.6 (0.15) = ~0.703
    assert.ok(modTone >= 0.68 && modTone <= 0.72, `Expected ~0.703, got ${modTone}`);
  });

  it('4. calculatePFCReengagementProb validates sigmoid inflection at theta threshold and high tone', () => {
    // At theta threshold (V_tone = 0.45), exponent is 0, so prob is 50%
    const probThreshold = calculatePFCReengagementProb(0.45);
    assert.equal(probThreshold, 50.0);

    // At V_tone = 0.75, spec states ~85.8% (86%)
    const probHigh = calculatePFCReengagementProb(0.75);
    assert.ok(probHigh >= 85.0 && probHigh <= 87.0, `Expected ~85.8%, got ${probHigh}%`);

    // At low V_tone = 0.10, prefrontal cortex engagement is inhibited
    const probLow = calculatePFCReengagementProb(0.1);
    assert.ok(probLow < 15.0, `Expected <15%, got ${probLow}%`);
  });

  it('5. calculateFrictionDefusion defuses visceral dread by up to 55% without dropping below 1', () => {
    // Baseline friction 8/10 with high vagal tone 0.80
    const defused = calculateFrictionDefusion(8, 0.8);
    // Reduction factor = 0.55 * 0.80 = 0.44 (44%)
    // C_eff = round(8 * (1 - 0.44)) = round(8 * 0.56) = round(4.48) = 4
    assert.equal(defused.reductionPercent, 44);
    assert.equal(defused.effectiveFriction, 4);
    assert.equal(defused.frictionDelta, 4);

    // Defusion never drops below 1
    const defusedMin = calculateFrictionDefusion(1, 1.0);
    assert.equal(defusedMin.effectiveFriction, 1);
    assert.equal(defusedMin.frictionDelta, 0);
  });

  it('6. calculateSomatoXP rewards high vagal resonance and protocol bonuses', () => {
    // Physiological sigh with baseXP 30 and V_tone 0.75
    // XP = round(30 * (1 + 0.6 * 0.75) + 15) = round(30 * 1.45 + 15) = round(43.5 + 15) = 59
    const xpSigh = calculateSomatoXP(30, 0.75, 'physiological_sigh');
    assert.equal(xpSigh, 59);

    // Heart coherence with baseXP 40 and V_tone 1.0
    // XP = round(40 * 1.6 + 25) = 64 + 25 = 89
    const xpCoherence = calculateSomatoXP(40, 1.0, 'heart_coherence');
    assert.equal(xpCoherence, 89);
  });

  it('7. createSomatoResetSession creates a validated session with correct telemetry', () => {
    const session = createSomatoResetSession({
      habitId: 'habit_123',
      habitName: 'Deep Work Coding',
      stateBefore: 'sympathetic',
      protocolUsed: 'physiological_sigh',
      durationSeconds: 45,
      coherenceScore: 0.85,
      frictionBefore: 8,
      frictionAfter: 3,
    });

    assert.ok(session.id.startsWith('somato_'));
    assert.equal(session.habitId, 'habit_123');
    assert.equal(session.stateBefore, 'sympathetic');
    assert.equal(session.protocolUsed, 'physiological_sigh');
    assert.equal(session.durationSeconds, 45);
    assert.equal(session.frictionBefore, 8);
    assert.equal(session.frictionAfter, 3);
    assert.ok(session.xpAwarded > 30);
    assert.ok(session.completedAt.length > 0);
  });

  it('8. assessVagalToneHistory gracefully aggregates historical sessions and determines dominant state', () => {
    // Empty case
    const emptyAssessment = assessVagalToneHistory([]);
    assert.equal(emptyAssessment.weeklyResetsCount, 0);
    assert.equal(emptyAssessment.vagalHealthTier, 'moderate');

    // Rich history
    const sessions: SomatoResetSession[] = [
      createSomatoResetSession({
        habitId: 'h1',
        habitName: 'Reading',
        stateBefore: 'sympathetic',
        protocolUsed: 'physiological_sigh',
        durationSeconds: 45,
        coherenceScore: 0.9,
        frictionBefore: 7,
        frictionAfter: 2,
        completedAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      }),
      createSomatoResetSession({
        habitId: 'h2',
        habitName: 'Gym',
        stateBefore: 'sympathetic',
        protocolUsed: 'physiological_sigh',
        durationSeconds: 45,
        coherenceScore: 0.85,
        frictionBefore: 8,
        frictionAfter: 3,
        completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      }),
      createSomatoResetSession({
        habitId: 'h3',
        habitName: 'Meditation',
        stateBefore: 'ventral_vagal',
        protocolUsed: 'heart_coherence',
        durationSeconds: 44,
        coherenceScore: 0.95,
        frictionBefore: 4,
        frictionAfter: 1,
        completedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      }),
    ];

    const assessment = assessVagalToneHistory(sessions);
    assert.equal(assessment.weeklyResetsCount, 3);
    assert.equal(assessment.dominantAutonomicState, 'sympathetic');
    assert.ok(assessment.vagalToneIndex >= 0.70);
    assert.ok(assessment.pfcReengagementProb >= 80);
    assert.ok(assessment.totalSomatoXp > 100);
  });

  it('9. getPrebuiltSomatoPresets provides rich clinical habit presets', () => {
    const presets = getPrebuiltSomatoPresets();
    assert.equal(presets.length, 3);
    assert.ok(presets.some((p) => p.state === 'sympathetic'));
    assert.ok(presets.some((p) => p.state === 'dorsal_vagal'));
    assert.ok(presets.some((p) => p.state === 'ventral_vagal'));
  });
});
