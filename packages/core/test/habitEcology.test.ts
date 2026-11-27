import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContingencyTable,
  calculatePhi,
  calculatePearson,
  calculatePValue,
  calculateDominoRiskRatio,
  calculateLaggedSeries,
  calculatePairwiseEcology,
  calculateKeystoneRankings,
  applyBenjaminiHochbergFDR,
  generateEcologyInsights,
  computeHabitEcologyReport,
  type PairwiseEcologyResult,
} from '../src/habitEcology.ts';
import type { HabitRecord, LogRecord } from '../src/repo.ts';

test('buildContingencyTable constructs accurate 2x2 counts', () => {
  const x = [true, true, true, false, false, false, true, false];
  const y = [true, true, false, true, false, false, true, false];

  const table = buildContingencyTable(x, y);
  assert.equal(table.totalN, 8);
  assert.equal(table.n11, 3); // both true
  assert.equal(table.n10, 1); // x true, y false
  assert.equal(table.n01, 1); // x false, y true
  assert.equal(table.n00, 3); // both false
  assert.equal(table.n1Dot, 4);
  assert.equal(table.n0Dot, 4);
  assert.equal(table.nDot1, 4);
  assert.equal(table.nDot0, 4);
});

test('calculatePhi calculates exact correlation and handles zero-variance gracefully', () => {
  // Perfect positive correlation
  const perfectTable = buildContingencyTable(
    [true, true, false, false],
    [true, true, false, false]
  );
  const perfectPhi = calculatePhi(perfectTable);
  assert.equal(perfectPhi.status, 'VALID');
  assert.equal(perfectPhi.phi, 1.0);

  // Perfect negative correlation
  const negTable = buildContingencyTable(
    [true, true, false, false],
    [false, false, true, true]
  );
  const negPhi = calculatePhi(negTable);
  assert.equal(negPhi.status, 'VALID');
  assert.equal(negPhi.phi, -1.0);

  // Zero variance guard: Y is always true
  const zeroVarTable = buildContingencyTable(
    [true, false, true, false],
    [true, true, true, true]
  );
  const zeroVar = calculatePhi(zeroVarTable);
  assert.equal(zeroVar.status, 'ZERO_VARIANCE');
  assert.equal(zeroVar.phi, 0.0);
});

test('calculatePearson computes continuous linear correlation', () => {
  const x = [10, 20, 30, 40, 50];
  const y = [20, 40, 60, 80, 100];
  const res = calculatePearson(x, y);
  assert.equal(res.status, 'VALID');
  assert.equal(res.r, 1.0);

  // Invariant series
  const flat = calculatePearson([5, 5, 5], [1, 2, 3]);
  assert.equal(flat.status, 'ZERO_VARIANCE');
  assert.equal(flat.r, 0.0);
});

test('calculateDominoRiskRatio computes relative failure risk correctly', () => {
  // If X is missed (x=false), Y fails 3 out of 4 times (75%)
  // If X is done (x=true), Y fails 1 out of 4 times (25%)
  // RR = 0.75 / 0.25 = 3.0x
  const x = [true, true, true, true, false, false, false, false];
  const y = [true, true, true, false, true, false, false, false];
  const table = buildContingencyTable(x, y);
  const rr = calculateDominoRiskRatio(table);
  assert.equal(rr, 3.0);
});

test('calculateLaggedSeries detects leading catalyst with forward lag tau = +1', () => {
  // Habit A at day t strongly drives Habit B at day t+1
  const x = [true, false, true, false, true, false, true, false, true, false, true, false];
  const y = [false, true, false, true, false, true, false, true, false, true, false, true];

  const series = calculateLaggedSeries(x, y, 2);
  const forwardLag1 = series.find((p) => p.lagDays === 1);
  assert.ok(forwardLag1);
  assert.ok(forwardLag1.coefficient > 0.8, 'Expected strong positive lag +1 correlation');
});

test('calculatePairwiseEcology masks non-scheduled days and classifies directionality', () => {
  const habitA: HabitRecord = {
    id: 'habit-run',
    name: 'Morning Run',
    kind: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
    startDate: '2026-11-01',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  };

  const habitB: HabitRecord = {
    id: 'habit-deepwork',
    name: 'Deep Work',
    kind: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
    startDate: '2026-11-01',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  };

  const dates = [
    '2026-11-01',
    '2026-11-02',
    '2026-11-03',
    '2026-11-04',
    '2026-11-05',
    '2026-11-06',
    '2026-11-07',
    '2026-11-08',
    '2026-11-09',
    '2026-11-10',
    '2026-11-11',
    '2026-11-12',
  ];

  // Strong co-success on almost all days
  const logsA: LogRecord[] = dates.map((d, i) => ({
    id: `log-a-${i}`,
    habitId: habitA.id,
    logicalDate: d,
    kind: i % 4 === 0 ? 'skip' : 'complete',
    value: i % 4 === 0 ? 0 : 1,
    occurredAt: `${d}T07:00:00Z`,
    isRetroactive: false,
    createdAt: `${d}T07:00:00Z`,
  }));

  const logsB: LogRecord[] = dates.map((d, i) => ({
    id: `log-b-${i}`,
    habitId: habitB.id,
    logicalDate: d,
    kind: i % 4 === 0 ? 'skip' : 'complete',
    value: i % 4 === 0 ? 0 : 1,
    occurredAt: `${d}T10:00:00Z`,
    isRetroactive: false,
    createdAt: `${d}T10:00:00Z`,
  }));

  const result = calculatePairwiseEcology(habitA, habitB, logsA, logsB, dates);
  assert.equal(result.status, 'VALID');
  assert.equal(result.sameDayCorrelation, 1.0);
  assert.ok(result.isStatisticallySignificant);
  assert.equal(result.directionality, 'SYNCHRONOUS_CLUSTER');
});

test('calculateKeystoneRankings identifies top catalyst habit in ecosystem', () => {
  const habits: HabitRecord[] = [
    {
      id: 'h1',
      name: 'Sleep by 11PM',
      kind: 'boolean',
      target: 1,
      schedule: { type: 'daily' },
      startDate: '2026-11-01',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'h2',
      name: 'Morning Workout',
      kind: 'boolean',
      target: 1,
      schedule: { type: 'daily' },
      startDate: '2026-11-01',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'h3',
      name: 'Read 20 Pages',
      kind: 'boolean',
      target: 1,
      schedule: { type: 'daily' },
      startDate: '2026-11-01',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const pairwise: PairwiseEcologyResult[] = [
    {
      habitIdA: 'h1',
      habitIdB: 'h2',
      habitNameA: 'Sleep by 11PM',
      habitNameB: 'Morning Workout',
      metricType: 'PHI_BINARY',
      sameDayCorrelation: 0.65,
      laggedProfile: [{ lagDays: 1, coefficient: 0.72, sampleSize: 14, pValue: 0.001 }],
      directionality: 'A_LEADS_B',
      dominoRiskRatio: 3.2,
      isStatisticallySignificant: true,
      pValue: 0.001,
      sampleSize: 14,
      status: 'VALID',
    },
    {
      habitIdA: 'h1',
      habitIdB: 'h3',
      habitNameA: 'Sleep by 11PM',
      habitNameB: 'Read 20 Pages',
      metricType: 'PHI_BINARY',
      sameDayCorrelation: 0.45,
      laggedProfile: [{ lagDays: 1, coefficient: 0.5, sampleSize: 14, pValue: 0.01 }],
      directionality: 'A_LEADS_B',
      dominoRiskRatio: 2.1,
      isStatisticallySignificant: true,
      pValue: 0.01,
      sampleSize: 14,
      status: 'VALID',
    },
    {
      habitIdA: 'h2',
      habitIdB: 'h3',
      habitNameA: 'Morning Workout',
      habitNameB: 'Read 20 Pages',
      metricType: 'PHI_BINARY',
      sameDayCorrelation: 0.1,
      laggedProfile: [],
      directionality: 'INDEPENDENT',
      dominoRiskRatio: 1.1,
      isStatisticallySignificant: false,
      pValue: 0.6,
      sampleSize: 14,
      status: 'VALID',
    },
  ];

  const rankings = calculateKeystoneRankings(habits, pairwise);
  assert.equal(rankings[0].habitId, 'h1');
  assert.ok(
    rankings[0].tier === 'ALPHA_KEYSTONE' || rankings[0].tier === 'CATALYST',
    `Expected top tier but got ${rankings[0].tier}`
  );
  assert.ok(rankings[0].keystoneScore > rankings[1].keystoneScore);
});

test('computeHabitEcologyReport generates end-to-end report with actionable insights', () => {
  const habits: HabitRecord[] = [
    {
      id: 'h-keystone',
      name: 'Early Bedtime',
      kind: 'boolean',
      target: 1,
      schedule: { type: 'daily' },
      startDate: '2026-11-01',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'h-secondary',
      name: 'Morning Meditation',
      kind: 'boolean',
      target: 1,
      schedule: { type: 'daily' },
      startDate: '2026-11-01',
      createdAt: '',
      updatedAt: '',
    },
  ];

  const dates = Array.from({ length: 14 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);

  const logs: Record<string, LogRecord[]> = {
    'h-keystone': dates.map((d, i) => ({
      id: `k-${i}`,
      habitId: 'h-keystone',
      logicalDate: d,
      kind: i % 3 === 0 ? 'skip' : 'complete',
      value: i % 3 === 0 ? 0 : 1,
      occurredAt: `${d}T23:00:00Z`,
      isRetroactive: false,
      createdAt: `${d}T23:00:00Z`,
    })),
    'h-secondary': dates.map((d, i) => ({
      id: `s-${i}`,
      habitId: 'h-secondary',
      logicalDate: d,
      kind: i % 3 === 0 ? 'skip' : 'complete',
      value: i % 3 === 0 ? 0 : 1,
      occurredAt: `${d}T07:00:00Z`,
      isRetroactive: false,
      createdAt: `${d}T07:00:00Z`,
    })),
  };

  const report = computeHabitEcologyReport(habits, logs, '2026-11-14', 14, 'th');
  assert.equal(report.totalHabitsAnalyzed, 2);
  assert.ok(report.pairwiseMatrix.length > 0);
  assert.ok(report.keystoneRankings.length === 2);
  assert.ok(report.actionableInsights.length > 0);
});
