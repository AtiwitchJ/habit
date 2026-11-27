/// <reference path="../pb_data/types.d.ts" />
// Creates collections for Sprint 37: Cross-Habit Multivariate Correlation, Lagged Causality Inference & Keystone Impact Matrix (Habit Ecology Engine)
// Collections:
// 1. habit_ecology_snapshots (Periodic snapshot of keystone habits, high-synergy pairs, and domino risk indexes)
// 2. domino_circuit_breakers (Active domino interventions and MVA scaling alerts when a precursor habit is missed)

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    const habitEcologySnapshots = new Collection({
      type: 'base',
      name: 'habit_ecology_snapshots',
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
        { type: 'text', name: 'analysis_date', required: true, max: 10 },
        { type: 'number', name: 'window_days', required: true },
        { type: 'text', name: 'top_keystone_habit_id', required: false, max: 64 },
        { type: 'text', name: 'top_keystone_habit_name', required: false, max: 256 },
        { type: 'number', name: 'top_keystone_score', required: true },
        { type: 'number', name: 'domino_alerts_count', required: true },
        { type: 'number', name: 'synergy_pairs_count', required: true },
        { type: 'json', name: 'actionable_insights', required: false, maxSize: 50000 },
        { type: 'json', name: 'pairwise_summary', required: false, maxSize: 100000 },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_ecology_user_date_window ON habit_ecology_snapshots (user, analysis_date, window_days)',
        'CREATE INDEX idx_ecology_analysis_date ON habit_ecology_snapshots (analysis_date)',
      ],
    });

    const dominoCircuitBreakers = new Collection({
      type: 'base',
      name: 'domino_circuit_breakers',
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
        { type: 'text', name: 'trigger_habit_id', required: true, max: 64 },
        { type: 'text', name: 'target_habit_id', required: true, max: 64 },
        { type: 'text', name: 'trigger_date', required: true, max: 10 },
        { type: 'number', name: 'relative_risk_ratio', required: true },
        { type: 'bool', name: 'is_circuit_breaker_active', required: true },
        { type: 'bool', name: 'is_resolved', required: true },
        { type: 'text', name: 'intervention_action', required: false, max: 256 },
      ],
      indexes: [
        'CREATE INDEX idx_domino_cb_user_date ON domino_circuit_breakers (user, trigger_date)',
        'CREATE INDEX idx_domino_cb_active ON domino_circuit_breakers (user, is_circuit_breaker_active)',
      ],
    });

    app.save(habitEcologySnapshots);
    app.save(dominoCircuitBreakers);
  },
  (app) => {
    try {
      const dominoCircuitBreakers = app.findCollectionByNameOrId('domino_circuit_breakers');
      if (dominoCircuitBreakers) app.delete(dominoCircuitBreakers);
      const habitEcologySnapshots = app.findCollectionByNameOrId('habit_ecology_snapshots');
      if (habitEcologySnapshots) app.delete(habitEcologySnapshots);
    } catch (_) {}
  }
);
