import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateChunkAutomaticityIndex,
  determineCrystallizationStatus,
  calculateBoundaryBracketingStrength,
  calculateCoefficientOfVariation,
  diagnoseStepBottlenecks,
  createDefaultStriatalChunk,
  startChunkExecutionSession,
  advanceChunkSessionStep,
  pauseChunkSession,
  resumeChunkSession,
  completeChunkSession,
  getPrebuiltStriatalChunks,
} from '../src/striatalChunking.ts';
import type {
  StriatalHabitChunk,
  StartBracketAnchor,
  EndBracketLatch,
  MicroActionStep,
  ChunkExecutionSessionState,
} from '../src/striatalChunking.ts';

describe('Sprint 68: Striatal Task-Bracketing & Basal Ganglia Motor Chunking Engine', () => {
  describe('Chunk Automaticity Index (CAI) Mathematical Modeling', () => {
    it('1. should calculate near-perfect CAI when CV is low, 21+ completions, and zero hesitations', () => {
      const cai = calculateChunkAutomaticityIndex({
        cvLatency: 0.05,
        consecutiveCompletions: 21,
        hesitations: 0,
        stepCount: 4,
      });

      // term1: (1 - 0.05/2) * 0.40 = 0.975 * 0.40 = 0.390
      // term2: (21 / 21) * 0.35 = 0.350
      // term3: (1 - 0/4) * 0.25 = 0.250
      // total = 0.990
      assert.ok(cai >= 0.98 && cai <= 1.0, `Expected CAI >= 0.98, got ${cai}`);
      assert.equal(determineCrystallizationStatus(cai), 'crystallized_chunk');
    });

    it('2. should calculate low CAI for brand-new fragmented habit sequences', () => {
      const cai = calculateChunkAutomaticityIndex({
        cvLatency: 1.8,
        consecutiveCompletions: 1,
        hesitations: 3,
        stepCount: 3,
      });

      // term1: (1 - 0.9) * 0.4 = 0.04
      // term2: (1 / 21) * 0.35 = 0.0167
      // term3: (1 - 3/3) * 0.25 = 0.0
      // total approx 0.0567
      assert.ok(cai < 0.20, `Expected low CAI, got ${cai}`);
      assert.equal(determineCrystallizationStatus(cai), 'fragmented_deliberate');
    });

    it('3. should clamp CAI safely within [0.00, 1.00] under extreme outliers', () => {
      const negativeCai = calculateChunkAutomaticityIndex({
        cvLatency: 5.0,
        consecutiveCompletions: -5,
        hesitations: 10,
        stepCount: 2,
      });
      assert.equal(negativeCai, 0.0);

      const overflowCai = calculateChunkAutomaticityIndex({
        cvLatency: -1.0,
        consecutiveCompletions: 100,
        hesitations: -2,
        stepCount: 3,
      });
      assert.equal(overflowCai, 1.0);
    });

    it('4. should correctly classify crystallization status tiers', () => {
      assert.equal(determineCrystallizationStatus(0.49), 'fragmented_deliberate');
      assert.equal(determineCrystallizationStatus(0.50), 'assembling_sequence');
      assert.equal(determineCrystallizationStatus(0.849), 'assembling_sequence');
      assert.equal(determineCrystallizationStatus(0.85), 'crystallized_chunk');
      assert.equal(determineCrystallizationStatus(1.0), 'crystallized_chunk');
    });
  });

  describe('Boundary Bracketing Strength & Salience', () => {
    it('5. should award high bracketing strength when onset friction is low and reward latch is high', () => {
      const start: StartBracketAnchor = {
        sensoryCueTh: 'สัมผัสแก้วน้ำข้างเตียง',
        sensoryCueEn: 'Water glass touch',
        cueModality: 'tactile',
        onsetFrictionScore: 1, // Minimal entry friction
      };
      const end: EndBracketLatch = {
        consolidationRewardTh: 'จิบกาแฟหอมกรุ่น',
        consolidationRewardEn: 'Coffee sip',
        dopamineLatchStrength: 10, // Max sensory reward
        pranaConsolidationYield: 40,
        celebrationSoundCue: 'singing_bowl',
      };

      const strength = calculateBoundaryBracketingStrength(start, end);
      // anchorSalience = 10, latchReward = 10, sum = 20, raw = 20/20 * 1.0 = 1.0
      assert.ok(strength >= 0.95, `Expected strength >= 0.95, got ${strength}`);
    });

    it('6. should penalize bracketing strength when onset friction requires high deliberation', () => {
      const start: StartBracketAnchor = {
        sensoryCueTh: 'หาอุปกรณ์ที่เก็บกระจัดกระจาย',
        sensoryCueEn: 'Hunting scattered gear',
        cueModality: 'visual',
        onsetFrictionScore: 9, // Severe friction
      };
      const end: EndBracketLatch = {
        consolidationRewardTh: 'นั่งถอนหายใจ',
        consolidationRewardEn: 'Sigh',
        dopamineLatchStrength: 4,
        pranaConsolidationYield: 25,
        celebrationSoundCue: 'chime',
      };

      const strength = calculateBoundaryBracketingStrength(start, end);
      assert.ok(strength < 0.35, `Expected dampened strength < 0.35, got ${strength}`);
    });
  });

  describe('Coefficient of Variation (CV) & Latency Analytics', () => {
    it('7. should return 0.0 for empty or single-element datasets', () => {
      assert.equal(calculateCoefficientOfVariation([]), 0.0);
      assert.equal(calculateCoefficientOfVariation([120]), 0.0);
    });

    it('8. should calculate accurate CV for heterogeneous transition latencies', () => {
      // Mean = 10, sample std dev for [8, 10, 12] = 2.0. CV = 2/10 = 0.20
      const cv = calculateCoefficientOfVariation([8, 10, 12]);
      assert.equal(cv, 0.20);
    });

    it('9. should handle all identical values returning zero variance', () => {
      const cv = calculateCoefficientOfVariation([60, 60, 60, 60]);
      assert.equal(cv, 0.0);
    });
  });

  describe('Micro-Friction Bottleneck Diagnostics', () => {
    it('10. should flag critical bottlenecks when step duration exceeds 100% or multiple hesitations occur', () => {
      const steps: MicroActionStep[] = [
        {
          stepId: 's1',
          titleTh: 'ดื่มน้ำ',
          titleEn: 'Hydrate',
          expectedDurationSeconds: 60,
          isBottleneck: false,
        },
        {
          stepId: 's2',
          titleTh: 'ค้นหาเสื้อผ้าวิ่ง',
          titleEn: 'Find running gear',
          expectedDurationSeconds: 90,
          isBottleneck: false,
          materialsRequiredTh: 'ชุดวิ่งพร้อมถุงเท้า',
        },
      ];

      const recordedDurations = {
        s1: 65,  // Normal (+8%)
        s2: 240, // Severe bottleneck (+167%)
      };

      const diagnostics = diagnoseStepBottlenecks(steps, recordedDurations, { s2: 2 });
      assert.equal(diagnostics.length, 2);

      assert.equal(diagnostics[0].severity, 'normal');
      assert.equal(diagnostics[1].severity, 'critical_bottleneck');
      assert.ok(diagnostics[1].refactoringSuggestionTh.includes('จุดคอขวดวิกฤต'));
      assert.ok(diagnostics[1].refactoringSuggestionTh.includes('ชุดวิ่งพร้อมถุงเท้า'));
    });

    it('11. should flag mild drag when delay is moderate (40% - 100%)', () => {
      const steps: MicroActionStep[] = [
        {
          stepId: 's1',
          titleTh: 'ยืดเหยียด',
          titleEn: 'Stretch',
          expectedDurationSeconds: 100,
          isBottleneck: false,
          transitionCueTh: 'เริ่มทันทีที่เสียงบี๊บดัง',
        },
      ];

      const diagnostics = diagnoseStepBottlenecks(steps, { s1: 155 });
      assert.equal(diagnostics[0].severity, 'mild_drag');
      assert.ok(diagnostics[0].refactoringSuggestionTh.includes('ความฝืดชั่วขณะ'));
      assert.ok(diagnostics[0].refactoringSuggestionTh.includes('เริ่มทันทีที่เสียงบี๊บดัง'));
    });
  });

  describe('Interactive Session Lifecycle State Machine', () => {
    const prebuilts = getPrebuiltStriatalChunks();
    const testChunk = prebuilts[0]; // Morning Neuro-Ignition (3 steps)

    it('12. should initialize session in start_anchor_priming phase with zero counters', () => {
      const session = startChunkExecutionSession(testChunk, {
        handsFreeAutoAdvance: true,
        audioCueVolume: 0.9,
        nowMs: 10000,
      });

      assert.equal(session.phase, 'start_anchor_priming');
      assert.equal(session.currentStepIndex, 0);
      assert.equal(session.stepStartedAt, 10000);
      assert.equal(session.isHandsFreeAutoAdvance, true);
      assert.equal(session.audioCueVolume, 0.9);
      assert.equal(session.hesitationsCount, 0);
    });

    it('13. should step sequentially through micro-actions and enter end_latch_consolidation', () => {
      let session = startChunkExecutionSession(testChunk, { nowMs: 10000 });

      // Advance from priming -> step 0
      const r1 = advanceChunkSessionStep(session, testChunk, 12000);
      session = r1.nextSession;
      assert.equal(session.phase, 'running_step');
      assert.equal(session.currentStepIndex, 0);

      // Advance from step 0 -> step 1 (taking 80s, expected 90s)
      const r2 = advanceChunkSessionStep(session, testChunk, 12000 + 80000);
      session = r2.nextSession;
      assert.equal(session.phase, 'running_step');
      assert.equal(session.currentStepIndex, 1);
      assert.equal(session.recordedStepDurations['mni_1'], 80);

      // Advance from step 1 -> step 2 (taking 290s, expected 300s)
      const r3 = advanceChunkSessionStep(session, testChunk, 12000 + 80000 + 290000);
      session = r3.nextSession;
      assert.equal(session.phase, 'running_step');
      assert.equal(session.currentStepIndex, 2);
      assert.equal(session.recordedStepDurations['mni_2'], 290);

      // Advance from step 2 -> end_latch_consolidation (taking 170s, expected 180s)
      const r4 = advanceChunkSessionStep(
        session,
        testChunk,
        12000 + 80000 + 290000 + 170000
      );
      session = r4.nextSession;
      assert.equal(session.phase, 'end_latch_consolidation');
      assert.equal(session.recordedStepDurations['mni_3'], 170);
    });

    it('14. should handle pause and resume accurately without losing elapsed progress', () => {
      let session = startChunkExecutionSession(testChunk, { nowMs: 10000 });
      session = advanceChunkSessionStep(session, testChunk, 11000).nextSession;

      // 10 seconds into step 0
      const paused = pauseChunkSession(session, 21000);
      assert.equal(paused.phase, 'paused');
      assert.equal(paused.stepElapsedSeconds, 10);
      assert.equal(paused.pausedAt, 21000);

      // Resume 5 seconds later
      const resumed = resumeChunkSession(paused, 26000);
      assert.equal(resumed.phase, 'running_step');
      assert.equal(resumed.stepStartedAt, 26000);
      assert.equal(resumed.pausedAt, undefined);
    });

    it('15. should finalize completion, update chunk CAI, and award Prana consolidation harvest', () => {
      let session = startChunkExecutionSession(testChunk, { nowMs: 10000 });
      session = advanceChunkSessionStep(session, testChunk, 11000).nextSession;
      session = advanceChunkSessionStep(session, testChunk, 101000).nextSession; // step 0 took 90s
      session = advanceChunkSessionStep(session, testChunk, 401000).nextSession; // step 1 took 300s
      session = advanceChunkSessionStep(session, testChunk, 581000).nextSession; // step 2 took 180s

      const { updatedChunk, summary } = completeChunkSession(session, testChunk, 590000);

      assert.ok(updatedChunk.consecutiveCompletions > testChunk.consecutiveCompletions);
      assert.ok(updatedChunk.totalCompletions > testChunk.totalCompletions);
      assert.ok(summary.pranaAwarded >= testChunk.endBracketLatch.pranaConsolidationYield);
      assert.equal(summary.chunkId, testChunk.id);
      assert.ok(summary.efficiencyRatio > 0);
      assert.equal(summary.bottlenecks.length, testChunk.microActions.length);
    });
  });

  describe('Prebuilt Neuro-Chunk Library & Default Factories', () => {
    it('16. should provide 4 rich prebuilt habit chunks matching clinical specifications', () => {
      const prebuilts = getPrebuiltStriatalChunks();
      assert.equal(prebuilts.length, 4);

      for (const chunk of prebuilts) {
        assert.ok(chunk.id.length > 0);
        assert.ok(chunk.chunkNameTh.length > 0);
        assert.ok(chunk.microActions.length >= 3);
        assert.ok(chunk.startBracketAnchor.onsetFrictionScore >= 1 && chunk.startBracketAnchor.onsetFrictionScore <= 10);
        assert.ok(chunk.endBracketLatch.pranaConsolidationYield >= 25);
        assert.ok(chunk.chunkAutomaticityIndex >= 0.0 && chunk.chunkAutomaticityIndex <= 1.0);
      }
    });

    it('17. should create custom habit chunk safely via createDefaultStriatalChunk', () => {
      const custom = createDefaultStriatalChunk({
        id: 'chunk_custom_1',
        chunkNameTh: 'วงจรจัดระเบียบบริบทส่วนตัว',
        chunkNameEn: 'Personal Organization Chunk',
      });

      assert.equal(custom.id, 'chunk_custom_1');
      assert.equal(custom.chunkNameTh, 'วงจรจัดระเบียบบริบทส่วนตัว');
      assert.equal(custom.category, 'custom');
      assert.ok(custom.chunkAutomaticityIndex >= 0.0 && custom.chunkAutomaticityIndex <= 1.0);
      assert.ok(custom.microActions.length >= 1);
    });
  });
});
