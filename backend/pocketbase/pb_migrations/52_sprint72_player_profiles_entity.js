/// <reference path="../pb_data/types.d.ts" />
// Allows synced player profile freeze state (streakShields, lastFreezeUsedAt) in the user-scoped LWW `records` ledger.
migrate(
  (app) => {
    const records = app.findCollectionByNameOrId('records');
    records.fields.getByName('entity').values = ['habits', 'habit_logs', 'tasks', 'rewards', 'badges', 'player_profiles'];
    app.save(records);
  },
  (app) => {
    const records = app.findCollectionByNameOrId('records');
    records.fields.getByName('entity').values = ['habits', 'habit_logs', 'tasks', 'rewards', 'badges'];
    app.save(records);
  },
);
