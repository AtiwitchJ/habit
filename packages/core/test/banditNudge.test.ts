import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createIdentityMatrix,
  dotProduct,
  solveLinearSystem,
  extractNudgeContext,
  initializeBanditModel,
  initializeFatigueLedger,
  initializeSendTimeDistribution,
  calculateDecayedFatigue,
  updateFatigueLedger,
  recordCheckinTimestamp,
  computeOptimalSendTime,
  selectNudgeArm,
  updateBanditArm,
  calculateNudgeReward,
  generateNudgeCopy,
  type WoopInterventionPlan,
} from '../src/banditNudge.ts';

test('createIdentityMatrix & solveLinearSystem correctly solves Ax = y', () => {
  const I = createIdentityMatrix(3, 2.0);
  assert.deepEqual(I, [
    [2, 0, 0],
    [0, 2, 0],
    [0, 0, 2],
  ]);

  // Solve simple 2x2:
  // [2, 1] [x1] = [5]
  // [1, 3] [x2] = [5]  => x1 = 2, x2 = 1
  const A = [
    [2, 1],
    [1, 3],
  ];
  const y = [5, 5];
  const x = solveLinearSystem(A, y);

  assert.ok(Math.abs(x[0] - 2) < 1e-6);
  assert.ok(Math.abs(x[1] - 1) < 1e-6);
});

test('extractNudgeContext produces properly bounded features', () => {
  const ctx = extractNudgeContext({
    streak: 45, // should cap at 1.0 (streak/30)
    currentHour: 20,
    typicalHour: 18, // +2 hours drift
    isWeekend: true,
    fatigue: 0.45,
    recentCtr: 0.8,
    friction: 0.7,
  });

  assert.equal(ctx.length, 7);
  assert.equal(ctx[0], 1.0); // Bias
  assert.equal(ctx[1], 1.0); // Streak cap
  assert.ok(Math.abs(ctx[2] - 2 / 12) < 1e-4); // Drift
  assert.equal(ctx[3], 1.0); // Weekend
  assert.equal(ctx[4], 0.45); // Fatigue
  assert.equal(ctx[5], 0.8); // CTR
  assert.equal(ctx[6], 0.7); // Friction
});

test('fatigue ledger decays over time and compounds on ignored notifications', () => {
  const ledger = initializeFatigueLedger(0.75, 24);
  const now = 1700000000000;

  // After 24 hours (1 half-life), fatigue decays by half
  const oneDayLater = now + 24 * 60 * 60 * 1000;
  const decayed = calculateDecayedFatigue({ ...ledger, currentFatigue: 0.6, lastInteractionTimeMs: now }, oneDayLater);
  assert.ok(Math.abs(decayed - 0.3) < 0.01);

  // Consecutive ignored adds compounding penalty
  let updated = updateFatigueLedger(ledger, 'sent_and_ignored', now);
  assert.ok(updated.currentFatigue > ledger.currentFatigue);
  assert.equal(updated.consecutiveIgnored, 1);

  updated = updateFatigueLedger(updated, 'sent_and_ignored', now);
  assert.equal(updated.consecutiveIgnored, 2);

  // Engagement clears consecutive ignored and lowers fatigue
  const converted = updateFatigueLedger(updated, 'converted', now);
  assert.equal(converted.consecutiveIgnored, 0);
  assert.ok(converted.currentFatigue < updated.currentFatigue);
});

test('Dynamic Send-Time Optimization (DSTO) identifies modal hour with lead-time', () => {
  let dist = initializeSendTimeDistribution(20);

  // With < 3 checkins, returns fallback
  const early = computeOptimalSendTime(dist, 8);
  assert.equal(early.optimalHour, 7);
  assert.equal(early.optimalMinute, 40);
  assert.equal(early.confidenceScore, 0.1);

  // Record 10 checkins around 20:00 (8 PM)
  for (let i = 0; i < 8; i++) dist = recordCheckinTimestamp(dist, 20);
  dist = recordCheckinTimestamp(dist, 19);
  dist = recordCheckinTimestamp(dist, 21);

  const optimal = computeOptimalSendTime(dist);
  // Modal hour is 20:00, with 20 min lead => 19:40
  assert.equal(optimal.optimalHour, 19);
  assert.equal(optimal.optimalMinute, 40);
  assert.ok(optimal.confidenceScore >= 0.7);
});

test('selectNudgeArm enforces Strategic Silence when fatigue exceeds threshold', () => {
  const model = initializeBanditModel();
  const context = extractNudgeContext({
    streak: 10,
    currentHour: 19,
    typicalHour: 20,
    isWeekend: false,
    fatigue: 0.85, // Above 0.75 threshold
    recentCtr: 0.2,
    friction: 0.5,
  });
  const fatigueLedger = {
    ...initializeFatigueLedger(0.75),
    currentFatigue: 0.85,
    lastInteractionTimeMs: Date.now(),
  };
  const dist = initializeSendTimeDistribution();

  const decision = selectNudgeArm(
    model,
    context,
    fatigueLedger,
    Date.now(),
    dist,
    'สมาธิ 15 นาที',
    10
  );

  assert.equal(decision.selectedArm, 'strategic_silence');
  assert.equal(decision.isStrategicSilence, true);
  assert.equal(decision.copy.title, '');
  assert.ok(decision.rationale.includes('Strategic Silence active'));
});

test('selectNudgeArm selects active arm and incorporates WOOP plan', () => {
  const model = initializeBanditModel();
  const context = extractNudgeContext({
    streak: 12,
    currentHour: 8,
    typicalHour: 8,
    isWeekend: false,
    fatigue: 0.2,
    recentCtr: 0.6,
    friction: 0.4,
  });
  const fatigueLedger = initializeFatigueLedger(0.75);
  const dist = initializeSendTimeDistribution();
  const woop: WoopInterventionPlan = {
    wish: 'ออกกำลังกายตอนเช้า',
    outcome: 'รู้สึกกระปรี้กระเปร่าและมีพลัง',
    obstacle: 'ง่วงนอนและไม่อยากลุก',
    ifThenPlan: 'วางชุดวิ่งไว้ข้างเตียงแล้วสวมทันที',
  };

  const decision = selectNudgeArm(
    model,
    context,
    fatigueLedger,
    Date.now(),
    dist,
    'วิ่งเช้า 30 นาที',
    12,
    woop
  );

  assert.equal(decision.isStrategicSilence, false);
  assert.ok(decision.copy.title.length > 0);
  assert.ok(decision.copy.body.length > 0);
  assert.ok(decision.ucbScore > 0);
});

test('Bandit online updating reinforces rewarded arm under specific contexts', () => {
  let model = initializeBanditModel(7, 0.2, 1.0);
  const dist = initializeSendTimeDistribution();
  const fatigue = initializeFatigueLedger();
  const now = Date.now();

  const highStreakContext = extractNudgeContext({
    streak: 25,
    currentHour: 21,
    typicalHour: 20,
    isWeekend: false,
    fatigue: 0.1,
    recentCtr: 0.9,
    friction: 0.4,
  });

  // Provide high reward for 'loss_aversion' 5 times in this context
  for (let i = 0; i < 5; i++) {
    model = updateBanditArm(model, 'loss_aversion', highStreakContext, 1.0);
  }

  // Next decision under identical high-streak context should strongly favor 'loss_aversion'
  const decision = selectNudgeArm(
    model,
    highStreakContext,
    fatigue,
    now,
    dist,
    'อ่านหนังสือ 20 หน้า',
    25
  );

  assert.equal(decision.selectedArm, 'loss_aversion');
  assert.ok(decision.copy.title.includes('25 วัน'));
});

test('calculateNudgeReward scores actions accurately', () => {
  assert.equal(calculateNudgeReward({ nudgeId: '1', arm: 'micro_dare', contextVector: [], action: 'converted_fast' }), 1.0);
  assert.equal(calculateNudgeReward({ nudgeId: '2', arm: 'micro_dare', contextVector: [], action: 'converted_late' }), 0.4);
  assert.equal(calculateNudgeReward({ nudgeId: '3', arm: 'micro_dare', contextVector: [], action: 'dismissed' }), -0.25);
  assert.equal(calculateNudgeReward({ nudgeId: '4', arm: 'micro_dare', contextVector: [], action: 'unsubscribed_or_muted' }), -2.0);
});

test('generateNudgeCopy returns rich tailored copy for each arm', () => {
  const la = generateNudgeCopy('loss_aversion', 'วิดพื้น 50 ที', 14);
  assert.ok(la.title.includes('14 วัน'));

  const id = generateNudgeCopy('identity_affirmation', 'ฝึกเขียนโค้ด', 5);
  assert.ok(id.body.includes('โหวตให้กับตัวตน'));

  const dare = generateNudgeCopy('micro_dare', 'ดื่มน้ำ 1 แก้ว', 1);
  assert.ok(dare.title.includes('2 นาที'));

  const humor = generateNudgeCopy('playful_humor', 'ฝึกกีตาร์', 3);
  assert.ok(humor.title.includes('ยังรออยู่นะ'));
  assert.ok(humor.body.includes('แวะมาแตะสำเร็จ'));

  const woop = generateNudgeCopy('woop_if_then', 'สมาธิ', 7, {
    wish: 'ใจสงบ',
    outcome: 'มีสมาธิ',
    obstacle: 'ฟุ้งซ่าน',
    ifThenPlan: 'หายใจลึก 3 ครั้งแล้วนับ 1 ถึง 10',
  });
  assert.ok(woop.body.includes('ฟุ้งซ่าน'));
  assert.ok(woop.body.includes('หายใจลึก 3 ครั้ง'));
});
