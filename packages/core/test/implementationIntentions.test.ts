import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCueSalience,
  evaluateCueTextSalience,
  calculatePrimingDecay,
  calculateHabitActionProbability,
  rehearseIntention,
  simulateTriggerEncounter,
  createIfThenIntention,
  calculateCohortSalienceMetrics,
  getCueCategoryMetadata,
  getPrebuiltImplementationIntentions,
  type CueCategory,
  type IfThenIntention,
} from '../src/implementationIntentions.ts';

describe('Sprint 60: Implementation Intentions, Neuro-Semantic Priming & Cue Salience Protocol', () => {
  it('1. calculateCueSalience correctly applies weighted formula and clamps to [0.1, 1.0]', () => {
    // Exact midpoint: 0.35*0.5 + 0.3*0.5 + 0.35*0.5 = 0.50
    const mid = calculateCueSalience({ visualClarity: 0.5, temporalAnchor: 0.5, environmentalSpecificity: 0.5 });
    assert.equal(mid, 0.5);

    // High salience anchor: 0.35*1.0 + 0.3*1.0 + 0.35*1.0 = 1.0
    const high = calculateCueSalience({ visualClarity: 1.0, temporalAnchor: 1.0, environmentalSpecificity: 1.0 });
    assert.equal(high, 1.0);

    // Low boundary clamping: values below 0.1 must clamp to 0.1
    const low = calculateCueSalience({ visualClarity: 0.0, temporalAnchor: -0.5, environmentalSpecificity: 0.05 });
    assert.equal(low, 0.1);

    // Partial inputs default gracefully
    const partial = calculateCueSalience({ visualClarity: 0.8 });
    assert.ok(partial > 0.5 && partial <= 1.0);
  });

  it('2. evaluateCueTextSalience extracts sensory, temporal, and spatial anchors with heuristic feedback', () => {
    // Empty text returns minimum score and advisory feedback
    const empty = evaluateCueTextSalience('');
    assert.equal(empty.score, 0.1);
    assert.ok(empty.feedback.length > 0);

    // Highly specific If-Then trigger
    const rich = evaluateCueTextSalience('ทันทีที่วางแก้วกาแฟลงบนโต๊ะทำงานในห้องออฟฟิศ');
    assert.ok(rich.score >= 0.85);
    assert.equal(rich.specificity.visualClarity, 0.85);
    assert.equal(rich.specificity.temporalAnchor, 0.9);
    assert.equal(rich.specificity.environmentalSpecificity, 0.88);
    assert.ok(rich.feedback[0].includes('🎯'));

    // Vague, unanchored intention ("I will read books")
    const vague = evaluateCueTextSalience('อ่านหนังสือ');
    assert.ok(vague.score < 0.5);
    assert.ok(vague.feedback.some((f) => f.includes('เพิ่มวัตถุรูปธรรม') || f.includes('ระบุจุดเชื่อมต่อ')));
  });

  it('3. calculatePrimingDecay models exponential forgetting curve over elapsed days', () => {
    // Elapsed days = 0: no decay
    const p0 = calculatePrimingDecay(1.0, 0);
    assert.equal(p0, 1.0);

    // Negative elapsed days: clamped
    const pNeg = calculatePrimingDecay(0.85, -3);
    assert.equal(pNeg, 0.85);

    // At t = tau (7 days): priming decays to ~1.0 * exp(-1) = 0.368
    const p7 = calculatePrimingDecay(1.0, 7.0, 7.0);
    assert.ok(p7 >= 0.36 && p7 <= 0.38);

    // Extreme elapsed time decays to minimum floor 0.1
    const pLong = calculatePrimingDecay(1.0, 100);
    assert.equal(pLong, 0.1);
  });

  it('4. calculateHabitActionProbability follows logistic sigmoid dynamics', () => {
    // High cue salience + high priming + low friction -> probability >= 85%
    const probHigh = calculateHabitActionProbability(0.95, 0.95, 0.2);
    assert.ok(probHigh >= 0.85 && probHigh <= 0.99);

    // Low cue salience + low priming + high friction -> probability <= 25%
    const probLow = calculateHabitActionProbability(0.15, 0.15, 0.85);
    assert.ok(probLow <= 0.25 && probLow >= 0.01);

    // Balanced intermediate conditions (logit = 2.4*0.5 + 1.8*0.5 - 2.2*0.5 = 1.0 -> p ≈ 0.731)
    const probMid = calculateHabitActionProbability(0.5, 0.5, 0.5);
    assert.ok(probMid >= 0.65 && probMid <= 0.8);
  });

  it('5. rehearseIntention boosts neuro-semantic priming and awards proportionate XP', () => {
    const baseIntention = createIfThenIntention({
      habitId: 'habit_run',
      habitName: 'วิ่งออกกำลังกาย',
      ifCueCondition: 'เมื่อวางรองเท้าวิ่งไว้หน้าประตู',
      thenAction: 'สวมรองเท้าและก้าวออกจากบ้านทันที',
      primingStrength: 0.5,
      rehearsalCount: 1,
    });

    // 30-second full rehearsal restores priming to 1.0 and awards 25 XP
    const { updatedIntention, result } = rehearseIntention(baseIntention, 30);
    assert.equal(updatedIntention.primingStrength, 1.0);
    assert.equal(updatedIntention.rehearsalCount, 2);
    assert.equal(result.xpAwarded, 25);
    assert.ok(result.newPredictedProbability > 0.7);
    assert.ok(result.insight.includes('Prefrontal Cortex Activation'));

    // Partial 10-second rehearsal gives scaled boost
    const { updatedIntention: partialUpdated, result: partialResult } = rehearseIntention(
      baseIntention,
      10
    );
    assert.ok(partialUpdated.primingStrength > 0.5 && partialUpdated.primingStrength < 1.0);
    assert.ok(partialResult.xpAwarded >= 10);
  });

  it('6. simulateTriggerEncounter routes directly or failsafes with obstacle pre-emption', () => {
    const intentionWithFailsafe = createIfThenIntention({
      habitId: 'habit_meditate',
      habitName: 'ทำสมาธิผ่อนคลาย',
      ifCueCondition: 'เมื่อนั่งลงบนเก้าอี้พักผ่อน',
      thenAction: 'หลับตาและทำสมาธิกำหนดลมหายใจ 10 นาที',
      unlessObstacle: 'มีเสียงรบกวนจากข้างบ้านหรือลูกร้อง',
      insteadFailsafe: 'ใส่หูฟังเปิดเสียงคลื่นทะเลแบบ binaural beats 3 นาที',
      totalTriggersEncountered: 5,
      successfulExecutions: 5,
      conversionRate: 100,
    });

    // Scenario A: No obstacle -> direct execution
    const simA = simulateTriggerEncounter(intentionWithFailsafe, false);
    assert.equal(simA.result.routedPath, 'direct_execution');
    assert.equal(simA.result.conversionSuccessful, true);
    assert.equal(simA.result.pranaAwarded, 20);
    assert.equal(simA.updatedIntention.totalTriggersEncountered, 6);
    assert.equal(simA.updatedIntention.successfulExecutions, 6);
    assert.equal(simA.updatedIntention.conversionRate, 100);

    // Scenario B: Obstacle present WITH elastic failsafe -> routes to failsafe and preserves conversion
    const simB = simulateTriggerEncounter(intentionWithFailsafe, true);
    assert.equal(simB.result.routedPath, 'elastic_failsafe');
    assert.equal(simB.result.executedAction, intentionWithFailsafe.insteadFailsafe);
    assert.equal(simB.result.conversionSuccessful, true);
    assert.equal(simB.result.pranaAwarded, 15);
    assert.ok(simB.result.message.includes('🛡️ เกราะป้องกันทำงาน'));

    // Scenario C: Obstacle present WITHOUT failsafe -> unhandled breakdown
    const intentionWithoutFailsafe = createIfThenIntention({
      habitId: 'habit_unprotected',
      habitName: 'นิสัยไร้เกราะป้องกัน',
      ifCueCondition: 'เมื่อถึงเวลา 19:00',
      thenAction: 'ไปออกกำลังกาย',
      unlessObstacle: 'เหนื่อยมาก',
      insteadFailsafe: '', // Empty failsafe
      totalTriggersEncountered: 1,
      successfulExecutions: 1,
      conversionRate: 100,
    });
    const simC = simulateTriggerEncounter(intentionWithoutFailsafe, true);
    assert.equal(simC.result.routedPath, 'unhandled_breakdown');
    assert.equal(simC.result.conversionSuccessful, false);
    assert.equal(simC.result.pranaAwarded, 0);
    assert.equal(simC.updatedIntention.totalTriggersEncountered, 2);
    assert.equal(simC.updatedIntention.successfulExecutions, 1);
    assert.equal(simC.updatedIntention.conversionRate, 50.0);
  });

  it('7. calculateCohortSalienceMetrics aggregates cohort metrics accurately', () => {
    // Empty array handling
    const emptyMetrics = calculateCohortSalienceMetrics([]);
    assert.equal(emptyMetrics.totalIntentions, 0);
    assert.equal(emptyMetrics.avgSalience, 0);

    const prebuilt = getPrebuiltImplementationIntentions();
    const metrics = calculateCohortSalienceMetrics(prebuilt);

    assert.equal(metrics.totalIntentions, 5);
    assert.equal(metrics.activeIntentions, 5);
    assert.ok(metrics.avgSalience >= 0.85);
    assert.ok(metrics.avgPriming >= 0.85);
    assert.ok(metrics.avgConversionRate >= 85);
    assert.ok(metrics.highlyAnchoredCount >= 4);
    assert.equal(metrics.fragileCount, 0);
  });

  it('8. getCueCategoryMetadata returns valid descriptors for all 5 cue types', () => {
    const categories: CueCategory[] = [
      'preceding_habit',
      'spatial_location',
      'temporal_boundary',
      'visceral_state',
      'digital_event',
    ];

    for (const cat of categories) {
      const meta = getCueCategoryMetadata(cat);
      assert.ok(meta.label.length > 0);
      assert.ok(meta.icon.length > 0);
      assert.ok(meta.description.length > 0);
      assert.ok(meta.example.length > 0);
    }
  });

  it('9. getPrebuiltImplementationIntentions supplies high-salience peer-reviewed defaults', () => {
    const templates = getPrebuiltImplementationIntentions();
    assert.equal(templates.length, 5);

    for (const t of templates) {
      assert.ok(t.id.startsWith('prebuilt_'));
      assert.ok(t.ifCueCondition.length > 10);
      assert.ok(t.thenAction.length > 10);
      assert.ok(t.unlessObstacle && t.unlessObstacle.length > 0);
      assert.ok(t.insteadFailsafe && t.insteadFailsafe.length > 0);
      assert.ok(t.cueSalienceScore >= 0.8);
      assert.equal(t.isActive, true);
    }
  });
});
