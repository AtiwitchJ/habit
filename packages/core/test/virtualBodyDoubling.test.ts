import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getDefaultBodyDoubles,
  getSoundscapePresets,
  getEmergencyUnstickPrompts,
  evaluateDeclarationClarity,
  calculateMNSI,
  calculateInitiationLatencyReduction,
  calculatePranaReward,
  createFlowSession,
  submitMicroDeclaration,
  tickFlowSession,
  triggerEmergencyUnstick,
  resolveEmergencyUnstick,
  pauseFlowSession,
  resumeFlowSession,
  completeFlowSession,
} from '../src/virtualBodyDoubling.ts';

describe('Sprint 61: Virtual Body Doubling & Mirror Neuron Co-Regulation Engine', () => {
  it('1. should provide standard library of Anima Body Doubles and Soundscape presets', () => {
    const doubles = getDefaultBodyDoubles();
    assert.strictEqual(doubles.length >= 4, true, 'At least 4 body doubles available');
    const luna = doubles.find((d) => d.id === 'double-luna-scribe');
    assert.ok(luna, 'Luna scribe exists');
    assert.strictEqual(luna.focusRhythmBpm, 6, 'Luna uses 6 bpm resonant breathing');

    const soundscapes = getSoundscapePresets();
    assert.strictEqual(soundscapes.length >= 5, true, 'At least 5 procedural soundscapes');
    const brownNoise = soundscapes.find((s) => s.category === 'brown_noise');
    assert.ok(brownNoise, 'Brown noise preset exists for ADHD focus');

    const unstickPrompts = getEmergencyUnstickPrompts();
    assert.strictEqual(unstickPrompts.length >= 4, true, 'At least 4 unstick prompts available');
  });

  it('2. should evaluate micro-declaration clarity with action verbs and measurable metrics', () => {
    const vague = evaluateDeclarationClarity('ทำ');
    assert.strictEqual(vague.score <= 0.3, true, 'Short vague input gets low score');
    assert.strictEqual(vague.isActionOriented, false);

    const partial = evaluateDeclarationClarity('อ่านหนังสือให้เข้าใจ');
    assert.strictEqual(partial.isActionOriented, true);
    assert.strictEqual(partial.hasMeasurableMetric, false);
    assert.strictEqual(partial.score >= 0.6, true);

    const specific = evaluateDeclarationClarity('เขียนโค้ดฟังก์ชันคำนวณ 3 ข้อให้เสร็จ');
    assert.strictEqual(specific.isActionOriented, true);
    assert.strictEqual(specific.hasMeasurableMetric, true);
    assert.strictEqual(specific.score >= 0.85, true);
    assert.strictEqual(specific.feedback.includes('ชัดเจนดีมาก'), true);
  });

  it('3. should calculate Mirror Neuron Synchrony Index (MNSI) accurately within [0.1, 1.0]', () => {
    // MNSI = 0.40 * Ψ + 0.35 * Γ + 0.25 * Φ
    const minMNSI = calculateMNSI(0.1, 0.1, 0.0);
    assert.strictEqual(minMNSI >= 0.1, true);

    const maxMNSI = calculateMNSI(1.0, 1.0, 1.0);
    assert.strictEqual(maxMNSI, 1.0);

    const midMNSI = calculateMNSI(0.8, 0.6, 0.5);
    // 0.4*0.8 + 0.35*0.6 + 0.25*0.5 = 0.32 + 0.21 + 0.125 = 0.655 -> 0.66
    assert.strictEqual(midMNSI, 0.66);
  });

  it('4. should model task initiation latency reduction proportionally to MNSI', () => {
    // τ_init(BodyDouble) = τ_solo * (1 - 0.72 * MNSI)
    const soloMinutes = 20;
    const lowSync = calculateInitiationLatencyReduction(soloMinutes, 0.2);
    assert.strictEqual(lowSync.percentReduction <= 20, true);

    const highSync = calculateInitiationLatencyReduction(soloMinutes, 0.9);
    // 1 - 0.72 * 0.9 = 1 - 0.648 = 0.352 (65% reduction)
    assert.strictEqual(highSync.percentReduction >= 60, true);
    assert.strictEqual(highSync.reducedLatencyMinutes < 8, true);
  });

  it('5. should calculate Anima Prana rewards scaled by duration, synchrony and unstick count', () => {
    const prana25 = calculatePranaReward(25, 0.8, 0);
    const prana50 = calculatePranaReward(50, 0.8, 0);
    const prana75 = calculatePranaReward(75, 0.8, 0);

    assert.strictEqual(prana25 >= 25, true);
    assert.strictEqual(prana50 > prana25, true);
    assert.strictEqual(prana75 > prana50, true);

    // Unstick penalty should be compassionate: 1st unstick is free, extra subtracts only 2 prana
    const pranaUnstick1 = calculatePranaReward(25, 0.8, 1);
    assert.strictEqual(pranaUnstick1, prana25, 'First unstick has zero penalty');

    const pranaUnstick3 = calculatePranaReward(25, 0.8, 3);
    assert.strictEqual(pranaUnstick3, prana25 - 4, 'Extra unstick subtracts 4 prana');
  });

  it('6. should initialize FlowSessionState in declaration phase with chosen body double', () => {
    const session = createFlowSession('habit-101', 'อ่านวิจัยสมาธิสั้น', 50, 'double-kael-thinker');
    assert.ok(session.sessionId.startsWith('flow-'));
    assert.strictEqual(session.habitId, 'habit-101');
    assert.strictEqual(session.targetDurationMinutes, 50);
    assert.strictEqual(session.phase, 'declaration');
    assert.strictEqual(session.phaseSecondsRemaining, 60);
    assert.strictEqual(session.bodyDouble.id, 'double-kael-thinker');
    assert.strictEqual(session.completedSuccessfully, false);
  });

  it('7. should transition from declaration to deep_flow upon submitting micro-declaration', () => {
    const initial = createFlowSession('habit-202', 'เขียนรายงานสรุปผล', 25);
    const inFlow = submitMicroDeclaration(initial, 'เขียนรายงานบทนำ 2 หน้า');

    assert.strictEqual(inFlow.phase, 'deep_flow');
    assert.strictEqual(inFlow.phaseSecondsRemaining, 25 * 60);
    assert.strictEqual(inFlow.declaredMicroDeliverable, 'เขียนรายงานบทนำ 2 หน้า');
    assert.strictEqual(inFlow.declarationClarityScore >= 0.8, true);
    assert.strictEqual(inFlow.synchronyIndex > 0.4, true);
  });

  it('8. should tick flow timer correctly and advance to debrief_celebration at completion', () => {
    const initial = createFlowSession('habit-303', 'เขียนโค้ด', 25);
    const inFlow = submitMicroDeclaration(initial, 'เขียนฟังก์ชัน 1 ตัว');

    // Tick 10 seconds
    const ticked = tickFlowSession(inFlow, 10);
    assert.strictEqual(ticked.phaseSecondsRemaining, 25 * 60 - 10);
    assert.strictEqual(ticked.totalElapsedSeconds, 10);

    // Fast-forward to end
    const nearEnd: typeof inFlow = {
      ...inFlow,
      phaseSecondsRemaining: 2,
      totalElapsedSeconds: 25 * 60 - 2,
    };

    const completed = tickFlowSession(nearEnd, 2);
    assert.strictEqual(completed.phase, 'debrief_celebration');
    assert.strictEqual(completed.completedSuccessfully, true);
    assert.strictEqual(completed.pranaEarned > 0, true);
  });

  it('9. should handle emergency unstick rescue and return to deep flow', () => {
    const initial = createFlowSession('habit-404', 'ออกแบบ UI', 25);
    const inFlow = submitMicroDeclaration(initial, 'วาด wireframe 3 จอ');

    const { session: unsticking, prompt, microStepMinutes } = triggerEmergencyUnstick(inFlow);
    assert.strictEqual(unsticking.phase, 'unstick_rescue');
    assert.strictEqual(unsticking.phaseSecondsRemaining, 120);
    assert.strictEqual(unsticking.unstickRescuesTriggered, 1);
    assert.ok(prompt.length > 5);
    assert.strictEqual(microStepMinutes, 2);

    // Resolve unstick
    const resolved = resolveEmergencyUnstick(unsticking, true);
    assert.strictEqual(resolved.phase, 'deep_flow');
    assert.strictEqual(resolved.declarationClarityScore >= inFlow.declarationClarityScore, true);
  });

  it('10. should pause and resume session accurately without losing progress', () => {
    const session = createFlowSession('habit-505', 'วิ่งจ็อกกิ้ง', 25);
    const inFlow = submitMicroDeclaration(session, 'วิ่งให้ได้ 3 กิโลเมตร');

    const paused = pauseFlowSession(inFlow);
    assert.strictEqual(paused.isPaused, true);

    const tickedWhilePaused = tickFlowSession(paused, 5);
    assert.strictEqual(tickedWhilePaused.phaseSecondsRemaining, paused.phaseSecondsRemaining);

    const resumed = resumeFlowSession(paused);
    assert.strictEqual(resumed.isPaused, false);
    const tickedAfterResume = tickFlowSession(resumed, 5);
    assert.strictEqual(tickedAfterResume.phaseSecondsRemaining, paused.phaseSecondsRemaining - 5);
  });

  it('11. should generate comprehensive SessionCompletionSummary with flow integrity rating', () => {
    const session = createFlowSession('habit-606', 'อ่านตำราภาษาศาสตร์', 50);
    const inFlow = submitMicroDeclaration(session, 'อ่านบทที่ 4 จำนวน 15 หน้า');

    // Simulate completion with 1 unstick rescue
    const completedSession = {
      ...inFlow,
      phase: 'debrief_celebration' as const,
      completedSuccessfully: true,
      unstickRescuesTriggered: 1,
      synchronyIndex: 0.88,
    };

    const summary = completeFlowSession(completedSession, 'รู้สึกมีสมาธิต่อเนื่องดีมาก');
    assert.strictEqual(summary.habitId, 'habit-606');
    assert.strictEqual(summary.durationMinutes, 50);
    assert.strictEqual(summary.flowIntegrityRating, 'rescued', 'Had 1 unstick so rated as rescued');
    assert.strictEqual(summary.unstickCount, 1);
    assert.strictEqual(summary.reflectionNotes, 'รู้สึกมีสมาธิต่อเนื่องดีมาก');
    assert.strictEqual(summary.totalPranaAwarded > 0, true);
    assert.ok(summary.timestamp);

    // If no unstick, integrity is unbroken
    const cleanSession = { ...completedSession, unstickRescuesTriggered: 0 };
    const cleanSummary = completeFlowSession(cleanSession);
    assert.strictEqual(cleanSummary.flowIntegrityRating, 'unbroken');
  });
});
