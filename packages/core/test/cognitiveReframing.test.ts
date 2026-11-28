// packages/core/test/cognitiveReframing.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHabitResistanceIndex,
  calculateWisdomXp,
  computeSelfEfficacyBoost,
  getSocraticTemplate,
  getAllSocraticTemplates,
  getCuratedQuickReframes,
  detectRecommendedIntervention,
  createCognitiveReflection,
  aggregateReflectionStats,
  SOCRATIC_TEMPLATES,
  type CognitiveDistortion,
} from '../src/cognitiveReframing.ts';

test('computeHabitResistanceIndex calculates accurate resistance with clamping', () => {
  // Baseline neutral: defer 0, difficulty 5, recovery 0.5 (neutral)
  // R = 0.35 * 0 + 0.40 * (5/10) + 0.25 * (1 - 0.5) = 0.20 + 0.125 = 0.325
  const baseline = computeHabitResistanceIndex(0, 5, 0.5);
  assert.equal(baseline, 0.325);

  // High resistance: defer 3, difficulty 10, recovery 0.0 (severely fatigued)
  // R = 0.35 * 1.0 + 0.40 * 1.0 + 0.25 * 1.0 = 1.0
  const maxResistance = computeHabitResistanceIndex(3, 10, 0);
  assert.equal(maxResistance, 1.0);

  // Recovery score in 0-100 format: 80 recovery (0.8)
  // defer 0, difficulty 2, recovery 80 -> 0.35 * 0 + 0.40 * 0.2 + 0.25 * 0.2 = 0.08 + 0.05 = 0.13
  const lowResistance = computeHabitResistanceIndex(0, 2, 80);
  assert.equal(lowResistance, 0.13);

  // Extreme inputs clamped to [0, 1.0]
  const clampedOver = computeHabitResistanceIndex(99, 50, -20);
  assert.equal(clampedOver, 1.0);
  const clampedUnder = computeHabitResistanceIndex(-5, 0, 150);
  assert.ok(clampedUnder >= 0 && clampedUnder <= 1.0);
});

test('calculateWisdomXp computes base XP, distortion weighting, and depth bonus', () => {
  // Catastrophizing base: 45, weight: 1.4 -> 45 * 1.4 = 63. Custom length 0 -> 63
  const xpCat = calculateWisdomXp('catastrophizing', 0);
  assert.equal(xpCat, 63);

  // With 30 characters -> depth bonus = Math.floor(30 / 15) = 2 -> 63 + 2 = 65
  const xpWithDepth = calculateWisdomXp('catastrophizing', 30);
  assert.equal(xpWithDepth, 65);

  // All or nothing base: 40, weight 1.3 -> 52. Depth capped at 15
  const xpCapped = calculateWisdomXp('all_or_nothing', 300);
  assert.equal(xpCapped, 52 + 15);
});

test('computeSelfEfficacyBoost scales based on distortion weight and reframing length', () => {
  // Empty reframing: depthScore = 0 -> boost = weight * 1.0
  const boostEmpty = computeSelfEfficacyBoost('catastrophizing', 0);
  assert.equal(boostEmpty, 1.4);

  // Full length (>= 60 chars): depthScore = 1.0 -> boost = 1.4 * 1.5 = 2.10
  const boostFull = computeSelfEfficacyBoost('catastrophizing', 60);
  assert.equal(boostFull, 2.1);

  // Should statement: weight 1.25 -> 1.25 * 1.0 = 1.25
  const boostShould = computeSelfEfficacyBoost('should_statement', 0);
  assert.equal(boostShould, 1.25);
});

test('getSocraticTemplate and getAllSocraticTemplates return valid psychology templates', () => {
  const templates = getAllSocraticTemplates();
  assert.equal(templates.length, 5);

  const distortions: CognitiveDistortion[] = [
    'all_or_nothing',
    'catastrophizing',
    'emotional_reasoning',
    'should_statement',
    'discounting_positive',
  ];

  for (const d of distortions) {
    const t = getSocraticTemplate(d);
    assert.equal(t.distortion, d);
    assert.ok(t.distortionLabel.length > 0);
    assert.ok(t.identifyingQuestion.length > 0);
    assert.ok(t.socraticReframingPrompts.length >= 3);
    assert.ok(t.evidenceCheckQuestion.length > 0);
    assert.ok(t.defaultMicroAction.length > 0);
    assert.ok(t.wisdomXpBase > 0);
    assert.ok(t.weight >= 1.0);
  }
});

test('getCuratedQuickReframes returns list of prompts', () => {
  const reframes = getCuratedQuickReframes('all_or_nothing');
  assert.ok(Array.isArray(reframes));
  assert.ok(reframes.length >= 3);
  assert.match(reframes[0], /Identity|2 นาที|1%/);
});

test('detectRecommendedIntervention triggers appropriately on procrastination triggers', () => {
  // Low friction habit -> no intervention
  const normal = detectRecommendedIntervention({
    id: 'h1',
    name: 'ดื่มน้ำ 1 แก้ว',
    deferCount: 0,
    difficulty: 2,
  }, 85);
  assert.equal(normal.shouldIntervene, false);
  assert.ok(normal.resistanceScore < 0.65);

  // Habit postponed >= 2 times -> All-or-Nothing intervention
  const postponed = detectRecommendedIntervention({
    id: 'h2',
    name: 'เขียนบทความวิจัย',
    deferCount: 2,
    difficulty: 6,
  }, 70);
  assert.equal(postponed.shouldIntervene, true);
  assert.equal(postponed.recommendedDistortion, 'all_or_nothing');
  assert.match(postponed.reason, /เลื่อนทำนิสัยนี้แล้ว 2 ครั้ง/);

  // Very high difficulty (9/10) with low recovery -> Catastrophizing
  const highDiff = detectRecommendedIntervention({
    id: 'h3',
    name: 'วิ่ง 15 กม.',
    deferCount: 1,
    difficulty: 9,
  }, 20);
  assert.equal(highDiff.shouldIntervene, true);
  assert.equal(highDiff.recommendedDistortion, 'catastrophizing');

  // Low recovery and high resistance -> Should statement
  const lowRec = detectRecommendedIntervention({
    id: 'h4',
    name: 'ซ้อมกีตาร์',
    deferCount: 1,
    difficulty: 7,
  }, 15);
  assert.equal(lowRec.shouldIntervene, true);
  assert.equal(lowRec.recommendedDistortion, 'should_statement');
});

test('createCognitiveReflection builds validated reflection log with XP', () => {
  const reflection = createCognitiveReflection({
    habitId: 'h_deep_work',
    habitName: 'เขียนหนังสือ 60 นาที',
    distortion: 'catastrophizing',
    automaticThought: 'วันนี้เหนื่อยมาก เริ่มเขียนต้องปวดหัวแน่ๆ',
    reframedThought: 'แค่เขียน 5 นาทีแรกก็พอ ไม่จำเป็นต้องเสร็จทั้งบท',
    chosenMicroAction: 'เปิดไฟล์แล้วเขียน 3 ประโยคแรก',
    deferCount: 2,
    difficulty: 8,
    autonomicRecovery: 50,
  });

  assert.ok(reflection.id.startsWith('refl_'));
  assert.equal(reflection.habitId, 'h_deep_work');
  assert.equal(reflection.distortion, 'catastrophizing');
  assert.equal(reflection.automaticThought, 'วันนี้เหนื่อยมาก เริ่มเขียนต้องปวดหัวแน่ๆ');
  assert.equal(reflection.reframedThought, 'แค่เขียน 5 นาทีแรกก็พอ ไม่จำเป็นต้องเสร็จทั้งบท');
  assert.ok(reflection.wisdomXpAwarded >= 63);
  assert.ok(reflection.selfEfficacyBoost > 1.4);
  assert.ok(reflection.resistanceScoreBefore >= 0.5);
  assert.ok(new Date(reflection.completedAt).getTime() > 0);
});

test('aggregateReflectionStats aggregates correctly across logs', () => {
  // Empty array
  const emptyStats = aggregateReflectionStats([]);
  assert.equal(emptyStats.totalReflections, 0);
  assert.equal(emptyStats.totalWisdomXp, 0);
  assert.equal(emptyStats.topDistortion, null);

  // Multiple logs
  const log1 = createCognitiveReflection({
    habitId: 'h1',
    habitName: 'ออกกำลังกาย',
    distortion: 'catastrophizing',
    automaticThought: 'เหนื่อยแน่ๆ',
    reframedThought: 'ทำ 5 นาทีพอ',
    chosenMicroAction: 'ยืดเหยียด 3 นาที',
  });

  const log2 = createCognitiveReflection({
    habitId: 'h2',
    habitName: 'อ่านหนังสือ',
    distortion: 'catastrophizing',
    automaticThought: 'อ่านไม่ทันสอบ',
    reframedThought: 'อ่าน 2 หน้าก็ยังดี',
    chosenMicroAction: 'เปิดบทที่ 1',
  });

  const log3 = createCognitiveReflection({
    habitId: 'h3',
    habitName: 'ทำความสะอาดโต๊ะ',
    distortion: 'all_or_nothing',
    automaticThought: 'ถ้าไม่จัดทั้งห้องก็รกเหมือนเดิม',
    reframedThought: 'เก็บแก้วน้ำแก้วเดียวก่อน',
    chosenMicroAction: 'เก็บแก้วน้ำไปล้าง',
  });

  const stats = aggregateReflectionStats([log1, log2, log3]);
  assert.equal(stats.totalReflections, 3);
  assert.equal(stats.totalWisdomXp, log1.wisdomXpAwarded + log2.wisdomXpAwarded + log3.wisdomXpAwarded);
  assert.equal(stats.topDistortion, 'catastrophizing');
  assert.equal(stats.distortionBreakdown.catastrophizing, 2);
  assert.equal(stats.distortionBreakdown.all_or_nothing, 1);
  assert.equal(stats.distortionBreakdown.emotional_reasoning, 0);
  assert.ok(stats.averageSelfEfficacyBoost > 1.0);
});
