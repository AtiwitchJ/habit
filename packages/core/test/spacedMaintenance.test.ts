import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHabitRetrievability,
  calculateNextMaintenanceInterval,
  calculateSpacedXP,
  evaluateMaintenanceProbe,
  calculateCognitiveReliefIndex,
  assessSpacedVaultHealth,
  createSpacedHabitProfile,
  getGradeDescriptor,
  getPrebuiltSpacedMaintenanceHabits,
  type SpacedHabitProfile,
  type MaintenanceGrade,
} from '../src/spacedMaintenance.ts';

describe('Sprint 59: Spaced Habit Maintenance & FSRS Extinction Prevention Engine', () => {
  it('1. calculateHabitRetrievability conforms precisely to FSRS-5 power-law retention dynamics', () => {
    // At t = 0, Retrievability must be 1.0 (100%)
    const r0 = calculateHabitRetrievability(0, 30);
    assert.equal(r0, 1.0);

    // At t = S, Retrievability must be exactly 0.90 (90%) by definition of S
    const rS = calculateHabitRetrievability(30, 30);
    assert.equal(rS, 0.9);

    // When t expands beyond S, Retrievability decays smoothly below 0.90
    const rLong = calculateHabitRetrievability(60, 30);
    assert.ok(rLong < 0.9 && rLong > 0.7);

    // Guard rails for boundary inputs
    assert.equal(calculateHabitRetrievability(10, 0), 0.0);
    assert.equal(calculateHabitRetrievability(-5, 20), 1.0);
  });

  it('2. calculateNextMaintenanceInterval calculates expanding intervals scaled to stability', () => {
    const int7 = calculateNextMaintenanceInterval(7);
    const int30 = calculateNextMaintenanceInterval(30);
    const int60 = calculateNextMaintenanceInterval(60);

    assert.ok(int7 >= 8 && int7 <= 10);
    assert.ok(int30 >= 35 && int30 <= 40);
    assert.ok(int60 >= 70 && int60 <= 80);
    assert.ok(int60 > int30);
    assert.ok(int30 > int7);

    // Boundary check
    assert.ok(calculateNextMaintenanceInterval(0) >= 1);
  });

  it('3. evaluateMaintenanceProbe properly updates stability, difficulty, and flags on Effortless grade', () => {
    const profile: SpacedHabitProfile = {
      habitId: 'test_floss',
      habitName: 'Flossing',
      stabilityDays: 10,
      difficulty: 0.3,
      lastReviewedDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      nextProbeDueDate: new Date().toISOString(),
      consecutiveSuccesses: 2,
      totalProbesCompleted: 2,
      isRefocusActive: true,
    };

    const res = evaluateMaintenanceProbe(profile, 'effortless');

    assert.equal(res.habitId, 'test_floss');
    assert.equal(res.grade, 'effortless');
    assert.equal(res.retrievabilityBefore, 0.9); // exactly 10 days on S=10
    assert.ok(res.newStabilityDays > 20); // Multiplier around 2.44x
    assert.equal(res.newDifficulty, 0.25); // decreased by 0.05
    assert.equal(res.reassignedToDaily, false);
    assert.equal(res.isRefocusActive, false); // Cleared refocus guard
    assert.ok(res.xpAwarded >= 100); // 25*sqrt(>20) + 30
    assert.ok(res.message.includes('อัตโนมัติ'));
  });

  it('4. evaluateMaintenanceProbe maintains moderate growth on Maintained grade', () => {
    const profile: SpacedHabitProfile = {
      habitId: 'test_read',
      habitName: 'Reading',
      stabilityDays: 20,
      difficulty: 0.4,
      lastReviewedDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
      nextProbeDueDate: new Date().toISOString(),
      consecutiveSuccesses: 3,
      totalProbesCompleted: 3,
      isRefocusActive: false,
    };

    const res = evaluateMaintenanceProbe(profile, 'maintained');

    assert.equal(res.grade, 'maintained');
    assert.equal(res.newDifficulty, 0.4); // Unchanged
    assert.ok(res.newStabilityDays > 25 && res.newStabilityDays < 40);
    assert.equal(res.reassignedToDaily, false);
    assert.equal(res.isRefocusActive, false);
    assert.ok(res.xpAwarded >= 15);
  });

  it('5. evaluateMaintenanceProbe activates Refocus Guard and decays stability on Slipping grade', () => {
    const profile: SpacedHabitProfile = {
      habitId: 'test_stretch',
      habitName: 'Morning Mobility',
      stabilityDays: 30,
      difficulty: 0.3,
      lastReviewedDate: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
      nextProbeDueDate: new Date().toISOString(),
      consecutiveSuccesses: 4,
      totalProbesCompleted: 4,
      isRefocusActive: false,
    };

    const res = evaluateMaintenanceProbe(profile, 'slipping');

    assert.equal(res.grade, 'slipping');
    assert.equal(res.newDifficulty, 0.38); // +0.08
    assert.equal(res.newStabilityDays, 14); // 30 * 0.45 = 13.5 -> 14
    assert.equal(res.isRefocusActive, true);
    assert.equal(res.reassignedToDaily, false);
    assert.ok(res.message.includes('Refocus Guard'));
  });

  it('6. evaluateMaintenanceProbe reassigns habit to Daily Active Roster on Lapsed grade', () => {
    const profile: SpacedHabitProfile = {
      habitId: 'test_journal',
      habitName: 'Evening Journaling',
      stabilityDays: 25,
      difficulty: 0.5,
      lastReviewedDate: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
      nextProbeDueDate: new Date().toISOString(),
      consecutiveSuccesses: 1,
      totalProbesCompleted: 5,
      isRefocusActive: false,
    };

    const res = evaluateMaintenanceProbe(profile, 'lapsed');

    assert.equal(res.grade, 'lapsed');
    assert.equal(res.newStabilityDays, 1);
    assert.equal(res.newDifficulty, 0.65); // +0.15
    assert.equal(res.reassignedToDaily, true);
    assert.equal(res.isRefocusActive, false);
    assert.ok(res.message.includes('Daily Active Roster'));
  });

  it('7. calculateCognitiveReliefIndex measures mental bandwidth savings accurately', () => {
    // 15 total habits, 4 active daily, 1 probe due today -> burden is 5, relief is (1 - 5/15) = 67%
    const snapshot = calculateCognitiveReliefIndex(15, 4, 1);

    assert.equal(snapshot.totalTrackedHabits, 15);
    assert.equal(snapshot.dailyActiveCount, 4);
    assert.equal(snapshot.spacedMaintenanceCount, 11);
    assert.equal(snapshot.probesDueTodayCount, 1);
    assert.equal(snapshot.cognitiveReliefPercent, 67);
    assert.ok(snapshot.willpowerBandwidthSavedMins >= 20);

    // Empty habit list returns 0
    const empty = calculateCognitiveReliefIndex(0, 0, 0);
    assert.equal(empty.cognitiveReliefPercent, 0);
    assert.equal(empty.willpowerBandwidthSavedMins, 0);
  });

  it('8. assessSpacedVaultHealth aggregates vault health metrics and overdue probes', () => {
    const presets = getPrebuiltSpacedMaintenanceHabits();
    const summary = assessSpacedVaultHealth(presets);

    assert.equal(summary.totalVaultHabits, 5);
    assert.ok(summary.healthyCount >= 3);
    assert.ok(summary.probesDueCount >= 1);
    assert.ok(summary.averageStabilityDays > 20);
    assert.ok(summary.estimatedWillpowerMinutesSavedPerWeek > 50);

    // Empty list check
    const emptySummary = assessSpacedVaultHealth([]);
    assert.equal(emptySummary.totalVaultHabits, 0);
    assert.equal(emptySummary.healthyCount, 0);
  });

  it('9. createSpacedHabitProfile and getGradeDescriptor return consistent structure', () => {
    const created = createSpacedHabitProfile('meditation_01', 'Mindful Breathing', 14, 0.25);
    assert.equal(created.habitId, 'meditation_01');
    assert.equal(created.stabilityDays, 14);
    assert.equal(created.difficulty, 0.25);
    assert.equal(created.consecutiveSuccesses, 0);
    assert.ok(new Date(created.nextProbeDueDate).getTime() > Date.now());

    const grades: MaintenanceGrade[] = ['effortless', 'maintained', 'slipping', 'lapsed'];
    for (const g of grades) {
      const desc = getGradeDescriptor(g);
      assert.equal(desc.grade, g);
      assert.ok(desc.thaiLabel.length > 0);
      assert.ok(desc.emoji.length > 0);
      assert.ok(desc.color.startsWith('#'));
      assert.ok(desc.xpBonus > 0);
    }
  });
});
