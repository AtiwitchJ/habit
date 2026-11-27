// packages/core/test/journey.test.ts
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPsychographicProfile,
  canUnlockNextNode,
  castIdentityVote,
  calculateSwellerCognitiveLoad,
  createInitialJourneyProgress,
  evaluateAndAdvanceJourney,
  getPrebuiltJourneys,
  MORNING_MOMENTUM_JOURNEY,
  type DiagnosticAnswers,
  type JourneyNode,
} from '../src/journey.ts';

describe('Sprint 48: Identity-Based Behavioral Onboarding, Psychographic Intake & Epistolary Staging', () => {
  describe('Psychographic Diagnostic Intake Engine', () => {
    it('classifies exhausted perfectionist for all-or-nothing trap with low time budget', () => {
      const answers: DiagnosticAnswers = {
        primaryGoal: 'calm',
        chronotype: 'bear_steady',
        energyDipTime: 'after_lunch',
        pastFailureReason: 'overambitious',
        dailyCommitmentMinutes: 2,
        identityStatement: 'A calm and grounded person who honors commitments',
      };

      const profile = classifyPsychographicProfile(answers);
      assert.equal(profile.archetype, 'exhausted_perfectionist');
      assert.equal(profile.recommendedJourneyId, 'journey_morning_momentum');
      assert.equal(profile.initialHabitId, 'seed_water_morning');
      assert.equal(profile.prescribedHabitConstraintMax, 1);
      assert.ok(profile.confidenceScore >= 0.9);
      assert.ok(profile.reasoning.length >= 2);
    });

    it('classifies burnout rebuilding for evening chronotypes with circadian friction', () => {
      const answers: DiagnosticAnswers = {
        primaryGoal: 'energy',
        chronotype: 'wolf_evening',
        energyDipTime: 'mid_morning',
        pastFailureReason: 'low_energy',
        dailyCommitmentMinutes: 5,
        identityStatement: 'A well-rested, energized creator',
      };

      const profile = classifyPsychographicProfile(answers);
      assert.equal(profile.archetype, 'burnout_rebuilding');
      assert.equal(profile.recommendedJourneyId, 'journey_circadian_reset');
      assert.equal(profile.initialHabitId, 'seed_evening_screen_sunset');
      assert.equal(profile.prescribedHabitConstraintMax, 1);
      assert.ok(profile.confidenceScore >= 0.88);
    });

    it('classifies scattered seeker when past failure was forgetting or cue deficiency', () => {
      const answers: DiagnosticAnswers = {
        primaryGoal: 'focus',
        chronotype: 'bear_steady',
        energyDipTime: 'after_lunch',
        pastFailureReason: 'forgot',
        dailyCommitmentMinutes: 5,
        identityStatement: 'A laser-focused builder',
      };

      const profile = classifyPsychographicProfile(answers);
      assert.equal(profile.archetype, 'scattered_seeker');
      assert.equal(profile.recommendedJourneyId, 'journey_deep_focus');
      assert.equal(profile.initialHabitId, 'seed_desk_clear_anchor');
    });

    it('classifies discipline optimizer when user has high time budget and consistency goal', () => {
      const answers: DiagnosticAnswers = {
        primaryGoal: 'consistency',
        chronotype: 'lion_morning',
        energyDipTime: 'evening',
        pastFailureReason: 'bored', // wait, pastFailureReason
        dailyCommitmentMinutes: 20,
        identityStatement: 'An elite disciplined practitioner',
      };

      const profile = classifyPsychographicProfile(answers);
      // Notice: if pastFailureReason is 'bored', scattered_seeker might match, but let's test with 'discouraged' or non-cue failure
      const answers2: DiagnosticAnswers = {
        primaryGoal: 'consistency',
        chronotype: 'lion_morning',
        energyDipTime: 'evening',
        pastFailureReason: 'discouraged',
        dailyCommitmentMinutes: 20,
        identityStatement: 'An elite disciplined practitioner',
      };
      const profile2 = classifyPsychographicProfile(answers2);
      assert.equal(profile2.archetype, 'discipline_optimizer');
      assert.equal(profile2.prescribedHabitConstraintMax, 2);
    });

    it('defaults to cautious starter with safe 1-habit floor for standard baseline input', () => {
      const answers: DiagnosticAnswers = {
        primaryGoal: 'fitness',
        chronotype: 'bear_steady',
        energyDipTime: 'evening',
        pastFailureReason: 'discouraged',
        dailyCommitmentMinutes: 5,
        identityStatement: 'A healthier, stronger self',
      };

      const profile = classifyPsychographicProfile(answers);
      assert.equal(profile.archetype, 'cautious_starter');
      assert.equal(profile.prescribedHabitConstraintMax, 1);
      assert.equal(profile.initialHabitId, 'seed_water_morning');
    });
  });

  describe('Progressive Milestone Unlock Gating (Duke/Fabulous 3-Day Rule)', () => {
    const dummyNode: JourneyNode = {
      id: 'node_test_1',
      order: 1,
      title: 'Water Anchor',
      subtitle: 'Hydrate to wake up',
      habitTemplateId: 'seed_water',
      microStepDescription: 'Drink 1 glass of water',
      minStreakToUnlockNext: 3,
      targetValue: 250,
      unit: 'ml',
      identityTraits: ['vitality'],
      epistolaryLetter: { sender: 'Your Future Self', title: 'Hi', markdownBody: 'Stay hydrated.' },
      dailyBiteLesson: { readTimeSeconds: 30, title: 'Bite', content: 'C', reflectionPrompt: 'R' },
    };

    it('denies unlock if streak is below minimum required days', () => {
      assert.equal(canUnlockNextNode(dummyNode, 2, 1.0), false);
    });

    it('denies unlock if completion rate is below 70% despite reaching streak', () => {
      assert.equal(canUnlockNextNode(dummyNode, 3, 0.69), false);
    });

    it('authorizes unlock when both streak and 70% adherence criteria are satisfied', () => {
      assert.equal(canUnlockNextNode(dummyNode, 3, 0.70), true);
      assert.equal(canUnlockNextNode(dummyNode, 7, 0.95), true);
    });
  });

  describe('Identity Voting Ledger & Sweller Cognitive Load', () => {
    it('accumulates identity votes correctly for designated traits', () => {
      const initial = { vitality: 2, self_respect: 1 };
      const updated = castIdentityVote(initial, ['vitality', 'disciplined']);

      assert.equal(updated.vitality, 3);
      assert.equal(updated.self_respect, 1);
      assert.equal(updated.disciplined, 1);
    });

    it('calculates Sweller cognitive load and alerts on overload risk', () => {
      // 1 habit with moderate automaticity (0.5):
      const low = calculateSwellerCognitiveLoad(1, 0.5);
      assert.equal(low.isOverloaded, false);
      assert.ok(low.loadScore < 50);

      // 8 habits with near-zero automaticity (0.05):
      const high = calculateSwellerCognitiveLoad(8, 0.05);
      assert.equal(high.isOverloaded, true);
      assert.ok(high.loadScore > 100);
      assert.match(high.recommendation, /Cognitive overload/);
    });
  });

  describe('Journey Progress FSM & Milestone Progression', () => {
    it('initializes journey progress with only the first node unlocked', () => {
      const chapter = MORNING_MOMENTUM_JOURNEY[0];
      const progress = createInitialJourneyProgress('user_123', 'journey_morning_momentum', chapter, 'data:image/png;base64,mock');

      assert.equal(progress.userId, 'user_123');
      assert.equal(progress.currentChapterId, 'chap_1_awakening');
      assert.equal(progress.currentNodeId, 'node_1_water');
      assert.deepEqual(progress.unlockedNodeIds, ['node_1_water']);
      assert.deepEqual(progress.masteredNodeIds, []);
      assert.equal(progress.vowSignatureDataUri, 'data:image/png;base64,mock');
    });

    it('advances journey when first node meets criteria and unlocks the second node', () => {
      const chapter = MORNING_MOMENTUM_JOURNEY[0];
      const progress = createInitialJourneyProgress('user_123', 'journey_morning_momentum', chapter);

      const streaks = { node_1_water: 3 };
      const rates = { node_1_water: 1.0 };

      const result = evaluateAndAdvanceJourney(progress, chapter, streaks, rates);
      assert.ok(result.newlyMasteredNodes.includes('node_1_water'));
      assert.ok(result.newlyUnlockedNodes.includes('node_2_sunlight'));
      assert.ok(result.updatedProgress.unlockedNodeIds.includes('node_2_sunlight'));
      assert.equal(result.chapterCompleted, false);
    });

    it('completes chapter when all nodes are mastered', () => {
      const chapter = MORNING_MOMENTUM_JOURNEY[0];
      const progress = createInitialJourneyProgress('user_123', 'journey_morning_momentum', chapter);

      const streaks = {
        node_1_water: 3,
        node_2_sunlight: 3,
        node_3_breakfast_nourish: 4,
      };
      const rates = {
        node_1_water: 1.0,
        node_2_sunlight: 1.0,
        node_3_breakfast_nourish: 0.85,
      };

      const result = evaluateAndAdvanceJourney(progress, chapter, streaks, rates);
      assert.equal(result.chapterCompleted, true);
      assert.equal(result.updatedProgress.masteredNodeIds.length, 3);
    });

    it('returns complete prebuilt journeys catalog with expected chapters and nodes', () => {
      const registry = getPrebuiltJourneys();
      assert.ok(registry.journey_morning_momentum);
      assert.ok(registry.journey_circadian_reset);
      assert.ok(registry.journey_deep_focus);

      const morning = registry.journey_morning_momentum[0];
      assert.equal(morning.nodes.length, 3);
      assert.equal(morning.nodes[0].id, 'node_1_water');
    });
  });
});
