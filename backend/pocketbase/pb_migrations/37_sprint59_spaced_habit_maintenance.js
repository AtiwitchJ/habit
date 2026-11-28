/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 59: Spaced Habit Maintenance, FSRS-Inspired Extinction Prevention & Cognitive Overload Decoupler
// Reverse-Engineered & Advanced from:
// - Hermann Ebbinghaus (Forgetting Curve) & Dr. Robert Bjork (UCLA Desirable Difficulties)
// - Petr Wozniak (SuperMemo) & Jarrett Ye (FSRS-5 Algorithm)
// - TickTick, Streaks, Duolingo & Loop Habit Tracker: Decoupling mature habits into an expanding Spaced Maintenance Vault
// Collections:
// 1. spaced_habit_profiles (Longitudinal stability, difficulty, probe intervals, and refocus guards)
// 2. spaced_probe_logs (Interactive 10-second calibration audit trail, retrievability curves, and XP resonance)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. spaced_habit_profiles
    const spacedProfiles = new Collection({
      type: 'base',
      name: 'spaced_habit_profiles',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'user',
          required: true,
          collectionId: users.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        { type: 'text', name: 'habit_name', required: true, max: 128 },
        { type: 'number', name: 'stability_days', required: true, min: 1 },
        { type: 'number', name: 'difficulty', required: true, min: 0.1, max: 1.0 },
        { type: 'text', name: 'last_reviewed_at', required: true, max: 64 },
        { type: 'text', name: 'next_probe_due_at', required: true, max: 64 },
        { type: 'number', name: 'consecutive_successes', required: true, min: 0 },
        { type: 'number', name: 'total_probes', required: true, min: 0 },
        { type: 'bool', name: 'is_refocus_active', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_spaced_profiles_user ON spaced_habit_profiles (user)',
        'CREATE INDEX idx_spaced_profiles_habit ON spaced_habit_profiles (habit_id)',
        'CREATE INDEX idx_spaced_profiles_next_due ON spaced_habit_profiles (next_probe_due_at)',
      ],
    });
    app.save(spacedProfiles);

    // 2. spaced_probe_logs
    const spacedLogs = new Collection({
      type: 'base',
      name: 'spaced_probe_logs',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && user = @request.auth.id',
      fields: [
        {
          type: 'relation',
          name: 'user',
          required: true,
          collectionId: users.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { type: 'text', name: 'habit_id', required: true, max: 64 },
        {
          type: 'select',
          name: 'grade',
          required: true,
          maxSelect: 1,
          values: ['lapsed', 'slipping', 'maintained', 'effortless'],
        },
        { type: 'number', name: 'elapsed_days', required: true, min: 0 },
        { type: 'number', name: 'retrievability', required: true, min: 0, max: 1.0 },
        { type: 'number', name: 'new_stability', required: true, min: 1 },
        { type: 'number', name: 'next_interval_days', required: true, min: 1 },
        { type: 'number', name: 'xp_awarded', required: true, min: 0 },
        { type: 'text', name: 'probed_at', required: true, max: 64 },
      ],
      indexes: [
        'CREATE INDEX idx_spaced_logs_user ON spaced_probe_logs (user)',
        'CREATE INDEX idx_spaced_logs_habit ON spaced_probe_logs (habit_id)',
        'CREATE INDEX idx_spaced_logs_probed_at ON spaced_probe_logs (probed_at)',
      ],
    });
    app.save(spacedLogs);
  },
  (app) => {
    try {
      const spacedLogs = app.findCollectionByNameOrId('spaced_probe_logs');
      if (spacedLogs) app.delete(spacedLogs);
    } catch (_) {}

    try {
      const spacedProfiles = app.findCollectionByNameOrId('spaced_habit_profiles');
      if (spacedProfiles) app.delete(spacedProfiles);
    } catch (_) {}
  }
);
