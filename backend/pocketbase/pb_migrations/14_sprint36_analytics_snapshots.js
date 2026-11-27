/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 36: Interactive Continuous Everyday Board, Weekday Vulnerability Diagnostics & Historical Streak Ledger Engine
// Collection: analytics_snapshots (Daily aggregate momentum, Perfect Day records, and habit vulnerability snapshots for fast offline-first caching and cohort benchmarking)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const analyticsSnapshots = new Collection({
      type: 'base',
      name: 'analytics_snapshots',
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
        { type: 'text', name: 'snapshot_date', required: true, max: 10 },
        { type: 'number', name: 'overall_momentum_score', required: true },
        { type: 'bool', name: 'perfect_day', required: true },
        { type: 'number', name: 'active_habits_count', required: true },
        { type: 'number', name: 'completed_habits_count', required: true },
        { type: 'number', name: 'vulnerable_habits_count', required: true },
        { type: 'json', name: 'metadata', required: false, maxSize: 50000 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_analytics_snapshots_user_date ON analytics_snapshots (user, snapshot_date)',
        'CREATE INDEX idx_analytics_snapshots_date ON analytics_snapshots (snapshot_date)',
        'CREATE INDEX idx_analytics_snapshots_perfect ON analytics_snapshots (user, perfect_day)',
      ],
    });

    app.save(analyticsSnapshots);
  },
  (app) => {
    try {
      const analyticsSnapshots = app.findCollectionByNameOrId('analytics_snapshots');
      if (analyticsSnapshots) app.delete(analyticsSnapshots);
    } catch (_) {}
  }
);
