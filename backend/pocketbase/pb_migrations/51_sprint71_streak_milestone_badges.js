/// <reference path="../pb_data/types.d.ts" />
// Allows earned badge awards to sync through the existing user-scoped LWW `records` ledger.
// The immutable badge catalog remains in packages/core/src/badge.ts.
migrate(
  (app) => {
    const records = app.findCollectionByNameOrId('records');
    records.fields.getByName('entity').values = ['habits', 'habit_logs', 'tasks', 'rewards', 'badges'];
    app.save(records);
  },
  (app) => {
    const records = app.findCollectionByNameOrId('records');
    records.fields.getByName('entity').values = ['habits', 'habit_logs', 'tasks', 'rewards'];
    app.save(records);
  },
);
