/// <reference path="../pb_data/types.d.ts" />
// Allows synced user onboarding state (step, archetype, primaryGoal, chronotype, journeyId, selectedPackId,
// firstHabitId, firstReminderTime, vowSignatureDataUri, startedAt, completedAt, deletedAt) in the
// user-scoped LWW `records` ledger (owner-isolated by `1_records.js`: user = @request.auth.id).
migrate(
  (app) => {
    const records = app.findCollectionByNameOrId('records');
    records.fields.getByName('entity').values = [
      'habits',
      'habit_logs',
      'tasks',
      'rewards',
      'badges',
      'player_profiles',
      'onboarding',
    ];
    app.save(records);
  },
  (app) => {
    const records = app.findCollectionByNameOrId('records');
    records.fields.getByName('entity').values = [
      'habits',
      'habit_logs',
      'tasks',
      'rewards',
      'badges',
      'player_profiles',
    ];
    app.save(records);
  },
);
