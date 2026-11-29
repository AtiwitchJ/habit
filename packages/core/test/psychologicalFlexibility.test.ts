import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWillingness,
  calculateCosineSimilarity,
  calculateValuesCongruencyIndex,
  getValueDomainVector,
  getHabitCategoryVector,
  calculateCommittedActionProbability,
  defusionTextReframing,
  getPrebuiltDefusionAirlockExercises,
  getDefusionExerciseById,
  assessHexaflexPillars,
  generateHexaflexProfile,
  getValueDomainMetadata,
  formatHexaflexPillarName,
  type DefusionAirlockLog,
  type ValuesCommitment
} from '../src/psychologicalFlexibility.ts';

test('Sprint 65: Acceptance & Commitment Therapy (ACT) Hexaflex Habit Engine', async (t) => {
  await t.test('Test 1: Discomfort-Willingness Dial strictly respects bounds [0.05, 1.00] and monotonicity', () => {
    const lowDial = calculateWillingness(0, 5, 1);
    const midDial = calculateWillingness(5, 3, 3);
    const highDial = calculateWillingness(10, 1, 5);

    assert.ok(lowDial >= 0.05, `lowDial ${lowDial} must be >= 0.05`);
    assert.ok(highDial <= 1.0, `highDial ${highDial} must be <= 1.00`);
    assert.ok(lowDial < midDial, `lowDial ${lowDial} should be less than midDial ${midDial}`);
    assert.ok(midDial < highDial, `midDial ${midDial} should be less than highDial ${highDial}`);

    // Extreme out-of-range clamping tests
    const clampedNegative = calculateWillingness(-10, 10, -5);
    const clampedExcessive = calculateWillingness(100, -10, 50);
    assert.ok(clampedNegative >= 0.05, 'Negative dial clamps to >= 0.05');
    assert.ok(clampedExcessive <= 1.0, 'Excessive dial clamps to <= 1.00');
  });

  await t.test('Test 2: Avoidance intensity penalizes while Defusion clarity enhances willingness', () => {
    const baseline = calculateWillingness(5, 3, 3);
    const highAvoidance = calculateWillingness(5, 5, 3);
    const highDefusion = calculateWillingness(5, 3, 5);

    assert.ok(highAvoidance < baseline, 'Higher avoidance urge should lower willingness');
    assert.ok(highDefusion > baseline, 'Higher defusion clarity should elevate willingness');
  });

  await t.test('Test 3: Cosine Similarity and Values Congruency Index (VCI) calculation', () => {
    const vecA = [1, 0, 0, 0, 0];
    const vecB = [1, 0, 0, 0, 0];
    const vecC = [0, 1, 0, 0, 0];

    const simIdentical = calculateCosineSimilarity(vecA, vecB);
    const simOrthogonal = calculateCosineSimilarity(vecA, vecC);

    assert.strictEqual(simIdentical, 1.0, 'Identical vectors should have similarity 1.0');
    assert.strictEqual(simOrthogonal, 0.5, 'Orthogonal normalized similarity should be 0.5');

    const emptySim = calculateCosineSimilarity([], []);
    assert.strictEqual(emptySim, 0.5, 'Empty vectors should return safe fallback 0.5');

    const vciIdentical = calculateValuesCongruencyIndex(vecA, vecB);
    const vciOrthogonal = calculateValuesCongruencyIndex(vecA, vecC);
    assert.strictEqual(vciIdentical, 1.0, 'VCI for identical vectors should be 1.0');
    assert.ok(vciOrthogonal >= 0.1 && vciOrthogonal <= 1.0, 'VCI for orthogonal should be in [0.1, 1.0]');
  });

  await t.test('Test 4: Value domain vectors and category heuristics are well-formed', () => {
    const vitalityVec = getValueDomainVector('vitality_health');
    const masteryVec = getValueDomainVector('mastery_growth');
    const connectionVec = getValueDomainVector('authentic_connection');
    const integrityVec = getValueDomainVector('courage_integrity');
    const tranquilityVec = getValueDomainVector('inner_tranquility');

    assert.strictEqual(vitalityVec.length, 5, 'Vectors must be 5-dimensional');
    assert.strictEqual(masteryVec.length, 5);
    assert.strictEqual(connectionVec.length, 5);
    assert.strictEqual(integrityVec.length, 5);
    assert.strictEqual(tranquilityVec.length, 5);

    const workoutCategory = getHabitCategoryVector('ออกกำลังกายยามเช้า');
    const meditationCategory = getHabitCategoryVector('meditation & calm breathing');
    const codingCategory = getHabitCategoryVector('study typescript code');

    const workoutVitalityVCI = calculateValuesCongruencyIndex(workoutCategory, vitalityVec);
    const meditationTranquilityVCI = calculateValuesCongruencyIndex(meditationCategory, tranquilityVec);
    const codingMasteryVCI = calculateValuesCongruencyIndex(codingCategory, masteryVec);

    assert.ok(workoutVitalityVCI >= 0.8, `Workout should align strongly with Vitality: ${workoutVitalityVCI}`);
    assert.ok(meditationTranquilityVCI >= 0.8, `Meditation should align strongly with Tranquility: ${meditationTranquilityVCI}`);
    assert.ok(codingMasteryVCI >= 0.8, `Coding should align strongly with Mastery: ${codingMasteryVCI}`);
  });

  await t.test('Test 5: Committed Action Probability responds to VCI, Willingness, and Friction', () => {
    const highProb = calculateCommittedActionProbability(0.95, 0.9, 1.0);
    const lowProb = calculateCommittedActionProbability(0.2, 0.1, 5.0);

    assert.ok(highProb >= 0.01 && highProb <= 0.99, 'highProb must be bounded in [0.01, 0.99]');
    assert.ok(lowProb >= 0.01 && lowProb <= 0.99, 'lowProb must be bounded in [0.01, 0.99]');
    assert.ok(highProb > lowProb, `highProb (${highProb}) must be greater than lowProb (${lowProb})`);

    // Effect of friction alone
    const lowFrictionProb = calculateCommittedActionProbability(0.8, 0.8, 1.0);
    const highFrictionProb = calculateCommittedActionProbability(0.8, 0.8, 5.0);
    assert.ok(lowFrictionProb > highFrictionProb, 'Lower friction must yield higher committed action probability');
  });

  await t.test('Test 6: Cognitive Defusion 3-Stage Text Transformer', () => {
    const rawThought = 'ฉันเหนื่อยเกินไปและไม่มีสมาธิเลย';
    const reframed = defusionTextReframing(rawThought);

    assert.strictEqual(reframed.original, rawThought);
    assert.ok(reframed.defusedStage1.includes('สังเกตเห็นว่า'), 'Stage 1 includes notice framing');
    assert.ok(reframed.defusedStage1.includes(rawThought));
    assert.ok(reframed.defusedStage2.includes('เหมือนเมฆที่ลอยผ่านท้องฟ้า'), 'Stage 2 includes self-as-context sky metaphor');
    assert.ok(reframed.valuesInquiryTh.length > 0, 'Values inquiry prompt must be provided');

    // Blank thought handling
    const emptyReframed = defusionTextReframing('   ');
    assert.ok(emptyReframed.original.length > 0, 'Blank thought falls back to default');
  });

  await t.test('Test 7: Prebuilt Defusion Airlock Exercises catalog is rich and valid', () => {
    const exercises = getPrebuiltDefusionAirlockExercises();
    assert.strictEqual(exercises.length, 4, 'Should contain 4 canonical ACT metaphor exercises');

    const expectedMetaphors = ['leaves_on_stream', 'passengers_on_bus', 'radio_doom_gloom', 'name_the_story'];
    for (const metaphor of expectedMetaphors) {
      const ex = exercises.find((e) => e.metaphorType === metaphor);
      assert.ok(ex, `Exercise with metaphor ${metaphor} must exist`);
      assert.ok(ex!.durationSeconds >= 20 && ex!.durationSeconds <= 45, 'Duration in 20-45s');
      assert.ok(ex!.scriptTh.length >= 3, 'Must have at least 3 guide script steps');
      assert.ok(ex!.pranaReward > 0, 'Must have positive prana reward');
    }

    const byId = getDefusionExerciseById('passengers_on_bus');
    assert.ok(byId, 'getDefusionExerciseById should resolve passengers_on_bus');
    assert.strictEqual(byId?.nameTh.includes('ผู้โดยสาร'), true);

    const nonExistent = getDefusionExerciseById('non_existent');
    assert.strictEqual(nonExistent, undefined);
  });

  await t.test('Test 8: Hexaflex 6-Pillar Radar Assessment aggregates multidimensional health', () => {
    const dummyLogs: DefusionAirlockLog[] = [
      {
        id: 'log-1',
        habitId: 'habit-1',
        stickyThoughtContent: 'ทำไม่ไหวหรอก',
        defusionTechnique: 'leaves_on_stream',
        willingnessPre: 3,
        willingnessPost: 8,
        avoidanceIntensity: 4,
        committedActionTaken: true,
        pranaEarned: 20,
        timestamp: '2026-11-29T08:00:00.000Z'
      },
      {
        id: 'log-2',
        habitId: 'habit-2',
        stickyThoughtContent: 'ไว้ค่อยทำพรุ่งนี้',
        defusionTechnique: 'passengers_on_bus',
        willingnessPre: 2,
        willingnessPost: 7,
        avoidanceIntensity: 3,
        committedActionTaken: true,
        pranaEarned: 25,
        timestamp: '2026-11-29T09:00:00.000Z'
      }
    ];

    const dummyCommitments: ValuesCommitment[] = [
      {
        id: 'vc-1',
        habitId: 'habit-1',
        valueDomain: 'vitality_health',
        underlyingWhyStatement: 'เพื่อสุขภาพที่ดีและพลังงานเต็มเปี่ยม',
        vciScore: 0.92,
        createdAt: '2026-11-29T00:00:00.000Z',
        updatedAt: '2026-11-29T00:00:00.000Z'
      }
    ];

    const radar = assessHexaflexPillars(dummyLogs, dummyCommitments, 7);

    assert.strictEqual(radar.pillars.length, 6, 'All 6 Hexaflex pillars must be evaluated');
    assert.ok(radar.overallFlexibilityIndex >= 0.0 && radar.overallFlexibilityIndex <= 1.0);
    assert.ok(radar.flexibilityTierTh.length > 0);
    assert.ok(radar.primaryStrength);
    assert.ok(radar.primaryGrowthEdge);

    for (const p of radar.pillars) {
      assert.ok(p.score >= 0.0 && p.score <= 1.0, `${p.pillar} score must be in [0, 1]`);
      assert.ok(['emerging', 'developing', 'resilient', 'mastered'].includes(p.status));
    }
  });

  await t.test('Test 9: generateHexaflexProfile generates personalized insight and recommendation', () => {
    const dummyCommitments: ValuesCommitment[] = [
      {
        id: 'vc-1',
        habitId: 'h-fitness',
        valueDomain: 'vitality_health',
        underlyingWhyStatement: 'เพื่อความสดชื่นและมีอายุยืนยาว',
        vciScore: 0.88,
        createdAt: '2026-11-29T00:00:00.000Z',
        updatedAt: '2026-11-29T00:00:00.000Z'
      }
    ];

    const profile = generateHexaflexProfile(7, 2, 4, 'h-fitness', dummyCommitments, 2.0);

    assert.ok(profile.willingnessScore >= 0.05 && profile.willingnessScore <= 1.0);
    assert.strictEqual(profile.activeValueDomain, 'vitality_health');
    assert.strictEqual(profile.valuesCongruencyIndex, 0.88);
    assert.ok(profile.actionProbability >= 0.01 && profile.actionProbability <= 0.99);
    assert.ok(profile.recommendationTh.length > 0);
  });

  await t.test('Test 10: Metadata helpers provide rich Thai localization and iconography', () => {
    const vitalityMeta = getValueDomainMetadata('vitality_health');
    assert.ok(vitalityMeta.titleTh.includes('พลังชีวิต'));
    assert.strictEqual(vitalityMeta.icon, '🌱');
    assert.strictEqual(vitalityMeta.color, '#10b981');

    const defusionPillarMeta = formatHexaflexPillarName('cognitive_defusion');
    assert.ok(defusionPillarMeta.nameTh.includes('ถอยห่าง'));
    assert.ok(defusionPillarMeta.descriptionTh.length > 0);
  });
});
