// packages/core/test/selfDetermination.test.ts
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRelativeAutonomyIndex,
  evaluateBasicNeedsSatisfaction,
  detectIntrojectedGuilt,
  neutralizeIntrojectedGuilt,
  getInternalizationLadder,
  generateAutonomySupportivePrompt,
  REGULATION_WEIGHTS,
  type MotivationScoreMap,
  type BasicNeedsSatisfaction,
} from '../src/selfDetermination.ts';

describe('Sprint 72: Self-Determination Theory (SDT) & Autonomous Volition Engine', () => {
  describe('1. Relative Autonomy Index (RAI) Mathematics & Regulation Continuum', () => {
    it('verifies regulation weights adhere to Ryan & Deci OIT taxonomy', () => {
      assert.equal(REGULATION_WEIGHTS.amotivation, -3);
      assert.equal(REGULATION_WEIGHTS.external, -2);
      assert.equal(REGULATION_WEIGHTS.introjected, -1);
      assert.equal(REGULATION_WEIGHTS.identified, 1);
      assert.equal(REGULATION_WEIGHTS.integrated, 2);
      assert.equal(REGULATION_WEIGHTS.intrinsic, 3);
    });

    it('calculates maximum positive RAI for purely intrinsic and integrated profile', () => {
      const scores: Partial<MotivationScoreMap> = {
        intrinsic: 1.0,
        integrated: 1.0,
        identified: 1.0,
        amotivation: 0.0,
        external: 0.0,
        introjected: 0.0,
      };
      const result = calculateRelativeAutonomyIndex(scores);
      // rawRAI = 3(1) + 2(1) + 1(1) = 6.0
      assert.equal(result.rawRAI, 6.0);
      assert.equal(result.normalizedRAI, 1.0);
      assert.equal(result.tier, 'integrated');
      assert.equal(result.isAutonomous, true);
      assert.ok(result.volitionalResilienceIndex > 0.8);
    });

    it('calculates maximum negative RAI for fully amotivated profile', () => {
      const scores: Partial<MotivationScoreMap> = {
        amotivation: 1.0,
        external: 1.0,
        introjected: 1.0,
        identified: 0.0,
        integrated: 0.0,
        intrinsic: 0.0,
      };
      const result = calculateRelativeAutonomyIndex(scores);
      // rawRAI = -3(1) - 2(1) - 1(1) = -6.0
      assert.equal(result.rawRAI, -6.0);
      assert.equal(result.normalizedRAI, -1.0);
      assert.equal(result.tier, 'coerced');
      assert.equal(result.isAutonomous, false);
      assert.ok(result.volitionalResilienceIndex < 0.2);
    });

    it('identifies ambivalent tier for introjected-dominant profile', () => {
      const scores: Partial<MotivationScoreMap> = {
        introjected: 0.8,
        external: 0.4,
        identified: 0.5,
        intrinsic: 0.2,
      };
      // rawRAI = -2(0.4) - 1(0.8) + 1(0.5) + 3(0.2) = -0.8 - 0.8 + 0.5 + 0.6 = -0.5
      // normalizedRAI = -0.5 / 6 = -0.083
      const result = calculateRelativeAutonomyIndex(scores);
      assert.equal(result.tier, 'ambivalent');
      assert.equal(result.dominantRegulation, 'introjected');
      assert.equal(result.isAutonomous, false);
    });

    it('handles identified regulation leading to autonomous tier', () => {
      const scores: Partial<MotivationScoreMap> = {
        identified: 0.9,
        integrated: 0.6,
        external: 0.2,
      };
      // rawRAI = -2(0.2) + 1(0.9) + 2(0.6) = -0.4 + 0.9 + 1.2 = 1.7
      // normalizedRAI = 1.7 / 6 = 0.283
      const result = calculateRelativeAutonomyIndex(scores);
      assert.equal(result.tier, 'autonomous');
      assert.equal(result.dominantRegulation, 'identified');
      assert.equal(result.isAutonomous, true);
    });

    it('safely handles empty scores or NaN inputs with zero fallback', () => {
      const result = calculateRelativeAutonomyIndex({});
      assert.equal(result.rawRAI, 0);
      assert.equal(result.normalizedRAI, 0);
      assert.equal(result.tier, 'ambivalent');
    });

    it('clamps inputs outside the [0, 1] range gracefully', () => {
      const result = calculateRelativeAutonomyIndex({
        intrinsic: 2.5, // should clamp to 1
        amotivation: -1.0, // should clamp to 0
      });
      assert.equal(result.rawRAI, 3.0);
      assert.equal(result.normalizedRAI, 0.5);
      assert.equal(result.tier, 'autonomous');
    });
  });

  describe('2. Basic Psychological Needs Satisfaction (BPNT) Triad', () => {
    it('evaluates balanced thriving state with high geometric mean', () => {
      const needs: BasicNeedsSatisfaction = {
        autonomy: 0.85,
        competence: 0.80,
        relatedness: 0.75,
      };
      const evalResult = evaluateBasicNeedsSatisfaction(needs);
      assert.ok(evalResult.satisfactionScore >= 0.75);
      assert.equal(evalResult.lowestNeed, 'relatedness');
      assert.equal(evalResult.highestNeed, 'autonomy');
      assert.equal(evalResult.isThriving, true);
      assert.ok(evalResult.thrivingDeficit <= 0.15);
    });

    it('penalizes severely when one need collapses to near-zero (Geometric Mean Property)', () => {
      const needs: BasicNeedsSatisfaction = {
        autonomy: 0.90,
        competence: 0.90,
        relatedness: 0.05, // Acute loneliness / social alienation
      };
      const evalResult = evaluateBasicNeedsSatisfaction(needs);
      // Arithmetic average would be ~0.617, but geometric mean is cbrt(0.9 * 0.9 * 0.05) = cbrt(0.0405) ~= 0.343
      assert.ok(evalResult.arithmeticAverage > 0.60);
      assert.ok(evalResult.satisfactionScore < 0.40);
      assert.equal(evalResult.lowestNeed, 'relatedness');
      assert.equal(evalResult.isThriving, false);
      assert.ok(evalResult.thrivingDeficit >= 0.80);
    });

    it('correctly handles boundary values (all zeroes and all ones)', () => {
      const zeroEval = evaluateBasicNeedsSatisfaction({ autonomy: 0, competence: 0, relatedness: 0 });
      assert.equal(zeroEval.satisfactionScore, 0);
      assert.equal(zeroEval.isThriving, false);

      const perfectEval = evaluateBasicNeedsSatisfaction({ autonomy: 1, competence: 1, relatedness: 1 });
      assert.equal(perfectEval.satisfactionScore, 1);
      assert.equal(perfectEval.isThriving, true);
      assert.equal(perfectEval.thrivingDeficit, 0);
    });
  });

  describe('3. Introjected Guilt Detection & Neutralization Engine', () => {
    it('detects toxic "should" coercive phrasing in Thai and English', () => {
      const textEn = "I should go to the gym because I have to do this";
      const resultEn = detectIntrojectedGuilt(textEn);
      assert.equal(resultEn.detected, true);
      assert.equal(resultEn.type, 'toxic_should');
      assert.ok(resultEn.matchedClues.includes('should'));

      const textTh = "ฉันควรจะตื่นมาอ่านหนังสือ ต้องทำตามวินัย";
      const resultTh = detectIntrojectedGuilt(textTh);
      assert.equal(resultTh.detected, true);
      assert.equal(resultTh.type, 'toxic_should');
      assert.ok(resultTh.matchedClues.includes('ควรจะ') || resultTh.matchedClues.includes('ต้องทำ'));
    });

    it('detects identity failure shame and flags high severity', () => {
      const text = "ฉันมันขี้เกียจและล้มเหลว ทำอะไรก็ไม่สำเร็จ";
      const result = detectIntrojectedGuilt(text, 1);
      assert.equal(result.detected, true);
      assert.equal(result.type, 'failure_shame');
      assert.ok(result.severity >= 0.7);
      assert.equal(result.suggestedAction, 'neutralize');
    });

    it('detects streak fear and extrinsic loss aversion', () => {
      const text = "I am terrified of losing my streak and ruining my record";
      const result = detectIntrojectedGuilt(text);
      assert.equal(result.detected, true);
      assert.equal(result.type, 'streak_fear');
    });

    it('returns none and celebrate_choice for clean autonomy-aligned statements', () => {
      const text = "วันนี้ฉันรู้สึกสดชื่นและเลือกที่จะนั่งสมาธิเพื่อความสุขสงบ";
      const result = detectIntrojectedGuilt(text, 0);
      assert.equal(result.type, 'none');
      assert.equal(result.severity, 0);
      assert.equal(result.suggestedAction, 'celebrate_choice');
    });

    it('neutralizes guilt and produces autonomy-supportive reframes with prana bonus', () => {
      const original = "ฉันต้องออกกำลังกาย ต้องบังคับตัวเองให้ทำตามแผน";
      const neutralized = neutralizeIntrojectedGuilt(original, 'ความกระปรี้กระเปร่าและชีวิตที่ยืนยาว');

      assert.equal(neutralized.detectedType, 'toxic_should');
      assert.ok(neutralized.autonomousReframe.includes('ความกระปรี้กระเปร่าและชีวิตที่ยืนยาว'));
      assert.ok(neutralized.vitalityPranaBonus >= 25);
    });

    it('neutralizes failure shame with unconditional self-compassion reframe', () => {
      const original = "ฉันล้มเหลวอีกแล้ว รู้สึกผิดและขี้เกียจมาก";
      const neutralized = neutralizeIntrojectedGuilt(original);
      assert.equal(neutralized.detectedType, 'failure_shame');
      assert.ok(neutralized.autonomousReframe.includes('ไม่ได้ลดทอนคุณค่าในตัวฉัน'));
      assert.equal(neutralized.vitalityPranaBonus, 35);
    });
  });

  describe('4. Internalization Ladder & Non-Coercive Prompt Generation', () => {
    it('provides all 5 stages of the Internalization Ladder in logical order', () => {
      const ladder = getInternalizationLadder();
      assert.equal(ladder.length, 5);
      assert.equal(ladder[0].currentStage, 1);
      assert.ok(ladder[0].stageName.includes('External Anchor'));
      assert.equal(ladder[4].currentStage, 5);
      assert.ok(ladder[4].stageName.includes('Autotelic Joy'));
    });

    it('generates contrasting coercive vs autonomy-supportive prompts for introjected habits', () => {
      const prompts = generateAutonomySupportivePrompt('การออกกำลังกาย', 'introjected');
      assert.ok(prompts.coerciveVersion.includes('สถิติขาด'));
      assert.ok(prompts.autonomySupportiveVersion.includes('เมื่อคุณรู้สึกพร้อม'));
      assert.ok(prompts.rationale.length > 10);
    });

    it('generates joy-amplifying autonomy prompts for intrinsic habits', () => {
      const prompts = generateAutonomySupportivePrompt('วาดภาพ', 'intrinsic');
      assert.ok(prompts.autonomySupportiveVersion.includes('ความลื่นไหล'));
    });

    it('generates encouraging choice-driven prompt for default or amotivated state', () => {
      const prompts = generateAutonomySupportivePrompt('อ่านหนังสือ', 'amotivation');
      assert.ok(prompts.autonomySupportiveVersion.includes('เริ่มต้นใหม่ที่คุณเลือกได้เอง'));
      assert.ok(prompts.coerciveVersion.includes('หลายวันแล้ว'));
    });

    it('calculates volitional resilience accurately across high vs low autonomy', () => {
      const highAutonomy = calculateRelativeAutonomyIndex({
        identified: 0.8,
        integrated: 0.9,
        intrinsic: 0.9,
      });
      const lowAutonomy = calculateRelativeAutonomyIndex({
        amotivation: 0.9,
        external: 0.8,
        introjected: 0.7,
      });
      assert.ok(highAutonomy.volitionalResilienceIndex > lowAutonomy.volitionalResilienceIndex);
      assert.ok(highAutonomy.volitionalResilienceIndex >= 0.75);
    });

    it('handles mixed needs profile where competence is lowest', () => {
      const needs: BasicNeedsSatisfaction = {
        autonomy: 0.8,
        competence: 0.2,
        relatedness: 0.9,
      };
      const evalResult = evaluateBasicNeedsSatisfaction(needs);
      assert.equal(evalResult.lowestNeed, 'competence');
      assert.equal(evalResult.highestNeed, 'relatedness');
      assert.equal(evalResult.isThriving, false);
    });

    it('neutralizes streak fear and confirms prana bonus awarded', () => {
      const result = neutralizeIntrojectedGuilt("สถิติขาดแล้ว พังหมด เสียดายสถิติ 100 วันมาก", "สุขภาพระยะยาว");
      assert.equal(result.detectedType, 'streak_fear');
      assert.ok(result.autonomousReframe.includes('สถิติเป็นเพียงเงา'));
      assert.equal(result.vitalityPranaBonus, 30);
    });

    it('evaluates thriving deficit as difference between max and min need', () => {
      const needs: BasicNeedsSatisfaction = {
        autonomy: 0.7,
        competence: 0.4,
        relatedness: 0.9,
      };
      const evalResult = evaluateBasicNeedsSatisfaction(needs);
      assert.equal(evalResult.thrivingDeficit, 0.5);
    });
  });
});
