import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHedonicLeverageRatio,
  calculateEscrowDecay,
  calculateSatiationIndex,
  createDefaultBundle,
  createInitialEscrowLedger,
  depositEscrowMinutes,
  consumeEscrowMinutes,
  generateCravingIntercept,
  getPrebuiltTemptationTemplates,
} from '../src/temptationBundle.ts';

test('calculateHedonicLeverageRatio computes correct HLR and willpower conservation scores', () => {
  // Balanced: Potency 4, Friction 4, Aversion 1 => denominator = 4 * (1 + 0.15) = 4.6, numerator = 4 * 1.25 = 5.0 => 5 / 4.6 ≈ 1.09
  const resBalanced = calculateHedonicLeverageRatio(4, 4, 1);
  assert.equal(resBalanced.hlr, 1.09);
  assert.equal(resBalanced.status, 'balanced_leverage');
  assert.ok(resBalanced.willpowerConservationScore >= 50);

  // Effortless Flow: High potency (5), low friction (1), aversion 0 => numerator = 6.25, denominator = 1 => HLR = 6.25
  const resFlow = calculateHedonicLeverageRatio(5, 1, 0);
  assert.equal(resFlow.hlr, 6.25);
  assert.equal(resFlow.status, 'effortless_flow');
  assert.equal(resFlow.willpowerConservationScore, 100);

  // Insufficient Pull: Low potency (1), high friction (5), aversion 3 => numerator = 1.25, denominator = 5 * 1.45 = 7.25 => HLR ≈ 0.17
  const resWeak = calculateHedonicLeverageRatio(1, 5, 3);
  assert.equal(resWeak.hlr, 0.17);
  assert.equal(resWeak.status, 'insufficient_pull');
  assert.equal(resWeak.willpowerConservationScore, 10); // Clamped minimum
});

test('calculateEscrowDecay handles exponential decay and zero boundaries', () => {
  const now = 100000000;
  const halfLifeHours = 24;
  const oneHourMs = 3600 * 1000;

  // Zero balance
  assert.deepEqual(calculateEscrowDecay(0, now - 1000, now), {
    remainingBalance: 0,
    decayedMinutes: 0,
  });

  // Future or same timestamp: no decay
  assert.deepEqual(calculateEscrowDecay(60, now + 1000, now), {
    remainingBalance: 60,
    decayedMinutes: 0,
  });

  // Exactly 24 hours later: balance should halve from 60 to 30
  const twentyFourHoursAgo = now - 24 * oneHourMs;
  const res24 = calculateEscrowDecay(60, twentyFourHoursAgo, now, halfLifeHours);
  assert.equal(res24.remainingBalance, 30);
  assert.equal(res24.decayedMinutes, 30);

  // Exactly 48 hours later (2 half-lives): balance should quarter from 60 to 15
  const fortyEightHoursAgo = now - 48 * oneHourMs;
  const res48 = calculateEscrowDecay(60, fortyEightHoursAgo, now, halfLifeHours);
  assert.equal(res48.remainingBalance, 15);
  assert.equal(res48.decayedMinutes, 45);
});

test('calculateSatiationIndex measures habituation and flags fatigue threshold', () => {
  // Brand new bundle: 0 consumption
  const fresh = calculateSatiationIndex(0, 1);
  assert.equal(fresh.satiationIndex, 0);
  assert.equal(fresh.isFatigued, false);

  // Moderate usage: 5 times in 10 days
  const moderate = calculateSatiationIndex(5, 10);
  assert.ok(moderate.satiationIndex > 0.3 && moderate.satiationIndex < 0.6);
  assert.equal(moderate.isFatigued, false);

  // Heavy habituation: 20 times in 5 days (frequency 4.0/day)
  const fatigued = calculateSatiationIndex(20, 5);
  assert.ok(fatigued.satiationIndex >= 0.72);
  assert.equal(fatigued.isFatigued, true);
  assert.ok(fatigued.recommendation.includes('Dopamine Satiation'));
});

test('createDefaultBundle, createInitialEscrowLedger, deposit and consume work seamlessly', () => {
  const bundle = createDefaultBundle({
    habitId: 'habit-running',
    habitName: 'วิ่งออกกำลังกาย 30 นาที',
    indulgenceTitle: 'ดูซีรีส์ไซไฟตอนใหม่',
    category: 'streaming_video',
    minutesRewardPerSession: 40,
  });

  assert.ok(bundle.id.startsWith('bundle-'));
  assert.equal(bundle.habitName, 'วิ่งออกกำลังกาย 30 นาที');
  assert.equal(bundle.minutesRewardPerSession, 40);
  assert.equal(bundle.active, true);

  // Ledger flow
  let ledger = createInitialEscrowLedger(bundle.id);
  assert.equal(ledger.balanceMinutes, 0);

  // Deposit 40 minutes
  ledger = depositEscrowMinutes(ledger, 40);
  assert.equal(ledger.balanceMinutes, 40);
  assert.equal(ledger.totalEarnedMinutes, 40);

  // Consume 25 minutes
  const consume1 = consumeEscrowMinutes(ledger, 25);
  assert.equal(consume1.success, true);
  assert.equal(consume1.grantedMinutes, 25);
  assert.equal(consume1.updatedLedger.balanceMinutes, 15);
  assert.equal(consume1.updatedLedger.totalConsumedMinutes, 25);

  // Consume remaining 15 minutes plus excess (attempting 30)
  const consume2 = consumeEscrowMinutes(consume1.updatedLedger, 30);
  assert.equal(consume2.success, true);
  assert.equal(consume2.grantedMinutes, 15); // Clamped to available balance
  assert.equal(consume2.updatedLedger.balanceMinutes, 0);
  assert.equal(consume2.updatedLedger.totalConsumedMinutes, 40);

  // Consume when empty
  const consume3 = consumeEscrowMinutes(consume2.updatedLedger, 10);
  assert.equal(consume3.success, false);
  assert.equal(consume3.grantedMinutes, 0);
});

test('generateCravingIntercept builds an actionable micro-sprint challenge', () => {
  const bundle = createDefaultBundle({
    habitId: 'habit-study',
    habitName: 'อ่านหนังสือเตรียมสอบ',
    indulgenceTitle: 'เล่นเกม Valorant',
    frictionLevel: 4,
    minutesRewardPerSession: 40,
  });

  const challenge = generateCravingIntercept(bundle);
  assert.ok(challenge.id.startsWith('intercept-'));
  assert.equal(challenge.bundleId, bundle.id);
  assert.equal(challenge.coreHabitId, 'habit-study');
  assert.ok(challenge.action.length > 3);
  assert.ok(challenge.targetAmount > 0);
  assert.equal(challenge.unlockedMinutes, 20); // 50% of 40 minutes
  assert.equal(challenge.expirationMinutes, 15);
});

test('getPrebuiltTemptationTemplates provides comprehensive scientific presets', () => {
  const templates = getPrebuiltTemptationTemplates();
  assert.ok(templates.length >= 5);

  const categories = templates.map((t) => t.category);
  assert.ok(categories.includes('streaming_video'));
  assert.ok(categories.includes('audio_podcast'));
  assert.ok(categories.includes('gaming'));
  assert.ok(categories.includes('treat_snack'));
  assert.ok(categories.includes('social_browsing'));

  for (const t of templates) {
    assert.ok(t.indulgenceTitle.length > 5);
    assert.ok(t.suggestedHabitName.length > 5);
    assert.ok(t.potencyScore >= 1 && t.potencyScore <= 5);
    assert.ok(t.frictionLevel >= 1 && t.frictionLevel <= 5);
    assert.ok(t.minutesRewardPerSession > 0);
  }
});
