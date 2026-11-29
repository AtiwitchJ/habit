import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSomaticFeedbackScore,
  calculateNeuroplasticAlpha,
  updateOFCBehavioralValueRating,
  classifyDisenchantmentStatus,
  calculatePredictionError,
  calculateBBOEfficacyQuotient,
  simulateCravingWaveTrajectory,
  progressRainCravingSurf,
  createHabitLoopMapping,
  performSomatosensoryAudit,
  matchOptimalBBO,
  getPrebuiltBBOArsenal,
  getPrebuiltHabitLoops,
  SOMATOSENSORY_WEIGHTS,
  OFC_PRANA_REWARDS,
} from '../src/ofcRewardValue.ts';
import type {
  SomatosensoryAuditInput,
  HabitLoopMapping,
  RainCravingState,
} from '../src/ofcRewardValue.ts';

describe('Sprint 67: OFC Reward Value Re-Weighting & Mindful Craving Disenchantment Engine', () => {
  describe('Somatosensory Feedback & Visceral Score Calculation', () => {
    it('1. should calculate severe negative somatic score when gut, head, and emotional valence are poor', () => {
      const input: SomatosensoryAuditInput = {
        gutComfortScore: -8,       // Sick/tight stomach
        headClarityScore: -9,      // Heavy mental fog / headache
        emotionalValenceScore: -7, // Regret & guilt
        mindfulPresence: 0.8,
      };

      const score = calculateSomaticFeedbackScore(input);
      // 0.35 * -8 + 0.35 * -9 + 0.30 * -7 = -2.8 - 3.15 - 2.10 = -8.05
      assert.strictEqual(score, -8.05);
      assert.ok(score < -5.0, 'Somatic score should be strongly negative');
    });

    it('2. should calculate positive somatic score under authentic well-being and ease', () => {
      const input: SomatosensoryAuditInput = {
        gutComfortScore: 8,
        headClarityScore: 9,
        emotionalValenceScore: 8,
        mindfulPresence: 0.9,
      };

      const score = calculateSomaticFeedbackScore(input);
      // 0.35 * 8 + 0.35 * 9 + 0.30 * 8 = 2.8 + 3.15 + 2.40 = 8.35
      assert.strictEqual(score, 8.35);
      assert.ok(score > 5.0, 'Somatic score should be strongly positive');
    });

    it('3. should clamp extreme visceral scores safely to [-10, +10]', () => {
      const extremeInput: SomatosensoryAuditInput = {
        gutComfortScore: -20,
        headClarityScore: 25,
        emotionalValenceScore: -50,
        mindfulPresence: 1.5,
      };

      const score = calculateSomaticFeedbackScore(extremeInput);
      // -10 * 0.35 + 10 * 0.35 + -10 * 0.30 = -3.5 + 3.5 - 3.0 = -3.0
      assert.strictEqual(score, -3.0);
    });
  });

  describe('Neuroplastic Learning Rate & OFC BVR Dynamics', () => {
    it('4. should calculate higher learning rate alpha with high mindful presence', () => {
      const alphaMindless = calculateNeuroplasticAlpha(0.0);
      const alphaMindful = calculateNeuroplasticAlpha(1.0);

      assert.strictEqual(alphaMindless, 0.18);
      assert.strictEqual(alphaMindful, 0.40);
      assert.ok(alphaMindful > alphaMindless, 'Mindful presence must increase learning rate');
    });

    it('5. should update OFC BVR downward when somatic feedback is negative (disenchantment)', () => {
      const currentBvr = 8.0;
      const somaticScore = -6.0;
      const mindfulPresence = 0.8; // alpha = 0.18 + 0.8 * 0.22 = 0.356

      const result = updateOFCBehavioralValueRating(currentBvr, somaticScore, mindfulPresence);
      assert.ok(result.newBvr < currentBvr, 'BVR must decrease after negative somatic feedback');
      assert.ok(result.delta < 0, 'Delta must be negative');
      assert.strictEqual(result.alpha, 0.356);
      // Expected newBvr: 8.0 + 0.356 * (-6.0 - 8.0) = 8.0 + 0.356 * (-14.0) = 8.0 - 4.984 = 3.02
      assert.strictEqual(result.newBvr, 3.02);
      assert.strictEqual(result.status, 'incipient_doubt');
    });

    it('6. should classify Disenchantment Status accurately across all 5 thresholds', () => {
      assert.strictEqual(classifyDisenchantmentStatus(8.5), 'entrenched_craving');
      assert.strictEqual(classifyDisenchantmentStatus(6.0), 'entrenched_craving');
      assert.strictEqual(classifyDisenchantmentStatus(4.2), 'incipient_doubt');
      assert.strictEqual(classifyDisenchantmentStatus(2.0), 'incipient_doubt');
      assert.strictEqual(classifyDisenchantmentStatus(0.5), 'neutral_equilibrium');
      assert.strictEqual(classifyDisenchantmentStatus(-1.9), 'neutral_equilibrium');
      assert.strictEqual(classifyDisenchantmentStatus(-3.5), 'somatic_disenchantment');
      assert.strictEqual(classifyDisenchantmentStatus(-6.0), 'somatic_disenchantment');
      assert.strictEqual(classifyDisenchantmentStatus(-7.2), 'neuroplastic_extinction');
    });

    it('7. should detect negative Reward Prediction Error (RPE) when reality fails illusory expectations', () => {
      const illusoryExpectation = 9.0;
      const actualSomaticReality = -4.5;

      const rpe = calculatePredictionError(illusoryExpectation, actualSomaticReality);
      assert.strictEqual(rpe.predictionErrorDelta, -13.5);
      assert.strictEqual(rpe.isNegativePredictionError, true);
      assert.ok(rpe.interpretationTh.includes('Disenchantment'));
    });
  });

  describe('The Bigger Better Offer (BBO) Efficacy Quotient', () => {
    it('8. should calculate high efficacy quotient when substitute intrinsic value is high and craving BVR is low', () => {
      const substituteValue = 9.0; // Hand on heart / deep sigh
      const cravingBvr = -2.0;    // Already disenchanted
      const presence = 0.8;

      const result = calculateBBOEfficacyQuotient(substituteValue, cravingBvr, presence);
      // ((9 - (-2) + 10) / 20) * (1 + 0.2 * 0.8) = (21 / 20) * 1.16 = 1.05 * 1.16 = 1.218 -> clamped to 1.0
      assert.strictEqual(result.efficacyQuotient, 1.0);
      assert.strictEqual(result.isHighProbabilitySuccess, true);
    });

    it('9. should indicate lower efficacy quotient when craving BVR is strongly entrenched', () => {
      const substituteValue = 5.0;
      const cravingBvr = 9.5;
      const presence = 0.2;

      const result = calculateBBOEfficacyQuotient(substituteValue, cravingBvr, presence);
      assert.ok(result.efficacyQuotient < 0.5);
      assert.strictEqual(result.isHighProbabilitySuccess, false);
      assert.ok(result.recommendationTh.includes('RAIN Wave Surfing'));
    });
  });

  describe('RAIN Craving Wave Surfer (Recognize, Allow, Investigate, Note)', () => {
    it('10. should navigate stages across 300 seconds of craving wave trajectory', () => {
      const waveAt30 = simulateCravingWaveTrajectory(30, 8.0);
      assert.strictEqual(waveAt30.currentStage, 'recognize');

      const waveAt80 = simulateCravingWaveTrajectory(80, 8.0);
      assert.strictEqual(waveAt80.currentStage, 'allow');

      const waveAt150 = simulateCravingWaveTrajectory(150, 8.0);
      assert.strictEqual(waveAt150.currentStage, 'investigate');

      const waveAt250 = simulateCravingWaveTrajectory(250, 8.0);
      assert.strictEqual(waveAt250.currentStage, 'note');

      const waveAt300 = simulateCravingWaveTrajectory(300, 8.0);
      assert.strictEqual(waveAt300.currentStage, 'completed');
    });

    it('11. should progress craving surf state, append somatic notes, and award Prana on completion', () => {
      const initialSurf: RainCravingState = {
        id: 'surf-1',
        habitLoopId: 'loop-social-doomscroll',
        startTime: new Date().toISOString(),
        elapsedSeconds: 0,
        totalDurationSeconds: 300,
        stage: 'recognize',
        currentUrgeIntensity: 4.0,
        peakUrgeIntensity: 8.5,
        somatosensoryNotesTh: [],
        isCompleted: false,
        pranaAwarded: 0,
      };

      const step1 = progressRainCravingSurf(initialSurf, 120, 'รู้สึกแน่นกลางอก หายใจสั้น');
      assert.strictEqual(step1.elapsedSeconds, 120);
      assert.strictEqual(step1.stage, 'investigate');
      assert.strictEqual(step1.somatosensoryNotesTh.length, 1);
      assert.strictEqual(step1.isCompleted, false);

      const step2 = progressRainCravingSurf(step1, 180, 'คลื่นความอยากคลายตัว หายใจโล่งขึ้น');
      assert.strictEqual(step2.elapsedSeconds, 300);
      assert.strictEqual(step2.stage, 'completed');
      assert.strictEqual(step2.isCompleted, true);
      assert.strictEqual(step2.somatosensoryNotesTh.length, 2);
      // Base (30) + High Urge Bonus (15) because peakUrgeIntensity was 8.5 >= 7
      assert.strictEqual(step2.pranaAwarded, 45);
    });
  });

  describe('Full Disenchantment Audit Workflow & Habit Loop Management', () => {
    it('12. should perform full somatosensory audit, update habit BVR, and emit audit record', () => {
      const habit = createHabitLoopMapping({
        id: 'test-loop',
        habitNameTh: 'กินขนมหวานยามดึก',
        habitNameEn: 'Late Night Sugar',
        triggerCueTh: 'เหงาช่วงดึก',
        compulsiveBehaviorTh: 'กินไอศกรีม 2 ถ้วย',
        illusoryRewardTh: 'ความสุขฟิน',
        illusoryExpectedValue: 9.0,
        actualSomaticOutcomeTh: 'แน่นท้อง เลี่ยน กรดไหลย้อน',
        initialBvr: 8.5,
      });

      assert.strictEqual(habit.currentBvr, 8.5);
      assert.strictEqual(habit.disenchantmentAuditsCount, 0);
      assert.strictEqual(habit.status, 'entrenched_craving');

      const auditInput: SomatosensoryAuditInput = {
        gutComfortScore: -9,
        headClarityScore: -8,
        emotionalValenceScore: -8,
        mindfulPresence: 1.0,
        visceralNotesTh: 'จุกเสียดแน่นหน้าอก รู้สึกแย่มาก',
      };

      const { updatedHabit, auditRecord, pranaEarned } = performSomatosensoryAudit(
        habit,
        'audit-123',
        auditInput
      );

      assert.strictEqual(updatedHabit.disenchantmentAuditsCount, 1);
      assert.ok(updatedHabit.currentBvr < 8.5);
      assert.strictEqual(auditRecord.priorBvr, 8.5);
      assert.strictEqual(auditRecord.posteriorBvr, updatedHabit.currentBvr);
      assert.ok(auditRecord.predictionErrorDelta < 0);
      assert.strictEqual(pranaEarned, OFC_PRANA_REWARDS.DISENCHANTMENT_AUDIT);
    });

    it('13. should award milestone Prana when habit crosses into neuroplastic extinction', () => {
      const habitDoubt = createHabitLoopMapping({
        id: 'test-extinction-loop',
        habitNameTh: 'สูบบุหรี่ไฟฟ้าตอนเครียด',
        habitNameEn: 'Vaping When Stressed',
        triggerCueTh: 'เจองานด่วน',
        compulsiveBehaviorTh: 'สูบพอตรัวๆ 10 นาที',
        illusoryRewardTh: 'โล่งโปร่ง',
        illusoryExpectedValue: 8.0,
        actualSomaticOutcomeTh: 'แสบคอ เวียนหัว ใจสั่น',
        initialBvr: -5.5, // somatic_disenchantment tier
      });

      const auditInput: SomatosensoryAuditInput = {
        gutComfortScore: -10,
        headClarityScore: -10,
        emotionalValenceScore: -10,
        mindfulPresence: 1.0,
      };

      const { updatedHabit, pranaEarned } = performSomatosensoryAudit(
        habitDoubt,
        'audit-extinct',
        auditInput
      );

      assert.strictEqual(updatedHabit.status, 'neuroplastic_extinction');
      // Audit Prana (20) + Extinction Milestone (100) = 120
      assert.strictEqual(pranaEarned, 120);
    });

    it('14. should match and rank pre-built BBOs for a habit loop based on efficacy quotient', () => {
      const habit = createHabitLoopMapping({
        id: 'test-match-loop',
        habitNameTh: 'ไถฟีดบ่าย',
        habitNameEn: 'Afternoon Scroll',
        triggerCueTh: 'บ่าย 3 ล้า',
        compulsiveBehaviorTh: 'ไถฟีด',
        illusoryRewardTh: 'เพลิน',
        actualSomaticOutcomeTh: 'มึนหัว',
        initialBvr: 4.0,
      });

      const bbos = getPrebuiltBBOArsenal();
      const matches = matchOptimalBBO(habit, bbos, 0.7);

      assert.strictEqual(matches.length, bbos.length);
      assert.ok(matches[0].efficacyQuotient >= matches[1].efficacyQuotient);
      assert.ok(matches[0].bbo.intrinsicRewardValue >= 8.0);
    });

    it('15. should load rich pre-built habit loops with Thai & English metadata', () => {
      const prebuilt = getPrebuiltHabitLoops();
      assert.ok(prebuilt.length >= 4, 'Should contain at least 4 prebuilt habit loops');
      for (const loop of prebuilt) {
        assert.ok(loop.habitNameTh.length > 0);
        assert.ok(loop.triggerCueTh.length > 0);
        assert.ok(loop.compulsiveBehaviorTh.length > 0);
        assert.ok(loop.actualSomaticOutcomeTh.length > 0);
        assert.ok(loop.matchedBboIds.length > 0);
      }
    });
  });
});
