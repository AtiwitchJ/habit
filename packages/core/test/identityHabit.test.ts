import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLallyAutomaticity,
  resolveIdentityStage,
  createPresetIdentities,
  castIdentityVote,
  evaluateIdentity,
  evaluateIdentityPortfolio,
  generateAffirmationToast,
  type IdentityDef,
  type IdentityVoteRecord,
} from '../src/identityHabit.ts';

test('computeLallyAutomaticity adheres to Lally 2009 66-day logistic plateau curve', () => {
  // Test zero / negative
  assert.equal(computeLallyAutomaticity(0), 0);
  assert.equal(computeLallyAutomaticity(-5), 0);

  // Test 21 days (popular myth stage - only ~28.7% automaticity)
  const auto21 = computeLallyAutomaticity(21);
  assert.ok(auto21 >= 25 && auto21 <= 32, `auto21 should be ~28.7%, got ${auto21}`);

  // Test 35 days (sigmoid midpoint x0 = 50%)
  const auto35 = computeLallyAutomaticity(35);
  assert.ok(Math.abs(auto35 - 50) <= 1, `auto35 should be ~50%, got ${auto35}`);

  // Test 66 days (Dr. Phillippa Lally empirical median plateau ~88.2%)
  const auto66 = computeLallyAutomaticity(66);
  assert.ok(auto66 >= 85 && auto66 <= 92, `auto66 should be ~88.2%, got ${auto66}`);

  // Test 100+ days (asymptotic mastery near 98-100%)
  const auto100 = computeLallyAutomaticity(100);
  assert.ok(auto100 >= 97 && auto100 <= 100, `auto100 should be ~98.5%, got ${auto100}`);

  // Consistency multiplier test
  const auto66Inconsistent = computeLallyAutomaticity(66, 0.8);
  assert.ok(auto66Inconsistent < auto66, 'Inconsistency should reduce automaticity score');
});

test('resolveIdentityStage transitions correctly through four behavioral tiers', () => {
  // Seedling (0 - 20)
  const s0 = resolveIdentityStage(0);
  assert.equal(s0.stage, 'seedling');
  assert.equal(s0.votesToNext, 21);

  const s20 = resolveIdentityStage(20);
  assert.equal(s20.stage, 'seedling');
  assert.equal(s20.votesToNext, 1);

  // Emerging (21 - 65)
  const s21 = resolveIdentityStage(21);
  assert.equal(s21.stage, 'emerging');
  assert.equal(s21.votesToNext, 45);

  const s65 = resolveIdentityStage(65);
  assert.equal(s65.stage, 'emerging');
  assert.equal(s65.votesToNext, 1);

  // Embodied (66 - 99)
  const s66 = resolveIdentityStage(66);
  assert.equal(s66.stage, 'embodied');
  assert.equal(s66.votesToNext, 34);

  // Unshakeable (100+)
  const s100 = resolveIdentityStage(100);
  assert.equal(s100.stage, 'unshakeable');
  assert.equal(s100.votesToNext, 0);

  const s150 = resolveIdentityStage(150);
  assert.equal(s150.stage, 'unshakeable');
  assert.equal(s150.votesToNext, 0);
});

test('createPresetIdentities provides balanced presets covering all 5 elemental aspects', () => {
  const presets = createPresetIdentities();
  assert.equal(presets.length, 5);

  const aspects = new Set(presets.map((p) => p.aspect));
  assert.ok(aspects.has('ignis'));
  assert.ok(aspects.has('terra'));
  assert.ok(aspects.has('aqua'));
  assert.ok(aspects.has('aer'));
  assert.ok(aspects.has('aether'));

  // Ensure WOOP plans are defined and structurally sound
  const creator = presets.find((p) => p.id === 'identity-creator');
  assert.ok(creator?.woopPlan);
  assert.ok(creator.woopPlan.wish.length > 0);
  assert.ok(creator.woopPlan.obstacle.length > 0);
  assert.ok(creator.woopPlan.plan.includes('ถ้า'));
});

test('castIdentityVote records accurate evidence votes and weights', () => {
  const vote = castIdentityVote(
    'identity-creator',
    'habit-writing',
    'เขียนบทความ 500 คำ',
    '2026-11-27',
    2.0,
    'เขียนฉลุยต่อเนื่อง 30 นาที'
  );

  assert.equal(vote.identityId, 'identity-creator');
  assert.equal(vote.habitId, 'habit-writing');
  assert.equal(vote.habitName, 'เขียนบทความ 500 คำ');
  assert.equal(vote.logicalDate, '2026-11-27');
  assert.equal(vote.voteWeight, 2.0);
  assert.equal(vote.note, 'เขียนฉลุยต่อเนื่อง 30 นาที');
  assert.ok(vote.id.startsWith('iv-identity-creator-habit-writing-2026-11-27'));
  assert.ok(vote.timestamp.length > 0);
});

test('evaluateIdentity computes cumulative votes, weekly adherence, and days to embodiment', () => {
  const identity: IdentityDef = {
    id: 'identity-writer',
    title: 'นักเขียนผู้มุ่งมั่น',
    aspect: 'aer',
    icon: '✍️',
    mantra: 'เขียนทุกวัน',
    color: '#38bdf8',
    habitIds: ['habit-write-1', 'habit-write-2'],
    targetVotesPerWeek: 5,
    createdAt: '2026-11-01',
  };

  const votes: IdentityVoteRecord[] = [
    {
      id: 'v1',
      identityId: 'identity-writer',
      habitId: 'habit-write-1',
      habitName: 'เขียนเช้า',
      logicalDate: '2026-11-20',
      voteWeight: 1.0,
      timestamp: '2026-11-20T08:00:00Z',
    },
    {
      id: 'v2',
      identityId: 'identity-writer',
      habitId: 'habit-write-1',
      habitName: 'เขียนเช้า',
      logicalDate: '2026-11-24', // Current week (from 2026-11-23)
      voteWeight: 2.0,
      timestamp: '2026-11-24T08:00:00Z',
    },
    {
      id: 'v3',
      identityId: 'identity-writer',
      habitId: 'habit-write-2',
      habitName: 'สรุปไอเดียค่ำ',
      logicalDate: '2026-11-25', // Current week
      voteWeight: 1.5,
      timestamp: '2026-11-25T20:00:00Z',
    },
    {
      id: 'v4',
      identityId: 'other-identity',
      habitId: 'habit-run',
      habitName: 'วิ่ง',
      logicalDate: '2026-11-25',
      voteWeight: 3.0,
      timestamp: '2026-11-25T07:00:00Z',
    },
  ];

  const evalResult = evaluateIdentity(identity, votes, '2026-11-23');

  assert.equal(evalResult.identityId, 'identity-writer');
  assert.equal(evalResult.totalVotes, 4.5); // 1.0 + 2.0 + 1.5
  assert.equal(evalResult.weeklyVotes, 3.5); // 2.0 + 1.5 (from 2026-11-23 onwards)
  assert.equal(evalResult.targetVotesPerWeek, 5);
  assert.equal(evalResult.weeklyAdherence, 0.7); // 3.5 / 5 = 0.7
  assert.equal(evalResult.stage, 'seedling');
  assert.equal(evalResult.daysToEmbodiment, 61.5); // 66 - 4.5 = 61.5
  assert.equal(evalResult.recentVotes.length, 3);
  assert.equal(evalResult.associatedHabitCount, 2);
});

test('evaluateIdentityPortfolio calculates Shannon entropy and diagnoses portfolio health', () => {
  const identities: IdentityDef[] = [
    {
      id: 'id-work',
      title: 'ยอดคนทำงาน',
      aspect: 'ignis',
      icon: '💼',
      mantra: 'งานคือชีวิต',
      color: '#f97316',
      habitIds: ['h1'],
      targetVotesPerWeek: 5,
      createdAt: '2026-11-01',
    },
    {
      id: 'id-health',
      title: 'นักรบสุขภาพ',
      aspect: 'terra',
      icon: '🥗',
      mantra: 'กายแข็งแกร่ง',
      color: '#10b981',
      habitIds: ['h2'],
      targetVotesPerWeek: 5,
      createdAt: '2026-11-01',
    },
    {
      id: 'id-mind',
      title: 'ผู้เจริญสติ',
      aspect: 'aqua',
      icon: '🧘',
      mantra: 'จิตสงบ',
      color: '#06b6d4',
      habitIds: ['h3'],
      targetVotesPerWeek: 5,
      createdAt: '2026-11-01',
    },
  ];

  // Case 1: Hyper-focused skew (Work gets 98% of votes)
  const skewedVotes: IdentityVoteRecord[] = [
    {
      id: 'v1',
      identityId: 'id-work',
      habitId: 'h1',
      habitName: 'งาน',
      logicalDate: '2026-11-25',
      voteWeight: 98,
      timestamp: '2026-11-25T10:00:00Z',
    },
    {
      id: 'v2',
      identityId: 'id-health',
      habitId: 'h2',
      habitName: 'ผัก',
      logicalDate: '2026-11-25',
      voteWeight: 1,
      timestamp: '2026-11-25T12:00:00Z',
    },
    {
      id: 'v3',
      identityId: 'id-mind',
      habitId: 'h3',
      habitName: 'สมาธิ',
      logicalDate: '2026-11-25',
      voteWeight: 1,
      timestamp: '2026-11-25T21:00:00Z',
    },
  ];

  const reportSkewed = evaluateIdentityPortfolio(identities, skewedVotes, '2026-11-23');
  assert.equal(reportSkewed.portfolioHealthTier, 'hyper_focused');
  assert.equal(reportSkewed.dominantIdentityId, 'id-work');
  assert.ok(reportSkewed.balanceEntropy < 0.5);
  assert.ok(reportSkewed.portfolioAdvice.includes('ยอดคนทำงาน'));

  // Case 2: Harmonious balance (all 3 get equal votes)
  const balancedVotes: IdentityVoteRecord[] = [
    {
      id: 'v1',
      identityId: 'id-work',
      habitId: 'h1',
      habitName: 'งาน',
      logicalDate: '2026-11-25',
      voteWeight: 10,
      timestamp: '2026-11-25T10:00:00Z',
    },
    {
      id: 'v2',
      identityId: 'id-health',
      habitId: 'h2',
      habitName: 'ผัก',
      logicalDate: '2026-11-25',
      voteWeight: 10,
      timestamp: '2026-11-25T12:00:00Z',
    },
    {
      id: 'v3',
      identityId: 'id-mind',
      habitId: 'h3',
      habitName: 'สมาธิ',
      logicalDate: '2026-11-25',
      voteWeight: 10,
      timestamp: '2026-11-25T21:00:00Z',
    },
  ];

  const reportBalanced = evaluateIdentityPortfolio(identities, balancedVotes, '2026-11-23');
  assert.equal(reportBalanced.portfolioHealthTier, 'harmonious');
  assert.equal(reportBalanced.balanceEntropy, 1.0);
});

test('generateAffirmationToast tailors message to user identity stage', () => {
  const identity: IdentityDef = {
    id: 'id-stoic',
    title: 'ผู้เจริญสติรู้เท่าทัน',
    aspect: 'aqua',
    icon: '🧘',
    mantra: 'สงบมั่นคง',
    color: '#06b6d4',
    habitIds: [],
    targetVotesPerWeek: 7,
    createdAt: '2026-11-01',
  };

  const seedlingEval = evaluateIdentity(identity, [], '2026-11-23');
  const msgSeedling = generateAffirmationToast(identity, seedlingEval, 1);
  assert.ok(msgSeedling.includes('ทุกการกระทำคือการโหวต'));

  const embodiedEval = {
    ...seedlingEval,
    totalVotes: 70,
    stage: 'embodied' as const,
    automaticityScore: 89,
  };
  const msgEmbodied = generateAffirmationToast(identity, embodiedEval, 2);
  assert.ok(msgEmbodied.includes('ผ่านเกณฑ์ 66 วัน'));
  assert.ok(msgEmbodied.includes('2 โหวต'));

  const unshakeableEval = {
    ...seedlingEval,
    totalVotes: 120,
    stage: 'unshakeable' as const,
    automaticityScore: 99,
  };
  const msgUnshakeable = generateAffirmationToast(identity, unshakeableEval, 1);
  assert.ok(msgUnshakeable.includes('ระดับไร้เทียมทาน'));
});
